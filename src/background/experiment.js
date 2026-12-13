import { getBrowser } from "../shared/browser.js"

/** @returns {any | null} the experiment API namespace if available */
export function getExperiment() {
	const api = /** @type {any} */ (getBrowser())?.altpan
	return api && typeof api.panVisual === "function" ? api : null
}
