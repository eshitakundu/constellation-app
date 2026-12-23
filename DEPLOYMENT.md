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

If you ever add analytics or ads, update `frontend/privacy.html` first. Any third-party script can read the names in a shared link.

To rebuild the pictures in `frontend/images/` and `docs/preview.png`, serve the site on port 8080 and run `node tools/make-images.cjs`.
