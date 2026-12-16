import rss from '@astrojs/rss'
import { site } from '../site'
import { absolute } from '../lib/paths'
import { getPosts, summarize } from '../lib/posts'
import { articleLicense } from '../lib/licenses'

function xmlText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export async function GET() {
  // 本地写作时也只给已到发布日期的非草稿生成订阅条目与许可。
  const posts = await getPosts({ publishedOnly: true })
  const author = xmlText(site.name)
  return rss({
    title: site.name,
    description: site.description,
    site: absolute(),
    xmlns: { dc: 'http://purl.org/dc/elements/1.1/' },
    customData: `<language>${xmlText(site.lang)}</language><copyright>© ${author} · 原创文章默认采用 ${articleLicense().label}，以各篇标注为准。</copyright>`,
    items: posts.map((post) => {
      const { title, description, href, date, tags } = summarize(post)
      const license = articleLicense(post.data.license)
      return {
        title,
        description,
        customData: `<dc:creator>${author}</dc:creator><dc:rights>${license.url ?? license.label}</dc:rights>`,
        pubDate: new Date(`${date}T00:00:00+08:00`),
        categories: tags,
        link: new URL(href, site.origin).href,
      }
    }),
  })
}
