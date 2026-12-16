import { site } from '../site'
import { absolute } from '../lib/paths'

const origin = 'https://giscus.app'

function theme() {
  const mode = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  return location.origin === site.origin ? absolute(`giscus-${mode}.css`) : mode
}

function setupComments(root: HTMLElement) {
  const status = root.querySelector('[data-comment-status]')
  const retry = root.querySelector<HTMLButtonElement>('[data-retry]')
  const link = document.querySelector<HTMLAnchorElement>('[data-discussion-link]')
  const thread = root.dataset.thread
  if (!status || !retry || !thread || !link) return
  const frame = () => root.querySelector<HTMLIFrameElement>('iframe.giscus-frame')
  let timeout: number | undefined
  let mounted = false
  let loaded = false
  let received = false

  const fail = () => {
    window.clearTimeout(timeout)
    delete root.dataset.ready
    status.textContent = '评论区暂时无法连接，也可以前往 GitHub 讨论区。'
    retry.hidden = false
  }
  const ready = () => {
    received = true
    if (!loaded) return
    window.clearTimeout(timeout)
    root.dataset.ready = 'true'
  }
  const updateTheme = () => {
    frame()?.contentWindow?.postMessage({ giscus: { setConfig: { theme: theme() } } }, origin)
  }

  window.addEventListener('message', (event: MessageEvent<unknown>) => {
    const data = event.data
    if (
      event.origin !== origin ||
      event.source !== frame()?.contentWindow ||
      !data ||
      typeof data !== 'object' ||
      !('giscus' in data)
    )
      return
    const value = data.giscus
    if (!value || typeof value !== 'object') return
    if ('error' in value && typeof value.error === 'string') {
      // 首条留言提交后才会创建讨论，找不到讨论属于正常的空状态。
      if (value.error.includes('Discussion not found')) ready()
      else fail()
      return
    }
    if (
      'resizeHeight' in value &&
      typeof value.resizeHeight === 'number' &&
      value.resizeHeight > 0 &&
      retry.hidden
    )
      ready()
    if (
      'discussion' in value &&
      value.discussion &&
      typeof value.discussion === 'object' &&
      'url' in value.discussion &&
      typeof value.discussion.url === 'string' &&
      value.discussion.url.startsWith(`https://github.com/${site.comments.repo}/discussions/`)
    ) {
      link.href = value.discussion.url
      ready()
    }
  })
  document.addEventListener('themechange', updateTheme)

  const mount = () => {
    if (mounted) return
    mounted = true
    const script = document.createElement('script')
    script.src = `${origin}/client.js`
    script.async = true
    script.crossOrigin = 'anonymous'
    Object.assign(script.dataset, site.comments, {
      mapping: 'specific',
      term: thread,
      strict: '1',
      lang: 'zh-CN',
      reactionsEnabled: '1',
      emitMetadata: '1',
      inputPosition: 'top',
      theme: theme(),
    })
    timeout = window.setTimeout(fail, 15000)
    script.addEventListener('error', fail)
    script.addEventListener('load', () => {
      const iframe = frame()
      if (!iframe) {
        fail()
        return
      }
      iframe.title = 'GitHub 评论'
      iframe.addEventListener('load', () => {
        loaded = true
        if (received) ready()
        if (theme() !== script.dataset.theme) updateTheme()
      })
    })
    root.append(script)
  }

  retry.addEventListener('click', () => {
    // 外部脚本会在页面上注册消息监听器，完整重试可以避免重复监听。
    history.replaceState(null, '', '#comments')
    location.reload()
  })
  if (
    new URL(location.href).searchParams.has('giscus') ||
    typeof IntersectionObserver !== 'function'
  ) {
    mount()
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        mount()
      },
      { rootMargin: '400px' },
    )
    observer.observe(root)
  }
}

const comments = document.querySelector<HTMLElement>('[data-comments]')
if (comments) setupComments(comments)
