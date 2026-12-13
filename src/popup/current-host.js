import { getBrowser } from "../shared/browser.js"

/** Hostname (without `www.`) of the active http(s) tab, or "" on internal pages. */
export async function currentHostname() {
	try {
		const tabs = await getBrowser()?.tabs.query({ active: true, currentWindow: true })
		const href = tabs?.[0]?.url
		if (!href) return ""
		const url = new URL(href)
		return url.protocol === "http:" || url.protocol === "https:"
			? url.hostname.replace(/^www\./, "")
			: ""
	} catch {
		return ""
	}
}
