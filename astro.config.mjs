import fs from "node:fs"
import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"

const site = "https://shaunpezeshki.com"

// Story URL → last edit ("updated", else "date"), read from frontmatter so the sitemap can carry lastmod.
const field = (text, name) => text.match(new RegExp(`^${name}:\\s*"?([^"\\n]+)"?`, "m"))?.[1]
const lastmod = new Map(
  fs
    .readdirSync("src/blog")
    .filter(file => /^post-\d+\.md$/.test(file))
    .map(file => fs.readFileSync(`src/blog/${file}`, "utf8"))
    .filter(text => field(text, "date") && field(text, "slug"))
    .map(text => [
      `${site}/${field(text, "date").replaceAll("-", "/")}/${field(text, "slug")}/`,
      field(text, "updated") ?? field(text, "date"),
    ])
)

export default defineConfig({
  site,
  // Gatsby emitted /path/index.html; keep the same output so old links resolve.
  build: { format: "directory" },
  integrations: [
    // Only indexable pages: no styleguide, no legacy /page/N archive, no page 2+ of a category (all noindex).
    sitemap({
      filter: page => !/\/styleguide\/|\/page\/\d+\/|\/category\/[^/]+\/\d+\/$/.test(page),
      // Match the canonical tags: "+" in a path is listed as %2B, the form Cloudflare serves.
      serialize: item => {
        const day = lastmod.get(item.url)
        return { ...item, url: item.url.replaceAll("+", "%2B"), ...(day && { lastmod: `${day}T12:00:00.000Z` }) }
      },
    }),
  ],
})
