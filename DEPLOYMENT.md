# Deploying to Cloudflare Pages

1. In Cloudflare, open **Workers & Pages**, create a **Pages** project, and connect `eshitakundu/constellation-app`.
2. Use the `main` production branch with:
   - Framework preset: **None**
   - Root directory: empty
   - Build command: `exit 0`
   - Build output directory: `frontend`
3. Deploy. Each push to `main` then publishes on its own.

There is no server code, build, or secret.

After a deploy, try a name, a saved picture, a shared link, the star map, and a made-up address (which should show the 404 page).

If you ever add analytics or ads, update `frontend/privacy.html` first. Any third-party script can read the names in a shared link. The `Content-Security-Policy` in `frontend/_headers` blocks them until you allow their address.

## Rebuilding pictures and data

These two need [Playwright](https://playwright.dev) and the site running on port 8080. Both overwrite files in place.

- `node tools/make-images.cjs` makes the two example posters (`nights.jpg`, `birth.jpg`), the link previews (`og.jpg`, `og-star-map.jpg`), and `docs/preview.png`.
- `node tools/make-book.cjs` makes the parchment, border, initials, tailpiece, margin drawings, and cover.

No script here makes the other pictures in `frontend/images/`, so keep those files.

`node tools/make-data.cjs <d3-celestial folder> <city-timezones folder>` makes `frontend/data/` from those two npm packages, unpacked. The current files came from versions 0.7.35 and 1.3.4.
