# Verrion Systems corporate site

The general corporate homepage is sourced from `index.html`. The existing V12 PCS source is retained unchanged in `V12/site/` and its validated static homepage is preserved at `/pcs/`. PCS media/assets remain available and old module URL entry points redirect to the matching PCS section. The general homepage does not feature product names.

Build:
```sh
(cd V12/site && npm ci && npm run build:pages && npm test)
node V14/build.mjs && node V14/test.mjs
```

Preview `V14/root-dist/` with a local static server. Existing PCS legal routes are retained verbatim; these are not new app privacy policies. Confirm the registered-office address before approving publication. The address in the proposed footer is the same registered-office address already used in V12 structured data. No domain, Play account, or external service changes are part of this release.

## Verrion Voice

The approved product preview is published from `V14/voice/` at `/voice/`; support and pre-release privacy information have dedicated paths. Final privacy notice and Play submission remain separate gates. The private full privacy draft is not included in the Pages artifact.
