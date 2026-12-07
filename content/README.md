# Landing Page for Terraform on SAP Business Technology Platform


This page serves as a central landing page for all things Terraform and OpenTofu on SAP BTP. It helps you to get all relevant links and information about Terraform and OpenTofu on SAP BTP.

We will continuously update the page to add new links that help you in your journey with Terraform/OpenTofu on SAP BTP. We welcome your feedback to enhance the guidelines even further.

The [GitHub Pages documentation website](https://github.com/SAP-docs/terraform-landingpage-for-btp) is built with :blue_heart: using [Docusaurus 3](https://docusaurus.io/), a modern static website generator.

## Content Security Policy

Production pages include a CSP meta tag before scripts and resource loads. The
policy in `src/plugins/content-security-policy/index.js` allows same-origin
JavaScript and the exact SHA-256 hashes of three reviewed inline scripts: UI5
theme initialization, Docusaurus theme initialization, and the homepage base-URL
diagnostic. Inline event handlers and `eval` are blocked. Inline styles remain
allowed for React, UI5 and charts; images and fonts may also use data URLs.
UI5's versioned SAP font directory on jsDelivr is allowed only for fonts.
Objects, embedded frames, forms and document base-URL overrides are blocked.

Every production build checks every generated HTML page for the policy, its
placement, inline event handlers, and unreviewed inline scripts. If an upgrade
changes a script, the build prints the page and new hash. Inspect the complete
emitted script in `build/`, compare it with its source, and update only the
reviewed hash. Do not automatically allow every script found in the output.
When upgrading UI5, also check whether its versioned font directory changed.
Rebuild, then check navigation, local search, themes and charts with
`npm run serve`; browser consoles should show no CSP violations. `npm test`
includes regression tests for the build check. The development server omits
the policy because its hot-reload tooling has different requirements.

GitHub Pages cannot set custom response headers. A meta CSP cannot enforce
`frame-ancestors`, and a meta `X-Frame-Options` is ineffective, so this change
does not prevent other sites from framing this site. `frame-src 'none'` controls
frames loaded by this site, not who can embed it. Framing protection needs a
host or proxy that sets response headers. CSP also does not prevent malicious
code in an allowed bundle or a compromised build from running.
