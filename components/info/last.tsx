import type { IconProps } from '@mingcute/react'
import { FlowerRegular } from '@mingcute/react/core-regular/flower'
import { GhostRegular } from '@mingcute/react/core-regular/ghost'
import { InstagramRegular } from '@mingcute/react/core-regular/instagram'
import type { ComponentType } from 'react'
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

type HeaderProps = {
  title: string
  href: string
  icon: ComponentType<IconProps>
  /** Opens in a new tab, for links that leave the site */
  newTab?: boolean
}

function Header({ title, href, icon: Icon, newTab = false }: HeaderProps) {
  return (
    <div className="flex justify-between">
      <div className="flex items-center gap-1">
        <Icon size={18} />
        <h2 className="font-bold">{title}</h2>
      </div>
      {newTab ? (
        <a
          className="link hover:text-accent text-sm transition-colors"
          href={href}
          target="_blank"
          rel="noreferrer"
        >
          View All
        </a>
      ) : (
        <TransitionLink
          className="link hover:text-accent text-sm transition-colors"
          href={href}
        >
          View All
        </TransitionLink>
      )}
    </div>
  )
}

type ListProps = HeaderProps & {
  list: Content[]
}

function List({ title, href, icon: Icon, list }: ListProps) {
  return (
    <section className="space-y-3">
      <Header title={title} href={href} icon={Icon} />
      <ul className="space-y-2 max-md:space-y-4">
        {list.map((content) => (
          <li key={content.slug} className="flex items-start justify-between">
            <ArticleTitleTransitionLink
              href={content.url}
              slug={content.slug}
              className="link link-hover text-text truncate max-sm:whitespace-normal"
            >
              {content.title}
            </ArticleTitleTransitionLink>
            <DateTime
              dateString={content.date}
              className="text-subtle shrink-0 pt-0.5 text-sm"
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Journal() {
  const lastJournals = sortedJournals.slice(0, 5)

  return (
    <List
      title="Journal"
      href="/journal"
      list={lastJournals}
      icon={FlowerRegular}
    />
  )
}

async function Gallery() {
  const { photos, stamps, galleryUrl } = await getPhotoWall()
  if (photos.length === 0) return null

  return (
    <section className="space-y-3">
      <Header
        title="Gallery"
        href={galleryUrl}
        icon={InstagramRegular}
        newTab
      />
      <PhotoWall photos={photos} stamps={stamps} />
    </section>
  )
}

function Musing() {
  const musing = sortedMusings[0]
  if (!musing) return null

  return (
    <section className="space-y-3">
      <Header title="Musing" href="/musing" icon={GhostRegular} />
      <article className="border-overlay border-b pb-12 last:border-b-0 last:pb-0">
        <header className="mb-3 flex flex-row items-center justify-between">
          <h3 className="min-w-0">
            <TransitionLink
              href={`/musing#${musing.slug}`}
              className="link link-hover text-text truncate max-sm:whitespace-normal"
            >
              {musing.title}
            </TransitionLink>
          </h3>
          <DateTime
            dateString={musing.date}
            className="text-subtle shrink-0 text-sm"
          />
        </header>
        <MDX className="musing" contentCode={musing.contentCode} />
      </article>
    </section>
  )
}

export function Last() {
  return (
    <div data-slide-auto data-slide-start="3" className="space-y-12">
      <Musing />
      <Journal />
      <Gallery />
    </div>
  )
}
