import { expect, test } from "bun:test"
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { build } from "../scripts/build.js"

const DIST = resolve(import.meta.dir, "../dist")

test("build produces valid bundles and resolves every manifest path", async () => {
	await build()

	for (const rel of [
		"manifest.json",
		"background.js",
		"content.js",
		"popup/index.html",
		"popup/popup.css",
		"popup/popup.js",
		"experiment/api.js",
		"experiment/schema.json",
	]) {
		expect(existsSync(resolve(DIST, rel))).toBe(true)
	}

	const contentCode = readFileSync(resolve(DIST, "content.js"), "utf8")
	expect(contentCode).not.toMatch(/^\s*(import|export)\s/m)

	const manifest = JSON.parse(readFileSync(resolve(DIST, "manifest.json"), "utf8"))
	/** @type {string[]} */
	const paths = [
		...Object.values(manifest.icons ?? {}),
		...Object.values(manifest.action?.default_icon ?? {}),
		manifest.action?.default_popup,
		...(manifest.background?.scripts ?? []),
		...(manifest.content_scripts ?? []).flatMap((/** @type {any} */ c) => c.js ?? []),
		manifest.experiment_apis?.altpan?.schema,
		manifest.experiment_apis?.altpan?.parent?.script,
	].filter(Boolean)

	for (const p of paths) {
		expect(existsSync(resolve(DIST, p))).toBe(true)
	}
})
