/**
 * @typedef {{ scrollX: number, scrollY: number, dt: number, time: number }} VelocitySample
 */

/**
 * Keep only recent velocity samples within the sliding time window and count cap.
 * @param {VelocitySample[]} samples
 * @param {number} now
 * @param {number} [windowMs]
 * @param {number} [maxCount]
 * @returns {VelocitySample[]}
 */
export function pruneSamples(samples, now, windowMs = 90, maxCount = 8) {
	const kept = samples.filter((s) => now - s.time < windowMs)
	return kept.length > maxCount ? kept.slice(kept.length - maxCount) : kept
}

/**
 * Compute per-frame (60Hz) release velocity from recent drag samples.
 * Returns null when there are no recent samples or velocity is below the launch threshold.
 * @param {VelocitySample[]} samples
 * @param {number} now
 * @param {number} [windowMs]
 * @param {number} [minSpeed]
 * @returns {{ vx: number, vy: number } | null}
 */
export function computeReleaseVelocity(samples, now, windowMs = 80, minSpeed = 1.2) {
	const recent = samples.filter((s) => now - s.time < windowMs)
	if (recent.length === 0) return null

	let totalX = 0
	let totalY = 0
	let totalDt = 0
	for (const s of recent) {
		totalX += s.scrollX
		totalY += s.scrollY
		totalDt += s.dt
	}

	if (totalDt <= 0) return null

	const vx = (totalX / totalDt) * 16.67
	const vy = (totalY / totalDt) * 16.67
	if (Math.hypot(vx, vy) <= minSpeed) return null
	return { vx, vy }
}

/**
 * Clamp initial kinetic velocity vector magnitude to `maxSpeed`.
 * @param {number} vx
 * @param {number} vy
 * @param {number} [maxSpeed]
 */
export function clampVelocity(vx, vy, maxSpeed = 90) {
	const speed = Math.hypot(vx, vy)
	if (speed <= maxSpeed || speed === 0) return { vx, vy }
	const ratio = maxSpeed / speed
	return { vx: vx * ratio, vy: vy * ratio }
}

/**
 * Advance one friction step. Returns null once velocity drops below `stopThreshold`.
 * @param {number} vx
 * @param {number} vy
 * @param {number} friction
 * @param {number} [stopThreshold]
 * @returns {{ vx: number, vy: number } | null}
 */
export function stepVelocity(vx, vy, friction, stopThreshold = 0.25) {
	const nextVx = vx * friction
	const nextVy = vy * friction
	if (Math.hypot(nextVx, nextVy) < stopThreshold) return null
	return { vx: nextVx, vy: nextVy }
}
