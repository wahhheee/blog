const toast = document.querySelector<HTMLElement>('[data-toast]')
let timer: number | undefined

export const reduced = matchMedia('(prefers-reduced-motion: reduce)')

export function announce(message: string) {
  if (!toast) return
  const container = document.querySelector('dialog[open]') ?? document.body
  if (toast.parentElement !== container) container.append(toast)
  toast.textContent = message
  toast.classList.add('is-visible')
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    toast.classList.remove('is-visible')
  }, 2100)
}

export function closeDialog(dialog: HTMLDialogElement) {
  if (!dialog.open || dialog.dataset.closing) return
  if (reduced.matches) {
    dialog.close()
    return
  }
  dialog.dataset.closing = 'true'
  const effect = dialog.animate(
    [{ opacity: 1 }, { opacity: 0, transform: 'translateY(5px) scale(0.985)' }],
    { duration: 130, easing: 'ease-out' },
  )
  const done = () => {
    delete dialog.dataset.closing
    dialog.close()
  }
  effect.onfinish = done
  effect.oncancel = done
}

export function openDialog(id: string) {
  const dialog = document.getElementById(id)
  if (!(dialog instanceof HTMLDialogElement) || dialog.open) return
  // 结束尚未完成的页面快照，避免弹窗焦点和过渡同时接管顶层。
  document.activeViewTransition?.skipTransition()
  document.querySelector<HTMLDialogElement>('dialog[open]')?.close()
  dialog.showModal()
  dialog.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
  dialog.dispatchEvent(new Event('opened'))
}

export async function copyText(text: string, message = '已复制') {
  try {
    await navigator.clipboard.writeText(text)
    announce(message)
    return true
  } catch {
    const input = document.querySelector<HTMLInputElement>('dialog[open] input[readonly]')
    input?.select()
    announce(input ? '请手动复制已选中的地址' : '复制失败，请检查浏览器权限')
    return false
  }
}

export function setupDialogs() {
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault()
      closeDialog(dialog)
    })
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog(dialog)
      if (
        !event.defaultPrevented &&
        event.target instanceof Element &&
        event.target.closest('a:not([data-open])') &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
      )
        dialog.close()
    })
    dialog.addEventListener('close', () => {
      if (dialog.contains(toast) && toast) {
        toast.classList.remove('is-visible')
        document.body.append(toast)
      }
    })
  }

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return
    const trigger = event.target.closest<HTMLElement>('[data-open],[data-close],[data-copy]')
    if (!trigger || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const { open, copy } = trigger.dataset
    if (open) {
      event.preventDefault()
      openDialog(open)
    } else if (copy) {
      void copyText(copy)
    } else {
      const dialog = trigger.closest('dialog')
      if (dialog) closeDialog(dialog)
    }
  })
}

export function setupDropdowns() {
  for (const dropdown of document.querySelectorAll<HTMLElement>('[data-dropdown]')) {
    const trigger = dropdown.querySelector<HTMLButtonElement>('[data-popover]')
    const panel = dropdown.querySelector<HTMLElement>('.popover')
    if (!trigger || !panel) continue
    const toggle = (open: boolean) => {
      panel.hidden = !open
      trigger.setAttribute('aria-expanded', String(open))
    }
    trigger.addEventListener('click', () => {
      toggle(Boolean(panel.hidden))
    })
    panel.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('button')) {
        toggle(false)
        trigger.focus({ preventScroll: true })
      }
    })
    dropdown.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !panel.hidden) {
        toggle(false)
        trigger.focus()
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        toggle(true)
        const choices = [...panel.querySelectorAll('button')]
        const active = choices.findIndex((item) => item === document.activeElement)
        const step = event.key === 'ArrowDown' ? 1 : -1
        choices[
          active === -1 && step < 0
            ? choices.length - 1
            : (active + step + choices.length) % choices.length
        ]?.focus()
      }
    })
    const dismiss = (event: Event) => {
      if (!panel.hidden && event.target instanceof Node && !dropdown.contains(event.target))
        toggle(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
  }
}
