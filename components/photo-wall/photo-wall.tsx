'use client'

/* eslint-disable @next/next/no-img-element -- the gallery serves thumbnails already sized for the wall */
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import type {
  PhotoWall as PhotoWallData,
  WallPhoto,
  WallStamp,
} from '@/lib/api/photo'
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
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const dragRef = useRef<DragSession | null>(null)
  const suppressClickRef = useRef(false)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])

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
    setOpenIndex(index)
  }

  const closePhoto = () => {
    if (openIndex === null) return
    cardRefs.current[openIndex]?.focus({ preventScroll: true })
    setOpenIndex(null)
  }

  const hasMoved = Object.keys(offsets).length > 0
  const openPhoto = openIndex === null ? null : wallPhotos[openIndex]

  return (
    <div className="photo-wall border-overlay relative h-[430px] overflow-hidden rounded-xl border sm:h-[470px]">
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
            ref={(element) => {
              cardRefs.current[index] = element
            }}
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

      {openPhoto && (
        <Lightbox
          key={openPhoto.originalSrc}
          photo={openPhoto}
          onClose={closePhoto}
        />
      )}
    </div>
  )
}

function Postmark({
  stamp,
  style,
  className,
}: {
  stamp: WallStamp
  style: CSSProperties
  className?: string
}) {
  // Long names set smaller so they stay inside the ring
  const cityScale = Math.min(0.135, 0.8 / (stamp.city.length * 0.72))

  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn(
        'text-love dark:text-rose pointer-events-none rounded-full border-[1.5px] border-current p-1',
        className,
      )}
    >
      <div className="flex size-full flex-col items-center justify-center rounded-full border border-dashed border-current font-mono leading-tight">
        <span
          className="font-medium tracking-[0.12em]"
          style={{ fontSize: `calc(var(--size) * ${cityScale.toFixed(3)})` }}
        >
          {stamp.city}
        </span>
        <span
          className="tracking-[0.08em]"
          style={{ fontSize: 'calc(var(--size) * 0.11)' }}
        >
          {stamp.date}
        </span>
      </div>
    </div>
  )
}

/**
 * The photo enlarged in the middle of the screen, the thumbnail standing in
 * until the original arrives; a click on the backdrop or Escape closes it
 */
function Lightbox({
  photo,
  onClose,
}: {
  photo: WallPhoto
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const [originalReady, setOriginalReady] = useState(false)
  const ratio = photo.width / photo.height

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose()
  })

  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true })
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption}
      tabIndex={-1}
      className="bg-base/80 animate-route-fade-in fixed inset-0 z-100 flex cursor-zoom-out items-center justify-center backdrop-blur-xs outline-none"
      onClick={onClose}
    >
      <figure
        className="bg-surface border-overlay relative m-0 cursor-default rounded border px-2 pt-2 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <span
          className="relative block"
          style={{
            // Fits the original's shape inside the screen, frame and caption included
            width: `min(calc(92vw - 18px), calc((88dvh - 52px) * ${ratio.toFixed(4)}))`,
            aspectRatio: `${photo.width} / ${photo.height}`,
          }}
        >
          <img
            src={photo.thumbnailSrc}
            alt={photo.title}
            className="bg-overlay block size-full rounded-[2px] object-cover"
          />
          <img
            src={photo.originalSrc}
            alt=""
            aria-hidden="true"
            decoding="async"
            onLoad={() => setOriginalReady(true)}
            className={cn(
              'absolute inset-0 size-full rounded-[2px] object-cover transition-opacity duration-300',
              originalReady ? 'opacity-100' : 'opacity-0',
            )}
          />
        </span>
        <figcaption className="flex h-11 items-center justify-end">
          <span className="sr-only">{photo.caption}</span>
          <a
            className="link text-sm"
            href={photo.galleryUrl}
            target="_blank"
            rel="noreferrer"
          >
            View in gallery
          </a>
        </figcaption>
        {/* Stamped across the corner, half on the photo, like a postcard */}
        <Postmark
          stamp={photo.stamp}
          style={{ '--size': '80px' } as CSSProperties}
          className="bg-surface/70 absolute bottom-2 left-5 size-(--size) -rotate-10"
        />
      </figure>
    </div>,
    document.body,
  )
}
