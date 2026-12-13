/** AltPan popup entry: wires the form, dropdowns, tabs and theme together. */
import { parseBlacklist } from "../shared/blacklist.js"
import { currentHostname } from "./current-host.js"
import { checkExperiment, showExperiment } from "./experiment-status.js"
import { formatSensitivity, frictionLabel } from "./format.js"
import { loadSettings, queryElements, saveSettings, syncUi } from "./settings-form.js"
import { initTheme } from "./theme.js"
import { enhanceSelect } from "./ui/dropdown.js"
import { initTabs } from "./ui/tabs.js"

async function main() {
	initTheme()
	initTabs()

	const el = queryElements()
	const refreshers = [enhanceSelect(el.modifierSelect), enhanceSelect(el.pinchZoomSelect)]
	const save = () => saveSettings(el)

	for (const control of [el.enableToggle, el.modifierSelect, el.pinchZoomSelect]) {
		control.addEventListener("change", save)
	}
	el.forceVisualToggle.addEventListener("change", save)
	el.debugToggle.addEventListener("change", save)
	el.blacklistInput.addEventListener("input", save)

	el.sensitivitySlider.addEventListener("input", () => {
		el.sensitivityValue.textContent = formatSensitivity(el.sensitivitySlider.value)
		save()
	})
	el.momentumToggle.addEventListener("change", () => {
		el.frictionContainer.classList.toggle("disabled", !el.momentumToggle.checked)
		save()
	})
	el.frictionSlider.addEventListener("input", () => {
		el.frictionValue.textContent = frictionLabel(Number(el.frictionSlider.value))
		save()
	})

	const host = await currentHostname()
	el.addCurrentBtn.addEventListener("click", () => {
		if (!host) return
		const list = parseBlacklist(el.blacklistInput.value)
		if (!list.includes(host)) {
			list.push(host)
			el.blacklistInput.value = list.join("\n")
			save()
		}
	})

	await loadSettings(el)
	for (const refresh of refreshers) refresh()
	syncUi(el)
	showExperiment(el.experimentStatus, el.experimentHelp, await checkExperiment())
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", main)
} else {
	main()
}
