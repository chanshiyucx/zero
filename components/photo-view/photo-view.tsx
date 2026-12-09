'use client'

/* eslint-disable @next/next/no-img-element -- article images come from the image host, sized already */
import { AlbumRegular } from '@mingcute/react/core-regular/album'
import { CameraRegular } from '@mingcute/react/core-regular/camera'
import { useEffect, useRef, useState } from 'react'
import type { ImageProps } from '@/components/mdx/image'
import { GalleryLink, PhotoLightbox } from '@/components/photo-lightbox'
import { Spinner } from '@/components/spinner'
import { cn } from '@/lib/utils/style'

/** How far a photo may grow past its size on the page, with and without an original */
const MAX_SCALE = { original: 10, thumbnail: 1.5 }

type Preview = {
  ratio: number
  maxWidth: number
  origin: HTMLImageElement
}

/** An article image; a click enlarges it in the shared photo lightbox */
export function PhotoView({
  src,
  originalsrc,
  alt,
  width,
  height,
  className,
  showCaption = true,
  galleryUrl,
}: ImageProps) {
  const [isReady, setIsReady] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const imageRef = useRef<HTMLImageElement>(null)

  // Article images are always urls; a Blob src is never passed in
  const thumbnail = typeof src === 'string' ? src : undefined
  const hasOriginal = !!originalsrc && originalsrc !== thumbnail
  const Icon = originalsrc ? CameraRegular : AlbumRegular

  useEffect(() => {
    if (imageRef.current?.complete) {
      requestAnimationFrame(() => setIsReady(true))
    }
  }, [])

  const openPreview = () => {
    const image = imageRef.current
    if (!image || !thumbnail) return

    const ratio =
      image.naturalWidth / image.naturalHeight ||
      Number(width) / Number(height) ||
      1.5
    const scale = hasOriginal ? MAX_SCALE.original : MAX_SCALE.thumbnail
    setPreview({ ratio, maxWidth: image.offsetWidth * scale, origin: image })
  }

  return (
    <figure className="relative">
      <span className="relative block" style={{ aspectRatio: '3 / 2' }}>
        <button
          type="button"
          aria-label={alt ? `Enlarge photo: ${alt}` : 'Enlarge photo'}
          className="focus-visible:outline-iris absolute inset-0 z-10 block cursor-zoom-in rounded-md focus-visible:outline-2 focus-visible:outline-offset-2"
          onClick={openPreview}
        >
          <img
            ref={imageRef}
            src={src}
            alt={alt}
            width={width}
            height={height}
            draggable={false}
            loading="lazy"
            className={cn(
              'absolute inset-0 m-0! h-full w-full max-w-none object-cover transition-opacity duration-300',
              className,
              isReady ? 'opacity-100' : 'opacity-0',
            )}
            onLoad={() => setIsReady(true)}
            onError={() => setIsReady(false)}
          />
        </button>

        <span className="bg-overlay absolute inset-0 flex items-center justify-center rounded-md">
          {!isReady && <Spinner />}
        </span>
      </span>

      {showCaption && alt && (
        <figcaption className="text-center text-sm italic">
          <Icon size="1em" className="mr-1 inline" />
          <span className="align-text-top">{alt}</span>
        </figcaption>
      )}

      {preview && thumbnail && (
        <PhotoLightbox
          src={thumbnail}
          originalSrc={hasOriginal ? originalsrc : undefined}
          label={alt || 'Photo'}
          ratio={preview.ratio}
          maxWidth={preview.maxWidth}
          origin={preview.origin}
          onClose={() => setPreview(null)}
          decoration={galleryUrl && <GalleryLink href={galleryUrl} />}
        />
      )}
    </figure>
  )
}
