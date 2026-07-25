/**
 * JSON POST helper with a hard client-side timeout.
 *
 * Every AI call in this app is a plain `fetch` to one of the /api/ai routes.
 * A bare fetch has no timeout, so if a route stalls the calling store stays in
 * its `loading`/`streaming` state forever and the UI simply sits there with a
 * spinner and nothing in the console. This aborts instead, so the store's
 * existing catch block runs and the user sees an error they can retry.
 */

/** Slightly above the server-side AI timeout so the server usually errors first. */
export const DEFAULT_AI_TIMEOUT_MS = 90_000;

export class TimeoutError extends Error {
    constructor(message = "The request took too long and was cancelled. Please try again.") {
        super(message);
        this.name = "TimeoutError";
    }
}

export async function postJson<T = unknown>(
    url: string,
    body: unknown,
    timeoutMs: number = DEFAULT_AI_TIMEOUT_MS
): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: controller.signal,
        });

        if (!res.ok) {
            // Routes return { error } on failure; surface it when present.
            let detail = "";
            try {
                const data = await res.json();
                detail = typeof data?.error === "string" ? data.error : "";
            } catch {
                // non-JSON error body — fall through to the status text
            }
            throw new Error(detail || `Request failed (${res.status})`);
        }

        return (await res.json()) as T;
    } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
            throw new TimeoutError();
        }
        throw err;
    } finally {
        clearTimeout(timer);
    }
}
