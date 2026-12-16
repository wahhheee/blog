import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  dateInShanghai,
  dateLabel,
  isPublished,
  postId,
  readingStats,
} from '../../src/lib/content.ts'
import { absolute, pathTo, postPath, tagPath } from '../../src/lib/paths.ts'
import { articleLicense } from '../../src/lib/licenses.ts'
import { site } from '../../src/site.ts'

await test('原创文章默认使用署名许可，单篇可另选许可或保留所有权利', () => {
  assert.deepEqual(articleLicense(), {
    label: 'CC BY 4.0',
    url: 'https://creativecommons.org/licenses/by/4.0/',
  })
  assert.deepEqual(articleLicense('CC-BY-NC-SA-4.0'), {
    label: 'CC BY-NC-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  })
  assert.deepEqual(articleLicense('all-rights-reserved'), {
    label: '保留所有权利',
    url: undefined,
  })
})

await test('发布边界使用上海时区的自然日', () => {
  assert.equal(dateInShanghai(new Date('2026-12-31T15:59:59Z')), '2026-12-31')
  assert.equal(dateInShanghai(new Date('2026-12-31T16:00:00Z')), '2027-01-01')
  assert.equal(dateLabel('2026-03-01'), '2026 年 3 月 1 日')
  assert.equal(isPublished({ date: '2026-12-01', draft: false }, '2026-12-01'), true)
  assert.equal(isPublished({ date: '2026-12-01', draft: true }, '2027-01-01'), false)
  assert.equal(isPublished({ date: '2026-12-02', draft: false }, '2026-12-01'), false)
})

await test('文件名只允许稳定、可移植的路径片段', () => {
  for (const slug of ['hello-world', 'a', '2026-02', 'd3']) assert.match(slug, postId)
  for (const slug of ['', '../secret', 'a/b', 'A', 'a--b', '-bad', 'hello ', 'a?b', 'a#b']) {
    assert.doesNotMatch(slug, postId)
  }
})

await test('按中文字和英文单词混排估计阅读所需时间', () => {
  assert.deepEqual(readingStats('Hello, 世界, test-case 🎈'), { characters: 4, minutes: 1 })
  assert.equal(readingStats('字'.repeat(351)).minutes, 2)
  assert.equal(readingStats('word '.repeat(221)).minutes, 2)
  assert.deepEqual(readingStats(''), { characters: 0, minutes: 1 })
})

await test('页面、文章、订阅源和标签链接共享站点前缀', () => {
  const root = site.base.replace(/\/$/, '')
  assert.equal(pathTo(), `${root}/`)
  assert.equal(pathTo('/archive/'), `${root}/archive/`)
  assert.equal(postPath('hello-world'), `${root}/posts/hello-world/`)
  assert.equal(absolute('rss.xml'), `${site.origin}${root}/rss.xml`)
  assert.equal(new URL(tagPath('C++ & 设计'), site.origin).searchParams.get('tag'), 'C++ & 设计')
})
