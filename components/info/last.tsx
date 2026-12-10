import { DateTime } from '@/components/datetime'
import { ArticleTitleTransitionLink } from '@/components/list/article-title-transition-link'
import { MDX } from '@/components/mdx'
import { PhotoWall } from '@/components/photo-wall'
import { TransitionLink } from '@/components/transition-link'
import { getPhotoWall } from '@/lib/api/photo'
import {
  sortedJournals,
  sortedMusings,
  type Content,
} from '@/lib/utils/content'

/** Date in a column just wide enough for "MMM DD", the title beside it */
const rowClassName =
  'grid grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-x-4 max-sm:gap-x-3'

const titleClassName =
  'link link-hover text-text truncate max-sm:whitespace-normal'

function RowDate({ date }: { date: string }) {
  return (
    <DateTime
      dateString={date}
      dateFormat="MMM DD"
      className="text-subtle text-sm whitespace-nowrap"
    />
  )
}

function MusingRow() {
  const musing = sortedMusings[0]
  if (!musing) return null

  return (
    <li className={rowClassName}>
      <RowDate date={musing.date} />
      {/* The newest musing heads /musing, so the page opens at its top like
          the link in the introduction. The link stays a grid item of its
          own: inside a wrapper, its clipped inline-block would move the
          row's baseline to its bottom edge */}
      <TransitionLink href="/musing" className={titleClassName}>
        {musing.title}
      </TransitionLink>
      <MDX
        className="musing col-start-2 mt-2"
        contentCode={musing.contentCode}
      />
    </li>
  )
}

function JournalRow({ journal }: { journal: Content }) {
  return (
    <li className={rowClassName}>
      <RowDate date={journal.date} />
      <ArticleTitleTransitionLink
        href={journal.url}
        slug={journal.slug}
        className={titleClassName}
      >
        {journal.title}
      </ArticleTitleTransitionLink>
    </li>
  )
}

/** The newest musing, then the latest journals, as one dated list */
function Latest() {
  const lastJournals = sortedJournals.slice(0, 4)

  return (
    <ul className="space-y-2.5 max-md:space-y-4">
      <MusingRow />
      {lastJournals.map((journal) => (
        <JournalRow key={journal.slug} journal={journal} />
      ))}
    </ul>
  )
}

async function Gallery() {
  const { photos, stamps } = await getPhotoWall()
  if (photos.length === 0) return null

  return <PhotoWall photos={photos} stamps={stamps} />
}

/**
 * No headings: the sentence that ends the introduction leads into each. The
 * gallery sits a step further down than the page's usual gap: its edge meets
 * the list's last line with none of the leading that pads text on both sides
 * of the gap above, so this makes the two gaps look equal.
 */
export function Last() {
  return (
    <div data-slide-auto data-slide-start="3" className="space-y-14">
      <Latest />
      <Gallery />
    </div>
  )
}
