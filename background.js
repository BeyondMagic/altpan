/**
 * AltPan Background Script (Manifest V3)
 * Routes visual-viewport pan and pinch-zoom requests through the built-in
 * WebExtension Experiment API (browser.altpan), manages defaults, and updates the badge.
 */

const DEFAULT_SETTINGS = {
  enabled: true,
  modifierKey: "None", // "None", "Alt", "Shift", "Ctrl", "Meta"
  pinchZoomModifier: "Off", // "Off", "Alt", "Shift", "Ctrl", "Meta"
  sensitivity: 0.5,
  momentumEnabled: true,
  friction: 0.92,
  forceVisualPan: false,
  debugMode: false,
  blacklist: [
    "figma.com",
    "miro.com",
    "maps.google.com"
  ]
};

function hasExperimentAPI() {
  return !!(
    typeof browser !== "undefined" &&
    browser.altpan &&
    typeof browser.altpan.panVisual === "function"
  );
}

async function getStorage() {
  return browser.storage.sync || browser.storage.local;
}

async function initializeSettings() {
  try {
    const storage = await getStorage();
    const stored = await storage.get(null);
    const toSet = {};

    for (const [key, val] of Object.entries(DEFAULT_SETTINGS)) {
      if (stored[key] === undefined) {
        toSet[key] = val;
      }
    }

    if (Object.keys(toSet).length > 0) {
      await storage.set(toSet);
    }

    const currentEnabled = stored.enabled !== undefined ? stored.enabled : DEFAULT_SETTINGS.enabled;
    updateBadge(currentEnabled);
  } catch (err) {
    console.error("[AltPan] Failed to initialize settings:", err);
  }
}

let iconEnabled = true
let iconOnDarkToolbar = false

function updateBadge(enabled) {
  if (enabled !== undefined) iconEnabled = enabled
  const state = iconEnabled ? "open" : "closed"
  const tone = iconOnDarkToolbar ? "light" : "dark" // glyph colour contrasts the toolbar
  const path = {}
  for (const size of [16, 32, 48, 96]) path[size] = browser.runtime.getURL(`icons/icon-${state}-${tone}-${size}.png`)
  browser.action.setIcon({ path })
  browser.action.setBadgeText({ text: "" })
}

function isDarkColor(v) {
  const rgb = toRgb(v)
  if (!rgb) return false
  const [r, g, bl] = rgb.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl < 0.4
}

function syncIconTone(theme) {
  const c = theme && theme.colors
  const bg = c && (c.toolbar || c.frame)
  const dark = bg ? isDarkColor(bg) : false
  if (dark !== iconOnDarkToolbar) {
    iconOnDarkToolbar = dark
    updateBadge()
  }
}

// Re-apply the icon every time the background script wakes up.
getStorage()
  .then((storage) => storage.get("enabled"))
  .then((s) => updateBadge(s.enabled !== false))
  .catch(() => {});

browser.runtime.onInstalled.addListener(() => {
  initializeSettings();
});

browser.runtime.onStartup.addListener(() => {
  initializeSettings();
});

browser.storage.onChanged.addListener((changes) => {
  if (changes.enabled) {
    updateBadge(changes.enabled.newValue);
  }
});

browser.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || !msg.type) return;

  if (msg.type === "altpan:check_status") {
    if (!hasExperimentAPI()) {
      return Promise.resolve({ available: false });
    }
    return browser.altpan.getCapabilities()
      .then((res) => ({ available: !!(res && res.available) }))
      .catch((err) => ({ available: false, error: String(err) }));
  }

  if (!sender.tab || sender.tab.id == null) {
    return;
  }
  const tabId = sender.tab.id;

  if (msg.type === "altpan:visual_pan") {
    if (!hasExperimentAPI()) {
      return Promise.resolve({ ok: false, reason: "experiment-disabled" });
    }
    const optNum = (val) => (val != null && Number.isFinite(Number(val)) ? Number(val) : undefined);
    return browser.altpan.panVisual({
      tabId,
      deltaX: Number(msg.deltaX) || 0,
      deltaY: Number(msg.deltaY) || 0,
      screenDeltaX: optNum(msg.screenDeltaX),
      screenDeltaY: optNum(msg.screenDeltaY),
      contentDpr: optNum(msg.contentDpr),
      phase: typeof msg.phase === "string" ? msg.phase : undefined,
      screenX: optNum(msg.screenX),
      screenY: optNum(msg.screenY),
      forceVisual: !!msg.forceVisual,
      debug: !!msg.debug
    }).then((res) => {
      if (!res || !res.ok) {
        console.warn("[AltPan] panVisual returned error:", res);
      }
      return res;
    });
  }

  if (msg.type === "altpan:visual_zoom") {
    if (!hasExperimentAPI()) {
      return Promise.resolve({ ok: false, reason: "experiment-disabled" });
    }
    return browser.altpan.zoomVisual({
      tabId,
      factor: Number(msg.factor) || 1.0,
      deltaY: Number(msg.deltaY) || 0,
      deltaMode: Number(msg.deltaMode) || 0,
      clientX: Number(msg.clientX) || 0,
      clientY: Number(msg.clientY) || 0,
      debug: !!msg.debug
    }).then((res) => {
      if (!res || !res.ok) {
        console.warn("[AltPan] zoomVisual returned error:", res);
      }
      return res;
    });
  }
});

// --- Popup frame sync ---------------------------------------------------
// Firefox paints the popup's outer frame from the theme's `popup` and
// `popup_border` colours, which adaptive-theme add-ons don't update. On every
// theme change we re-apply the active theme with those two keys matched to the
// toolbar, so the frame follows along.
function toRgb(v) {
  if (Array.isArray(v)) return v.slice(0, 3)
  const s = document.createElement("span")
  s.style.color = v
  document.documentElement.append(s)
  const m = getComputedStyle(s).color.match(/[\d.]+/g)
  s.remove()
  return m ? m.slice(0, 3).map(Number) : null
}

const SECOND_PASS_DELAY_MS = 100 // lower = quicker frame repaint
let secondPassTimer = null

function frameColors(theme) {
  const c = theme && theme.colors
  const bg = c && (c.toolbar || c.frame)
  const fg = c && (c.toolbar_text || c.tab_text)
  if (!bg || !fg) return null
  const rgb = toRgb(bg)
  const ink = toRgb(fg)
  if (!rgb || !ink) return null
  return {
    popup: `rgb(${rgb.join(",")})`,
    popup_text: `rgb(${ink.join(",")})`,
    borderA: `rgba(${ink.join(",")},0.2)`,
    borderB: `rgba(${ink.join(",")},0.21)`,
  }
}

function applyFrame(theme, windowId, f, border) {
  const next = {
    ...theme,
    colors: { ...theme.colors, popup: f.popup, popup_text: f.popup_text, popup_border: border },
  }
  return windowId !== undefined ? browser.theme.update(windowId, next) : browser.theme.update(next)
}

function syncPopupFrame({ theme, windowId }) {
  try {
    const f = frameColors(theme)
    if (!f) return
    const c = theme.colors
    if (c.popup === f.popup && (c.popup_border === f.borderA || c.popup_border === f.borderB)) return // loop guard
    applyFrame(theme, windowId, f, f.borderA)
    // Firefox repaints an open popup's frame only on a later theme apply, so
    // re-apply the *latest* theme (never a stale one) shortly afterwards.
    clearTimeout(secondPassTimer)
    secondPassTimer = setTimeout(async () => {
      try {
        const latest = await (windowId !== undefined ? browser.theme.getCurrent(windowId) : browser.theme.getCurrent())
        const lf = frameColors(latest)
        if (lf) await applyFrame(latest, windowId, lf, lf.borderB)
      } catch (e) {
        console.warn("[AltPan] popup frame second pass failed:", e)
      }
    }, SECOND_PASS_DELAY_MS)
  } catch (e) {
    console.warn("[AltPan] popup frame sync failed:", e)
  }
}

if (browser.theme && browser.theme.onUpdated) {
  browser.theme.onUpdated.addListener(syncPopupFrame)
  browser.theme.onUpdated.addListener(({ theme }) => syncIconTone(theme))
  browser.theme.getCurrent().then((theme) => { syncIconTone(theme); syncPopupFrame({ theme }) })
}
