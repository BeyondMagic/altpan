/**
 * AltPan Popup Settings Controller
 */

document.addEventListener("DOMContentLoaded", async () => {
  const elements = {
    enableToggle: document.getElementById("enable-toggle"),
    modifierSelect: document.getElementById("modifier-select"),
    pinchZoomSelect: document.getElementById("pinch-zoom-select"),
    sensitivitySlider: document.getElementById("sensitivity-slider"),
    sensitivityValue: document.getElementById("sensitivity-value"),
    momentumToggle: document.getElementById("momentum-toggle"),
    frictionContainer: document.getElementById("friction-container"),
    frictionSlider: document.getElementById("friction-slider"),
    frictionValue: document.getElementById("friction-value"),
    blacklistInput: document.getElementById("blacklist-input"),
    addCurrentBtn: document.getElementById("add-current-btn"),
    forceVisualToggle: document.getElementById("force-visual-toggle"),
    debugToggle: document.getElementById("debug-toggle"),
    experimentStatus: document.getElementById("experiment-status"),
    experimentHelp: document.getElementById("experiment-help")
  };

  const DEFAULT_SETTINGS = {
    enabled: true,
    modifierKey: "None",
    pinchZoomModifier: "Off",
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

  let currentHostname = "";
  let saveTimeout = null;

  function getStorage() {
    return browser.storage.sync || browser.storage.local;
  }

  function getFrictionLabel(friction) {
    if (friction < 0.89) return "Crisp";
    if (friction > 0.94) return "Floaty";
    return "Normal";
  }

  function setExperiment(ok) {
    elements.experimentStatus.classList.toggle("off", !ok);
    elements.experimentStatus.lastElementChild.textContent = ok ? "Ready" : "Off";
    elements.experimentHelp.hidden = ok;
  }

  async function checkExperimentStatus() {
    try {
      const res = await browser.runtime.sendMessage({ type: "altpan:check_status" });
      setExperiment(!!(res && res.available));
    } catch {
      setExperiment(false);
    }
  }

  function parseBlacklist(text) {
    return text
      .split("\n")
      .map((line) => line.trim().toLowerCase())
      .filter((line) => line.length > 0);
  }

  function isHostExcluded(host, list) {
    if (!host || !list.length) return false;
    const h = host.toLowerCase();
    return list.some((item) => h === item || h.endsWith("." + item));
  }

  async function loadCurrentTabHost() {
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs && tabs[0] && tabs[0].url) {
        const url = new URL(tabs[0].url);
        if (url.protocol === "http:" || url.protocol === "https:") {
          currentHostname = url.hostname.replace(/^www\./, "");
        }
      }
    } catch {
      // Ignore internal pages
    }
  }

  function paintRange(input) {
    const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty("--p", `calc(12px + (100% - 24px) * ${pct / 100})`);
  }

  function setToolbarIcon(enabled) {
    const tone = document.documentElement.classList.contains("dark") ? "light" : "dark";
    const path = {};
    for (const size of [16, 32, 48, 96]) path[size] = browser.runtime.getURL(`icons/icon-${enabled ? "open" : "closed"}-${tone}-${size}.png`);
    try { browser.action.setIcon({ path }); } catch {}
  }

  function syncUi() {
    document.body.classList.toggle("on", elements.enableToggle.checked);
    setToolbarIcon(elements.enableToggle.checked);
    document.getElementById("panels").inert = !elements.enableToggle.checked;
    elements.frictionContainer.classList.toggle("disabled", !elements.momentumToggle.checked);
    paintRange(elements.sensitivitySlider);
    paintRange(elements.frictionSlider);
  }

  async function loadSettings() {
    await loadCurrentTabHost();
    const storage = getStorage();
    const settings = await storage.get(null);

    const merged = { ...DEFAULT_SETTINGS, ...settings };

    elements.enableToggle.checked = merged.enabled;
    elements.modifierSelect.value = merged.modifierKey;
    elements.pinchZoomSelect.value = merged.pinchZoomModifier;
    elements.sensitivitySlider.value = merged.sensitivity;
    elements.sensitivityValue.textContent = Number(merged.sensitivity).toFixed(1) + "×";

    elements.momentumToggle.checked = merged.momentumEnabled;
    elements.frictionSlider.value = merged.friction;
    elements.frictionValue.textContent = getFrictionLabel(Number(merged.friction));

    if (!merged.momentumEnabled) {
      elements.frictionContainer.classList.add("disabled");
    } else {
      elements.frictionContainer.classList.remove("disabled");
    }

    elements.blacklistInput.value = (merged.blacklist || []).join("\n");
    elements.forceVisualToggle.checked = !!merged.forceVisualPan;
    elements.debugToggle.checked = !!merged.debugMode;

    syncUi();

    dropdowns.forEach((refresh) => refresh());
    await checkExperimentStatus();
  }

  async function saveSettings() {
    const list = parseBlacklist(elements.blacklistInput.value);
    const settings = {
      enabled: elements.enableToggle.checked,
      modifierKey: elements.modifierSelect.value,
      pinchZoomModifier: elements.pinchZoomSelect.value,
      sensitivity: parseFloat(elements.sensitivitySlider.value),
      momentumEnabled: elements.momentumToggle.checked,
      friction: parseFloat(elements.frictionSlider.value),
      forceVisualPan: elements.forceVisualToggle.checked,
      debugMode: elements.debugToggle.checked,
      blacklist: list
    };

    const storage = getStorage();
    await storage.set(settings);

    syncUi();
  }

  // --- Tabs ---
  const tabs = Array.from(document.querySelectorAll(".tab"));
  function selectTab(tab) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      selectTab(next);
      next.focus();
    });
  });

  // --- Custom dropdowns (wrap hidden native <select>) ---
  const dropdowns = [];
  function enhanceSelect(select) {
    const wrap = document.createElement("div");
    wrap.className = "dd";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "dd-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    const label = document.createElement("span");
    const chev = document.createElement("span");
    chev.className = "dd-chevron";
    chev.setAttribute("aria-hidden", "true");
    trigger.append(label, chev);
    const list = document.createElement("ul");
    list.className = "dd-list";
    list.setAttribute("role", "listbox");
    list.hidden = true;
    const titleEl = document.querySelector(`label[for="${select.id}"]`);
    if (titleEl) {
      list.setAttribute("aria-label", titleEl.textContent);
      titleEl.addEventListener("click", (e) => { e.preventDefault(); trigger.focus(); });
    }

    const items = Array.from(select.options).map((opt) => {
      const li = document.createElement("li");
      li.className = "dd-option";
      li.setAttribute("role", "option");
      li.dataset.value = opt.value;
      li.textContent = opt.textContent;
      list.appendChild(li);
      return li;
    });

    let activeIdx = 0;
    function setActive(i) {
      activeIdx = (i + items.length) % items.length;
      items.forEach((li, n) => li.classList.toggle("active", n === activeIdx));
    }
    function refresh() {
      const idx = Math.max(0, select.selectedIndex);
      label.textContent = select.options[idx].textContent;
      items.forEach((li, n) => li.setAttribute("aria-selected", String(n === idx)));
    }
    function open() {
      wrap.classList.add("open");
      list.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      setActive(Math.max(0, select.selectedIndex));
    }
    function close() {
      wrap.classList.remove("open");
      list.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
    }
    function choose(i) {
      select.selectedIndex = i;
      refresh();
      close();
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    trigger.addEventListener("click", () => (list.hidden ? open() : close()));
    items.forEach((li, n) => {
      li.addEventListener("mouseenter", () => setActive(n));
      li.addEventListener("click", () => { choose(n); trigger.focus(); });
    });
    trigger.addEventListener("keydown", (e) => {
      const isOpen = !list.hidden;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!isOpen) open();
        else setActive(activeIdx + (e.key === "ArrowDown" ? 1 : -1));
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (isOpen) choose(activeIdx); else open();
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === "Tab") {
        close();
      }
    });
    document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) close(); });

    wrap.append(trigger, list);
    select.after(wrap);
    refresh();
    dropdowns.push(refresh);
  }
  enhanceSelect(elements.modifierSelect);
  enhanceSelect(elements.pinchZoomSelect);

  // --- Event Listeners ---

  elements.enableToggle.addEventListener("change", saveSettings);
  elements.modifierSelect.addEventListener("change", saveSettings);
  elements.pinchZoomSelect.addEventListener("change", saveSettings);

  elements.sensitivitySlider.addEventListener("input", (e) => {
    elements.sensitivityValue.textContent = Number(e.target.value).toFixed(1) + "×";
    saveSettings();
  });

  elements.momentumToggle.addEventListener("change", (e) => {
    if (e.target.checked) {
      elements.frictionContainer.classList.remove("disabled");
    } else {
      elements.frictionContainer.classList.add("disabled");
    }
    saveSettings();
  });

  elements.frictionSlider.addEventListener("input", (e) => {
    elements.frictionValue.textContent = getFrictionLabel(Number(e.target.value));
    saveSettings();
  });

  elements.blacklistInput.addEventListener("input", saveSettings);
  elements.forceVisualToggle.addEventListener("change", saveSettings);
  elements.debugToggle.addEventListener("change", saveSettings);

  elements.addCurrentBtn.addEventListener("click", () => {
    if (!currentHostname) return;
    const currentList = parseBlacklist(elements.blacklistInput.value);
    if (!currentList.includes(currentHostname)) {
      currentList.push(currentHostname);
      elements.blacklistInput.value = currentList.join("\n");
      saveSettings();
    }
  });

  await loadSettings();
});
