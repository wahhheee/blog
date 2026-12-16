export const site = {
  name: 'wahhheee',
  description: '写代码，做些小工具，也写写生活。',
  lang: 'zh-CN',
  origin: 'https://wahhheee.github.io',
  base: '/blog',
  github: 'https://github.com/wahhheee',
  comments: {
    repo: 'wahhheee/blog',
    repoId: 'R_kgDOWVUwlA',
    category: 'Announcements',
    categoryId: 'DIC_kwDOWVUwlM4DNmUD',
  },
}

export interface Project {
  name: string
  description: string
  details: string
  docs?: string
  docsTitle?: string
  url: string
  icon: 'book' | 'layers' | 'code'
  language: string
}

export const projects: readonly Project[] = [
  {
    name: 'AINT',
    description: '在本地和 AI 一起写互动小说。',
    details:
      '从一段开场白开始，用选项或自由输入推进故事。想试试另一条路，可以从任意回合分出新剧情，保留原来的存档和记忆。',
    docs: 'docs/usage.md',
    docsTitle: '使用说明',
    url: `${site.github}/aint`,
    icon: 'book',
    language: 'Go',
  },
  {
    name: 'stash',
    description: 'DeepSeek Harness 的本地记忆插件。',
    details:
      '让同一个工作区里的开发会话共享规则和笔记。分叉的讨论可以各自保留上下文，需要核对细节时，还能沿着引用回到当时的对话。',
    docs: 'README.md',
    docsTitle: '安装指南',
    url: `${site.github}/stash`,
    icon: 'layers',
    language: 'TypeScript',
  },
]

// 仅在构建首页时取前两项，避免浏览器脚本打包完整项目列表。
export function featuredProjects() {
  return projects.slice(0, 2)
}
