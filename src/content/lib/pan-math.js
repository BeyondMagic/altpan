/**
 * Convert pointer screen delta into inverted scale-aware scroll delta.
 * @param {number} dx
 * @param {number} dy
 * @param {number} scale
 * @param {number} sensitivity
 */
export function panDelta(dx, dy, scale, sensitivity) {
	const safeScale = scale || 1.0
	const safeSensitivity = typeof sensitivity === "number" ? sensitivity : 0.5
	return {
		scrollX: -(dx / safeScale) * safeSensitivity,
		scrollY: -(dy / safeScale) * safeSensitivity,
	}
}

/**
 * Decide whether queued visual-pan deltas are large enough to flush to APZ.
 * @param {number} queuedX
 * @param {number} queuedY
 * @param {number} scale
 * @param {boolean} pendingEnd
 */
export function shouldFlushVisualPan(queuedX, queuedY, scale, pendingEnd) {
	const screenMag = Math.hypot(queuedX * scale, queuedY * scale)
	return screenMag >= 0.12 || (pendingEnd && screenMag > 0.005)
}

/**
 * Ignore sub-pixel DOM scroll deltas to avoid unnecessary layout scroll calls.
 * @param {number} remX
 * @param {number} remY
 */
export function isNegligibleDelta(remX, remY) {
	return Math.abs(remX) <= 0.05 && Math.abs(remY) <= 0.05
}
