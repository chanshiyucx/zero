import { CircleArrowOutUpRightRegular } from '@mingcute/react/core-regular/circle-arrow-out-up-right'

/** Opens the photo's own page in the gallery; sits over the lightbox frame's top right corner */
export function GalleryLink({ href }: { href: string }) {
  return (
    <a
      className="photo-gallery-link absolute -top-3 -right-3"
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="View in gallery"
      title="View in gallery"
    >
      <CircleArrowOutUpRightRegular size={18} />
    </a>
  )
}
