import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { postId } from './lib/content'
import { defaultLicense, licenseIds } from './lib/licenses'
import { emptyBuild, source } from './lib/source'

const date = z.preprocess(
  (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value),
  z.iso.date(),
)

const posts = defineCollection({
  loader: emptyBuild
    ? () => Promise.resolve([])
    : glob({
        base: source,
        pattern: '**/*.md',
        generateId({ entry }) {
          const id = entry.split('/').pop()?.replace(/\.md$/, '')
          if (!id || !postId.test(id)) {
            throw new Error(`文章文件名需要使用小写英文、数字和短横线：${entry}`)
          }
          return id
        },
      }),
  schema: z
    .strictObject({
      title: z.string().trim().min(1),
      description: z.string().trim().min(1).optional(),
      date,
      updated: date.optional(),
      tags: z
        .array(z.string().trim().min(1))
        .default([])
        .transform((tags) => [...new Set(tags)]),
      draft: z.boolean().default(false),
      pinned: z.boolean().default(false),
      comments: z.boolean().default(true),
      license: z.enum(licenseIds).default(defaultLicense),
      discussion: z.string().regex(postId).optional(),
    })
    .refine(({ date, updated }) => !updated || updated >= date, {
      error: '更新日期不能早于发布日期',
      path: ['updated'],
    }),
})

export const collections = { posts }
