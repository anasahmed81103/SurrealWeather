/* ------------------------------------------------------------------
 * firebase (web / iOS) — does nothing. The real one is firebase.android.js;
 * Metro picks it on Android. Keeps Firebase out of the web bundle.
 * ------------------------------------------------------------------ */

export const available = false;
export const sendEvent = () => {};
export const sendScreen = () => {};
export const sendUserProperty = () => {};
export const setCollection = () => {};
export const sendError = () => {};
