/** Mirrors the browser theme (e.g. Adaptive Tab Bar Color) into CSS variables. */
(() => {
  const root = document.documentElement
  const pick = (c, ...keys) => {
    for (const k of keys) if (c && c[k]) return c[k]
    return null
  }
  const lum = (css) => {
    const s = document.createElement("span")
    s.style.color = css
    document.body ? document.body.append(s) : root.append(s)
    const m = getComputedStyle(s).color.match(/[\d.]+/g)
    s.remove()
    if (!m) return null
    const [r, g, b] = m.slice(0, 3).map((v) => {
      v /= 255
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const toCss = (v) => (Array.isArray(v) ? `rgb(${v.slice(0, 3).join(",")})` : v)

  function apply(theme) {
    const c = theme && theme.colors
    const bg = toCss(pick(c, "toolbar", "frame"))
    let ink = toCss(pick(c, "toolbar_text", "tab_text", "bookmark_text", "popup_text"))
    if (!bg) {
      for (const p of ["--bg", "--ink", "--surface"]) root.style.removeProperty(p)
      root.classList.remove("dark")
      return
    }
    const l = lum(bg)
    const dark = l !== null && l < 0.4
    const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    if (!ink || lum(ink) === null || ratio(l, lum(ink)) < 4.5) ink = dark ? "#fdfdfd" : "#141414"
    root.style.setProperty("--bg", bg)
    root.style.setProperty("--ink", ink)
    root.style.setProperty(
      "--surface",
      `color-mix(in srgb, var(--bg) 90%, ${dark ? "var(--ink)" : "#fff"} 10%)`
    )
    root.classList.toggle("dark", dark)
  }

  if (typeof browser !== "undefined" && browser.theme) {
    // first paint is instant; later theme changes fade
    browser.theme.getCurrent().then(apply, () => {}).finally(() =>
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("fade")))
    )
    browser.theme.onUpdated.addListener(({ theme }) => apply(theme))
  }
})()
