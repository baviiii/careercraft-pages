/**
 * The Faircopy browser button: faircopy-extension/ in this repo.
 *
 * EXTENSION_STORE_URL is the button's page on the Chrome Web Store. While it's
 * empty nothing on the site mentions the button, because there's nowhere to
 * send anyone. Paste the address here the day the listing goes live (it looks
 * like https://chromewebstore.google.com/detail/<name>/<id>).
 */
export const EXTENSION_STORE_URL = "";

/**
 * The attribute faircopy-extension/marker.js puts on <html> while the button
 * is installed. Reading it works for anyone, whichever store or folder they
 * installed from, because it doesn't depend on the extension's id.
 */
export const EXTENSION_MARKER = "data-faircopy-extension";

/** The boards the button works on, named the way the copy says them. */
export const EXTENSION_BOARDS = "SEEK, LinkedIn or Indeed";
