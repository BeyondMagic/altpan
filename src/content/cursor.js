const STYLE_ID = "altpan-cursor-lock-style"

/** Force a grabbing cursor and suppress text selection while dragging. */
export function injectGrabbingCursor() {
	if (document.getElementById(STYLE_ID)) return
	const style = document.createElement("style")
	style.id = STYLE_ID
	style.textContent = `
      html, body, * {
        cursor: grabbing !important;
        user-select: none !important;
        -moz-user-select: none !important;
        -webkit-user-select: none !important;
      }
    `
	;(document.head || document.documentElement).appendChild(style)
}

/** Remove the injected grabbing cursor style if present. */
export function removeGrabbingCursor() {
	document.getElementById(STYLE_ID)?.remove()
}
