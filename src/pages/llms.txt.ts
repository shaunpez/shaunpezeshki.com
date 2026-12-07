import type { APIRoute } from "astro"
import { CATEGORY_INFO, PERSON, SITE, categoryUrl, getCategories, getPublishedPosts, postUrl } from "../lib/posts"

// /llms.txt (llmstxt.org): a plain-text map of the site for AI assistants, rebuilt with every deploy.
export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts()
  const lines = [
    `# ${SITE.title}`,
    "",
    `> ${PERSON.description} Based in Columbus, Ohio. Founder of Up High Studio. He also writes Threads of Perspective, personal essays on identity, community, work and technology.`,
    "",
    "## Pages",
    "",
    `- [About](${SITE.url}/about/): who Shaun is and what he works on`,
    `- [Contact](${SITE.url}/chat-with-shaun/): book a coffee chat or send an email`,
    `- [All stories](${SITE.url}/blog/): every essay, newest first`,
    `- [RSS feed](${SITE.url}/rss.xml)`,
  ]
  for (const category of getCategories(posts)) {
    const intro = CATEGORY_INFO[category]?.intro
    lines.push("", `## ${category}`, "", `[${category} stories](${SITE.url}${categoryUrl(category)})${intro ? `: ${intro}` : ""}`, "")
    for (const post of posts.filter(post => post.data.category === category)) {
      lines.push(`- [${post.data.title}](${SITE.url}${postUrl(post)}): ${post.data.excerpt}`)
    }
  }
  return new Response(`${lines.join("\n")}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
