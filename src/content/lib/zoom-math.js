/**
 * Compute fallback zoom scale factor from wheel deltaY/deltaMode.
 * @param {number} deltaY
 * @param {number} deltaMode
 * @param {number} innerHeight
 */
export function wheelZoomFactor(deltaY, deltaMode, innerHeight) {
	let pixelDeltaY = deltaY
	if (deltaMode === 1) {
		pixelDeltaY *= 32
	} else if (deltaMode === 2) {
		pixelDeltaY *= innerHeight
	}
	return Math.exp(-pixelDeltaY * 0.0008)
}

/**
 * @typedef {{
 *   sentAt: number,
 *   clientX: number,
 *   clientY: number,
 *   deltaY: number,
 *   deltaMode: number,
 * }} SyntheticZoomRecord
 */

/**
 * Match a wheel event against our own recently synthesized APZ zoom wheel event.
 * @param {{ clientX: number, clientY: number, deltaY: number, deltaMode: number }} e
 * @param {SyntheticZoomRecord} last
 * @param {number} now
 */
export function isSyntheticZoomEcho(e, last, now) {
	return (
		now - last.sentAt < 150 &&
		Math.abs(e.clientX - last.clientX) < 1 &&
		Math.abs(e.clientY - last.clientY) < 1 &&
		Math.abs(e.deltaY - last.deltaY) < 0.01 &&
		e.deltaMode === last.deltaMode
	)
}

/**
 * @typedef {{
 *   deltaX: number,
 *   deltaY: number,
 *   screenDeltaX: number,
 *   screenDeltaY: number,
 *   dpr: number,
 *   sentAt: number,
 * }} MomentumSentRecord
 */

/**
 * Match a wheel event against our own synthesized APZ pan/momentum event so we don't cancel momentum.
 * @param {{ type?: string, deltaMode?: number, deltaX?: number, deltaY?: number } | null | undefined} e
 * @param {MomentumSentRecord} last
 * @param {number} now
 */
export function isSynthesizedMomentumEcho(e, last, now) {
	if (e?.type !== "wheel" || e.deltaMode !== 0) return false
	if (now - last.sentAt >= 150) return false
	const dx = e.deltaX ?? 0
	const dy = e.deltaY ?? 0
	const candidates = [
		[last.deltaX, last.deltaY],
		[last.screenDeltaX, last.screenDeltaY],
		[last.screenDeltaX * last.dpr, last.screenDeltaY * last.dpr],
	]
	return candidates.some(([ex, ey]) => Math.abs(dx - ex) < 0.35 && Math.abs(dy - ey) < 0.35)
}
