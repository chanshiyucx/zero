'use client'

/* eslint-disable @next/next/no-img-element -- shows the page's own thumbnail and a downloaded original */
import { usePathname } from 'next/navigation'
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { formatFileSize } from '@/lib/utils/helper'
import { cn } from '@/lib/utils/style'
import { useOriginalImage } from './original-image'

type PhotoLightboxProps = {
  /** The thumbnail already on the page, shown until the original arrives */
  src: string
  /** Full-size image to fetch; leave out when the thumbnail is all there is */
  originalSrc?: string
  /** Names the photo for screen readers */
  label: string
  /** Width over height of the photo */
  ratio: number
  /** Caps the enlarged width, in px, so small images are not blown up */
  maxWidth?: number
  /** The element the photo grows out of and shrinks back into */
  origin: HTMLElement | null
  onClose: () => void
  /** Bottom left of the frame */
  caption?: ReactNode
  /** Bottom right of the frame */
  actions?: ReactNode
  /** Laid over the frame, like a postmark */
  decoration?: ReactNode
}

const MORPH_MS = 400
const CLOSE_MS = 300
const EASE = 'cubic-bezier(0.2, 0, 0, 1)'
/** Frame padding and border, plus the bottom row when there is one, in px */
const FRAME_CHROME = { bare: 18, footer: 54 }

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Sums the `rotate` of an element and its near ancestors, as a tilted card has */
const readRotation = (element: HTMLElement) => {
  let total = 0
  let node: HTMLElement | null = element
  for (let depth = 0; node && depth < 4; depth++) {
    total += parseFloat(getComputedStyle(node).rotate) || 0
    node = node.parentElement
  }
  return total
}

/**
 * The transform that lays the frame's photo exactly over `origin`, with the
 * frame's transform origin at the photo's centre
 */
const originTransform = (origin: HTMLElement | null, box: DOMRect) => {
  if (!origin?.isConnected) return 'scale(0.96)'

  const rect = origin.getBoundingClientRect()
  // Untransformed width, since a tilted element's bounding box is wider
  const width = origin.offsetWidth || rect.width
  const dx = rect.left + rect.width / 2 - (box.left + box.width / 2)
  const dy = rect.top + rect.height / 2 - (box.top + box.height / 2)
  return `translate(${dx}px, ${dy}px) rotate(${readRotation(origin)}deg) scale(${width / box.width})`
}

/**
 * A photo enlarged in the middle of the screen, in a paper frame. It grows
 * out of the thumbnail that opened it and shrinks back into it; a click on
 * the backdrop or Escape closes it.
 */
export function PhotoLightbox({
  src,
  originalSrc,
  label,
  ratio,
  maxWidth,
  origin,
  onClose,
  caption,
  actions,
  decoration,
}: PhotoLightboxProps) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const figureRef = useRef<HTMLElement>(null)
  const photoRef = useRef<HTMLSpanElement>(null)
  const closingRef = useRef(false)
  const [originalShown, setOriginalShown] = useState(false)
  const { objectUrl, progress } = useOriginalImage(originalSrc)
  const pathname = usePathname()
  const openedOnRef = useRef(pathname)

  const finish = () => {
    const focusTarget = origin?.closest<HTMLElement>('button, a, [tabindex]')
    focusTarget?.focus({ preventScroll: true })
    onClose()
  }

  /**
   * Stops whatever the frame is doing and measures its photo at rest,
   * centring the frame's transform origin on it
   */
  const settle = () => {
    const figure = figureRef.current
    const photo = photoRef.current
    if (!figure || !photo) return null

    for (const animation of figure.getAnimations()) animation.cancel()
    const box = photo.getBoundingClientRect()
    const frame = figure.getBoundingClientRect()
    figure.style.transformOrigin = `${box.left - frame.left + box.width / 2}px ${
      box.top - frame.top + box.height / 2
    }px`
    return { figure, box }
  }

  const close = () => {
    const backdrop = backdropRef.current
    if (closingRef.current || !backdrop) return
    const settled = settle()
    if (!settled) return
    closingRef.current = true

    const options = {
      duration: CLOSE_MS,
      easing: EASE,
      fill: 'forwards' as const,
    }
    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], options)
    settled.figure.animate(
      [
        { transform: 'none', opacity: 1 },
        { opacity: 1, offset: 0.6 },
        {
          transform: prefersReducedMotion()
            ? 'none'
            : originTransform(origin, settled.box),
          opacity: 0,
        },
      ],
      options,
    )
    // A timer rather than the animation's end, which never comes while the
    // page is in the background
    window.setTimeout(finish, CLOSE_MS)
  }

  // Grows out of the thumbnail before the first paint, so it never flashes
  // at full size first
  useLayoutEffect(() => {
    const backdrop = backdropRef.current
    const settled = settle()
    if (!backdrop || !settled) return

    const fadeIn = backdrop.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: MORPH_MS / 2,
      easing: 'ease-out',
    })
    settled.figure.animate(
      [
        {
          transform: prefersReducedMotion()
            ? 'none'
            : originTransform(origin, settled.box),
          opacity: 0,
        },
        { opacity: 1, offset: 0.25 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: MORPH_MS, easing: EASE },
    )

    return () => {
      fadeIn.cancel()
      for (const animation of settled.figure.getAnimations()) {
        animation.cancel()
      }
    }
  }, [origin])

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') close()
  })

  useEffect(() => {
    backdropRef.current?.focus({ preventScroll: true })
    window.addEventListener('keydown', onKeyDown)

    // The photo shrinks back to where it came from, so the page holds still
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    root.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      root.style.overflow = previousOverflow
    }
  }, [])

  const onRouteChange = useEffectEvent(() => onClose())

  useEffect(() => {
    if (pathname !== openedOnRef.current) onRouteChange()
  }, [pathname])

  const hasFooter = !!caption || !!actions
  const widthLimits = [
    'calc(92vw - 18px)',
    `calc((88dvh - ${hasFooter ? FRAME_CHROME.footer : FRAME_CHROME.bare}px) * ${ratio.toFixed(4)})`,
    maxWidth ? `${Math.round(maxWidth)}px` : null,
  ].filter(Boolean)

  return createPortal(
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      className="bg-base/80 fixed inset-0 z-100 flex cursor-zoom-out items-center justify-center backdrop-blur-xs outline-none"
      onClick={close}
    >
      <figure
        ref={figureRef}
        className={cn(
          'bg-surface border-overlay relative m-0 cursor-default rounded border px-2 pt-2 shadow-2xl will-change-transform',
          !hasFooter && 'pb-2',
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <span
          ref={photoRef}
          className="bg-overlay relative block overflow-hidden rounded-[2px]"
          style={{
            width: `min(${widthLimits.join(', ')})`,
            aspectRatio: ratio,
          }}
        >
          <img
            src={src}
            alt={label}
            draggable={false}
            className="m-0! block size-full max-w-none object-cover"
          />
          {objectUrl && (
            <img
              src={objectUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
              decoding="async"
              onLoad={() => setOriginalShown(true)}
              className={cn(
                'absolute inset-0 m-0! size-full max-w-none object-cover transition-opacity duration-300',
                originalShown ? 'opacity-100' : 'opacity-0',
              )}
            />
          )}
          {progress && (
            <LoadingBar loaded={progress.loaded} total={progress.total} />
          )}
        </span>

        {hasFooter && (
          <figcaption className="flex h-11 items-center justify-between gap-4">
            <span className="min-w-0 truncate">{caption}</span>
            {actions}
          </figcaption>
        )}
        {decoration}
      </figure>
    </div>,
    document.body,
  )
}

function LoadingBar({ loaded, total }: { loaded: number; total: number }) {
  const percent = total > 0 ? Math.min(100, (loaded / total) * 100) : 0

  return (
    <>
      <span
        className="bg-base/80 text-subtle absolute right-2 bottom-2 rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
        aria-live="polite"
      >
        {total > 0
          ? `${formatFileSize(loaded)} / ${formatFileSize(total)}`
          : formatFileSize(loaded)}
      </span>
      <span
        className="bg-love absolute bottom-0 left-0 h-0.5 transition-[width] duration-200"
        style={{ width: `${percent}%` }}
        aria-hidden="true"
      />
    </>
  )
}
