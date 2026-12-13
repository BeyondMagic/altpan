/**
 * Minimal, DOM-free CSS colour helpers for theme colours.
 * Supports #rgb, #rrggbb, rgb()/rgba() (comma or space syntax) and [r, g, b] arrays.
 */

/** @typedef {[number, number, number]} Rgb */

/**
 * @param {unknown} value
 * @returns {Rgb | null}
 */
export function parseColor(value) {
	if (Array.isArray(value)) {
		const nums = value.slice(0, 3).map(Number)
		return nums.length === 3 && nums.every(Number.isFinite) ? /** @type {Rgb} */ (nums) : null
	}
	if (typeof value !== "string") return null
	const s = value.trim().toLowerCase()

	const hex = s.match(/^#([0-9a-f]{3,8})$/)
	if (hex) {
		let h = hex[1]
		if (h.length === 3 || h.length === 4) {
			h = [...h].map((c) => c + c).join("")
		}
		if (h.length !== 6 && h.length !== 8) return null
		return [
			Number.parseInt(h.slice(0, 2), 16),
			Number.parseInt(h.slice(2, 4), 16),
			Number.parseInt(h.slice(4, 6), 16),
		]
	}

	const fn = s.match(/^rgba?\(([^)]+)\)$/)
	if (fn) {
		const parts = fn[1]
			.split(/[\s,/]+/)
			.filter(Boolean)
			.slice(0, 3)
			.map((p) => (p.endsWith("%") ? (Number.parseFloat(p) / 100) * 255 : Number.parseFloat(p)))
		if (parts.length === 3 && parts.every(Number.isFinite)) {
			return /** @type {Rgb} */ (parts.map((n) => Math.min(255, Math.max(0, Math.round(n)))))
		}
	}
	return null
}

/**
 * WCAG relative luminance in [0, 1].
 * @param {Rgb} rgb
 */
export function luminance([r, g, b]) {
	const [lr, lg, lb] = [r, g, b].map((v) => {
		const c = v / 255
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

/**
 * WCAG contrast ratio between two colours (1..21).
 * @param {Rgb} a
 * @param {Rgb} b
 */
export function contrastRatio(a, b) {
	const la = luminance(a)
	const lb = luminance(b)
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/**
 * @param {Rgb} rgb
 * @param {number} [threshold]
 */
export function isDark(rgb, threshold = 0.4) {
	return luminance(rgb) < threshold
}

/** @param {Rgb} rgb */
export const toRgbString = (rgb) => `rgb(${rgb.join(",")})`

/**
 * @param {Rgb} rgb
 * @param {number} alpha
 */
export const toRgbaString = (rgb, alpha) => `rgba(${rgb.join(",")},${alpha})`
