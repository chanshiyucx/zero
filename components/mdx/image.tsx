import type { ComponentPropsWithoutRef } from 'react'
import { PhotoView } from '@/components/photo-view'
import { getGalleryUrlForImage } from '@/lib/api/photo'

export type ImageProps = {
  originalsrc: string
  showCaption?: boolean
  /** The photo's page in the gallery, for photos hosted there */
  galleryUrl?: string
} & ComponentPropsWithoutRef<'img'>

export function Image(props: ImageProps) {
  const src = props.originalsrc ?? props.src
  const galleryUrl =
    typeof src === 'string' ? getGalleryUrlForImage(src) : undefined

  return <PhotoView {...props} galleryUrl={galleryUrl} />
}
