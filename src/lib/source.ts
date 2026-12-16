import { globSync } from 'node:fs'

// 正常构建不扫描示例，开发模式保留空目录监听，方便写下第一篇文章。
export const demo = import.meta.env.MODE === 'demo'
export const source = demo ? './examples/posts' : './posts'
export const emptyBuild = import.meta.env.PROD && globSync('**/*.md', { cwd: source }).length === 0
