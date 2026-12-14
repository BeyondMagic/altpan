import { getBrowser } from "../shared/browser.js"
import { contrastRatio, isDark, parseColor, toRgbaString, toRgbString } from "../shared/color.js"

/** How long to wait before the second, repaint-forcing pass. Lower = quicker frame repaint. */
export const SECOND_PASS_DELAY_MS = 100

const MIN_TEXT_CONTRAST = 4.5

/** @type {import("../shared/color.js").Rgb} */
const LIGHT_INK = [253, 253, 253]
/** @type {import("../shared/color.js").Rgb} */
const DARK_INK = [20, 20, 20]

/**
 * Popup frame colours derived from the toolbar colours of a theme.
 * Falls back to high-contrast ink when `toolbar_text` is absent or has the wrong polarity.
 * @param {browser._manifest.ThemeType | undefined} theme
 */
export function frameColors(theme) {
	const c = /** @type {Record<string, unknown> | undefined} */ (theme?.colors)
	const bg = parseColor(c?.toolbar || c?.frame)
	if (!bg) return null
	let fg = parseColor(c?.toolbar_text || c?.tab_text || c?.bookmark_text || c?.popup_text)
	if (!fg || contrastRatio(bg, fg) < MIN_TEXT_CONTRAST) {
		fg = isDark(bg) ? LIGHT_INK : DARK_INK
	}
	return {
		popup: toRgbString(bg),
		popup_text: toRgbString(fg),
		borderA: toRgbaString(fg, 0.2),
		borderB: toRgbaString(fg, 0.21),
	}
}

/**
 * True when the theme already carries our frame colours (loop guard).
 * @param {browser._manifest.ThemeType} theme
 * @param {NonNullable<ReturnType<typeof frameColors>>} f
 */
export function alreadyApplied(theme, f) {
	const c = /** @type {Record<string, unknown>} */ (theme.colors ?? {})
	return c.popup === f.popup && (c.popup_border === f.borderA || c.popup_border === f.borderB)
}

/**
 * @param {browser._manifest.ThemeType} theme
 * @param {number | undefined} windowId
 * @param {NonNullable<ReturnType<typeof frameColors>>} f
 * @param {string} border
 */
function applyFrame(theme, windowId, f, border) {
	const b = getBrowser()
	if (!b) return
	const altpan = /** @type {any} */ (b).altpan
	if (typeof altpan?.syncPopupPanel === "function") {
		altpan
			.syncPopupPanel({ popup: f.popup, popupText: f.popup_text, popupBorder: border })
			.catch(() => {})
	}
	const next = {
		...theme,
		colors: { ...theme.colors, popup: f.popup, popup_text: f.popup_text, popup_border: border },
	}
	return windowId !== undefined ? b.theme.update(windowId, next) : b.theme.update(next)
}

/** @type {ReturnType<typeof setTimeout> | null} */
let secondPassTimer = null

/**
 * Firefox repaints an open popup's frame only on a later theme apply, so apply
 * now and re-apply the *latest* theme shortly afterwards.
 * @param {{ theme?: browser._manifest.ThemeType, windowId?: number }} info
 */
export function syncPopupFrame({ theme, windowId }) {
	try {
		const f = theme && frameColors(theme)
		if (!theme || !f || alreadyApplied(theme, f)) return
		applyFrame(theme, windowId, f, f.borderA)
		if (secondPassTimer) clearTimeout(secondPassTimer)
		secondPassTimer = setTimeout(async () => {
			try {
				const b = getBrowser()
				const latest = await (windowId !== undefined
					? b?.theme.getCurrent(windowId)
					: b?.theme.getCurrent())
				const lf = latest && frameColors(latest)
				if (latest && lf) await applyFrame(latest, windowId, lf, lf.borderB)
			} catch (err) {
				console.warn("[AltPan] popup frame second pass failed:", err)
			}
		}, SECOND_PASS_DELAY_MS)
	} catch (err) {
		console.warn("[AltPan] popup frame sync failed:", err)
	}
}
