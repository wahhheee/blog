import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// 随部署保留本地字体与图标的原始授权说明，并跟随锁文件更新。
export function GET() {
  const assets = [
    ['Geist', '@fontsource-variable/geist', 'LICENSE'],
    ['Newsreader', '@fontsource-variable/newsreader', 'LICENSE'],
    ['Lucide', '@lucide/astro', 'LICENSE'],
    ['Simple Icons', 'simple-icons', 'LICENSE.md'],
  ] as const
  const notices = assets.map(([name, packageName, fileName]) => {
    const file = resolve('node_modules', packageName, fileName)
    return [name, readFileSync(file, 'utf8')].join('\n\n')
  })
  return new Response(notices.join('\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
