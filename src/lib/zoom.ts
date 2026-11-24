/* The whole app is scaled by `zoom: var(--app-zoom)` on <html> (index.css).
   Under CSS zoom, getBoundingClientRect / innerWidth / innerHeight / mouse
   clientX|Y are in screen pixels, but top/left/width/height set on elements
   are CSS pixels that the zoom then scales again. Any code that measures the
   screen and positions or sizes something from it must go through these. */

/** The effective zoom on <html>, 1 when unset or unsupported. */
export function appZoom(): number {
  const root = document.documentElement as HTMLElement & { currentCSSZoom?: number }
  const z = root.currentCSSZoom ?? parseFloat(getComputedStyle(root).getPropertyValue('zoom'))
  return z > 0 ? z : 1
}

/** getBoundingClientRect() in the app's (zoomed) CSS pixels. */
export function zoomedRect(el: Element) {
  const r = el.getBoundingClientRect()
  const z = appZoom()
  return {
    top: r.top / z,
    bottom: r.bottom / z,
    left: r.left / z,
    right: r.right / z,
    width: r.width / z,
    height: r.height / z,
  }
}

/** window.innerWidth / innerHeight in the app's (zoomed) CSS pixels. */
export function viewportSize() {
  const z = appZoom()
  return { width: window.innerWidth / z, height: window.innerHeight / z }
}
