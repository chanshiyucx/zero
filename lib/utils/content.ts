import {
  allJournals,
  allMusings,
  type Journal,
  type Musing,
} from 'content-collections'

export type Content = Journal | Musing

export type ContentGroup = {
  year: number
  list: Content[]
}

const content: Content[] = [...allJournals, ...allMusings]

const sortByDate = <T extends { date: string }>(items: readonly T[]): T[] =>
  [...items].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  )

export const groupByYear = (items: Content[]): ContentGroup[] => {
  const groups: Record<number, Content[]> = {}

  items.forEach((item) => {
    const year = new Date(item.date).getFullYear()
    groups[year] ??= []
    groups[year].push(item)
  })

  return Object.entries(groups)
    .map(([year, list]) => ({
      year: Number(year),
      list,
    }))
    .sort((a, b) => b.year - a.year)
}

export const sortedJournals: Journal[] = sortByDate(allJournals)

export const sortedMusings: Musing[] = sortByDate(allMusings)

export const sortedContent: Content[] = sortByDate(content)

/** Looks up content by a slug as it arrives in a route param, still encoded */
export const findContentBySlugParam = (slug: string): Content | undefined => {
  const decoded = decodeURIComponent(slug)
  return content.find((c) => c.slug === decoded)
}
