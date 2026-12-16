import { test, expect } from '@playwright/test'
import { absolute, pathTo } from '../../src/lib/paths.ts'
import { about, aboutDescription, featuredProjects, projects, site } from '../../src/site.ts'

const production = `http://127.0.0.1:4461${pathTo()}`
const article = 'posts/quiet-interactions/'
const avatar = `https://avatars.githubusercontent.com${new URL(site.github).pathname}?s=96`

test('正式首页首屏仅头像可访问外站，评论和搜索按需加载', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.route(avatar, (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"/>',
    }),
  )
  await page.goto(production)
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'production')
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(site.name)
  await expect(page.locator('.intro p')).toHaveText(site.description)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', absolute())
  await expect(page.locator('[data-comments]')).toHaveCount(0)
  const portrait = page.locator('.avatar img')
  await expect(portrait).toHaveAttribute('referrerpolicy', 'no-referrer')
  await expect(portrait).toHaveCSS('opacity', '1')
  expect(requests.filter((url) => !url.startsWith(production))).toEqual([avatar])
  expect(requests.some((url) => url.endsWith('.json'))).toBe(false)
  const featured = featuredProjects()
  await expect(page.locator('.project-card')).toHaveCount(featured.length)
  for (const [index, project] of featured.entries()) {
    await expect(page.locator('.project-card').nth(index)).toHaveAttribute('href', project.url)
  }
  await page.getByRole('button', { name: '我的书架' }).click()
  await expect(page.getByText(/还没有收藏/)).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator('.search-trigger').click()
  await page.getByRole('searchbox').fill('文章归档')
  await expect(
    page.locator('[data-results] a').filter({ hasText: '按年份和标签浏览所有文章' }),
  ).toHaveAttribute('href', pathTo('archive/'))
  await page.goto(production + 'projects/')
  await expect(page.locator('.project-details')).toHaveCount(projects.length)
})

test('关于页展示个人简介，近况按配置生成', async ({ page }) => {
  await page.goto(production + 'about/')
  await expect(page.locator('.about p strong')).toHaveText(site.name)
  await expect(page.locator('.about > p').nth(1)).toHaveText(about.bio)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    aboutDescription(),
  )
  const heading = page.getByRole('heading', { name: about.now.title, exact: true })
  await expect(heading).toHaveCount(about.now.enabled ? 1 : 0)
})

test('头像加载失败时保留首字母和首页入口，导航不会移位', async ({ page }) => {
  const pending = Promise.withResolvers<undefined>()
  await page.route(avatar, async (route) => {
    await pending.promise
    await route.abort()
  })
  const failed = page.waitForEvent('requestfailed', (request) => request.url() === avatar)
  await page.goto(article, { waitUntil: 'domcontentloaded' })
  // WebKit 会等图片请求结束才完成 fonts.ready，此处只比较与字体无关的左边界。
  const navLeft = () =>
    page.locator('.desktop-nav').evaluate((el) => el.getBoundingClientRect().left)
  const before = await navLeft()
  pending.resolve(undefined)
  await failed
  const home = page.getByRole('link', { name: `${site.name} 首页` })
  await expect(home).toHaveText(site.name.slice(0, 1))
  await expect(home.locator('img')).toHaveCSS('opacity', '0')
  expect(await navLeft()).toBe(before)
  await home.click()
  await expect(page).toHaveURL('./')
})

test('搜索可连续打开、清空、用中文多词检索正文，再用回车跳转', async ({ page }) => {
  await page.goto('./')
  await page.keyboard.press('Control+k')
  const input = page.getByRole('searchbox')
  await expect(input).toBeFocused()
  const box = page.getByRole('dialog')
  await expect(page.locator('[data-results] a').first()).toBeVisible()
  const size = await box.boundingBox()
  await input.fill('不存在的#文章')
  await expect(page.locator('[data-search-status]')).toContainText('没有匹配')
  expect(await box.boundingBox()).toEqual(size)
  await page.getByRole('button', { name: '清空搜索' }).click()
  await expect(input).toHaveValue('')
  await input.fill('硬币 #开发')
  const result = page.locator('[data-results] a')
  await expect(result).toHaveCount(1)
  expect(await box.boundingBox()).toEqual(size)
  await expect(result.locator('mark')).toContainText(['硬币'])
  await page.keyboard.press('Escape')
  await expect(input).not.toBeVisible()
  await expect(page.locator('.search-trigger')).toBeFocused()
  await page.keyboard.press('Slash')
  await expect(input).toBeFocused()
  await input.fill('预留尺寸')
  await expect(result).toHaveCount(1)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(article + '$'))
  await expect(page.getByRole('heading', { level: 1 })).toContainText('好的交互')
})

test('搜索加载失败可以重试，清空后仍能用方向键选项', async ({ page }) => {
  await page.route('**/search.json', (route) => route.abort(), { times: 1 })
  await page.goto('./')
  await page.locator('.search-trigger').click()
  await page.getByRole('button', { name: '重新加载' }).click()
  await expect(page.locator('[data-results] a').first()).toBeVisible()
  await page.getByRole('searchbox').focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('[data-selected]')).toHaveAttribute('href', pathTo(article))
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('[data-results] a').last()).toHaveAttribute('data-selected', '')
})

test('标签筛选支持直达链接、前进和回退', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: '#开发', exact: true }).first().click()
  const rows = page.locator('[data-tags]:visible')
  await expect(rows).toHaveCount(2)
  await page.locator('[data-tag="设计"]').click()
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText(['好的交互'])
  await page.reload()
  await expect(rows).toHaveCount(1)
  await page.goBack()
  await expect(rows).toHaveCount(2)
  await page.goForward()
  await expect(rows).toHaveCount(1)
  await page.locator('[data-tag=""]').click()
  await expect(rows).toHaveCount(4)
  await expect(page.locator('[data-year]:visible')).toHaveCount(2)
})

test('跟随系统、手动选色和跨页面外观一致', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('./')
  const root = page.locator('html')
  const bar = page.locator('meta[name="theme-color"]')
  async function checkDark() {
    await expect(root).toHaveAttribute('data-theme', 'dark')
    await expect(root).toHaveCSS('background-color', 'rgb(0, 0, 0)')
    await expect(page.locator('.site-header')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
    await expect(bar).toHaveAttribute('content', '#000000')
  }
  await checkDark()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(root).toHaveAttribute('data-theme', 'light')
  await expect(bar).toHaveAttribute('content', '#fcfbf9')
  await page.getByRole('button', { name: '选择主题' }).click()
  await page.getByRole('button', { name: '深色', exact: true }).click()
  await checkDark()
  await page.reload()
  await checkDark()
  await page.locator('.desktop-nav').getByText('关于').click()
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: '选择主题' }).click()
  await page.getByRole('button', { name: '跟随系统' }).click()
  await expect(root).toHaveAttribute('data-theme', 'light')
})

test('弹窗开合不移动页面，Esc 关闭后焦点和滚动位置保持不变', async ({ page }) => {
  await page.goto('./')
  await page.evaluate(async () => {
    window.scrollTo(0, 230)
    await document.fonts.ready
  })
  const heading = page.locator('.post-link').first()
  const trigger = page.locator('.search-trigger')
  await trigger.evaluate((button) => {
    button.focus({ preventScroll: true })
  })
  const before = await heading.boundingBox()
  const y = await page.evaluate(() => window.scrollY)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('searchbox')).toBeFocused()
  expect(await heading.boundingBox()).toEqual(before)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  expect(await heading.boundingBox()).toEqual(before)
  expect(await page.evaluate(() => window.scrollY)).toBe(y)
})

test('手机菜单可以打开订阅弹窗，点遮罩即可退出', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('./')
  await page.getByRole('button', { name: '导航菜单' }).click()
  await page.locator('.mobile-links').getByText('RSS 订阅').click()
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  await expect(page.getByLabel('RSS 订阅地址')).toHaveValue(absolute('rss.xml'))
  await page.mouse.click(4, 4)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('第三方服务失败时显示重试操作和可访问的 GitHub 入口', async ({ page }) => {
  await page.route('https://giscus.app/**', (route) => route.abort())
  await page.goto(production + 'guestbook/')
  await expect(page.locator('[data-comments]')).toHaveAttribute('data-thread', 'guestbook')
  await expect(page.getByRole('button', { name: '重新加载' })).toBeVisible()
  await expect(page.locator('[data-discussion-link]')).toHaveAttribute(
    'href',
    `https://github.com/${site.comments.repo}/discussions`,
  )
  const script = page.locator('script[src="https://giscus.app/client.js"]')
  await expect(script).toHaveAttribute('data-strict', '1')
  await expect(script).toHaveAttribute('data-repo-id', site.comments.repoId)
  await expect(script).toHaveAttribute('data-category-id', site.comments.categoryId)
})

test('标准动画下可快速切换主题、取消弹窗、连续导航', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' })
  await page.goto('./')
  await page.getByRole('button', { name: '选择主题' }).click()
  await page.getByRole('button', { name: '深色', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.keyboard.press('Control+k')
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  for (const title of ['项目', '关于', '归档']) {
    await page.locator('.desktop-nav').getByText(title).click()
    await expect(page.locator('h1')).toContainText(title)
  }
})
