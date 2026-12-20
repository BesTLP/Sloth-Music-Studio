import { describe, expect, it } from 'vitest';
import { sanitizeAuthorHtml } from '../src/data/accessGuard';

describe('PRD Sec 13 HTML Source Editor Sanitization', () => {
  it('strips script tags, inline event handlers, and javascript URLs while keeping safe formatting', () => {
    const dirty = `
      <h3>鸟鸣动机</h3>
      <p onclick="alert('xss')"><strong>强调正文</strong> 与 <em>斜体术语</em></p>
      <a href="javascript:alert(1)" onmouseover="steal()">Bad Link</a>
      <script>window.__hacked = true;</script>
      <img src="x" onerror="alert(2)" />
    `;
    const clean = sanitizeAuthorHtml(dirty);

    expect(clean).toContain('<h3>鸟鸣动机</h3>');
    expect(clean).toContain('<strong>强调正文</strong>');
    expect(clean).toContain('<em>斜体术语</em>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('onmouseover');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('javascript:');
  });
});
