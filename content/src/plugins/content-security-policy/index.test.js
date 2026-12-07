// SPDX-FileCopyrightText: 2026 SAP SE or an SAP affiliate company and terraform-landingpage-for-btp contributors
//
// SPDX-License-Identifier: CC-BY-4.0

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { policy, validateHtml } = require('./index');

const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
const themeScript = '!function(){const t=document.createElement("script");t.type="application/json",t.setAttribute("data-ui5-config","");let e="sap_horizon";try{"dark"===window.localStorage.getItem("theme")&&(e="sap_horizon_dark")}catch{}t.innerHTML=JSON.stringify({theme:e}),document.head.appendChild(t)}()';
const page = (content) => `<!doctype html><html><head>${meta}${content}</head><body></body></html>`;

test('allows the reviewed theme script and inert JSON data', () => {
  validateHtml(page(`<script>${themeScript}</script><script type="application/ld+json">{"name":"docs"}</script>`));
});

test('rejects new inline scripts and changes to an approved script', () => {
  for (const source of ['alert(1)', `${themeScript};alert(1)`]) {
    assert.throws(() => validateHtml(page(`<script>${source}</script>`)), /Unreviewed inline script/);
  }
  assert.throws(() => validateHtml(page('<script type="application/json">{}</script><script>alert(1)</script>')), /Unreviewed inline script/);
});

test('rejects missing, late, duplicate, misplaced and weakened policies', () => {
  for (const html of [
    '<html><head></head><body></body></html>',
    `<html><head><script src="/app.js"></script>${meta}</head></html>`,
    `<html><head><link rel="stylesheet" href="/app.css">${meta}</head></html>`,
    page(meta),
    `<html><head></head><body>${meta}</body></html>`,
    page('').replace("script-src 'self'", "script-src 'unsafe-inline' 'self'"),
  ]) {
    assert.throws(() => validateHtml(html), /CSP/);
  }
});

test('rejects inline event handlers even when HTML uses uppercase attributes', () => {
  assert.throws(() => validateHtml(page('<script src="/app.js" ONLOAD="alert(1)"></script>')), /Inline event handlers/);
});
