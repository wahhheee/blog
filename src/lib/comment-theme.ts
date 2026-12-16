import css from '../styles/giscus.css?raw'

export function commentTheme(mode: 'light' | 'dark') {
  const body = [
    `@import url('https://giscus.app/themes/${mode}.css');`,
    `:root { color-scheme: ${mode}; }`,
    css,
  ].join('\n')
  return new Response(body, { headers: { 'Content-Type': 'text/css; charset=utf-8' } })
}
