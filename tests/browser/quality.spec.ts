import { AxeBuilder } from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import { pathTo } from '../../src/lib/paths.ts'

const article = 'posts/quiet-interactions/'
const pages = ['./', 'archive/', article, 'projects/', 'guestbook/', 'about/', '404.html']

test('窄屏、平板和桌面无横向溢出，导航按钮在同一行', async ({ page }) => {
  test.setTimeout(90000)
  for (const path of pages) {
    await page.goto(path)
    await page.evaluate(async () => {
      await document.fonts.ready
    })
    for (const width of [320, 390, 660, 680, 768, 841, 1024, 1247, 1248, 1440, 1920, 2560]) {
      await page.setViewportSize({ width, height: 820 })
      const size = await page.evaluate(() => {
        const root = document.documentElement
        const rects = [...document.querySelectorAll('.header-tools > *')]
          .map((item) => item.getBoundingClientRect())
          .filter((box) => box.width)
        const centers = rects.map((box) => box.y + box.height / 2)
        return {
          overflow: root.scrollWidth - root.clientWidth,
          right: Math.max(...rects.map((box) => box.right)) - root.clientWidth,
          offset: Math.max(...centers) - Math.min(...centers),
        }
      })
      const hint = `${path} / ${width}px`
      expect(size.overflow, hint).toBeLessThanOrEqual(1)
      expect(size.right, hint).toBeLessThanOrEqual(1)
      expect(size.offset, hint).toBeLessThanOrEqual(1)
    }
  }
})

test('深浅主题均通过自动无障碍检查', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', '自动无障碍检查在 Chromium 中执行')
  test.setTimeout(90000)
  async function check(label: string) {
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(
      violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)]),
      label,
    ).toEqual([])
  }
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    for (const path of pages) {
      await page.goto(path)
      await check(path + ' ' + colorScheme)
    }
    await page.goto('./')
    for (const id of ['search', 'subscribe', 'shelf']) {
      await page.locator(`[data-open="${id}"]:visible`).first().click()
      await check(id + ' ' + colorScheme)
      await page.keyboard.press('Escape')
    }
  }
})

test('本地存储不可用时仍能检索、阅读和临时调整主题', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('浏览器禁用存储')
      },
    })
  })
  await page.goto('./')
  await page.locator('.save-button').first().click()
  await expect(page.locator('[data-toast]')).toContainText('无法保存')
  await page.locator('.theme-trigger').click()
  await page.locator('[data-theme-choice="dark"]').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.keyboard.press('Control+k')
  await page.getByRole('searchbox').fill('一枚硬币')
  await expect(page.locator('[data-results] a')).toHaveCount(1)
  await page.keyboard.press('Enter')
  await expect(page.locator('.prose')).toContainText('守门人')
})

test('没有匹配路由时可从嵌套路径返回正确首页', async ({ page }) => {
  await page.goto('http://127.0.0.1:4461' + pathTo('404.html'))
  await expect(page.getByText('这一页走丢了')).toBeVisible()
  await page.getByRole('link', { name: '返回首页' }).click()
  await expect(page).toHaveURL('http://127.0.0.1:4461' + pathTo())
})

test('禁止动态效果时不做位移过渡', async ({ page }) => {
  await page.goto('./')
  await page.locator('.theme-trigger').click()
  await expect(page.locator('.popover').first()).toHaveCSS('animation-duration', '0s')
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto')
  await page.keyboard.press('Escape')
  await page.locator('.shelf-trigger').click()
  await expect(page.getByRole('dialog')).toHaveCSS('animation-duration', '0s')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
