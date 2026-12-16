import { mkdir, writeFile } from 'node:fs/promises'
import { dateInShanghai, postId } from '../src/lib/content.ts'

const [id, ...words] = process.argv.slice(2)

if (!id || !postId.test(id)) {
  console.error('用法：pnpm new my-first-post "文章标题"')
  process.exitCode = 1
} else {
  const folder = new URL('../posts/', import.meta.url)
  const title = words.join(' ').trim() || id
  const article = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `date: "${dateInShanghai()}"`,
    'tags: []',
    'draft: true',
    '---',
    '',
    '',
  ].join('\n')

  await mkdir(folder, { recursive: true })
  try {
    await writeFile(new URL(`${id}.md`, folder), article, { flag: 'wx' })
    console.log(`已创建草稿 posts/${id}.md，发布时将 draft 改为 false。`)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    console.error(`posts/${id}.md 已存在，没有覆盖原文。`)
    process.exitCode = 1
  }
}
