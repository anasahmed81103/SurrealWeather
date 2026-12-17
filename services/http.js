/* ------------------------------------------------------------------
 * Small network helpers shared by all API services.
 * Everything here has a timeout so a bad connection can never leave
 * the app stuck on a loading screen.
 * ------------------------------------------------------------------ */

const DEFAULT_TIMEOUT_MS = 10000;

/** Rejects if `promise` doesn't settle within `ms`. */
export function withTimeout(promise, ms = DEFAULT_TIMEOUT_MS, label = "Request") {
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Any method with headers/body (Feedback Hub). Returns parsed JSON (or null
 * for an empty body). Throws on timeout or a non-2xx status; the error has
 * `.status` so callers can react (e.g. 401 → register again).
 */
export async function requestJson(url, { method = "GET", headers = {}, body } = {}, ms = DEFAULT_TIMEOUT_MS) {
    const res = await withTimeout(
        fetch(url, {
            method,
            headers: body ? { "Content-Type": "application/json", ...headers } : headers,
            body: body ? JSON.stringify(body) : undefined,
        }),
        ms,
        "Network request"
    );
    if (!res.ok) {
        const err = new Error(`Request failed (${res.status}): ${method} ${url}`);
        err.status = res.status;
        throw err;
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
}

/** GET a URL and return parsed JSON. Throws on timeout or non-200 status. */
export async function fetchJson(url, ms = DEFAULT_TIMEOUT_MS) {
    const res = await withTimeout(fetch(url), ms, "Network request");
    if (!res.ok) throw new Error(`Request failed (${res.status}): ${url}`);
    return res.json();
}
