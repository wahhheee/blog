const prefix = 'blog:'

export function read(key: string): string | null {
  try {
    return localStorage.getItem(prefix + key)
  } catch {
    return null
  }
}

export function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(prefix + key, value)
    return true
  } catch {
    return false
  }
}

export function readList<T>(key: string, valid: (item: unknown) => item is T): T[] {
  try {
    const parsed: unknown = JSON.parse(read(key) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(valid) : []
  } catch {
    return []
  }
}
