import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// 随部署保留客户端脚本、字体与图标的原始授权说明，并跟随锁文件更新。
export function GET() {
  const assets = [
    ['Astro', 'astro', 'LICENSE'],
    ['Geist', '@fontsource-variable/geist', 'LICENSE'],
    ['Newsreader', '@fontsource/newsreader', 'LICENSE'],
    ['Lucide', '@lucide/astro', 'LICENSE'],
    [
      'Simple Icons（GitHub 图标使用指南见 https://github.com/logos）',
      'simple-icons',
      'LICENSE.md',
    ],
  ] as const
  const notices = assets.map(([name, packageName, fileName]) => {
    const file = resolve('node_modules', packageName, fileName)
    return [name, readFileSync(file, 'utf8')].join('\n\n')
  })
  return new Response(notices.join('\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
