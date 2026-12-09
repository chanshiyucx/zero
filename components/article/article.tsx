import { DotRegular } from '@mingcute/react/core-regular/dot'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { DateTime } from '@/components/datetime'
import { Discussion } from '@/components/discussion'
import { MDX } from '@/components/mdx'
import { PageLayout } from '@/components/page'
import { Toc } from '@/components/toc'
import { siteConfig } from '@/lib/constants/config'
import { findContentBySlugParam } from '@/lib/utils/content'

type ArticleProps = {
  params: Promise<{ slug: string }>
  contentClassName?: string
}

const WORDS_PER_MINUTE = 200

const getReadingTime = (content: string): string => {
  const wordCount = content.match(/\S+/g)?.length ?? 0
  return `${Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE))} min read`
}

export async function generateMetadata({
  params,
}: ArticleProps): Promise<Metadata> {
  const { slug } = await params
  const article = findContentBySlugParam(slug)
  if (!article) return {}
  const publisher = `${siteConfig.author.name} ${siteConfig.author.link}`

  return {
    title: article.title,
    description: article.description,
    keywords: article.tags,
    publisher: publisher,
    openGraph: {
      title: article.title,
      description: article.description,
      tags: article.tags,
      authors: publisher,
      type: 'article',
      url: article.url,
      images: [
        {
          url: `/og/${slug}`,
          width: 1200,
          height: 630,
          alt: siteConfig.metadata.title,
        },
      ],
    },
    twitter: {
      title: article.title,
      description: article.description,
      card: 'summary_large_image',
      creator: publisher,
      images: [`/og/${slug}`],
    },
  }
}

export default async function Article({
  params,
  contentClassName,
}: ArticleProps) {
  const article = findContentBySlugParam((await params).slug)

  if (!article) {
    return notFound()
  }

  return (
    <PageLayout sharedTitle={article.slug}>
      <article className="space-y-12">
        <header>
          <h1
            className="w-fit text-3xl font-extrabold"
            data-title-transition={article.slug}
          >
            {article.title}
          </h1>
          <div
            data-slide
            className="text-subtle mt-1 flex items-center text-sm"
          >
            <DateTime dateString={article.date} />
            <DotRegular size={24} />
            <span>{getReadingTime(article.content)}</span>
          </div>
        </header>
        <div className="flex flex-row-reverse">
          {article.toc.length > 0 && <Toc toc={article.toc} slideStart={2} />}
          <MDX
            className={contentClassName}
            slideStart={1}
            contentCode={article.contentCode}
            after={<Discussion label={article.type} title={article.title} />}
          />
        </div>
      </article>
    </PageLayout>
  )
}
