import { pathTo, postPath } from '../lib/paths'
import { postId } from '../lib/content'
import { readList, write } from './storage'
import { announce } from './ui'

interface HistoryItem {
  id: string
  progress: number
}

interface LibraryItem {
  id: string
  title: string
  date: string
}

const mode = document.documentElement.dataset.mode
const savedKey = mode === 'demo' ? 'demo-saved' : 'saved'
const recentKey = mode === 'demo' ? 'demo-recent' : 'recent'

function savedPosts() {
  return readList(savedKey, (item): item is string => typeof item === 'string' && postId.test(item))
}

function history() {
  return readList(
    recentKey,
    (item): item is HistoryItem =>
      !!item &&
      typeof item === 'object' &&
      'id' in item &&
      typeof item.id === 'string' &&
      postId.test(item.id) &&
      'progress' in item &&
      typeof item.progress === 'number' &&
      item.progress >= 0 &&
      item.progress <= 1,
  )
}

export function lastPosition(id: string) {
  return history().find((item) => item.id === id)?.progress ?? 0
}

export function remember(id: string, progress: number) {
  const others = history().filter((item) => item.id !== id)
  return write(recentKey, JSON.stringify([{ id, progress }, ...others].slice(0, 40)))
}

function reflect(button: HTMLButtonElement, saved: boolean) {
  button.setAttribute('aria-pressed', String(saved))
  button.title = saved ? '取消收藏' : '收藏文章'
  button.setAttribute('aria-label', button.title)
}

function refreshButtons() {
  const saved = new Set(savedPosts())
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-save]')) {
    reflect(button, saved.has(button.dataset.save ?? ''))
  }
}

function notice(container: HTMLElement, message: string) {
  const p = document.createElement('p')
  p.className = 'shelf-empty'
  p.textContent = message
  container.replaceChildren(p)
}

function buildRow(item: LibraryItem, progress: number, saved: boolean) {
  const row = document.createElement('div')
  row.className = 'shelf-row'
  const link = document.createElement('a')
  link.href = postPath(item.id)
  const title = document.createElement('strong')
  title.textContent = item.title
  const subtitle = document.createElement('small')
  if (progress > 0.02 && progress < 0.98) {
    link.hash = 'resume'
    subtitle.textContent = `继续 · ${Math.round(progress * 100)}%`
  } else subtitle.textContent = progress >= 0.98 ? '已读完' : item.date
  link.addEventListener('click', (event) => {
    if (link.pathname !== location.pathname || event.ctrlKey || event.shiftKey || event.metaKey)
      return
    event.preventDefault()
    link.closest('dialog')?.close()
    if (link.hash) document.dispatchEvent(new Event('resume'))
    else window.scrollTo({ top: 0 })
  })
  link.append(title, subtitle)
  const remove = document.createElement('button')
  remove.className = 'icon-button'
  remove.type = 'button'
  remove.textContent = '×'
  remove.title = saved ? '取消收藏' : '移除记录'
  remove.setAttribute('aria-label', `${remove.title}「${item.title}」`)
  remove.dataset.remove = item.id
  row.append(link, remove)
  return row
}

function setupList(dialog: HTMLDialogElement, list: HTMLElement) {
  const tabs = dialog.querySelectorAll<HTMLButtonElement>('[data-shelf]')
  let saved = true
  let catalog: Map<string, LibraryItem> | undefined
  let revision = 0
  async function render() {
    const current = ++revision
    const recent = new Map(history().map((item) => [item.id, item.progress]))
    const ids = saved ? savedPosts() : [...recent.keys()]
    const empty = saved ? '还没有收藏。点文章旁的书签，就能留在这里。' : '读过的文章会出现在这里。'
    if (!ids.length) {
      notice(list, empty)
      return
    }
    if (!catalog) {
      notice(list, '正在打开书架…')
      try {
        const response = await fetch(pathTo('library.json'))
        if (!response.ok) throw new Error()
        const items = (await response.json()) as LibraryItem[]
        catalog = new Map(items.map((item) => [item.id, item]))
      } catch {
        if (revision === current) notice(list, '书架暂时无法加载，请稍后重新打开。')
        return
      }
    }
    if (revision !== current) return
    const rows = ids.flatMap((id) => {
      const item = catalog?.get(id)
      return item ? [buildRow(item, recent.get(id) ?? 0, saved)] : []
    })
    if (rows.length) list.replaceChildren(...rows)
    else notice(list, empty)
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      saved = tab.dataset.shelf === 'saved'
      for (const button of tabs) button.setAttribute('aria-pressed', String(button === tab))
      list.scrollTop = 0
      void render()
    })
  }

  list.addEventListener('click', (event) => {
    if (!(event.target instanceof HTMLButtonElement)) return
    const id = event.target.dataset.remove
    if (!id) return
    const index = [...list.querySelectorAll('button')].indexOf(event.target)
    const ok = saved
      ? write(savedKey, JSON.stringify(savedPosts().filter((value) => value !== id)))
      : write(recentKey, JSON.stringify(history().filter((item) => item.id !== id)))
    if (!ok) {
      announce('当前浏览器无法保存更改')
      return
    }
    refreshButtons()
    void render().then(() => {
      const remaining = list.querySelectorAll('button')
      const next = remaining[index] ?? remaining[remaining.length - 1]
      if (next) next.focus()
      else dialog.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus()
    })
  })

  dialog.addEventListener('opened', () => {
    document.dispatchEvent(new Event('saveprogress'))
    void render()
  })
  window.addEventListener('storage', () => {
    refreshButtons()
    if (dialog.open) void render()
  })
}

export function setupShelf() {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#shelf')
  const list = dialog?.querySelector<HTMLElement>('[data-shelf-list]')
  if (dialog && list) setupList(dialog, list)
  refreshButtons()
  window.addEventListener('pageshow', refreshButtons)
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-save]')) {
    button.addEventListener('click', () => {
      const id = button.dataset.save
      if (!id) return
      const ids = savedPosts()
      const saved = ids.includes(id)
      const next = saved ? ids.filter((value) => value !== id) : [id, ...ids]
      if (!write(savedKey, JSON.stringify(next))) {
        announce('当前浏览器无法保存收藏')
        return
      }
      refreshButtons()
      button.classList.add('pulse')
      button.addEventListener(
        'animationend',
        () => {
          button.classList.remove('pulse')
        },
        { once: true },
      )
      announce(saved ? '已取消收藏' : '已收藏到书架')
    })
  }
}
