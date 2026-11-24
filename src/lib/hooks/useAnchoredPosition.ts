import { useCallback, useLayoutEffect, useState, type RefObject } from 'react'
import { viewportSize, zoomedRect } from '@/lib/zoom'

export interface AnchoredStyle {
  top: number
  left: number
  width: number
  /** true when the popover was flipped above the anchor */
  above: boolean
}

/**
 * Computes fixed-position coordinates for a popover anchored to `anchorRef`,
 * flipping above when there isn't room below. Recalculates on scroll/resize
 * while `open`.
 */
export function useAnchoredPosition(
  anchorRef: RefObject<HTMLElement | null>,
  open: boolean,
  estimatedHeight = 240,
): AnchoredStyle | null {
  const [style, setStyle] = useState<AnchoredStyle | null>(null)

  const recompute = useCallback(() => {
    const el = anchorRef.current
    if (!el) return
    const r = zoomedRect(el)
    const spaceBelow = viewportSize().height - r.bottom
    const above = spaceBelow < estimatedHeight && r.top > spaceBelow
    setStyle({
      top: above ? r.top : r.bottom,
      left: r.left,
      width: r.width,
      above,
    })
  }, [anchorRef, estimatedHeight])

  useLayoutEffect(() => {
    if (!open) return
    recompute()
    const onScroll = () => recompute()
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [open, recompute])

  return style
}
