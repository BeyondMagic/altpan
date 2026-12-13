/**
 * One host per line, lower-cased, blanks removed.
 * @param {string} text
 */
export function parseBlacklist(text) {
	return text
		.split("\n")
		.map((line) => line.trim().toLowerCase())
		.filter((line) => line.length > 0)
}

/**
 * True when `hostname` equals an entry or is a subdomain of one.
 * @param {string | null | undefined} hostname
 * @param {readonly string[] | null | undefined} list
 */
export function isBlacklisted(hostname, list) {
	if (!Array.isArray(list)) return false
	const host = (hostname || "").toLowerCase().trim()
	if (!host) return false
	return list.some((item) => {
		const clean = (item || "").toLowerCase().trim()
		return clean !== "" && (host === clean || host.endsWith(`.${clean}`))
	})
}
