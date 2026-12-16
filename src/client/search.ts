import { pathTo } from '../lib/paths'
import { excerpt, keywords, search, type SearchItem } from '../lib/search'
import { closeDialog } from './ui'

function highlight(element: HTMLElement, value: string, terms: string[]) {
  const lower = value.toLowerCase()
  let cursor = 0
  while (cursor < value.length) {
    let next = value.length
    let length = 0
    for (const term of terms) {
      const index = lower.indexOf(term, cursor)
      if (index < 0 || index >= next) continue
      next = index
      length = term.length
    }
    element.append(value.slice(cursor, next))
    if (!length) break
    const mark = document.createElement('mark')
    mark.textContent = value.slice(next, next + length)
    element.append(mark)
    cursor = next + length
  }
}

function row(item: SearchItem, terms: string[]) {
  const link = document.createElement('a')
  link.href = item.href
  const heading = document.createElement('strong')
  const meta = document.createElement('small')
  const content = document.createElement('p')
  highlight(heading, item.title, terms)
  meta.textContent = item.label
  highlight(content, excerpt(item, terms), terms)
  link.append(heading, meta, content)
  return link
}

async function loadIndex() {
  const response = await fetch(pathTo('search.json'))
  if (!response.ok) throw new Error('搜索索引不可用')
  return (await response.json()) as SearchItem[]
}

export function setupSearch(dialog: HTMLDialogElement) {
  const input = dialog.querySelector('input')
  const container = dialog.querySelector<HTMLElement>('[data-results]')
  const status = dialog.querySelector<HTMLElement>('[data-search-status]')
  const clear = dialog.querySelector<HTMLButtonElement>('[data-clear]')
  const spoken = dialog.querySelector('[data-selection]')
  if (!input || !container || !status || !clear) return

  let items: SearchItem[] | undefined
  let selected = -1
  let links: HTMLAnchorElement[] = []
  let loading = false

  function select(index: number, scroll: boolean) {
    links[selected]?.removeAttribute('data-selected')
    selected = index
    const active = links[index]
    active?.setAttribute('data-selected', '')
    if (scroll) {
      active?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      if (spoken)
        spoken.textContent = `第 ${index + 1} 项，${active?.querySelector('strong')?.textContent ?? ''}`
    }
  }

  const render = () => {
    if (!items) return
    const terms = keywords(input.value)
    const results = search(items, terms)
    status.textContent = !terms.length
      ? '文章与常用入口'
      : results.length
        ? `找到 ${results.length} 个结果`
        : '没有匹配的内容，试试其他关键词。'
    links = results.slice(0, terms.length ? 40 : 6).map((item, index) => {
      const link = row(item, terms)
      link.addEventListener('pointermove', () => {
        if (index !== selected) select(index, false)
      })
      link.addEventListener('focus', () => {
        select(index, false)
      })
      return link
    })
    if (terms.length && results.length > links.length) status.textContent += '，显示最相关的 40 条'
    container.replaceChildren(...links)
    if (spoken) spoken.textContent = ''
    container.scrollTop = 0
    select(terms.length ? 0 : -1, false)
  }

  async function load() {
    if (!input || !container || !status || loading) return
    if (!items) {
      loading = true
      status.textContent = '正在加载搜索索引…'
      try {
        items = await loadIndex()
      } catch {
        status.textContent = '搜索暂时不可用，请检查网络。'
        const retry = document.createElement('button')
        retry.className = 'text-link'
        retry.textContent = '重新加载'
        retry.addEventListener('click', () => {
          void load()
        })
        container.replaceChildren(retry)
        return
      } finally {
        loading = false
      }
    }
    render()
  }

  dialog.addEventListener('opened', () => {
    input.select()
    void load()
  })
  input.addEventListener('input', () => {
    clear.hidden = !input.value
    render()
  })
  clear.addEventListener('click', () => {
    input.value = ''
    clear.hidden = true
    input.focus()
    render()
  })
  input.addEventListener('keydown', (event) => {
    if (event.isComposing || event.altKey) return
    if (event.key === 'Escape') {
      event.preventDefault()
      closeDialog(dialog)
      return
    }
    if (!links.length) return
    if (event.key === 'Enter') {
      event.preventDefault()
      links[Math.max(selected, 0)]?.click()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const down = event.key === 'ArrowDown'
      const index =
        selected < 0
          ? down
            ? 0
            : links.length - 1
          : (selected + (down ? 1 : -1) + links.length) % links.length
      select(index, true)
    }
  })
}
