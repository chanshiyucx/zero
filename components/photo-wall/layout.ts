import type { CSSProperties } from 'react'
import type { WallPhoto } from '@/lib/api/photo'

type Orientation = WallPhoto['orientation']

/** Where a card sits: its centre on the board, in px, and its tilt in deg */
type Slot = { cx: number; cy: number; rotate: number }

/** Where a postmark sits: its top-left corner and diameter in px */
type StampSlot = { x: number; y: number; size: number; rotate: number }

type Board = {
  /** Board width the slots were laid out on; x positions scale with it */
  width: number
  /** Frame padding, in px, around the photo */
  padding: number
  cardWidth: Record<Orientation, number>
  slots: Slot[]
  stamps: StampSlot[]
}

/** Laid out on the 640px column, from sm up */
const WIDE: Board = {
  width: 640,
  padding: 6,
  cardWidth: { landscape: 168, portrait: 112 },
  // Three loose rows, so a wall of all-landscape shots still fills the board
  slots: [
    { cx: 104, cy: 88, rotate: -5 },
    { cx: 262, cy: 76, rotate: 4 },
    { cx: 414, cy: 98, rotate: -3 },
    { cx: 548, cy: 80, rotate: 5 },
    { cx: 168, cy: 226, rotate: 3 },
    { cx: 330, cy: 244, rotate: -4 },
    { cx: 496, cy: 222, rotate: 2 },
    { cx: 262, cy: 368, rotate: -3 },
    { cx: 432, cy: 380, rotate: 4 },
  ],
  stamps: [
    { x: 548, y: 366, size: 80, rotate: -8 },
    { x: 18, y: 380, size: 64, rotate: 9 },
    { x: 100, y: 390, size: 60, rotate: -12 },
  ],
}

/** Laid out on a 342px phone column */
const NARROW: Board = {
  width: 342,
  padding: 5,
  cardWidth: { landscape: 124, portrait: 84 },
  slots: [
    { cx: 67, cy: 60, rotate: -5 },
    { cx: 170, cy: 70, rotate: 4 },
    { cx: 276, cy: 58, rotate: -3 },
    { cx: 90, cy: 180, rotate: 3 },
    { cx: 200, cy: 192, rotate: -4 },
    { cx: 274, cy: 174, rotate: 5 },
    { cx: 70, cy: 302, rotate: -3 },
    { cx: 176, cy: 314, rotate: 4 },
    { cx: 276, cy: 298, rotate: -2 },
  ],
  stamps: [
    { x: 262, y: 358, size: 62, rotate: -8 },
    { x: 14, y: 362, size: 58, rotate: 10 },
  ],
}

export const WALL_SLOTS = Math.min(WIDE.slots.length, NARROW.slots.length)

const MIN_TOP = 6

const percent = (x: number, board: Board) =>
  `${((x / board.width) * 100).toFixed(2)}%`

const placeCard = (board: Board, slot: Slot, orientation: Orientation) => {
  const width = board.cardWidth[orientation]
  const inner = width - board.padding * 2 - 2
  const imageHeight = orientation === 'landscape' ? inner / 1.5 : inner * 1.5
  const height = imageHeight + board.padding * 2 + 2

  return {
    left: `calc(${percent(slot.cx, board)} - ${width / 2}px)`,
    top: `${Math.max(MIN_TOP, Math.round(slot.cy - height / 2))}px`,
    width: `${width}px`,
    padding: `${board.padding}px`,
    rotate: `${slot.rotate}deg`,
  }
}

/**
 * CSS variables that put a card in its slot on both boards; the stylesheet
 * reads the narrow set by default and the wide set from sm up
 */
export const cardStyle = (
  index: number,
  orientation: Orientation,
): CSSProperties => {
  const narrow = placeCard(NARROW, NARROW.slots[index]!, orientation)
  const wide = placeCard(WIDE, WIDE.slots[index]!, orientation)

  return {
    '--narrow-left': narrow.left,
    '--narrow-top': narrow.top,
    '--narrow-width': narrow.width,
    '--narrow-padding': narrow.padding,
    '--narrow-rotate': narrow.rotate,
    '--wide-left': wide.left,
    '--wide-top': wide.top,
    '--wide-width': wide.width,
    '--wide-padding': wide.padding,
    '--wide-rotate': wide.rotate,
  } as CSSProperties
}

const placeStamp = (board: Board, slot: StampSlot) => ({
  left: percent(slot.x, board),
  top: `${slot.y}px`,
  size: `${slot.size}px`,
  rotate: `${slot.rotate}deg`,
})

/** A postmark the narrow board has no room for is hidden there */
export const stampStyle = (
  index: number,
): { style: CSSProperties; narrow: boolean } | null => {
  const wideSlot = WIDE.stamps[index]
  if (!wideSlot) return null

  const wide = placeStamp(WIDE, wideSlot)
  const narrowSlot = NARROW.stamps[index]
  const narrow = narrowSlot ? placeStamp(NARROW, narrowSlot) : wide

  return {
    narrow: !!narrowSlot,
    style: {
      '--narrow-left': narrow.left,
      '--narrow-top': narrow.top,
      '--narrow-size': narrow.size,
      '--narrow-rotate': narrow.rotate,
      '--wide-left': wide.left,
      '--wide-top': wide.top,
      '--wide-size': wide.size,
      '--wide-rotate': wide.rotate,
    } as CSSProperties,
  }
}
