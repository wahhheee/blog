import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { basename, join, relative, resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { parseFrontmatter } from '@astrojs/markdown-remark'
import { fromHtml } from 'hast-util-from-html'
import { visit } from 'unist-util-visit'
import { dateInShanghai, isPublished, postId } from '../src/lib/content.ts'
import { absolute, pathTo, postPath } from '../src/lib/paths.ts'
import { articleLicense } from '../src/lib/licenses.ts'
import { site } from '../src/site.ts'

const demo = process.argv.includes('--demo')
const root = resolve(demo ? '.cache/demo' : 'dist')
const source = demo ? 'examples/posts' : 'posts'
const today = dateInShanghai()
const files = new Set(
  globSync('**/*', { cwd: root, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/')),
)
const read = (file) => readFileSync(join(root, file), 'utf8')
const index = (file) => JSON.parse(read(file))
const sorted = (values) => [...values].sort()
const expected = []
const slugs = new Set()
const feed = read('rss.xml')
const items = new Map(
  [...feed.matchAll(/<item>.*?<link>(.*?)<\/link>.*?<\/item>/gs)].map(([item, link]) => [
    link,
    item,
  ]),
)
assert.equal(read('license.txt'), readFileSync('LICENSE', 'utf8'), '源码许可与仓库不一致')
const notices = read('credits.txt')
for (const project of ['Astro', 'Geist', 'Newsreader', 'Lucide', 'Simple Icons']) {
  assert.ok(notices.includes(project), `缺少第三方授权说明：${project}`)
}

for (const file of globSync('**/*.md', { cwd: source })) {
  const id = basename(file, '.md')
  assert.match(id, postId)
  assert.ok(!slugs.has(id), `文章文件名重复：${id}`)
  slugs.add(id)
  const { frontmatter } = parseFrontmatter(readFileSync(join(source, file), 'utf8'))
  const date =
    frontmatter.date instanceof Date
      ? frontmatter.date.toISOString().slice(0, 10)
      : frontmatter.date
  if (isPublished({ date, draft: frontmatter.draft === true }, today)) {
    expected.push(id)
    const page = read(`posts/${id}/index.html`)
    const license = articleLicense(frontmatter.license)
    const item = items.get(absolute(`posts/${id}/`))
    assert.ok(
      item?.includes(`<dc:rights>${license.url ?? license.label}</dc:rights>`),
      `RSS 许可异常：${id}`,
    )
    assert.ok(page.includes(license.label), `缺少文章许可：${id}`)
    if (license.url) {
      assert.ok(page.includes(`<link rel="license" href="${license.url}"`), `许可链接异常：${id}`)
      assert.ok(page.includes(`"license":"${license.url}"`), `结构化数据许可异常：${id}`)
    } else assert.ok(!page.includes('rel="license"'), `意外授予公开许可：${id}`)
    if (!demo && frontmatter.comments !== false) {
      assert.ok(
        page.includes(`data-thread="post/${frontmatter.discussion ?? id}"`),
        `评论标识异常：${id}`,
      )
    } else assert.ok(!page.includes('data-thread='), `意外加载评论区：${id}`)
  }
}

const articleFiles = [...files].filter(
  (name) => name.startsWith('posts/') && name.endsWith('/index.html'),
)
const ids = sorted(expected)
assert.deepEqual(
  sorted(articleFiles),
  ids.map((id) => `posts/${id}/index.html`).sort(),
  '文章页面与发布清单不符',
)
assert.deepEqual(
  sorted(index('library.json').map((item) => item.id)),
  ids,
  '书架索引与发布清单不符',
)
assert.deepEqual(
  sorted(
    index('search.json')
      .map((item) => item.href)
      .filter((path) => path.startsWith(pathTo('posts/'))),
  ),
  sorted(expected.map(postPath)),
  '搜索索引与发布清单不符',
)

assert.equal(items.size, (feed.match(/<item>/g) ?? []).length, 'RSS 出现重复或缺少链接的条目')
assert.deepEqual(
  sorted(items.keys()),
  sorted(expected.map((id) => absolute(`posts/${id}/`))),
  'RSS 与发布清单不符',
)
const sitemap = [...files]
  .filter((file) => /^sitemap-\d+\.xml$/.test(file))
  .map(read)
  .join('')
assert.equal(
  (sitemap.match(/<url>/g) ?? []).length,
  [...files].filter((file) => file.endsWith('index.html')).length,
  '站点地图数量不符',
)
const anchors = new Map()
const links = []
for (const file of files) {
  if (!file.endsWith('.html')) continue
  const page = read(file)
  const url = absolute(file.replace(/index\.html$/, ''))
  assert.ok(page.includes(`data-mode="${demo ? 'demo' : 'production'}"`), `构建模式错误：${file}`)
  if (file !== '404.html') {
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), `站点地图缺少 ${url}`)
    assert.ok(page.includes(`rel="canonical" href="${url}"`), `页面地址错误：${file}`)
  }
  const pageIds = new Set()
  anchors.set(file, pageIds)
  const dom = fromHtml(page)
  visit(dom, 'element', (node) => {
    const { href, src, id } = node.properties
    if (id) {
      assert.ok(!pageIds.has(id), `${file} 中出现重复标识 ${id}`)
      pageIds.add(id)
    }
    if (
      node.tagName === 'a' &&
      href?.startsWith(pathTo('posts/')) &&
      file === 'archive/index.html'
    ) {
      assert.ok(
        expected.some((slug) => href === postPath(slug)),
        `归档包含未发布文章 ${href}`,
      )
    }
    for (const link of [href, src]) {
      if (!link || typeof link !== 'string') continue
      const target = new URL(link, url)
      if (target.origin !== site.origin) continue
      assert.ok(target.pathname.startsWith(pathTo()), `${file} 中的地址缺少站点前缀：${link}`)
      const path = decodeURIComponent(target.pathname.slice(pathTo().length))
      const destination = path === '' || path.endsWith('/') ? path + 'index.html' : path
      assert.ok(files.has(destination), `${file} 中的链接不可用：${link}`)
      if (target.hash && destination.endsWith('.html')) {
        links.push([file, destination, decodeURIComponent(target.hash.slice(1))])
      }
    }
  })
}
for (const [from, to, id] of links) {
  assert.ok(anchors.get(to)?.has(id), `${from} 指向的锚点不存在：${to}#${id}`)
}

function budget(pattern, limit, name) {
  const bytes = [...files]
    .filter((file) => pattern.test(file))
    .reduce((sum, file) => sum + gzipSync(readFileSync(join(root, file))).length, 0)
  console.log(`${name} 经 gzip 压缩后为 ${(bytes / 1024).toFixed(1)} KiB，预算 ${limit} KiB`)
  assert.ok(bytes <= limit * 1024, `${name} 超出预算，请检查新增依赖或资源`)
}

budget(/^_astro\/.+\.js$/, 32, '全站自有脚本')
budget(/^_astro\/.+\.css$/, 24, '独立样式表')
budget(/^index\.html$/, 22, '首页 HTML')
console.log(`${demo ? '示例' : '正式'}构建已核验 ${anchors.size} 个页面、${expected.length} 篇文章`)
