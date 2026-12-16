import type { Element, Root } from 'hast'
import { toText } from 'hast-util-to-text'
import { SKIP, visit } from 'unist-util-visit'

function codeBlock(pre: Element): Element {
  const language = pre.properties['data-language'] ?? pre.properties.dataLanguage
  return {
    type: 'element',
    tagName: 'div',
    properties: { className: ['code-block'] },
    children: [
      {
        type: 'element',
        tagName: 'div',
        properties: { className: ['code-header'] },
        children: [
          {
            type: 'element',
            tagName: 'span',
            properties: {},
            children: [{ type: 'text', value: typeof language === 'string' ? language : 'text' }],
          },
        ],
      },
      pre,
    ],
  }
}

export function enhanceMarkdown() {
  return (tree: Root) => {
    visit(tree, 'element', (node, index, parent) => {
      if (index === undefined || !parent) return
      if (node.tagName === 'input' && node.properties.type === 'checkbox') {
        node.properties.ariaLabel = toText(parent).trim() || '任务状态'
      }
      // 首次绘制就留出工具栏位置，脚本只负责绑定复制按钮。
      if (
        node.tagName === 'pre' &&
        node.children.some((child) => child.type === 'element' && child.tagName === 'code')
      ) {
        parent.children[index] = codeBlock(node)
        return SKIP
      }
      return
    })
  }
}
