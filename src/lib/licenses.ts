export const licenseIds = [
  'CC-BY-4.0',
  'CC-BY-SA-4.0',
  'CC-BY-ND-4.0',
  'CC-BY-NC-4.0',
  'CC-BY-NC-SA-4.0',
  'CC-BY-NC-ND-4.0',
  'all-rights-reserved',
] as const

export type LicenseId = (typeof licenseIds)[number]
export const defaultLicense = 'CC-BY-4.0' satisfies LicenseId

export function articleLicense(id: LicenseId = defaultLicense) {
  if (id === 'all-rights-reserved') return { label: '保留所有权利', url: undefined }
  const terms = id.replace(/^CC-/, '').replace(/-4\.0$/, '')
  return {
    label: `CC ${terms} 4.0`,
    url: `https://creativecommons.org/licenses/${terms.toLowerCase()}/4.0/`,
  }
}
