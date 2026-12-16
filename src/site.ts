export const site = {
  name: 'wahhheee',
  description: '不定期写点东西，什么类型都有可能。',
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

export const about: {
  bio: string
  now: {
    enabled: boolean
    title: string
    text: string
    link?: { label: string; path: string }
  }
} = {
  bio: '计算机方向在读学生，仍在学习中...',
  now: {
    enabled: false,
    title: '在做什么',
    text: '最近在琢磨软件应该记住什么。互动小说里的角色，怎样记得十个回合前的一句约定？隔了几周重新打开一段代码，怎样找回当时做决定的理由？我把这些尝试做成了',
    link: { label: '开源工具', path: 'projects/' },
  },
}

// 仅在构建页面与搜索索引时拼接简介，避免把未展示的近况打包进浏览器脚本。
export function aboutDescription() {
  return `${site.name}，${about.bio}`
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
