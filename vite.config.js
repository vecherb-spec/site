import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { site } from "./site.config.js";

const root = dirname(fileURLToPath(import.meta.url));

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function pagePath(filename = "") {
  const name = filename.replaceAll("\\", "/");
  if (name.endsWith("privacy.html")) return "/privacy.html";
  if (name.endsWith("404.html")) return "/404.html";
  return "/";
}

function tokensFor(pathname) {
  const origin = site.siteUrl.replace(/\/$/, "");
  const canonical = `${origin}${pathname}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: site.brand,
    alternateName: site.brandRu,
    description: site.description,
    url: `${origin}/`,
    image: `${origin}/og.png`,
    telephone: site.phoneE164,
    email: site.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "ул. Свободы, 22с1",
      addressLocality: "Москва",
      addressCountry: "RU",
    },
    sameAs: [site.telegramUrl],
  };

  return {
    __BRAND_RU__: esc(site.brandRu),
    __BRAND__: esc(site.brand),
    __DESCRIPTOR__: esc(site.descriptor),
    __DESCRIPTION__: esc(site.description),
    __CANONICAL__: esc(canonical),
    __OG_IMAGE__: esc(`${origin}/og.png`),
    __PHONE_E164__: esc(site.phoneE164),
    __PHONE__: esc(site.phoneDisplay),
    __EMAIL__: esc(site.email),
    __TELEGRAM_URL__: esc(site.telegramUrl),
    __TELEGRAM__: esc(site.telegramHandle),
    __ADDRESS__: esc(site.address),
    __MAP_URL__: esc(site.mapUrl),
    __PARTNER_URL__: esc(site.partner.url),
    __PARTNER_NAME__: esc(site.partner.name),
    __JSON_LD__: JSON.stringify(jsonLd).replaceAll("<", "\\u003c"),
  };
}

function apply(html, pathname) {
  let out = html;
  for (const name of ["header", "footer", "metrika"]) {
    const partial = readFileSync(resolve(root, `src/partials/${name}.html`), "utf8");
    out = out.replaceAll(`<!--INCLUDE:${name}-->`, partial.trim());
  }
  const map = tokensFor(pathname);
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  for (const key of keys) out = out.replaceAll(key, map[key]);
  return out;
}

function writeSeoFiles() {
  const origin = site.siteUrl.replace(/\/$/, "");
  writeFileSync(
    resolve(root, "public/robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
  );
  writeFileSync(
    resolve(root, "public/sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${origin}/</loc></url>\n  <url><loc>${origin}/privacy.html</loc></url>\n</urlset>\n`,
  );
}

export default defineConfig({
  plugins: [
    {
      name: "vecher-site",
      buildStart: writeSeoFiles,
      configureServer: writeSeoFiles,
      transformIndexHtml: {
        order: "pre",
        handler(html, ctx) {
          const filename = ctx?.filename || ctx?.path || "";
          return apply(html, pagePath(filename));
        },
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        privacy: resolve(root, "privacy.html"),
        notFound: resolve(root, "404.html"),
      },
    },
  },
  server: {
    port: 5173,
    proxy: { "/api": "http://127.0.0.1:8088" },
  },
  preview: {
    port: 4173,
    proxy: { "/api": "http://127.0.0.1:8088" },
  },
});
