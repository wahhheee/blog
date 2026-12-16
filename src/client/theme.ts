import { read, write } from './storage'
import { announce, reduced } from './ui'

const system = matchMedia('(prefers-color-scheme: dark)')
const root = document.documentElement

function preference() {
  const value = read('theme')
  return value === 'dark' || value === 'light' ? value : 'auto'
}

export function setupTheme() {
  const choices = document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]')
  let selected = preference()
  const apply = (choice = selected) => {
    selected = choice
    const dark = choice === 'dark' || (choice === 'auto' && system.matches)
    root.dataset.theme = dark ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#191a1c' : '#fcfbf9')
    for (const button of choices)
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === choice))
    document.dispatchEvent(new Event('themechange'))
  }
  apply()
  for (const button of choices) {
    button.addEventListener('click', () => {
      const choice = button.dataset.themeChoice
      if (!choice || choice === selected) return
      if (!write('theme', choice)) announce('主题仅在本页生效')
      if (typeof document.startViewTransition !== 'function' || reduced.matches) {
        apply(choice)
        return
      }
      root.dataset.switching = 'true'
      const transition = document.startViewTransition(() => {
        apply(choice)
      })
      void transition.finished.finally(() => {
        delete root.dataset.switching
      })
    })
  }
  system.addEventListener('change', () => {
    apply()
  })
  window.addEventListener('storage', (event) => {
    if (event.key === 'blog:theme' || event.key === null) apply(preference())
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) apply(preference())
  })
}
