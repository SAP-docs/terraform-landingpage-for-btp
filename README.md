[![REUSE status](https://api.reuse.software/badge/github.com/SAP-docs/terraform-landingpage-for-btp)](https://api.reuse.software/info/github.com/SAP-docs/terraform-landingpage-for-btp) [![Deploy static content to Pages](https://github.com/SAP-docs/terraform-landingpage-for-btp/actions/workflows/deploy-to-gh-pages.yml/badge.svg)](https://github.com/SAP-docs/terraform-landingpage-for-btp/actions/workflows/deploy-to-gh-pages.yml) [![Periodic Link Checker](https://github.com/SAP-docs/terraform-landingpage-for-btp/actions/workflows/periodic-link-watcher.yml/badge.svg)](https://github.com/SAP-docs/terraform-landingpage-for-btp/actions/workflows/periodic-link-watcher.yml) [![CodeQL](https://github.com/SAP-docs/terraform-landingpage-for-btp/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/SAP-docs/terraform-landingpage-for-btp/actions/workflows/github-code-scanning/codeql)

# Terraform on SAP BTP Landing Page

## About this page

This repository serves as a central landing page for all things Terraform and OpenTofu on SAP BTP. It helps you to get all relevant links and information about Terraform and OpenTofu on SAP BTP.

Find a nicely rendered version of this page [here](https://sap-docs.github.io/terraform-landingpage-for-btp/).

## Statistics updates

The statistics workflow collects daily at 02:47 UTC using the code from `main`
and saves signed data commits on `stats-data`. Keep that branch: it holds daily
snapshots that have not yet been published. Manual workflow runs collect only.

On Mondays, the workflow opens a separate `stats-weekly-*` snapshot PR into
`main`. Merge that PR to publish the accumulated daily history. Its branch can
be deleted after merging; squash and rebase merges are supported. If a weekly
PR is still open, collection continues but publication waits until a subsequent
Monday after that PR is merged or closed. The next PR includes all accumulated
data. Each publication PR stays unchanged while awaiting review.

## Support, Feedback, Contributing

This project is open to feature requests/suggestions, bug reports etc. via [GitHub issues](https://github.com/SAP-docs/terraform-landingpage-for-btp/issues). Contribution and feedback are encouraged and always welcome. For more information about how to contribute, the project structure, as well as additional contribution information, see our [Contribution Guidelines](CONTRIBUTING.md).

## Code of Conduct

We as members, contributors, and leaders pledge to make participation in our community a harassment-free experience for everyone. By participating in this project, you agree to abide by its [Code of Conduct](https://github.com/SAP-docs/terraform-landingpage-for-btp?tab=coc-ov-file) at all times.

## Licensing

Copyright 2026 SAP SE or an SAP affiliate company and terraform-landingpage-for-btp contributors. Please see our [LICENSE](LICENSE) for copyright and license information. Detailed information including third-party components and their licensing/copyright information is available [via the REUSE tool](https://api.reuse.software/info/github.com/SAP-docs/terraform-landingpage-for-btp).
