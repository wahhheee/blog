import { setupTheme } from './theme'
import { setupSearch } from './search'
import { setupShelf } from './shelf'
import { openDialog, setupDialogs, setupDropdowns } from './ui'

setupTheme()
setupDialogs()
setupDropdowns()
const search = document.querySelector<HTMLDialogElement>('dialog#search')
if (search) setupSearch(search)
setupShelf()

const header = document.querySelector('[data-header]')
function onScroll() {
  header?.classList.toggle('scrolled', window.scrollY > 6)
}
onScroll()
window.addEventListener('scroll', onScroll, { passive: true })

const shortcut = document.querySelector('[data-key]')
if (shortcut && /mac|iphone|ipad/i.test(navigator.userAgent)) shortcut.textContent = '⌘ K'

document.addEventListener('keydown', (event) => {
  if (event.isComposing || event.defaultPrevented || event.altKey) return
  const target = event.target
  const typing =
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches('input, textarea, select'))
  if (
    ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') ||
    (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey)
  ) {
    event.preventDefault()
    openDialog('search')
  }
})
