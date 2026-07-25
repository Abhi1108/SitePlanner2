# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Next.js dev server (http://localhost:3000)
npm run build    # Production build
npm run start    # Serve the production build
npm run lint     # ESLint (flat config, eslint-config-next core-web-vitals + typescript)
npx tsc --noEmit # Type-check (build also does this)
```

There is no test suite, no test runner, and no CI config in this repo.

`.env` (gitignored, not committed) is required for any AI or email feature to work:

```
AI_PROVIDER=gemini            # "gemini" | "openai" (default "openai")
GEMINI_API_KEY=               # required when AI_PROVIDER=gemini
GEMINI_MODEL=                 # standard tier, default gemini-3.5-flash-lite
GEMINI_MODEL_PRO=             # premium tier, default gemini-3.6-flash
GEMINI_THINKING=              # MINIMAL|LOW|MEDIUM|HIGH — standard tier, default MINIMAL
GEMINI_THINKING_PRO=          # MINIMAL|LOW|MEDIUM|HIGH — pro tier, default LOW
OPENAI_API_KEY= OPENAI_BASE_URL= OPENAI_MODEL=   # OpenAI-compatible path (e.g. NVIDIA endpoint)
ADMIN_EMAIL= SMTP_HOST= SMTP_PORT= SMTP_USER= SMTP_PASS= SMTP_FROM=   # design-request email
```

## Architecture

SitePlanner is a Next.js 16 App Router app (React 19, Tailwind 4, shadcn/ui "new-york", TypeScript strict) that walks a user through three sequential planning stages for a website: **Brief → Sitemap → Wireframes**, then emails the whole package to an admin.

### No database, no persistence

All project data lives in plain in-memory Zustand stores. There is no Prisma, no `/api/projects` CRUD, no localStorage — a page refresh loses everything, which is why `projects/[id]/layout.tsx` renders "Project not found or session expired." when `selectedProject` is null. Nothing is fetched on mount; store actions like `createProject`/`updateWireframe` are synchronous mutations.

**`CODEBASE.md` in the repo root is stale** — it documents a Prisma/PostgreSQL schema, `/api/projects/*` routes, and components (`ProjectCard`, `CreateProjectDialog`, `lib/prisma.ts`) that no longer exist. Treat this file as the current description; verify anything from CODEBASE.md against the source before relying on it.

### Stores (`src/stores/`) and their coupling

- `projectStore` — project list + `selectedProject`; also the home for shared types (`ChatMessage`, `WireframeData`, `WireframeSection`). The `wireframesGenerated` flag on a project is what stops the wireframe AI dialog from auto-opening a second time.
- `briefStore` — chat `messages`, the accumulating `briefContent` bag (`Record<string, unknown>`), and `readyToGenerate`. This is the **source of truth other stages read directly** rather than passing props: `SitemapEditor`, `WireframeBuilder`, `WireframeThemePicker`, and `SubmitToAdminDialog` all call `useBriefStore()` themselves.
- `sitemapStore` — `pages: SitemapPage[]` (each page has `sections: {title, description}[]`), plus `needsGeneration` which starts `true` and flips to `false` on the first `setPages`.
- `wireframeStore` — `wireframes: WireframeData[]` (each has `sections: WireframeSection[]` with `type`/`label`/`description`/`order`), plus the AI-generation sub-state (`aiLoading`, `aiQuestions`, `aiError`).

Brief merging is deliberately additive: both `startConversation` and `sendMessage` copy the existing `briefContent` and only overwrite keys whose new value is non-null/non-undefined, so the AI dropping a field never erases it.

### Stage gating

`useBriefStrength()` (exported from `src/components/BriefStrength.tsx`, used by both the progress bar and the project layout) counts how many of the 13 `BRIEF_KEYS` have non-empty values. `projects/[id]/layout.tsx` unlocks the Sitemap and Wireframes tabs when `readyToGenerate || pct >= 63`. The AI sets `readyToGenerate` itself via the JSON block in the brief route. `BRIEF_KEYS` must stay in sync with the `brief` object in the `/api/ai/brief` system prompt.

### Auto-generation chains

Several stages kick off AI work without an explicit user click — expect network calls on mount:

- Entering the Sitemap tab: `SitemapEditor` sees `needsGeneration && briefContent` non-empty and calls `/api/ai/sitemap`. A `useRef` guard (`autoGenTriggered`) prevents Strict Mode double-fire.
- Entering the Wireframes tab: if `!selectedProject.wireframesGenerated && wireframes.length === 0 && sitemap pages exist`, `WireframeBuilder` opens `WireframeAIDialog` with `autoStartAI`.
- Creating a wireframe page manually also fires `generateForPage()` for just that page, with `additionalContext` telling the model not to ask questions.

### AI layer

`src/lib/aiProvider.ts` is the single provider abstraction, with two tiers dispatched on `AI_PROVIDER`:

- `aiChat()` — standard model, used by `/api/ai/brief` and `/api/ai/sitemap`.
- `aiChatPro()` — premium model (`GEMINI_MODEL_PRO`), used by `/api/ai/wireframe` and `/api/ai/wireframe-theme`. On the OpenAI path there is no separate pro model; it falls back to the same client.

Both take an optional third `AiOptions` argument (`responseSchema`, `thinkingLevel`). All four routes pass a `responseSchema`, so on the Gemini path the model returns schema-valid JSON directly; the regex extraction in each route is now only a fallback for the OpenAI-compatible path.

**Cost control lives in `aiProvider.ts` and is the reason `thinkingLevel` is always set explicitly.** Gemini 3.x bills thinking tokens at the *output* rate, and `gemini-3.6-flash` defaults to MEDIUM thinking on a $7.50/1M-output model. Every call therefore pins the level rather than inheriting the default (MINIMAL standard / LOW pro), which measures at `thoughts=0` in practice. Each Gemini call logs `[ai] <model> in=… out=… thoughts=… total=…` — if `thoughts` ever approaches `out`, lower the level. Context caching is deliberately unused: it discounts input only (90%), this app is output-dominated, and every prompt is below the ~4,096-token implicit-cache eligibility floor.

The four AI routes each embed a long `SYSTEM_PROMPT`:

| Route | Contract |
|---|---|
| `POST /api/ai/brief` | Returns `{content, suggestions[], readyToGenerate, brief{}}` — `content` is the chat prose. Current brief state is re-injected into the last user message so the model stops re-asking answered questions. |
| `POST /api/ai/sitemap` | Returns `{pages: [{name, sections:[{title, description}]}]}`. Prompt forbids global header/nav/footer sections and heroes on secondary pages. |
| `POST /api/ai/wireframe` | Two-phase: `{status:"needs_more_info", questions}` or `{status:"generated", wireframes}`. The route then **injects a `navigation` section at the top and a `footer` at the bottom of every page** and re-sequences `order`, so the prompt tells the model never to emit them. Nav links are filled from the real page list, not the model. Sitemap pages are passed in as a "Page-by-Page Section Plan" to prevent cross-page section duplication. |
| `POST /api/ai/wireframe-theme` | Returns a `WireframeTheme` (`bg`/`surface`/`accent`/`text`) derived from the brief. |

Section `type` values are validated against `SECTION_TYPES` in the wireframe route and fall back to `"content"`. `WireframeBlock.tsx` renders a distinct visual mock per type — adding a new type means updating both.

**The wireframe prompt is at a fragile equilibrium — re-test multi-page generation after editing it.** Two separate attempts to add "always populate `ctas`/`body`" instructions (once in the system prompt, once appended to the user message) each made the model collapse to a single section and silently drop entire pages. The current wording reliably produces 4-6 sections for Home and 2-4 elsewhere across all requested pages. `ctas` and `body` are consequently often absent in practice; blocks fall back to neutral labels, which is the intended degradation.

### Wireframe section content

`WireframeSection` carries optional AI-generated display fields alongside `label`: `eyebrow`, `body`, `items[] ({title, desc})`, and `ctas[]`. These are what `WireframeBlock.tsx` actually draws — `description` is layout prose for humans and is rendered only by `ContentBlock`/`DefaultBlock`.

When those fields are absent the blocks render **neutral grey placeholder bars** (`itemsOrBlanks`, `TextOrBar`, `ctaAt` helpers at the top of the file). Never reintroduce hardcoded sample copy into a block: the renderers previously shipped fixed SaaS filler ("Strategy & Consulting", "Start Free Trial", "14-day free trial", "SOC2 Certified"), which surfaced verbatim on unrelated projects — a pasta restaurant's wireframes advertised consulting retainers. Wrong-industry copy is far worse than a grey bar. The route caps `items` at 6 and `ctas` at 3 to bound both layout and output tokens.

### Export / submit pipeline

`SubmitToAdminDialog` is the only place project data leaves the browser, and it is entirely client-driven:

1. Mounts `WireframeExportRenderer` off-screen (`position: fixed; left: -9999px`), which renders every wireframe page with real `WireframeBlock`s plus a sitemap visual, and exposes DOM nodes via a `useImperativeHandle` handle. Timeouts (1200 ms in the dialog, 500 ms in the renderer) exist to let the browser paint before capture.
2. `lib/sitemapExport.ts` → `toJpeg` of the sitemap node; `lib/wireframeExport.ts` → `toJpeg` per page compiled into an A4 `jsPDF` blob. JPEG quality/pixelRatio are tuned low deliberately to keep the attachment under SMTP size limits.
3. Everything (brief JSON, sitemap pages, wireframes, PDF, sitemap image) is posted as `FormData` to `POST /api/send-design-request`, which builds an HTML email and sends it via nodemailer SMTP with `replyTo` set to the submitting client.

Note the email route reads brief/theme fields (`brief.purpose`, `brief.targetAudience`, `brief.wireframeTheme`, …) that the brief prompt and theme picker do not actually produce — those rows silently drop out of the email. `lib/exportPdf.ts` is a separate generic element→PDF helper and is currently unused.

### UI conventions

- Every component and page is `"use client"`; the only server code is the four API routes.
- The app is **light-themed** (Incite Digital brand: `#212cff` blue, `#FF4D00` orange), applied through a mix of Tailwind classes and inline `style` objects. Some older components still carry `zinc-*`/dark-theme classes (e.g. `BriefStrength` tooltip) — match the surrounding file rather than assuming one system.
- `app/layout.tsx` wraps everything in a scroll-snap container `#main-scroll-container` (body is `overflow-hidden`); `ScrollManager` snaps past the marketing header on any non-`/` route. Anything that scrolls the window must target that container, not `window`.
- `SitemapChartView` uses `@xyflow/react` for the chart view of the sitemap; the list view is the default.

### Known stale artifacts

- `src/app/api/ai/brief/aiProvider.ts` is an unused older copy of `src/lib/aiProvider.ts` (no `aiChatPro`, older default model). Nothing imports it — edit `src/lib/aiProvider.ts`.
- `next.config.ts` still declares `serverExternalPackages: ["@prisma/client", ".prisma/client"]` though Prisma is gone.
