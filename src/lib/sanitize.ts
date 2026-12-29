export function escapeHtml(input: string): string {
  if (typeof input !== 'string') return ''
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const TAG_PATTERN = /<[^>]*>/g
const ON_ATTRIBUTE_PATTERN = /(\s|^)on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi

export function sanitizeText(input: string): string {
  if (typeof input !== 'string') return ''
  return input
    .replace(TAG_PATTERN, '')
    .replace(ON_ATTRIBUTE_PATTERN, '$1')
    .replace(/javascript\s*:/gi, '')
    .trim()
}

export function sanitizeUrl(input: string): string {
  if (typeof input !== 'string') return ''
  const trimmed = input.trim()
  if (trimmed === '') return ''
  const probe = trimmed
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, '')
    .toLowerCase()
  if (/^(javascript|vbscript|data|file):/.test(probe)) return ''
  return trimmed
}
