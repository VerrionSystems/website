# Verrion Systems Website

## Corporate homepage (V14)

The new general homepage is in [V14](V14/README.md). The Pages workflow validates the existing V12 PCS artifact and assembles the final static site in `V14/root-dist/`; PCS is preserved at `/pcs/`, with its original source intact. Existing legal routes remain unchanged. The V12 production documentation below is retained for PCS maintenance and history.

Public website for Verrion Systems and Pharma Compliance Suite. **V12** (V11 with the whole hero on the first desktop screen: the opening statement lies over the top of the hero instead of pushing it down) replaces V11 on the live domain. Dawid's merge of its release pull request is the approval. Deployment completion must be established separately from the workflow and public-site checks.

## Production source and artifact

The production source is [`V12/site/`](V12/site/). It builds a clean, ignored static artifact at `V12/site/root-dist/`. The existing [Deploy GitHub Pages workflow](.github/workflows/deploy-pages.yml) installs, builds and tests that source, then uploads **only this artifact**. GitHub Pages must use GitHub Actions as its publishing source.

The artifact contains eight HTML files, runtime assets, self-hosted fonts and the approved hosting files (`CNAME`, `.nojekyll`, `.htaccess`, favicon, robots, sitemap and `llms.txt`). It is a static Pages site: no server runtime is required, and the live site makes no third-party requests (fonts are self-hosted). Repository-root publication is unsupported. Historical V2/V3/V4 builds, the V5 exploration, design studies, QA records, package metadata and repository instructions must never be included in the Pages artifact. Checked-in root pages are historical compatibility snapshots, not the publishing source.

V11 (`V11/site/`) is retained unchanged as the previous production source, with V10 (`V10/site/`), V8 (`V8/site/`), V7 (`V7/site/`), V6 (`V6/site/`) and V4 Human Practice (`V4/site/`) before it.

## Build and check

From the repository root, using Node.js 22:

```bash
cd V12/site
npm ci
npm run build:pages
npm test
```

`build:pages` builds the pages, adds the legacy entry points, images and hosting files, then checks the artifact allowlist and asset references. The tests cover legacy links, the anchors they resolve to, and rejection of unexpected publication files, source maps, third-party font requests, missing assets and symlinks. Run the build before the tests because the publication checks inspect its output.

For a local preview of the actual artifact:

```bash
python3 -m http.server 4177 --bind 127.0.0.1 --directory root-dist
```

Open [the local preview](http://127.0.0.1:4177/). See [`V12/site/README.md`](V12/site/README.md) for maintenance context.

## Public routes

| Route | Behaviour |
|---|---|
| `/` and `/index.html` | V12 homepage |
| `/deviation-companion.html` | Compatibility entry to Deviation Companion in the module catalogue |
| `/deviation.html` | Compatibility entry to Deviation Investigator |
| `/capa.html` | Compatibility entry to CAPA |
| `/sop-intelligence.html` | Compatibility entry to the independent SOP workflow |
| `/privacy.html` | Retained Privacy Notice |
| `/terms.html` | Retained Terms of Use |
| `/data-handling.html` | Retained Data Handling Summary |
| `/llms.txt` | Plain-text summary for language-model tools (not a page, and not in the sitemap) |

The four module HTML files forward visitors to the corresponding homepage content. Recognised legacy `?item=` values, V3 anchors (`#portfolio`, `#controls`, `#why`, `#pilot`) and V4 anchors (`#approach`, `#deviation-workflow`, `#case-study`, `#sop-workflow`, `#hp-stage-…`) remain supported. Legal text, dates and section anchors are retained unchanged from V3/V4, in V6–V12 presentation. Since V11 the legal text is pre-rendered into the HTML.

## Release verification

The canonical domain remains [www.verrionsystems.com](https://www.verrionsystems.com/). After an authorised release, confirm that the Pages workflow succeeded for the intended commit and inspect the public homepage, all eight HTML entry points, legal pages and legacy links. Verify the hero, responsive navigation, walkthrough behaviour, link preview, the phone layouts (portrait and landscape), the opening statement (on a desktop, over the top of the hero, scrolling off before the facts cross), the three column-photo clips and `/llms.txt` on the deployed site. Build success alone does not establish deployment or public-site behaviour.
