import { reduced } from './ui'

const filters = [...document.querySelectorAll<HTMLAnchorElement>('[data-tag]')]
const archive = document.querySelector<HTMLElement>('[data-archive]')
const years = [...document.querySelectorAll('section[data-year]')].map((section) => ({
  section,
  rows: [...section.querySelectorAll<HTMLElement>('[data-tags]')].map((row) => ({
    row,
    tags: new Set(JSON.parse(row.dataset.tags ?? '[]') as string[]),
  })),
}))

function update(animate: boolean) {
  const query = new URL(location.href).searchParams.get('tag')
  const tag = filters.find((link) => link.dataset.tag === query)?.dataset.tag ?? ''
  for (const link of filters) {
    if (tag === link.dataset.tag) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
  }
  let count = 0
  for (const { section, rows } of years) {
    let visible = 0
    for (const { row, tags } of rows) {
      row.hidden = !!tag && !tags.has(tag)
      if (!row.hidden) visible++
    }
    section.toggleAttribute('hidden', !visible)
    count += visible
  }
  const status = document.querySelector('[data-count]')
  if (status) status.textContent = `${tag || '全部'}，共 ${count} 篇文章`
  if (animate && !reduced.matches) {
    archive?.animate(
      [
        { opacity: 0.42, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 230, easing: 'cubic-bezier(.2,.72,.18,1)' },
    )
  }
}

for (const link of filters) {
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    event.preventDefault()
    if (link.href === location.href) return
    history.pushState(null, '', link.href)
    update(true)
  })
}
window.addEventListener('popstate', () => {
  update(true)
})
update(false)
