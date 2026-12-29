import { describe, it, expect } from 'vitest'
import { escapeHtml, sanitizeText, sanitizeUrl } from '../sanitize'

describe('sanitize', () => {
  it('sanitize script tag removes <script> payloads (sanitize strips script/on*/javascript:)', () => {
    const out = sanitizeText('<script>alert("XSS")</script>')
    expect(out).not.toContain('<script')
    expect(out).not.toContain('</script>')
  })

  it('sanitize on-attribute strips inline event handlers', () => {
    const out = sanitizeText('hello onerror=alert(1) world')
    expect(out).not.toContain('onerror')
    expect(out).toContain('hello')
    expect(sanitizeText('<img src=x onerror=alert(1)>')).toBe('')
  })

  it('sanitize javascript url neutralizes javascript: links', () => {
    expect(sanitizeUrl('javascript:alert(1)')).toBe('')
    expect(sanitizeUrl('JaVaScRiPt:alert(1)')).toBe('')
    expect(sanitizeUrl('https://example.com/a')).toBe('https://example.com/a')
  })

  it('escapeHtml encodes special characters', () => {
    expect(escapeHtml('<b>&"x"</b>')).toBe('&lt;b&gt;&amp;&quot;x&quot;&lt;/b&gt;')
  })
})
