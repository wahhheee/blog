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

// 网络慢或图片不可用时保留首字母，图片就绪后再淡入。
const avatar = document.querySelector<HTMLImageElement>('.avatar img')
if (avatar) {
  const reveal = () => {
    avatar.classList.add('loaded')
  }
  if (avatar.naturalWidth) reveal()
  else avatar.addEventListener('load', reveal, { once: true })
}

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
    (target.isContentEditable || target.matches('input, textarea, select')) &&
    !target.closest('dialog:not([open])')
  const slash =
    event.key === '/' || (event.code === 'Slash' && !event.shiftKey && event.key === 'Unidentified')
  if (
    ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') ||
    (slash && !typing && !event.ctrlKey && !event.metaKey)
  ) {
    event.preventDefault()
    // 从页面背景调用快捷键时，为原生弹窗提供明确的焦点返回位置。
    if (document.activeElement === document.body && !document.querySelector('dialog[open]')) {
      document.querySelector<HTMLButtonElement>('.search-trigger')?.focus({ preventScroll: true })
    }
    openDialog('search')
  }
})
