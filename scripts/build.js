#!/usr/bin/env bun
import { cpSync, existsSync, mkdirSync, rmSync, watch } from "node:fs"
import { resolve } from "node:path"

const ROOT = resolve(import.meta.dir, "..")
const DIST = resolve(ROOT, "dist")

/**
 * Resolve the content script entry (supports the legacy root file during migration).
 */
function contentEntry() {
	const modular = resolve(ROOT, "src/content/index.js")
	return existsSync(modular) ? modular : resolve(ROOT, "content.js")
}

/**
 * Run a single Bun.build bundle step and throw on build errors.
 * @param {import("bun").BuildConfig} config
 */
async function bundle(config) {
	const result = await Bun.build({
		target: "browser",
		minify: false,
		sourcemap: "linked",
		...config,
	})
	if (!result.success) {
		const logs = result.logs.map((l) => l.message).join("\n")
		throw new Error(`Build failed for ${config.entrypoints.join(", ")}:\n${logs}`)
	}
}

/** Build the loadable Firefox extension into `dist/`. */
export async function build() {
	rmSync(DIST, { recursive: true, force: true })
	mkdirSync(resolve(DIST, "popup"), { recursive: true })

	await Promise.all([
		bundle({
			entrypoints: [resolve(ROOT, "src/background/index.js")],
			outdir: DIST,
			naming: "background.js",
			format: "esm",
		}),
		bundle({
			entrypoints: [contentEntry()],
			outdir: DIST,
			naming: "content.js",
			format: "iife",
		}),
		bundle({
			entrypoints: [resolve(ROOT, "src/popup/main.js")],
			outdir: resolve(DIST, "popup"),
			naming: "popup.js",
			format: "esm",
		}),
	])

	cpSync(resolve(ROOT, "manifest.json"), resolve(DIST, "manifest.json"))
	cpSync(resolve(ROOT, "src/popup/index.html"), resolve(DIST, "popup/index.html"))
	cpSync(resolve(ROOT, "src/popup/popup.css"), resolve(DIST, "popup/popup.css"))
	cpSync(resolve(ROOT, "src/popup/fonts"), resolve(DIST, "popup/fonts"), { recursive: true })
	cpSync(resolve(ROOT, "icons"), resolve(DIST, "icons"), { recursive: true })
	cpSync(resolve(ROOT, "experiment"), resolve(DIST, "experiment"), { recursive: true })
}

if (import.meta.main) {
	const watching = process.argv.includes("--watch")
	const run = async () => {
		const start = performance.now()
		try {
			await build()
			console.log(`[build] dist/ ready in ${Math.round(performance.now() - start)}ms`)
		} catch (err) {
			console.error("[build] error:", err)
			if (!watching) process.exit(1)
		}
	}

	await run()

	if (watching) {
		/** @type {ReturnType<typeof setTimeout> | null} */
		let timer = null
		const trigger = () => {
			if (timer) clearTimeout(timer)
			timer = setTimeout(run, 80)
		}
		for (const target of ["src", "manifest.json", "icons", "experiment"]) {
			const full = resolve(ROOT, target)
			if (existsSync(full)) watch(full, { recursive: true }, trigger)
		}
		console.log("[build] watching for changes...")
	}
}
