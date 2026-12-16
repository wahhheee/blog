import { lastPosition, remember } from './shelf'

function findHeading(offsets: number[], y: number): number {
  let left = 0
  let right = offsets.length - 1
  while (left <= right) {
    const mid = Math.floor((left + right) / 2)
    if ((offsets[mid] ?? Infinity) <= y) left = mid + 1
    else right = mid - 1
  }
  return right
}

export function trackReading(prose: HTMLElement, id: string) {
  const headings = [...prose.querySelectorAll<HTMLElement>('h2[id],h3[id]')]
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-heading]')]
  const bar = document.querySelector<HTMLElement>('[data-progress]')
  const header = document.querySelector<HTMLElement>('[data-header]')
  const dock = document.querySelector<HTMLElement>('.reader-sidebar')
  const compact = matchMedia('(width < 78rem)')
  let end = 1
  let inset = 0
  let offsets: number[] = []
  let active: number | undefined
  let frame = 0
  let progress = 0
  let changed = false
  let timeout: number | undefined

  const highlight = (index: number) => {
    if (index === active) return
    active = index
    for (const link of links) {
      if (headings[index]?.id !== link.dataset.heading) {
        link.removeAttribute('aria-current')
        continue
      }
      link.setAttribute('aria-current', 'location')
      const list = link.parentElement
      if (!list?.clientHeight) continue
      const offset = link.getBoundingClientRect().top - list.getBoundingClientRect().top
      if (offset < 0 || offset + link.offsetHeight > list.clientHeight) {
        list.scrollTop += offset - list.clientHeight / 2
      }
    }
  }

  const update = () => {
    frame = 0
    const y = Math.max(0, window.scrollY)
    progress = end <= 0 ? 1 : Math.min(1, y / end)
    if (bar) bar.style.transform = `scaleX(${progress.toFixed(4)})`
    const current = findHeading(offsets, y + inset)
    highlight(current)
    // 到达留言区后收起悬浮工具，避免遮住评论框或键盘。
    if (dock && compact.matches) {
      dock.classList.toggle('past-article', y > end + window.innerHeight * 0.54)
    } else dock?.classList.remove('past-article')
  }

  const measure = () => {
    const y = window.scrollY
    const reserved = compact.matches ? 88 : 24
    end = prose.getBoundingClientRect().bottom + y - window.innerHeight + reserved
    offsets = headings.map((heading) => heading.getBoundingClientRect().top + y)
    inset = (header?.clientHeight ?? 0) + 38
    if (frame) cancelAnimationFrame(frame)
    update()
  }

  const save = () => {
    if (!changed) return
    if (frame) {
      cancelAnimationFrame(frame)
      update()
    }
    if (progress > 0.02) remember(id, progress)
    changed = false
  }

  const resume = () => {
    const previous = lastPosition(id)
    if (previous > 0.02 && previous < 0.98) {
      window.scrollTo({ top: Math.max(0, end * previous), behavior: 'instant' })
      update()
    }
  }

  measure()
  if (location.hash === '#resume') {
    history.replaceState(history.state, '', location.pathname + location.search)
    resume()
  }
  const previous = lastPosition(id)
  remember(id, previous || progress)
  window.addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(update)
      changed = true
      window.clearTimeout(timeout)
      timeout = window.setTimeout(save, 500)
    },
    { passive: true },
  )
  window.addEventListener('resize', measure)
  window.addEventListener('pagehide', save)
  window.addEventListener('pageshow', measure)
  document.addEventListener('saveprogress', save)
  document.addEventListener('resume', resume)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save()
  })
  const observer = new ResizeObserver(measure)
  observer.observe(prose)
  const article = prose.closest('article')
  if (article) observer.observe(article)
}
