const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const site = path.join(__dirname, "../frontend");
const origin = "https://constellation.eshita.dev";
const read = (file) => fs.readFileSync(path.join(site, file), "utf8");
const files = fs.readdirSync(site);
const pages = files.filter((f) => f.endsWith(".html"));

// The file Cloudflare Pages serves at an address: /about is about.html.
const served = (address) => {
  const name = decodeURI(address).slice(1) || "index.html";
  return [name, `${name}.html`].find((f) =>
    fs.statSync(path.join(site, f), { throwIfNoEntry: false })?.isFile(),
  );
};

test("every link, script, style, and picture leads to a real file, and every # to a real id", () => {
  const html = /\s(?:href="|src="|content="(?=https:))([^"]*)"/g;
  const css = /url\(["']?([^"')]+)/g;
  for (const file of files.filter((f) => /\.(html|css)$/.test(f)))
    for (const [, ref] of read(file).matchAll(
      file.endsWith(".css") ? css : html,
    )) {
      // The 404 page shows at any address, so its links must not depend on it.
      const from = file === "404.html" ? "/no/such/page" : `/${file}`;
      const url = new URL(ref, origin + from);
      if (url.origin !== origin) continue;
      const target = ref.startsWith("#") ? file : served(url.pathname);
      assert.ok(target, `${file} points to ${ref}`);
      // With an = in it, the # is a shared poster and not a place on the page.
      const id = url.hash.slice(1);
      if (id && !id.includes("="))
        assert.match(read(target), RegExp(`\\sid="${id}"`), `${file}: ${ref}`);
    }
});
test("the sitemap lists every page that may be indexed, at its canonical address", () => {
  const listed = [...read("sitemap.xml").matchAll(/<loc>([^<]*)</g)];
  const canonical = pages
    .filter((page) => !/name="robots"\s+content="noindex/.test(read(page)))
    .map((page) => {
      const [, url] =
        read(page).match(/rel="canonical"\s+href="([^"]*)"/) ?? [];
      const slug = page === "index.html" ? "" : page.replace(".html", "");
      assert.equal(url, `${origin}/${slug}`, page);
      return url;
    });
  assert.deepEqual(listed.map(([, url]) => url).sort(), canonical.sort());
});
