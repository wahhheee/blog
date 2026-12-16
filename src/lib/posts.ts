import { getCollection, type CollectionEntry } from 'astro:content'
import { fromHtml } from 'hast-util-from-html'
import { toText } from 'hast-util-to-text'
import { dateInShanghai, isPublished, readingStats } from './content'
import { postPath } from './paths'
import { demo, emptyBuild } from './source'

export type Post = CollectionEntry<'posts'>
const cache = new WeakMap<Post, ReturnType<typeof extract>>()

function extract(post: Post) {
  const html = post.rendered?.html ?? ''
  const text = html ? toText(fromHtml(html, { fragment: true })) : (post.body ?? '')
  const lead = text.split(/\n/).find((line) => line.trim().length > 0) ?? ''
  const description = post.data.description ?? (lead.length > 90 ? `${lead.slice(0, 90)}…` : lead)
  return {
    id: post.id,
    href: postPath(post.id),
    title: post.data.title,
    tags: post.data.tags,
    date: post.data.date,
    description,
    text,
    ...readingStats(text),
  }
}

export function summarize(post: Post) {
  const hit = cache.get(post)
  if (hit) return hit
  const summary = extract(post)
  cache.set(post, summary)
  return summary
}

export async function getPosts({ publishedOnly = false } = {}): Promise<Post[]> {
  if (emptyBuild) return []
  const today = dateInShanghai()
  const preview = !publishedOnly && !demo && import.meta.env.DEV
  const posts = await getCollection('posts', ({ data }) => preview || isPublished(data, today))
  const threads = new Set<string>()
  for (const { id, data } of posts) {
    const thread = data.discussion ?? id
    if (threads.has(thread)) throw new Error(`文章评论标识重复：${thread}`)
    threads.add(thread)
  }
  return posts.sort((a, b) => b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id))
}
