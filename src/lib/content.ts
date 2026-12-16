export const postId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function dateInShanghai(date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function dateLabel(date: string): string {
  const [year, month, day] = date.split('-')
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`
}

export function isPublished(
  data: { draft: boolean; date: string },
  today = dateInShanghai(),
): boolean {
  return !data.draft && data.date <= today
}

// 中文按字、拼音文字按单词计数，代码标识符不会逐字符累计。
export function readingStats(text: string) {
  const han = text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu)?.length ?? 0
  const words =
    text
      .replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu, ' ')
      .match(/[\p{Letter}\p{Number}]+(?:[-'’_][\p{Letter}\p{Number}]+)*/gu)?.length ?? 0
  return { characters: han + words, minutes: Math.max(1, Math.ceil(han / 350 + words / 220)) }
}
