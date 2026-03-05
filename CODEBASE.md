# CODEBASE.md — SitePlanner

> **AI-Powered Website Planning Tool** — Plan your website structure with AI-powered briefs, visual sitemaps, and wireframe builders.

---

## Quick Reference

| Item | Value |
|---|---|
| **Framework** | Next.js 16 (App Router, `"use client"` pages) |
| **Language** | TypeScript 5 |
| **Database** | PostgreSQL via Prisma ORM 6 |
| **State** | Zustand 5 (4 stores) |
| **AI** | Dual-provider: OpenAI-compatible + Google Gemini |
| **Styling** | Tailwind CSS 4 + shadcn/ui (Radix primitives) |
| **Animations** | Framer Motion |

| **PDF Export** | jsPDF + html-to-image |
| **Font** | Geist Sans / Geist Mono (Google Fonts) |
| **Theme** | Dark mode only (`className="dark"` on `<html>`) |

---

## Project Structure

```
SitePlanner/
├── prisma/
│   └── schema.prisma          # 4 models: Project, Brief, Sitemap, Wireframe
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout (fonts, dark mode)
│   │   ├── page.tsx            # Dashboard — project grid
│   │   ├── globals.css         # Tailwind 4 theme + custom vars
│   │   ├── api/
│   │   │   ├── ai/
│   │   │   │   ├── brief/route.ts     # POST — AI brief conversation
│   │   │   │   ├── sitemap/route.ts   # POST — AI sitemap suggestion
│   │   │   │   └── wireframe/route.ts # POST — AI wireframe generation (two-phase)
│   │   │   └── projects/
│   │   │       ├── route.ts           # GET (list) / POST (create)
│   │   │       └── [id]/
│   │   │           ├── route.ts       # GET / PATCH / DELETE
│   │   │           ├── brief/route.ts    # GET / PUT (upsert)
│   │   │           ├── sitemap/route.ts  # GET / PUT (upsert)
│   │   │           └── wireframes/
│   │   │               ├── route.ts            # GET / POST
│   │   │               └── [wireframeId]/route.ts  # PUT / DELETE
│   │   └── projects/[id]/
│   │       ├── layout.tsx      # Project shell (top bar, tabs)
│   │       ├── page.tsx        # Brief tab (default)
│   │       ├── sitemap/page.tsx
│   │       └── wireframes/page.tsx
│   ├── components/
│   │   ├── BriefChat.tsx         # AI chat interface (left panel)
│   │   ├── BriefSummary.tsx      # Live brief card (right panel)
│   │   ├── BriefStrength.tsx     # Progress bar + useBriefStrength hook
│   │   ├── CreateProjectDialog.tsx
│   │   ├── ProjectCard.tsx       # Dashboard grid card
│   │   ├── SitemapEditor.tsx     # List-based sitemap editor (pages + sections)
│   │   ├── WireframeBuilder.tsx  # Page list + section editor + AI generate
│   │   ├── WireframeAIDialog.tsx # AI wireframe Q&A + generation dialog
│   │   ├── MarkdownComponents.tsx # Custom react-markdown renderers
│   │   └── ui/                   # 14 shadcn/ui primitives
│   ├── stores/
│   │   ├── projectStore.ts     # Projects CRUD + types
│   │   ├── briefStore.ts       # Brief chat + content
│   │   ├── sitemapStore.ts     # Sitemap pages + sections state
│   │   └── wireframeStore.ts   # Wireframe pages + sections
│   └── lib/
│       ├── aiProvider.ts       # Unified OpenAI/Gemini wrapper
│       ├── prisma.ts           # Singleton PrismaClient
│       ├── utils.ts            # cn() helper (clsx + tailwind-merge)
│       └── exportPdf.ts        # HTML element → PDF via jsPDF
├── .env                        # DB + AI credentials
├── package.json
└── tsconfig.json
```

---

## Database Schema

```mermaid
erDiagram
    Project ||--o| Brief : has
    Project ||--o| Sitemap : has
    Project ||--o{ Wireframe : has

    Project {
        string id PK "cuid()"
        string name
        string description "nullable"
        datetime createdAt
        datetime updatedAt
    }
    Brief {
        string id PK
        string projectId FK "unique"
        json content "structured brief fields"
        json chatHistory "ChatMessage[]"
    }
    Sitemap {
        string id PK
        string projectId FK "unique"
        json sections "SitemapSection[]"
    }
    Wireframe {
        string id PK
        string projectId FK
        string pageName
        json sections "WireframeSection[]"
    }
```

### Key Relationships
- **Project ↔ Brief**: 1:1 (unique `projectId`), cascade delete
- **Project ↔ Sitemap**: 1:1 (unique `projectId`), cascade delete
- **Project ↔ Wireframe**: 1:many, cascade delete

### JSON Field Shapes

**`Brief.content`** — Accumulated brief answers (14 fields):
```ts
{
  client: string | null,
  businessType: string | null,
  showcase: string | null,
  services: string | null,        // NEW — services or products offered
  audience: string | null,
  goals: string | null,
  pages: string[] | null,
  designStyle: string | null,
  competitors: string | null,
  tone: string | null,
  features: string[] | null,
  siteLanguage: string | null,    // NEW — website language(s)
  budget: string | null,
  timeline: string | null
}
```

**`Brief.chatHistory`** — Array of `ChatMessage`:
```ts
{ role: "user" | "assistant", content: string, suggestions?: string[], timestamp: string }
```

**`Wireframe.sections`** — Array of `WireframeSection`:
```ts
{ id: string, type: string, label: string, description: string, order: number }
```
Section types: `hero`, `navigation`, `content`, `gallery`, `features`, `list`, `contact`, `footer`

---

## API Routes

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/api/projects` | List all projects (with brief/sitemap existence + wireframe count) |
| `POST` | `/api/projects` | Create project (name required, description optional) |
| `GET` | `/api/projects/:id` | Get project with all relations (brief, sitemap, wireframes) |
| `PATCH` | `/api/projects/:id` | Update name/description |
| `DELETE` | `/api/projects/:id` | Delete project (cascades to all children) |
| `GET` | `/api/projects/:id/brief` | Get brief (returns `null` if none) |
| `PUT` | `/api/projects/:id/brief` | Upsert brief (content + chatHistory) |
| `GET` | `/api/projects/:id/sitemap` | Get sitemap (returns `null` if none) |
| `PUT` | `/api/projects/:id/sitemap` | Upsert sitemap (nodes + edges) |
| `GET` | `/api/projects/:id/wireframes` | List wireframes for project |
| `POST` | `/api/projects/:id/wireframes` | Create wireframe (pageName + sections[]) |
| `PUT` | `/api/projects/:id/wireframes/:wireframeId` | Update wireframe |
| `DELETE` | `/api/projects/:id/wireframes/:wireframeId` | Delete wireframe |
| `POST` | `/api/ai/brief` | AI brief conversation (accepts messages array) |
| `POST` | `/api/ai/sitemap` | AI sitemap generation (accepts briefContent) |
| `POST` | `/api/ai/wireframe` | AI wireframe generation — two-phase: evaluate brief sufficiency → ask questions or generate sections |

### API Pattern

All route handlers use:
- `NextRequest` / `NextResponse` from `next/server`
- `params` typed as `Promise<{ id: string }>` (Next.js 16 async params pattern)
- Try/catch with `console.error` + 500 responses
- Prisma for all DB operations

---

## State Management (Zustand Stores)

### `projectStore`
- **State:** `projects[]`, `selectedProject`, `loading`, `error`
- **Actions:** `fetchProjects`, `fetchProject`, `createProject`, `updateProject`, `deleteProject`, `clearSelectedProject`
- **Types exported:** `Project`, `ProjectDetail`, `ChatMessage`, `WireframeData`, `WireframeSection`

### `briefStore`
- **State:** `messages[]`, `briefContent{}`, `loading`, `streaming`, `error`
- **Actions:** `fetchBrief`, `startConversation`, `sendMessage`, `saveBrief`, `clearBrief`
- **Key behavior:**
  - `startConversation()` — Sends initial project context to AI, extracts only explicitly stated details
  - `sendMessage()` — Appends user message, calls AI, merges returned brief fields (non-null only), auto-saves
  - Brief content is **progressively merged** — new non-null values overwrite, nulls are ignored

### `sitemapStore`
- **State:** `pages[]`, `loading`, `needsGeneration`, `error`
- **Actions:** `fetchSitemap`, `setPages`, `addPage`, `removePage`, `saveSitemap`, `clearSitemap`
- **Key behavior:** Sets `needsGeneration: true` when no sitemap exists; `SitemapEditor` auto-triggers AI generation from brief on first load

### `wireframeStore`
- **State:** `wireframes[]`, `selectedWireframe`, `loading`, `aiLoading`, `aiQuestions`, `aiConversation`, `error`
- **Actions:** `fetchWireframes`, `selectWireframe`, `createWireframe`, `updateWireframe`, `deleteWireframe`, `addSection`, `removeSection`, `reorderSections`, `generateAIWireframes`, `answerAIQuestion`, `clearAI`, `clearWireframes`
- **Key behavior:** AI wireframe generation uses a two-phase flow — evaluate brief, ask clarifying questions if needed, then generate sections for each sitemap page

---

## AI Integration

### Provider Architecture (`lib/aiProvider.ts`)

Controlled via environment variables:

| Variable | Purpose |
|----------|---------|
| `AI_PROVIDER` | `"openai"` (default) or `"gemini"` |
| `OPENAI_API_KEY` | API key for OpenAI-compatible provider |
| `OPENAI_BASE_URL` | Custom base URL (default: NVIDIA's API) |
| `OPENAI_MODEL` | Model name (default: `openai/gpt-oss-20b`) |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GEMINI_MODEL` | Model name (default: `gemini-2.0-flash`) |

**Public API:**
```ts
aiChat(systemPrompt: string, messages: ChatMessage[]): Promise<string>
getProviderName(): string
```

### AI Brief Flow (`api/ai/brief`)

1. Client sends `{ projectId, messages }` to `POST /api/ai/brief`
2. Server prepends a detailed system prompt enforcing:
   - One question at a time
   - Conversational tone
   - Specific question flow (12 questions)
   - JSON block at end of every response with `suggestions[]` and `brief{}`
3. Response parsed to extract: `content` (display text), `suggestions[]` (3 quick-reply chips), `briefContent` (structured brief data)
4. JSON block is stripped from displayed content

### AI Sitemap Flow (`api/ai/sitemap`)

1. Client sends `{ briefContent }` to `POST /api/ai/sitemap`
2. AI generates hierarchical page structure (name + sections)
3. `SitemapEditor` renders these as an editable list of pages
4. **Auto-triggered** on first Sitemap page load if no sitemap exists (via `needsGeneration` flag)

### AI Wireframe Flow (`api/ai/wireframe`)

1. Client sends `{ briefContent, sitemapPages[], conversation[] }` to `POST /api/ai/wireframe`
2. **Phase 1 — Evaluate:** AI assesses if the brief has enough info for accurate wireframes
3. If insufficient → AI returns `{ status: "needs_info", question }` — follow-up questions asked in dialog
4. **Phase 2 — Generate:** When sufficient → AI returns `{ status: "ready", wireframes[] }` with sections per page
5. Each section has: `type` (hero/navigation/content/gallery/features/list/contact/footer), `label`, `description`, `order`
6. Generated wireframes saved via existing wireframe CRUD endpoints

---

## Component Architecture

### Page Layout Flow

```
RootLayout (layout.tsx)
  └── DashboardPage (page.tsx) — project grid
  └── ProjectLayout (projects/[id]/layout.tsx) — top bar + tab nav
        ├── ProjectBriefPage (page.tsx) — default tab
        │     ├── BriefChat (40% left)
        │     └── BriefSummary (60% right) + BriefStrength
        ├── SitemapPage → SitemapEditor (List editor)
        └── WireframesPage → WireframeBuilder (sidebar + canvas)
```

### Tab Navigation & Gating

Tabs are defined in `projects/[id]/layout.tsx`:
- **Brief** — always accessible (default route: `/projects/:id`)
- **Sitemap** — locked until brief strength ≥ 63% (`briefIsStrong`)
- **Wireframes** — locked until brief strength ≥ 63%

Brief strength is calculated in `BriefStrength.tsx` by counting how many of the 14 brief keys have non-null values:
- ≥ 92% → "Best" (emerald)
- ≥ 75% → "Strong" (violet)
- ≥ 42% → "Good" (amber) — **63% threshold unlocks Sitemap/Wireframes**
- < 42% → "Basic" (zinc)

### Key Components

| Component | Lines | Purpose |
|-----------|-------|---------|
| `BriefChat` | ~270 | AI conversation with suggestion chips, markdown rendering, auto-scroll, skip/help actions |
| `BriefSummary` | ~130 | Live brief card with 14 labeled fields (icons + values), strength indicator |
| `BriefStrength` | ~76 | Animated progress bar + `useBriefStrength()` hook (shared with layout for tab gating) |
| `SitemapEditor` | ~350 | List-based editor for pages and sections. Supports AI generation, manual add/edit/delete, and expanding details. |
| `WireframeBuilder` | ~470 | Sidebar page list + section editor + AI Generate button, creates/deletes wireframes and sections |
| `WireframeAIDialog` | ~200 | AI wireframe generation dialog — shows Q&A flow, loading states, generates wireframes from brief + sitemap |
| `CreateProjectDialog` | ~102 | Dialog for new project creation (name + optional description) |
| `ProjectCard` | ~87 | Dashboard card showing project status badges (Brief ✓, Sitemap ✓, N Wireframes) |
| `MarkdownComponents` | 124 | Custom react-markdown renderers using shadcn/ui (tables, code, blockquotes, lists) |

### shadcn/ui Components

Located in `src/components/ui/`: `badge`, `button`, `card`, `dialog`, `dropdown-menu`, `input`, `scroll-area`, `separator`, `sheet`, `skeleton`, `table`, `tabs`, `textarea`, `tooltip`

---

## Data Flow Patterns

### Creating a Project
```
CreateProjectDialog → projectStore.createProject()
  → POST /api/projects → prisma.project.create()
  → projectStore.fetchProjects() (refresh list)
  → Navigate to /projects/:id
```

### Brief Conversation
```
BriefChat mount → briefStore.fetchBrief()
  └─ If empty → briefStore.startConversation()
       → POST /api/ai/brief (with project context)
       → Parse JSON from AI response
       → Set messages + merge briefContent

User sends message → briefStore.sendMessage()
  → Append user msg to messages
  → POST /api/ai/brief (full history)
  → Parse response → merge briefContent (non-null only)
  → Auto-save: PUT /api/projects/:id/brief
```

### Sitemap Editor (Auto-Generation)
```
WireframeBuilder mount → sitemapStore.fetchSitemap()
  └─ If null → set needsGeneration: true
  └─ SitemapEditor detects needsGeneration + briefContent exists
       → Auto-trigger POST /api/ai/sitemap (briefContent)
       → AI returns page list → setPages()
       → Auto-save to database

"AI Suggest" button → same flow, but manual trigger (no auto-save)
Manual edits → local state (pages array)
"Save" → sync to store → PUT /api/projects/:id/sitemap
```

### Wireframe Builder (AI Generation)
```
WireframeBuilder mount → wireframeStore.fetchWireframes()

"AI Generate" → opens WireframeAIDialog
  → wireframeStore.generateAIWireframes(briefContent, sitemapPages)
  → POST /api/ai/wireframe
  → Phase 1: AI evaluates brief sufficiency
     → If insufficient: returns question → displayed in dialog
     → User answers → wireframeStore.answerAIQuestion()
     → Loop until sufficient
  → Phase 2: AI generates sections per page
  → Created via POST /api/projects/:id/wireframes (one per page)

Manual: Create page → POST /api/projects/:id/wireframes
Add section → merge into sections[] → PUT .../wireframes/:id
Delete → DELETE .../wireframes/:id
```

---

## Environment Variables

```env
# Database
DATABASE_URL=postgresql://...       # Prisma connection (with pooling)
DIRECT_URL=postgresql://...         # Direct connection (for migrations)

# AI Provider
AI_PROVIDER=gemini                  # "openai" | "gemini"
OPENAI_API_KEY=
OPENAI_BASE_URL=https://integrate.api.nvidia.com/v1
OPENAI_MODEL=openai/gpt-oss-20b
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
```

---

## Development Commands

```bash
npm run dev          # Start Next.js dev server
npm run build        # Production build
npm run start        # Start production server
npm run lint         # Run ESLint
npx prisma generate  # Regenerate Prisma Client (auto-runs on postinstall)
npx prisma db push   # Push schema changes to database
npx prisma studio    # Open Prisma Studio GUI
```

---

## Design System & Conventions

### Color Palette
- **Primary gradient:** `from-violet-600 to-indigo-600` (buttons, active states, accents)
- **Background:** `zinc-950` (base), `zinc-900` (elevated surfaces)
- **Borders:** `border-white/[0.06]` to `border-white/10`
- **Text:** `zinc-100` (primary), `zinc-400`-`zinc-500` (secondary), `zinc-600` (muted)
- **Status colors:** Emerald (brief badge), Sky (sitemap badge), Amber (wireframe badge), Red (destructive)

### Ambient Gradients
Every page uses fixed-position blurred gradient circles for depth:
```tsx
<div className="fixed inset-0 -z-10">
  <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet-600/8 rounded-full blur-[120px]" />
  <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-600/8 rounded-full blur-[120px]" />
</div>
```



### Animation Patterns
- **Page entry:** `initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}`
- **List items:** Staggered with `delay: index * 0.08`
- **Tab indicator:** `layoutId="tab-indicator"` (shared layout animation)
- **Loading spinner:** Custom CSS spin with gradient border
- **Chat messages:** `AnimatePresence` with pop layout

### Component Conventions
- All custom components are `"use client"` (client-side rendering)
- Props interfaces defined above component exports
- Zustand stores accessed via hooks (`useProjectStore`, `useBriefStore`, etc.)
- All dialogs use shadcn `Dialog` with consistent styling: `bg-zinc-950/95 backdrop-blur-xl border-white/10`

### File Naming
- **Components:** PascalCase (`BriefChat.tsx`)
- **Stores:** camelCase with `Store` suffix (`briefStore.ts`)
- **API routes:** `route.ts` inside folder-based routing
- **Pages:** `page.tsx` inside folder-based routing

---

## Adding New Features — Guide

### Adding a New Data Model

1. **Schema:** Add model to `prisma/schema.prisma` with relation to `Project`
2. **Migrate:** Run `npx prisma db push` (dev) or create a migration
3. **API:** Create route handlers in `src/app/api/projects/[id]/<feature>/route.ts`
4. **Store:** Create `src/stores/<feature>Store.ts` (follow existing pattern: state + actions + loading/error)
5. **Component:** Create `src/components/<Feature>.tsx`
6. **Page:** Create `src/app/projects/[id]/<feature>/page.tsx`
7. **Tab:** Add entry to `tabs[]` array in `src/app/projects/[id]/layout.tsx`

### Adding a New AI Feature

1. **System prompt:** Define in the API route file (`src/app/api/ai/<feature>/route.ts`)
2. **Call `aiChat()`:** Import from `@/lib/aiProvider` — works with both OpenAI and Gemini
3. **Parse output:** AI responses often embed JSON; use regex to extract structured data
4. **Response format:** Return cleaned content + parsed structured data as JSON

### Adding a New shadcn/ui Component

```bash
npx shadcn@latest add <component-name>
```
Components are installed to `src/components/ui/`.

### Common Patterns to Follow

- **Error handling:** Try/catch in stores and API routes, set `error` state, `console.error` on server
- **Loading states:** Use custom spinner `<div className="w-8 h-8 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />`
- **Dialogs:** Always include Cancel + Action button with gradient styling
- **Data fetching:** Stores call API routes via `fetch()`, API routes use Prisma
- **Type exports:** Shared types live in `projectStore.ts` and are imported by other stores

---

## Important Gotchas

1. **Next.js 16 async params** — Route handler params are `Promise<{ id: string }>`, must `await params` before use
2. **Brief merge strategy** — Non-null values overwrite, nulls are ignored to prevent data loss during chat
3. **Prisma singleton** — Uses global variable trick to avoid "too many clients" in development
4. **No auth** — Currently no authentication/authorization layer
5. **All pages are client components** — Every page uses `"use client"` directive
6. **Tab gating uses brief store** — `useBriefStrength()` hook depends on `briefStore` being populated
7. **Sitemap AI uses system prompt as first message** — Gemini doesn't support system messages natively, prompt is injected as first user content
8. **Sitemap auto-generation guard** — Uses `useRef` to prevent double-triggers in React 18 Strict Mode
9. **Brief fields count** — 14 fields total (was 12); `services` and `siteLanguage` added, `sitemap` removed (handled by Sitemap tab)
