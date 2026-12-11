# Verrion Systems cinematic homepage

The Pages workflow publishes `V16/root-dist` from `main`. Pull requests build and test the same files without deploying. V16 replaces the corporate homepage and carries over the Voice site, support and privacy pages unchanged from V15.

## Run locally

From the repository root, use Node 22 and Chrome.

```sh
(cd V12/site && npm ci && npm run build:pages && npm test)
node V14/build.mjs && node V14/test.mjs
node V15/build.mjs && node --test V15/test.mjs
node V16/build.mjs && node --test V16/test.mjs
python3 -m http.server 4196 --bind 127.0.0.1 --directory V16/root-dist
```

Open [Athlif](http://127.0.0.1:4196/) or [Verrion Voice](http://127.0.0.1:4196/?product=voice). Choose a thumbnail, use the arrows or swipe to change products. **Try the demo** opens the corresponding interactive example. The watch film loads on request. The Voice example uses sample text and never requests the microphone.

## Maintenance

- V16 imports the V15 product catalogue and extends its existing browser module. Keep the tab, scene, example and copy-control IDs in sync with that module. The V16 tests exercise these integration points.
- Add story copy and a photograph in `build.mjs` for each product. The two generated campaign photographs are illustrative. The thumbnails and interactive close-ups use the existing product media.
- The build copies only the listed V16 runtime files into the Pages artifact alongside the existing site. The local Bodoni Moda italic typeface comes from Fontsource 5.3.1 under the [SIL Open Font License](media/bodoni-moda-OFL.txt).
