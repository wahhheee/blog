import { site } from '../site.ts'

/** 在根域名和项目站点上共用同一套路径规则。 */
export function pathTo(path = ''): string {
  return `${site.base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

export function absolute(path = ''): string {
  return new URL(pathTo(path), site.origin).href
}

export function postPath(id: string): string {
  return pathTo(`posts/${id}/`)
}

export function tagPath(tag: string): string {
  return pathTo(`archive/?tag=${encodeURIComponent(tag)}`)
}
