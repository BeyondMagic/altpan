/**
 * Minimal CSS colour helpers for theme colours.
 * Supports #rgb/#rrggbb/#rgba/#rrggbbaa, rgb()/rgba(), hsl()/hsla(),
 * [r, g, b] arrays, and standard named colours (with a DOM fallback in browsers).
 */

/** @typedef {[number, number, number]} Rgb */

/** @type {Record<string, Rgb>} */
const NAMED_COLORS = {
	black: [0, 0, 0],
	white: [255, 255, 255],
	gray: [128, 128, 128],
	grey: [128, 128, 128],
	silver: [192, 192, 192],
	red: [255, 0, 0],
	green: [0, 128, 0],
	blue: [0, 0, 255],
	yellow: [255, 255, 0],
	cyan: [0, 255, 255],
	magenta: [255, 0, 255],
	orange: [255, 165, 0],
	purple: [128, 0, 128],
	navy: [0, 0, 128],
	teal: [0, 128, 128],
	maroon: [128, 0, 0],
	olive: [128, 128, 0],
	lime: [0, 255, 0],
	aqua: [0, 255, 255],
	fuchsia: [255, 0, 255],
}

/**
 * Convert HSL (h in degrees, s and l in [0, 1]) to [r, g, b] in [0, 255].
 * @param {number} h
 * @param {number} s
 * @param {number} l
 * @returns {Rgb}
 */
function hslToRgb(h, s, l) {
	const hue = ((h % 360) + 360) % 360
	const c = (1 - Math.abs(2 * l - 1)) * s
	const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
	const m = l - c / 2
	let r = 0
	let g = 0
	let b = 0
	if (hue < 60) [r, g, b] = [c, x, 0]
	else if (hue < 120) [r, g, b] = [x, c, 0]
	else if (hue < 180) [r, g, b] = [0, c, x]
	else if (hue < 240) [r, g, b] = [0, x, c]
	else if (hue < 300) [r, g, b] = [x, 0, c]
	else [r, g, b] = [c, 0, x]
	return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]
}

/**
 * @param {string} raw
 * @returns {number}
 */
function parseHue(raw) {
	const v = Number.parseFloat(raw)
	if (!Number.isFinite(v)) return Number.NaN
	if (raw.endsWith("rad")) return (v * 180) / Math.PI
	if (raw.endsWith("grad")) return v * 0.9
	if (raw.endsWith("turn")) return v * 360
	return v
}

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
	if (!s) return null

	if (Object.hasOwn(NAMED_COLORS, s)) {
		return /** @type {Rgb} */ ([...NAMED_COLORS[s]])
	}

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

	const hsl = s.match(/^hsla?\(([^)]+)\)$/)
	if (hsl) {
		const rawParts = hsl[1].split(/[\s,/]+/).filter(Boolean)
		if (rawParts.length >= 3) {
			const h = parseHue(rawParts[0])
			const sat = Number.parseFloat(rawParts[1]) / 100
			const lig = Number.parseFloat(rawParts[2]) / 100
			if (Number.isFinite(h) && Number.isFinite(sat) && Number.isFinite(lig)) {
				return hslToRgb(h, Math.min(1, Math.max(0, sat)), Math.min(1, Math.max(0, lig)))
			}
		}
	}

	// Browser fallback for any other valid CSS colour (e.g. oklch(), named colours).
	if (typeof document !== "undefined" && typeof getComputedStyle === "function") {
		const el = document.createElement("span")
		el.style.color = ""
		el.style.color = s
		if (el.style.color) {
			document.documentElement?.append(el)
			const m = getComputedStyle(el).color.match(/[\d.]+/g)
			el.remove()
			if (m && m.length >= 3) {
				return /** @type {Rgb} */ (m.slice(0, 3).map(Number))
			}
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
