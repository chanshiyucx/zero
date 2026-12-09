'use client'

/* eslint-disable @next/next/no-img-element -- the gallery serves thumbnails already sized for the wall */
import { CircleArrowOutUpRightRegular } from '@mingcute/react/core-regular/circle-arrow-out-up-right'
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { PhotoLightbox } from '@/components/photo-lightbox'
import type { PhotoWall as PhotoWallData, WallStamp } from '@/lib/api/photo'
import { cn } from '@/lib/utils/style'
import { cardStyle, stampStyle, WALL_SLOTS } from './layout'

type Offset = { x: number; y: number }

type DragSession = {
  index: number
  pointerId: number
  startX: number
  startY: number
  origin: Offset
  moved: boolean
}

/** Pointer travel, in px, before a press becomes a drag instead of a click */
const DRAG_THRESHOLD = 4
/** On phones and touch screens cards only open, so the page keeps scrolling */
const CAN_DRAG_QUERY = '(min-width: 40rem) and (pointer: fine)'

const NO_OFFSET: Offset = { x: 0, y: 0 }

/**
 * Photos pinned at a slant on a dotted board, with a few postmarks from the
 * latest trips. On a desktop a photo can be picked up and moved; a click
 * enlarges it in the middle of the screen.
 */
export function PhotoWall({
  photos,
  stamps,
}: Pick<PhotoWallData, 'photos' | 'stamps'>) {
  const wallPhotos = photos.slice(0, WALL_SLOTS)
  const [offsets, setOffsets] = useState<Record<number, Offset>>({})
  const [stack, setStack] = useState<number[]>([])
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const [open, setOpen] = useState<{
    index: number
    origin: HTMLImageElement | null
  } | null>(null)
  const dragRef = useRef<DragSession | null>(null)
  const suppressClickRef = useRef(false)
  const imageRefs = useRef<(HTMLImageElement | null)[]>([])

  const handlePointerDown = (
    event: PointerEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.button !== 0 || !window.matchMedia(CAN_DRAG_QUERY).matches) {
      return
    }

    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      index,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: offsets[index] ?? NO_OFFSET,
      moved: false,
    }
    setStack((current) => [...current.filter((i) => i !== index), index])
  }

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const session = dragRef.current
    if (!session || session.pointerId !== event.pointerId) return

    const dx = event.clientX - session.startX
    const dy = event.clientY - session.startY
    if (!session.moved) {
      if (Math.abs(dx) + Math.abs(dy) < DRAG_THRESHOLD) return
      session.moved = true
      setDraggingIndex(session.index)
    }

    // Follows the pointer outside React so a drag never re-renders the wall
    event.currentTarget.style.translate = `${session.origin.x + dx}px ${
      session.origin.y + dy
    }px`
  }

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const session = dragRef.current
    if (!session || session.pointerId !== event.pointerId) return

    dragRef.current = null
    suppressClickRef.current = session.moved
    if (!session.moved) return

    setOffsets((current) => ({
      ...current,
      [session.index]: {
        x: session.origin.x + event.clientX - session.startX,
        y: session.origin.y + event.clientY - session.startY,
      },
    }))
    setDraggingIndex(null)
  }

  const handleClick = (index: number) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    setOpen({ index, origin: imageRefs.current[index] ?? null })
  }

  const hasMoved = Object.keys(offsets).length > 0
  const openPhoto = open ? wallPhotos[open.index] : null

  return (
    <div className="photo-wall border-overlay relative h-[430px] overflow-hidden rounded-md border sm:h-[470px]">
      {stamps.map((stamp, index) => {
        const placement = stampStyle(index)
        if (!placement) return null

        return (
          <Postmark
            key={`${stamp.city}-${stamp.date}`}
            stamp={stamp}
            style={placement.style}
            className={cn(
              'photo-wall-stamp absolute opacity-75',
              !placement.narrow && 'max-sm:hidden',
            )}
          />
        )
      })}

      {wallPhotos.map((photo, index) => {
        const offset = offsets[index]
        const raised = stack.indexOf(index)

        return (
          <button
            key={photo.originalSrc}
            type="button"
            aria-label={`Open photo: ${photo.caption}`}
            data-dragging={draggingIndex === index ? '' : undefined}
            className="photo-wall-card focus-visible:outline-iris absolute rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 sm:pointer-fine:cursor-grab sm:pointer-fine:touch-none sm:pointer-fine:active:cursor-grabbing"
            style={{
              ...cardStyle(index, photo.orientation),
              translate: offset ? `${offset.x}px ${offset.y}px` : undefined,
              zIndex: raised === -1 ? index + 1 : WALL_SLOTS + raised + 1,
            }}
            onPointerDown={(event) => handlePointerDown(event, index)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onClick={() => handleClick(index)}
          >
            <span className="bg-surface border-overlay block rounded-[3px] border">
              <img
                ref={(element) => {
                  imageRefs.current[index] = element
                }}
                src={photo.thumbnailSrc}
                alt=""
                draggable={false}
                loading="lazy"
                decoding="async"
                className={cn(
                  'bg-overlay block w-full rounded-[2px] object-cover select-none',
                  photo.orientation === 'landscape'
                    ? 'aspect-3/2'
                    : 'aspect-2/3',
                )}
              />
            </span>
          </button>
        )
      })}
      {hasMoved && openPhoto === null && (
        <button
          type="button"
          className="text-subtle hover:text-text absolute bottom-1 left-1/2 z-40 -translate-x-1/2 px-2 py-2 text-sm underline decoration-dotted underline-offset-3 transition-colors"
          onClick={() => setOffsets({})}
        >
          Tidy up
        </button>
      )}

      {openPhoto && open && (
        <PhotoLightbox
          key={openPhoto.originalSrc}
          src={openPhoto.thumbnailSrc}
          originalSrc={openPhoto.originalSrc}
          label={openPhoto.caption}
          ratio={openPhoto.width / openPhoto.height}
          origin={open.origin}
          onClose={() => setOpen(null)}
          decoration={
            <>
              {/* Stamped on the photo's corner, inside the frame, like a postcard */}
              <Postmark
                stamp={openPhoto.stamp}
                className="bg-surface/70 absolute bottom-4 left-4 -rotate-10 [--size:64px] sm:bottom-5 sm:left-5 sm:[--size:80px]"
              />
              {/* Sits over the frame's top right corner, a little in from it */}
              <a
                className="photo-gallery-link absolute -top-3 -right-3"
                href={openPhoto.galleryUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="View in gallery"
                title="View in gallery"
              >
                <CircleArrowOutUpRightRegular size={18} />
              </a>
            </>
          }
        />
      )}
    </div>
  )
}

/** Names this long or shorter fit a stamp at its slot's size */
const SHORT_NAME = 6
/** How far a long name may enlarge its stamp */
const MAX_GROW = 1.2

/** Sizes a postmark and its lettering to the length of the place name */
const fitStamp = (city: string) => {
  const length = city.length
  const isLong = length > SHORT_NAME
  // A long name gets a slightly bigger stamp, a twelfth for each letter past
  // six, and tighter letter spacing, so its letters stay readable
  const grow = Math.min(MAX_GROW, 1 + Math.max(0, length - SHORT_NAME) / 12)
  const tracking = isLong ? 0.06 : 0.12
  // The name keeps to about 64% of the stamp's width, inside where the dashed
  // ring crosses the line above the middle; a monospace letter is 0.6em wide
  const cityScale = Math.min(0.135, 0.64 / (0.6 + tracking) / length)
  // The date stays a step below the name
  const dateScale = Math.min(0.11, cityScale * 0.85)
  return { grow, tracking, cityScale, dateScale }
}

function Postmark({
  stamp,
  style,
  className,
}: {
  stamp: WallStamp
  style?: CSSProperties
  className?: string
}) {
  const { grow, tracking, cityScale, dateScale } = fitStamp(stamp.city)

  return (
    <div
      aria-hidden="true"
      style={
        {
          ...style,
          '--grow': grow,
          '--stamp': `calc(var(--size) * ${grow.toFixed(3)})`,
        } as CSSProperties
      }
      className={cn(
        'text-love dark:text-rose pointer-events-none size-(--stamp) rounded-full border-[1.5px] border-current p-1',
        className,
      )}
    >
      <div className="flex size-full flex-col items-center justify-center rounded-full border border-dashed border-current font-mono leading-tight">
        <span
          className="font-medium"
          style={{
            fontSize: `calc(var(--stamp) * ${cityScale.toFixed(3)})`,
            letterSpacing: `${tracking}em`,
          }}
        >
          {stamp.city}
        </span>
        <span
          className="tracking-[0.08em]"
          style={{ fontSize: `calc(var(--stamp) * ${dateScale.toFixed(3)})` }}
        >
          {stamp.date}
        </span>
      </div>
    </div>
  )
}
