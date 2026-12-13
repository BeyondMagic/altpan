import { getBrowser } from "../shared/browser.js"
import { MSG } from "../shared/messages.js"

/**
 * Show whether the experiment API (APZ viewport) is available.
 * @param {HTMLElement} status
 * @param {HTMLElement} help
 * @param {boolean} ok
 */
export function showExperiment(status, help, ok) {
	status.classList.toggle("off", !ok)
	const text = status.lastElementChild
	if (text) text.textContent = ok ? "Ready" : "Off"
	help.hidden = ok
}

/** Ask the background whether the experiment API is available. */
export async function checkExperiment() {
	try {
		const res = await getBrowser()?.runtime.sendMessage({ type: MSG.CHECK_STATUS })
		return !!res?.available
	} catch {
		return false
	}
}
