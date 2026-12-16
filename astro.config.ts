import { unified } from '@astrojs/markdown-remark'
import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'
import { site } from './src/site'
import { enhanceMarkdown } from './src/lib/markdown'

export default defineConfig({
  site: site.origin,
  base: site.base,
  trailingSlash: 'always',
  output: 'static',
  prerenderConflictBehavior: 'error',
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [sitemap()],
  markdown: {
    processor: unified({
      smartypants: false,
      rehypePlugins: [enhanceMarkdown],
      remarkRehype: {
        footnoteLabel: '脚注',
        footnoteBackLabel: (index: number) => `返回第 ${index + 1} 条引用`,
      },
    }),
    shikiConfig: {
      themes: { light: 'github-light-high-contrast', dark: 'github-dark' },
      defaultColor: false,
    },
  },
})
