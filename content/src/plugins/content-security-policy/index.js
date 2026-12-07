// SPDX-FileCopyrightText: 2026 SAP SE or an SAP affiliate company and terraform-landingpage-for-btp contributors
//
// SPDX-License-Identifier: CC-BY-4.0

const { createHash } = require('node:crypto');
const { readdir, readFile } = require('node:fs/promises');
const path = require('node:path');
const { parse } = require('parse5');

// Reviewed, final minified scripts. Changes require review, not automatic approval.
const scriptHashes = [
  // Docusaurus homepage base-URL diagnostic.
  'sha256-NI4aGgHyz8cLQqx1HPYn+lIuOTlvzDj5NrY8h4bsTQg=',
  // init-ui5-theme.
  'sha256-blxvhN7ol5NHOWpJ/qZ1CA3CEYuhfUVp3pWIeG/egUo=',
  // Docusaurus theme and data-attribute initialization.
  'sha256-0xt7rjlfRsoD7aukiSWSNvMBWU159Lh5cl3WNaV1g+w=',
];

const policy = [
  "default-src 'self'",
  `script-src 'self' ${scriptHashes.map((hash) => `'${hash}'`).join(' ')}`,
  "script-src-attr 'none'",
  // React, UI5 and charts use inline styles; this does not allow inline scripts.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  // UI5's bundled theme references these SAP fonts; no CDN scripts are allowed.
  "font-src 'self' data: https://cdn.jsdelivr.net/npm/@sap-theming/theming-base-content@11.36.4/content/Base/baseLib/baseTheme/fonts/",
  "connect-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-src 'none'",
].join('; ');

function validateHtml(html) {
  let policyCount = 0;
  function visit(node) {
    const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]));
    if (node.tagName === 'meta' && attrs['http-equiv']?.toLowerCase() === 'content-security-policy') {
      if (node.parentNode.tagName !== 'head' || attrs.content !== policy) {
        throw new Error('CSP must match the configured policy and be in the head.');
      }
      policyCount += 1;
    }
    if (['script', 'link', 'style', 'img', 'iframe'].includes(node.tagName) && policyCount !== 1) {
      throw new Error('CSP must appear before scripts and resource loads.');
    }
    if (Object.keys(attrs).some((name) => name.startsWith('on'))) {
      throw new Error('Inline event handlers are forbidden by CSP.');
    }
    if (node.tagName === 'script' && !Object.hasOwn(attrs, 'src') &&
        !['application/json', 'application/ld+json'].includes(attrs.type?.toLowerCase())) {
      const source = node.childNodes.map((child) => child.value || '').join('');
      const hash = `sha256-${createHash('sha256').update(source).digest('base64')}`;
      if (!scriptHashes.includes(hash)) {
        throw new Error(`Unreviewed inline script (${hash}). Review the emitted script before updating scriptHashes.`);
      }
    }
    for (const child of node.childNodes || []) visit(child);
  }
  visit(parse(html));
  if (policyCount !== 1) throw new Error('Expected exactly one CSP meta tag.');
}

module.exports = function contentSecurityPolicy() {
  return {
    name: 'content-security-policy',
    async postBuild({ outDir }) {
      let pages = 0;
      async function checkDirectory(directory) {
        for (const entry of await readdir(directory, { withFileTypes: true })) {
          const file = path.join(directory, entry.name);
          if (entry.isDirectory()) {
            await checkDirectory(file);
          } else if (entry.name.endsWith('.html')) {
            try {
              validateHtml(await readFile(file, 'utf8'));
            } catch (error) {
              throw new Error(`${path.relative(outDir, file)}: ${error.message}`, { cause: error });
            }
            pages += 1;
          }
        }
      }
      await checkDirectory(outDir);
      if (pages === 0) throw new Error('No HTML pages found for CSP validation.');
      console.log(`CSP validated on ${pages} HTML pages.`);
    },
  };
};
module.exports.policy = policy;
module.exports.validateHtml = validateHtml;
