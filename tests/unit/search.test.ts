import assert from 'node:assert/strict'
import { test } from 'node:test'
import { excerpt, keywords, search, type SearchItem } from '../../src/lib/search.ts'

const items: SearchItem[] = [
  {
    title: '第一章',
    href: '/1/',
    description: '故事开始',
    label: '',
    tags: ['小说'],
    text: '门外传来脚步声，记忆',
  },
  { title: '记忆', href: '/2/', description: '写给未来', label: '', tags: ['设计'], text: '灵感' },
  {
    title: 'Notes',
    href: '/3/',
    description: '记忆与笔记',
    label: '',
    tags: ['前端', 'C++'],
    text: '注释',
  },
]

await test('多词必须同时命中，支持中文、标签和特殊字符', () => {
  assert.deepEqual(keywords('   NOTE  前端 Note'), ['note', '前端'])
  assert.deepEqual(
    search(items, keywords('notes #前端')).map((item) => item.href),
    ['/3/'],
  )
  assert.equal(search(items, keywords('#C++')).length, 1)
  assert.equal(search(items, keywords('[')).length, 0)
  assert.equal(search(items, keywords('写给 小说')).length, 0)
  assert.deepEqual(search(items, []), items)
})

await test('标题优先于摘要和正文，排序保持原始索引不变', () => {
  assert.deepEqual(
    search(items, ['记忆']).map((item) => item.href),
    ['/2/', '/3/', '/1/'],
  )
  assert.deepEqual(
    items.map((item) => item.href),
    ['/1/', '/2/', '/3/'],
  )
})

await test('正文命中片段取自目标上下文', () => {
  const [first] = items
  assert.ok(first)
  assert.equal(excerpt(first, ['脚步']), '门外传来脚步声，记忆')
  assert.equal(excerpt(first, ['第一章']), first.description)
})
