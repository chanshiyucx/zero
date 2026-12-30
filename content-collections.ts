import path from 'path'
import { defineCollection, defineConfig } from '@content-collections/core'
import { compileMDX } from '@content-collections/mdx'
import GithubSlugger from 'github-slugger'
import { z } from 'zod'
import { getOptions, getToc } from './lib/mdx'

const FILENAME_REGEX = /^(?<no>\d+)(?: (?<title>.+)|-.+)\.md$/

const getCollection = <T extends string>({
  name,
  directory,
}: {
  name: T
  directory: string
}) =>
  defineCollection({
    name,
    directory,
    include: '**/*.md',
    schema: z.object({
      type: z.literal(name).default(name),
      title: z.string().optional(),
      date: z.string().transform((value) => {
        const isoValue = value.replace(' ', 'T')
        if (Number.isNaN(Date.parse(isoValue))) {
          throw new Error(`Invalid datetime format: ${value}`)
        }
        return isoValue
      }),
      tags: z.array(z.string()).default([]),
      description: z.string().optional(),
      content: z.string(),
    }),
    transform: async (document, context) => {
      const options = getOptions(name)

      const { fileName } = document._meta
      const match = FILENAME_REGEX.exec(fileName)
      // Older hyphenated filenames store the display title in front matter.
      const title = match?.groups?.title ?? document.title
      if (!match?.groups || !title) {
        throw new Error(
          `Invalid filename format: ${fileName}. Expected format: <number> <title>.md`,
        )
      }
      const { no } = match.groups

      const slugger = new GithubSlugger()
      const documentSlug = slugger.slug(title)
      const url = path.posix.join('/', name, documentSlug)

      const [contentCode, toc] = await Promise.all([
        compileMDX(context, document, options),
        context.cache(document.content, getToc, { key: '__toc' }),
      ])

      return {
        ...document,
        title,
        no,
        slug: documentSlug,
        url,
        toc,
        contentCode,
      }
    },
  })

const content = [
  getCollection({
    name: 'journal',
    directory: 'public/blog/journal',
  }),
  getCollection({
    name: 'musing',
    directory: 'public/blog/musing',
  }),
]

export default defineConfig({
  content,
})
