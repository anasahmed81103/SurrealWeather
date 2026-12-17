/* ------------------------------------------------------------------
 * uuid — a random v4 UUID (React Native has no crypto.randomUUID).
 * Math.random is fine here: these ids only need to be unique (install id,
 * request ids for safe retries), not secret.
 * ------------------------------------------------------------------ */

export default function uuid() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
}
