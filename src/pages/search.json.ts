import { getPosts, summarize } from '../lib/posts'
import { pathTo } from '../lib/paths'
import { aboutDescription, projects } from '../site'
import type { SearchItem } from '../lib/search'

export async function GET() {
  const posts = await getPosts()
  const items: SearchItem[] = [
    ...posts.map((post) => {
      const { title, href, tags, description, date, text } = summarize(post)
      return { title, href, tags, description, label: date, text }
    }),
    ...projects.map(({ name, url, description, details, language }) => ({
      title: name,
      href: url,
      tags: [language, '开源'],
      description,
      label: 'GitHub ↗',
      text: details,
    })),
    ...(
      [
        ['文章归档', 'archive/', '按年份和标签浏览所有文章'],
        ['项目', 'projects/', '开源项目和使用说明'],
        ['留言', 'guestbook/', '在 GitHub Discussions 留言或提问'],
        ['关于我', 'about/', aboutDescription()],
      ] as const
    ).map(([title, path, description]) => ({
      title,
      href: pathTo(path),
      tags: [],
      description,
      label: '页面',
      text: '',
    })),
  ]
  return Response.json(items)
}
