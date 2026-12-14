import { getBrowser } from "../shared/browser.js"
import { contrastRatio, isDark, parseColor, toRgbaString } from "../shared/color.js"

const MIN_TEXT_CONTRAST = 4.5

/**
 * Mirror the browser theme (e.g. Adaptive Tab Bar Color) into CSS variables.
 * @param {browser._manifest.ThemeType | undefined} theme
 * @param {HTMLElement} [root]
 */
export function applyTheme(theme, root = document.documentElement) {
	const c = /** @type {Record<string, unknown> | undefined} */ (theme?.colors)
	const bgRaw = c?.toolbar || c?.frame
	const bgCss = /** @type {string | null} */ (cssOf(bgRaw))
	const bg = parseColor(bgRaw)

	if (!bg || !bgCss) {
		for (const p of ["--bg", "--ink", "--surface"]) root.style.removeProperty(p)
		root.classList.remove("dark")
		return
	}

	const dark = isDark(bg)
	let inkCss = cssOf(c?.toolbar_text || c?.tab_text || c?.bookmark_text || c?.popup_text)
	let ink = parseColor(inkCss)
	if (!inkCss || !ink || contrastRatio(bg, ink) < MIN_TEXT_CONTRAST) {
		inkCss = dark ? "#fdfdfd" : "#141414"
		ink = dark ? [253, 253, 253] : [20, 20, 20]
	}

	root.style.setProperty("--bg", bgCss)
	root.style.setProperty("--ink", inkCss)
	root.style.setProperty(
		"--surface",
		`color-mix(in srgb, var(--bg) 90%, ${dark ? "var(--ink)" : "#fff"} 10%)`,
	)
	root.classList.toggle("dark", dark)

	const altpan = /** @type {any} */ (getBrowser())?.altpan
	if (typeof altpan?.syncPopupPanel === "function") {
		altpan
			.syncPopupPanel({
				popup: bgCss,
				popupText: inkCss,
				popupBorder: toRgbaString(ink, 0.2),
			})
			.catch(() => {})
	}
}

/** @param {unknown} v */
function cssOf(v) {
	if (Array.isArray(v)) return `rgb(${v.slice(0, 3).join(",")})`
	return typeof v === "string" ? v : null
}

/** Apply the current theme, keep following changes, and enable the fade afterwards. */
export function initTheme() {
	const b = getBrowser()
	if (!b?.theme) return
	b.theme.onUpdated.addListener(({ theme }) => applyTheme(theme))
	b.theme
		.getCurrent()
		.then((t) => applyTheme(t))
		.catch(() => {})
		.finally(() => {
			// first paint is instant; later theme changes fade
			requestAnimationFrame(() =>
				requestAnimationFrame(() => document.documentElement.classList.add("fade")),
			)
		})
}
