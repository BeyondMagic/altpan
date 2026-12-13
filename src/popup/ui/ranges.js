/**
 * Paint the filled part of a range track (consumed by the `--p` CSS variable).
 * @param {HTMLInputElement} input
 */
export function paintRange(input) {
	const pct =
		((Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min))) * 100
	input.style.setProperty("--p", `calc(12px + (100% - 24px) * ${pct / 100})`)
}
