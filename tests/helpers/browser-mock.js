/** Minimal `browser` mock for unit tests. */
export function installBrowserMock(overrides = {}) {
	/** @type {Record<string, unknown>} */
	const store = {}
	/** @type {{ setIcon: any[], themeUpdate: any[][] }} */
	const calls = { setIcon: [], themeUpdate: [] }
	const mock = {
		storage: {
			local: {
				get: async () => ({ ...store }),
				set: async (/** @type {object} */ v) => Object.assign(store, v),
			},
			onChanged: { addListener() {} },
		},
		runtime: {
			getURL: (/** @type {string} */ p) => `moz-extension://x/${p}`,
			onMessage: { addListener() {} },
		},
		action: {
			setIcon: (/** @type {unknown} */ a) => calls.setIcon.push(a),
			setBadgeText() {},
		},
		theme: {
			update: (/** @type {unknown[]} */ ...a) => calls.themeUpdate.push(a),
			getCurrent: async () => ({}),
		},
		...overrides,
	}
	Object.defineProperty(globalThis, "browser", { value: mock, configurable: true, writable: true })
	return { mock, store, calls }
}

export function removeBrowserMock() {
	Object.defineProperty(globalThis, "browser", {
		value: undefined,
		configurable: true,
		writable: true,
	})
}
