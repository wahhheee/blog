export interface SearchItem {
  title: string
  href: string
  description: string
  label: string
  tags: string[]
  text: string
}

export function keywords(query: string): string[] {
  return [...new Set(query.toLowerCase().trim().split(/\s+/u).filter(Boolean))]
}

function score(item: SearchItem, terms: string[]): number {
  const title = item.title.toLowerCase()
  const tags = item.tags.map((tag) => tag.toLowerCase())
  const description = item.description.toLowerCase()
  const body = item.text.toLowerCase()
  let result = 0
  for (const term of terms) {
    if (term.startsWith('#')) {
      if (!tags.some((tag) => tag.includes(term.slice(1)))) return 0
      result += 5
    } else if (title === term) result += 12
    else if (title.includes(term)) result += 8
    else if (tags.includes(term)) result += 6
    else if (description.includes(term)) result += 4
    else if (tags.some((tag) => tag.includes(term))) result += 3
    else if (body.includes(term)) result += 1
    else return 0
  }
  return result
}

export function search(items: SearchItem[], terms: string[]) {
  if (terms.length === 0) return items
  return items
    .map((item) => ({ item, relevance: score(item, terms) }))
    .filter(({ relevance }) => relevance > 0)
    .sort((a, b) => b.relevance - a.relevance)
    .map(({ item }) => item)
}

export function excerpt(item: SearchItem, terms: string[]): string {
  const text = item.text.replace(/\s+/gu, ' ')
  for (const term of terms) {
    if (item.title.toLowerCase().includes(term) || item.description.toLowerCase().includes(term))
      continue
    const index = text.toLowerCase().indexOf(term)
    if (index < 0) continue
    const start = Math.max(0, index - 22)
    const end = index + term.length + 50
    return (start ? '…' : '') + text.slice(start, end) + (text.length > end ? '…' : '')
  }
  return item.description
}
