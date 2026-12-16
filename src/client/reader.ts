import { absolute } from '../lib/paths'
import { trackReading } from './progress'
import { read, write } from './storage'
import { announce, copyText, openDialog } from './ui'

function setupSizes(prose: HTMLElement) {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-font-size]')
  function apply(size = read('size') ?? 'normal') {
    const top = (document.querySelector('[data-header]')?.clientHeight ?? 0) + 30
    const line = [...prose.children].find((child) => child.getBoundingClientRect().bottom > top)
    const before = line?.getBoundingClientRect().top
    document.documentElement.dataset.size = size
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.fontSize === size))
    }
    if (line && before !== undefined && window.scrollY > 0) {
      window.scrollBy({ top: line.getBoundingClientRect().top - before, behavior: 'instant' })
    }
  }
  apply()
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const size = button.dataset.fontSize ?? 'normal'
      if (!write('size', size)) announce('字号仅在本页生效')
      apply(size)
    })
  }
  window.addEventListener('storage', (event) => {
    if (event.key === 'blog:size' || event.key === null) apply()
  })
}

function addHeadingLinks(prose: HTMLElement, id: string) {
  const template = document.querySelector<HTMLTemplateElement>('[data-heading-copy]')
  if (!template) return
  for (const heading of prose.querySelectorAll<HTMLElement>('h2[id]:not(.sr-only),h3[id]')) {
    const button = template.content.querySelector('button')?.cloneNode(true)
    if (!(button instanceof HTMLButtonElement)) continue
    button.setAttribute('aria-label', `复制「${heading.textContent}」的链接`)
    button.addEventListener('click', () => {
      const link = new URL(absolute(`posts/${id}/`))
      link.hash = heading.id
      void copyText(link.href, '已复制本节链接')
    })
    heading.append(button)
  }
  const dialog = document.querySelector<HTMLDialogElement>('dialog#toc')
  for (const link of dialog?.querySelectorAll('a') ?? []) {
    link.addEventListener('click', () => {
      dialog?.close()
    })
  }
}

function addCodeTools(prose: HTMLElement) {
  const template = document.querySelector<HTMLTemplateElement>('[data-code-copy]')
  if (!template) return
  for (const pre of prose.querySelectorAll('pre')) {
    const code = pre.querySelector('code')
    if (!code) continue
    const bar = pre.previousElementSibling
    const button = template.content.querySelector('button')?.cloneNode(true)
    if (!bar?.classList.contains('code-header') || !(button instanceof HTMLButtonElement)) continue
    let timer: number | undefined
    button.addEventListener('click', () => {
      void copyText(code.textContent, '代码已复制').then((ok) => {
        if (!ok) return
        button.classList.add('copied')
        window.clearTimeout(timer)
        timer = window.setTimeout(() => {
          button.classList.remove('copied')
        }, 1600)
      })
    })
    bar.append(button)
  }
}

function setupImages(prose: HTMLElement) {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#viewer')
  const placeholder = dialog?.querySelector('[data-zoom-image]')
  const caption = dialog?.querySelector('[data-caption]')
  const zoom = dialog?.querySelector('button.viewer-image')
  if (!dialog || !placeholder || !caption || !zoom) return
  const image = new Image()
  placeholder.replaceWith(image)
  for (const target of prose.querySelectorAll('img')) {
    if (target.closest('a, button')) continue
    const button = document.createElement('button')
    button.className = 'zoom-trigger'
    button.type = 'button'
    button.setAttribute('aria-label', `放大图片 ${target.alt}`.trim())
    const original = target.closest('picture') ?? target
    original.before(button)
    button.append(original)
    button.addEventListener('click', () => {
      image.src = target.currentSrc || target.src
      image.alt = target.alt
      caption.textContent = target.alt
      zoom.classList.remove('zoomed')
      zoom.setAttribute('aria-pressed', 'false')
      openDialog('viewer')
    })
  }
  zoom.addEventListener('click', () => {
    zoom.setAttribute('aria-pressed', String(zoom.classList.toggle('zoomed')))
  })
}

const prose = document.querySelector<HTMLElement>('[data-prose]')
const id = document.querySelector<HTMLElement>('[data-post]')?.dataset.post
if (prose && id) {
  addCodeTools(prose)
  addHeadingLinks(prose, id)
  setupImages(prose)
  setupSizes(prose)
  trackReading(prose, id)
}
