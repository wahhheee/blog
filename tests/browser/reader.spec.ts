import { test, expect } from '@playwright/test'
import { absolute } from '../../src/lib/paths.ts'
import { site } from '../../src/site.ts'

const article = 'posts/quiet-interactions/'

test('宽屏正文随可用空间增加，行长受字号限制，目录和工具保持对齐', async ({ page }) => {
  await page.goto(article)
  const measure = () =>
    page.locator('.prose').evaluate((prose) => {
      const box = prose.getBoundingClientRect()
      const side = document.querySelector('.reader-sidebar')?.getBoundingClientRect()
      const header = document.querySelector('.header-inner')?.getBoundingClientRect()
      if (!side || !header) throw new Error('缺少阅读工具栏或导航栏')
      return {
        left: box.left,
        width: box.width,
        columns: box.width / parseFloat(getComputedStyle(prose).fontSize),
        gap: side.left - box.right,
        tools: side.left,
        offset: Math.abs(header.right - side.right),
      }
    })
  let previous = 0
  for (const width of [1248, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 960 })
    const metrics = await measure()
    expect(metrics.width).toBeGreaterThanOrEqual(previous)
    expect(metrics.width).toBeGreaterThan(width >= 1920 ? 900 : 700)
    expect(metrics.gap).toBeGreaterThan(32)
    expect(metrics.offset).toBeLessThan(1)
    expect(metrics.columns).toBeLessThanOrEqual(48.1)
    previous = metrics.width
  }
  const wide = await measure()
  for (const label of ['小号', '大号']) {
    await page.getByRole('button', { name: '调整字号' }).click()
    await page.getByRole('button', { name: label }).click()
    const adjusted = await measure()
    expect(adjusted.columns).toBeLessThanOrEqual(48.1)
    expect(adjusted.left).toBeCloseTo(wide.left, 0)
    expect(adjusted.tools).toBeCloseTo(wide.tools, 0)
  }
})

test('收藏可跨页面增删，正常打开从头开始，书架可回到阅读位置', async ({ page }) => {
  await page.goto('./')
  const save = page.locator('.save-button').first()
  await save.click()
  await expect(save).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.post-link').first().click()
  await expect(page.locator('.save-button')).toHaveAttribute('aria-pressed', 'true')
  await page.evaluate(() => {
    window.scrollTo(0, 1250)
  })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(1250)
  await page.locator('.shelf-trigger').click()
  const item = page.locator('.shelf-row a')
  await expect(item).toContainText('继续')
  await page.keyboard.press('Escape')
  await page.goto('./')
  await page.locator('.shelf-trigger').click()
  await item.click()
  await expect(page).toHaveURL(new RegExp(article + '$'))
  await expect
    .poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - 1250))
    .toBeLessThan(20)
  await page.goto(article)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await page.locator('.shelf-trigger').click()
  await page.locator('.shelf-row button').click()
  await expect(item).toHaveCount(0)
  await page.getByText('最近阅读').click()
  await expect(item).toHaveCount(1)
  await page.locator('.shelf-row button').click()
  await expect(item).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('.save-button')).toHaveAttribute('aria-pressed', 'false')
})

test('桌面目录高亮，字号修改保持段落定位并能持久化', async ({ page }) => {
  await page.goto(article)
  const nav = page.locator('.desktop-contents')
  const link = nav.getByRole('link', { name: '让动效说明变化' })
  await link.click()
  await expect(link).toHaveAttribute('aria-current', 'location')
  const heading = page.getByRole('heading', { name: /让动效说明变化/ })
  const top = await heading.evaluate((el) => el.getBoundingClientRect().top)
  expect(top).toBeGreaterThanOrEqual(80)
  expect(top).toBeLessThan(155)
  await page.getByRole('button', { name: '调整字号' }).click()
  await page.getByRole('button', { name: '大号' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-size', 'large')
  expect(
    Math.abs((await heading.evaluate((el) => el.getBoundingClientRect().top)) - top),
  ).toBeLessThan(6)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-size', 'large')
  await expect(page.locator('.prose [data-footnotes] h2')).toHaveText('脚注')
  await expect(page.locator('.prose .copy-code')).toHaveCount(2)
  await expect(page.locator('.comments')).toHaveCount(1)
  await expect(page.locator('script[src*="giscus.app"]')).toHaveCount(0)
  await page.goto('posts/small-notes/')
  await expect(page.locator('.comments')).toHaveCount(0)
})

test('手机目录、代码横向滚动和相邻文章链接', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 })
  await page.goto(article)
  await page.getByRole('button', { name: '文章目录', exact: true }).click()
  await page.getByRole('dialog').getByRole('link', { name: '给阅读留一条退路' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const heading = page.locator('h2').filter({ hasText: '给阅读留一条退路' }).first()
  await expect(heading).toBeInViewport()
  const box = await heading.boundingBox()
  expect(box?.y).toBeGreaterThanOrEqual(65)
  const code = page.locator('pre').last()
  expect(await code.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
  await page.locator('.more-posts a').first().click()
  await expect(page).toHaveURL(/branching-memory\/$/)
})

test('代码、文章地址、署名和章节地址复制正确', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', '剪贴板权限仅在 Chromium 项目中授予')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(article)
  await page.locator('.copy-code').first().click()
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
  await expect.poll(clipboard).toContain('object-fit: cover')
  await page.getByRole('button', { name: '复制文章链接' }).click()
  await expect.poll(clipboard).toBe(absolute(article))
  const title = await page.locator('.article-heading h1').innerText()
  await page.getByRole('button', { name: '复制署名' }).click()
  await expect
    .poll(async () => (await clipboard()).replaceAll('\r\n', '\n'))
    .toBe(
      `《${title}》 · © ${site.name}\n${absolute(article)}\nCC BY 4.0 https://creativecommons.org/licenses/by/4.0/`,
    )
  await page.locator('.heading-copy').first().focus()
  await page.keyboard.press('Enter')
  await expect.poll(clipboard).toBe(absolute(article) + '#' + encodeURIComponent('先留好位置'))
})

test('脚本不可用时正文、代码、订阅与导航仍可访问', async ({ browser }) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 360, height: 720 },
  })
  // 禁用脚本时浏览器仍可能请求头像，外站不可用不应影响阅读与署名。
  await page.route('https://avatars.githubusercontent.com/**', (route) => route.abort())
  await page.goto('http://127.0.0.1:4462' + new URL(absolute(article)).pathname)
  await expect(page.locator('.prose')).toContainText('按钮放在哪里')
  await expect(page.locator('pre').first()).toBeVisible()
  await expect(page.locator('.desktop-nav')).toBeVisible()
  await expect(page.locator('.reader-tools')).toBeHidden()
  await expect(page.locator('.attribution button')).toBeHidden()
  await expect(page.locator('.attribution a')).toHaveAttribute(
    'href',
    'https://creativecommons.org/licenses/by/4.0/',
  )
  await expect(page.locator('main summary')).toHaveText('文章目录')
  await expect(page.locator('.footer a[title="RSS 订阅"]')).toHaveAttribute(
    'href',
    new URL(absolute('rss.xml')).pathname,
  )
  await page.close()
})
