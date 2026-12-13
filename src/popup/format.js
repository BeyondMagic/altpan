/** @param {number} friction */
export function frictionLabel(friction) {
	if (friction < 0.89) return "Crisp"
	if (friction > 0.94) return "Floaty"
	return "Normal"
}

/** @param {number | string} sensitivity */
export const formatSensitivity = (sensitivity) => `${Number(sensitivity).toFixed(1)}×`
