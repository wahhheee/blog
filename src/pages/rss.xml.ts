import rss from '@astrojs/rss'
import { site } from '../site'
import { absolute } from '../lib/paths'
import { getPosts, summarize } from '../lib/posts'

export async function GET() {
  const posts = await getPosts()
  return rss({
    title: site.name,
    description: site.description,
    site: absolute(),
    customData: `<language>${site.lang}</language>`,
    items: posts.map((post) => {
      const { title, description, href, date, tags } = summarize(post)
      return {
        title,
        description,
        pubDate: new Date(`${date}T00:00:00+08:00`),
        categories: tags,
        link: new URL(href, site.origin).href,
      }
    }),
  })
}
