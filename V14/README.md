# Verrion Systems corporate site

The general corporate homepage is sourced from `index.html`. The existing V12 PCS source is retained unchanged in `V12/site/` and its validated static homepage can be restored later. PCS is temporarily withdrawn from public deployment. The general homepage does not feature product names.

Build:
```sh
(cd V12/site && npm ci && npm run build:pages && npm test)
node V14/build.mjs && node V14/test.mjs
```

Preview `V14/root-dist/` with a local static server. Existing PCS legal routes remain in source history; the published company privacy notice is general and distinct from app privacy policies. Confirm the registered-office address before approving publication. The address in the proposed footer is the same registered-office address already used in V12 structured data. No domain, Play account, or external service changes are part of this release.

## Verrion Voice

The approved product preview is published from `V14/voice/` at `/voice/`; support and current Android privacy policy have dedicated paths. Future billing provider details and Play submission remain separate gates.

## Temporary PCS withdrawal (6 December 2026)

The entire PCS website source remains unchanged in V12 and all earlier Git history, including the pre-withdrawal release f21afbc. The production artifact now copies only the company homepage, generic website privacy notice, hosting files, and reviewed Voice runtime. Old PCS pages, product legal routes, media and redirects are not published; requests to them return a normal 404. Crawl access is kept open so search engines can see removal. Restore by intentionally reinstating PCS publication in a future reviewed PR; do not roll back later Voice changes.
