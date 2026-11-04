#!/usr/bin/env node
// Checks a site's orbit-blog.json the way Orbit will, with no network calls and no dependencies.
//   node scripts/check-orbit-blog.mjs [repoRoot]
// Prints the next post path, a sample frontmatter and the sample live URL, or one line per problem (exit 1).
// Mirrors Orbit's src/lib/blog/contract.ts and render.ts; Orbit's tests run both on the same fixtures.
// Problems are fixed phrases with a field path: nothing from the file is echoed back.
import fs from "node:fs";
import path from "node:path";

export const CONTRACT_FILE = "orbit-blog.json";
const MAX_BYTES = 16 * 1024;
const MAX_IMAGE_BYTES = 2_000_000;
const MAX_FOLDER_ENTRIES = 1000;
const MAX_PATH = 200;
const AI_LABEL = "AI-generated image";

const ORBIT_FIELDS = ["title", "date", "slug", "category", "description", "image", "image_alt", "ai_label", "tags"];
const POST_TOKENS = ["n", "slug", "yyyy", "mm", "dd"];
const DATE_TOKENS = ["yyyy", "mm", "dd"];
const BLOCKED_TAGS = [
  "script", "style", "iframe", "object", "embed", "form", "input", "link", "meta", "base", "svg", "math",
  "frame", "frameset", "applet", "param", "noscript", "noembed", "noframes", "template", "xmp", "plaintext",
  "textarea", "title", "select", "button", "option", "portal", "html", "head", "body",
];
const BLOCKED_ATTRIBUTES = ["style", "srcdoc", "srcset", "formaction", "action", "ping", "background", "dynsrc", "lowsrc", "xmlns"];
const RESERVED_NAMES = ["__proto__", "constructor", "prototype"];

const SEGMENT_RE = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;
const FIELD_NAME_RE = /^[A-Za-z_][A-Za-z0-9_-]{0,40}$/;
const BRANCH_RE = /^[A-Za-z0-9_][A-Za-z0-9._/-]{0,99}$/;
const TAG_NAME_RE = /^[a-z][a-z0-9]{0,15}$/;
const ATTRIBUTE_NAME_RE = /^[a-z][a-z0-9-]{0,30}$/;
const LITERAL_FILE_RE = /^[A-Za-z0-9._-]+$/;
const TOKEN_RE = /\{([^{}]*)\}/g;

const M = {
  path: "must be a folder inside the repo: letters, digits, . _ - and /, no parent or hidden folders, at most 200 characters",
  tokens: "uses a token Orbit doesn't know, or one twice",
  postFile: "must be a file name ending .md or .mdx that uses {n} or {slug}",
  imageFile: "must be a file name ending .{ext} that uses {n} or {slug}",
  ref: "must hold {file} once, with only letters, digits, . _ - ~ / and leading parent folders",
  url: "must be a path starting with / that uses {n} or {slug}",
  site: "must be an https origin like https://example.com, with no path",
  branch: "must be a branch name",
  fieldName: "must be a field name: a letter or _, then letters, digits, _ or -",
  duplicateField: "maps two Orbit fields to one site field",
  fixedClash: "sets a field the map already writes",
  fixedValue: "must be text up to 200 characters, a whole number or true/false",
  fixedCount: "holds at most 10 fixed values",
  tag: "must be a lowercase HTML tag name Orbit allows",
  attribute: "must be a lowercase attribute name, never on* or style",
  duplicateTag: "lists a tag twice",
  duplicateCategory: "lists a category twice",
  mdxHtml: "must be empty for MDX posts",
  heroShown: "needs frontmatter.fields.image or images.body set to true",
  nNeeded: "uses {n}, but posts.file doesn't",
  slugNeeded: "uses {slug}, but neither posts.file nor frontmatter.fields.slug has it",
  dateNeeded: "uses a date token, but neither posts.file nor frontmatter.fields.date has it",
  unknown: "has a field Orbit doesn't know",
  type: "is missing or has the wrong type",
  tooBig: "is too long or too large",
  tooSmall: "is too short or too small",
  value: "is not an allowed value",
};

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isString = (v) => typeof v === "string";

/** Every {token} in the pattern, or null when a brace is stray, a token is unknown, or one repeats. */
function patternTokens(pattern, allowed) {
  const found = [];
  for (const m of pattern.matchAll(TOKEN_RE)) {
    if (!allowed.includes(m[1]) || found.includes(m[1])) return null;
    found.push(m[1]);
  }
  const rest = pattern.replace(TOKEN_RE, "");
  return rest.includes("{") || rest.includes("}") ? null : found;
}

function hasReservedKey(raw) {
  const stack = [raw];
  while (stack.length > 0) {
    const v = stack.pop();
    if (v === null || typeof v !== "object") continue;
    if (Array.isArray(v)) stack.push(...v);
    else for (const k of Object.keys(v)) {
      if (RESERVED_NAMES.includes(k)) return true;
      stack.push(v[k]);
    }
  }
  return false;
}

const repoPathOk = (p) => p.length <= MAX_PATH && p.split("/").every((s) => SEGMENT_RE.test(s));
const literalOk = (pattern) => LITERAL_FILE_RE.test(pattern.replace(TOKEN_RE, "x"));
const isBlockedAttribute = (a) => a.toLowerCase().startsWith("on") || BLOCKED_ATTRIBUTES.includes(a.toLowerCase());

function siteOk(s) {
  try {
    const u = new URL(s);
    return u.protocol === "https:" && u.origin === s && u.hostname.length > 0;
  } catch {
    return false;
  }
}

function refOk(r) {
  if (patternTokens(r, ["file"])?.length !== 1) return false;
  const rest = r.replace(/^(\.\.\/)+/, "").replace(/^\.?\//, "");
  return /^[A-Za-z0-9._~/-]*$/.test(rest.replace("{file}", "x")) && !rest.split("/").some((s) => s === "." || s === "..") && !rest.includes("//");
}

function urlOk(u) {
  const plain = u.replace(TOKEN_RE, "x");
  return /^\/[A-Za-z0-9._~/-]*$/.test(plain) && !plain.includes("//") && !plain.split("/").some((s) => s === "." || s === "..") && /\{(n|slug)\}/.test(u);
}

function branchOk(b) {
  return BRANCH_RE.test(b) && !b.includes("..") && !b.includes("//") && !b.endsWith("/") && !b.endsWith(".") && !b.endsWith(".lock") && !b.includes("@{");
}

/** Validates the text of an orbit-blog.json. Returns { ok: true, contract } with defaults filled, or { ok: false, problems }. */
export function checkContract(text) {
  if (text.length > MAX_BYTES || new TextEncoder().encode(text).length > MAX_BYTES) return { ok: false, problems: ["file: is over 16 KB"] };
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, problems: ["file: is not valid JSON"] };
  }
  if (!isObject(raw)) return { ok: false, problems: ["file: must be one JSON object"] };
  if (hasReservedKey(raw)) return { ok: false, problems: ["file: uses a reserved key"] };

  const problems = [];
  const add = (where, message) => problems.push(`${where}: ${message}`);
  const only = (obj, where, keys) => {
    if (Object.keys(obj).some((k) => !keys.includes(k))) add(where, M.unknown);
  };
  const str = (v, where, ok, message, max = MAX_PATH) => {
    if (!isString(v)) return add(where, M.type), false;
    if (v.length > max) return add(where, M.tooBig), false;
    if (!ok(v)) return add(where, message), false;
    return true;
  };

  only(raw, "file", ["version", "site", "branch", "posts", "images", "url", "frontmatter", "categories", "html"]);
  if (raw.version !== 1) add("version", raw.version === undefined ? M.type : M.value);

  let site = raw.site;
  if (isString(site) && site.endsWith("/") && site.length <= MAX_PATH) site = site.slice(0, -1);
  str(site, "site", siteOk, M.site);

  const branch = raw.branch === undefined ? "main" : raw.branch;
  if (!isString(branch) || !branchOk(branch)) add("branch", isString(branch) ? M.branch : M.type);

  const posts = raw.posts;
  if (!isObject(posts)) add("posts", M.type);
  else {
    only(posts, "posts", ["dir", "file"]);
    str(posts.dir, "posts.dir", repoPathOk, M.path, Infinity);
    if (str(posts.file, "posts.file", (f) => patternTokens(f, POST_TOKENS) !== null, M.tokens)) {
      const f = posts.file;
      if (!(literalOk(f) && /^[A-Za-z0-9_{]/.test(f) && /\.mdx?$/.test(f) && /\{(n|slug)\}/.test(f))) add("posts.file", M.postFile);
    }
  }

  const images = raw.images;
  if (!isObject(images)) add("images", M.type);
  else {
    only(images, "images", ["dir", "file", "ref", "required", "maxBytes", "body"]);
    str(images.dir, "images.dir", repoPathOk, M.path, Infinity);
    if (str(images.file, "images.file", (f) => patternTokens(f, [...POST_TOKENS, "ext"]) !== null, M.tokens)) {
      const f = images.file;
      if (!(literalOk(f) && /^[A-Za-z0-9_{]/.test(f) && f.endsWith(".{ext}") && /\{(n|slug)\}/.test(f))) add("images.file", M.imageFile);
    }
    str(images.ref, "images.ref", refOk, M.ref);
    for (const k of ["required", "body"]) if (images[k] !== undefined && typeof images[k] !== "boolean") add(`images.${k}`, M.type);
    const mb = images.maxBytes;
    if (mb !== undefined) {
      if (typeof mb !== "number" || !Number.isInteger(mb)) add("images.maxBytes", M.type);
      else if (mb < 1) add("images.maxBytes", M.tooSmall);
      else if (mb > MAX_IMAGE_BYTES) add("images.maxBytes", M.tooBig);
    }
  }

  if (str(raw.url, "url", (u) => patternTokens(u, POST_TOKENS) !== null, M.tokens) && !urlOk(raw.url)) add("url", M.url);

  const fm = raw.frontmatter;
  let fields = {};
  let fixed = {};
  if (!isObject(fm)) add("frontmatter", M.type);
  else {
    only(fm, "frontmatter", ["fields", "fixed"]);
    if (!isObject(fm.fields)) add("frontmatter.fields", M.type);
    else {
      fields = fm.fields;
      only(fields, "frontmatter.fields", ORBIT_FIELDS);
      if (fields.title === undefined) add("frontmatter.fields.title", M.type);
      for (const k of ORBIT_FIELDS) {
        const v = fields[k];
        if (v === undefined) continue;
        if (!isString(v)) add(`frontmatter.fields.${k}`, M.type);
        else if (!FIELD_NAME_RE.test(v) || RESERVED_NAMES.includes(v)) add(`frontmatter.fields.${k}`, M.fieldName);
      }
      const names = Object.values(fields).filter(isString);
      if (new Set(names).size !== names.length) add("frontmatter.fields", M.duplicateField);
    }
    if (fm.fixed !== undefined) {
      if (!isObject(fm.fixed)) add("frontmatter.fixed", M.type);
      else {
        fixed = fm.fixed;
        const keys = Object.keys(fixed);
        if (keys.some((k) => !FIELD_NAME_RE.test(k) || RESERVED_NAMES.includes(k))) add("frontmatter.fixed", M.fieldName);
        if (keys.length > 10) add("frontmatter.fixed", M.fixedCount);
        for (const v of Object.values(fixed)) {
          const ok = (isString(v) && v.length <= 200) || typeof v === "boolean" || Number.isSafeInteger(v);
          if (!ok) {
            add("frontmatter.fixed.*", M.fixedValue);
            break;
          }
        }
      }
    }
  }

  const cats = raw.categories;
  if (cats !== undefined) {
    if (!Array.isArray(cats)) add("categories", M.type);
    else if (cats.length < 1) add("categories", M.tooSmall);
    else if (cats.length > 100) add("categories", M.tooBig);
    else if (cats.some((c) => !isString(c) || c.length < 1 || c.length > 60)) add("categories.*", M.type);
    else if (new Set(cats).size !== cats.length) add("categories", M.duplicateCategory);
  }

  const html = raw.html === undefined ? { allow: [] } : raw.html;
  if (!isObject(html)) add("html", M.type);
  else {
    only(html, "html", ["allow"]);
    const allow = html.allow;
    if (!Array.isArray(allow)) add("html.allow", M.type);
    else if (allow.length > 40) add("html.allow", M.tooBig);
    else {
      allow.forEach((e, i) => {
        if (!isObject(e)) return add(`html.allow.${i}`, M.type);
        only(e, `html.allow.${i}`, ["tag", "attributes"]);
        if (!isString(e.tag) || !TAG_NAME_RE.test(e.tag) || BLOCKED_TAGS.includes(e.tag)) add(`html.allow.${i}.tag`, M.tag);
        const attrs = e.attributes === undefined ? [] : e.attributes;
        if (!Array.isArray(attrs)) add(`html.allow.${i}.attributes`, M.type);
        else if (attrs.length > 20) add(`html.allow.${i}.attributes`, M.tooBig);
        else if (attrs.some((a) => !isString(a) || !ATTRIBUTE_NAME_RE.test(a) || isBlockedAttribute(a))) add(`html.allow.${i}.attributes`, M.attribute);
      });
      const tags = allow.map((e) => (isObject(e) ? e.tag : undefined));
      if (new Set(tags).size !== tags.length) add("html.allow", M.duplicateTag);
    }
  }

  if (problems.length > 0) return { ok: false, problems: [...new Set(problems)].slice(0, 20) };

  // Cross-field rules, once every field has the right shape.
  const fileTokens = patternTokens(posts.file, POST_TOKENS);
  for (const [where, tokens] of [["url", patternTokens(raw.url, POST_TOKENS)], ["images.file", patternTokens(images.file, [...POST_TOKENS, "ext"])]]) {
    if (tokens.includes("n") && !fileTokens.includes("n")) add(where, M.nNeeded);
    if (tokens.includes("slug") && !fileTokens.includes("slug") && !fields.slug) add(where, M.slugNeeded);
    if (DATE_TOKENS.some((t) => tokens.includes(t) && !fileTokens.includes(t)) && !fields.date) add(where, M.dateNeeded);
  }
  const mapped = new Set(Object.values(fields));
  if (Object.keys(fixed).some((k) => mapped.has(k))) add("frontmatter.fixed", M.fixedClash);
  if (!fields.image && images.body !== true) add("images", M.heroShown);
  if (posts.file.endsWith(".mdx") && html.allow.length > 0) add("html.allow", M.mdxHtml);
  if (problems.length > 0) return { ok: false, problems };

  return {
    ok: true,
    contract: {
      version: 1,
      site,
      branch,
      posts: { dir: posts.dir, file: posts.file },
      images: {
        dir: images.dir,
        file: images.file,
        ref: images.ref,
        required: images.required ?? true,
        maxBytes: images.maxBytes ?? MAX_IMAGE_BYTES,
        body: images.body ?? false,
      },
      url: raw.url,
      frontmatter: { fields, fixed },
      ...(cats === undefined ? {} : { categories: cats }),
      html: { allow: html.allow.map((e) => ({ tag: e.tag, attributes: e.attributes ?? [] })) },
    },
  };
}

// Rendering, as Orbit does it (render.ts).

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
const fill = (pattern, values) => pattern.replace(/\{([a-z]+)\}/g, (whole, t) => values[t] ?? whole);

function patternRegex(piece, captureSlug) {
  let out = "";
  let last = 0;
  for (const m of piece.matchAll(/\{([a-z]+)\}/g)) {
    out += escapeRe(piece.slice(last, m.index));
    const t = m[1];
    const slug = "[a-z0-9]+(?:-[a-z0-9]+)*";
    out += t === "n" ? "\\d+" : t === "slug" ? (captureSlug ? `(?<slug>${slug})` : slug) : t === "yyyy" ? "\\d{4}" : "\\d{2}";
    last = m.index + m[0].length;
  }
  return out + escapeRe(piece.slice(last));
}

/** The next free post file name, given the posts folder listing and a YYYY-MM-DD date. */
export function nextPost(contract, names, slug, date) {
  const [yyyy, mm, dd] = date.split("-");
  const parts = { yyyy, mm, dd };
  const pattern = contract.posts.file;
  const taken = new Set(names.map((n) => n.toLowerCase()));
  const at = pattern.indexOf("{n}");
  if (at >= 0) {
    const prefix = new RegExp(`^${patternRegex(pattern.slice(0, at), false)}(\\d+)`, "i");
    let max = 0;
    for (const name of names) {
      const v = Number(prefix.exec(name)?.[1] ?? 0);
      if (Number.isSafeInteger(v) && v > max) max = v;
    }
    for (let n = max + 1; ; n++) {
      const file = fill(pattern, { ...parts, n: String(n), slug });
      if (!taken.has(file.toLowerCase())) return { file, n, slug };
    }
  }
  const stem = new RegExp(`^${patternRegex(pattern.replace(/\.mdx?$/, ""), true)}\\.`, "i");
  const takenSlugs = new Set(names.map((n) => stem.exec(n)?.groups?.slug?.toLowerCase()).filter(Boolean));
  for (let i = 1; ; i++) {
    const s = i === 1 ? slug : `${slug}-${i}`;
    const file = fill(pattern, { ...parts, slug: s });
    if (!takenSlugs.has(s) && !taken.has(file.toLowerCase())) return { file, n: null, slug: s };
  }
}

const yamlString = (v) =>
  JSON.stringify(v.replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "\ufffd")).replace(
    /[\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );

export function frontmatter(contract, values) {
  const f = contract.frontmatter.fields;
  const lines = ["---"];
  for (const key of ["title", "date", "slug", "category", "description", "image", "image_alt", "ai_label"]) {
    const v = values[key];
    if (f[key] && typeof v === "string" && v !== "") lines.push(`${f[key]}: ${yamlString(v)}`);
  }
  for (const [k, v] of Object.entries(contract.frontmatter.fixed)) lines.push(`${k}: ${typeof v === "string" ? yamlString(v) : String(v)}`);
  if (f.tags) {
    const tags = values.tags ?? [];
    if (tags.length === 0) lines.push(`${f.tags}: []`);
    else lines.push(`${f.tags}:`, ...tags.map((t) => `  - ${yamlString(t)}`));
  }
  lines.push("---", "");
  return lines.join("\n");
}

/** The sample Orbit shows in Settings: next path, hero path, frontmatter and live URL. */
export function sample(contract, names, date) {
  const next = nextPost(contract, names, "sample-post", date);
  const [yyyy, mm, dd] = date.split("-");
  const tokens = { yyyy, mm, dd, n: next.n === null ? "" : String(next.n), slug: next.slug };
  const heroFile = fill(contract.images.file, { ...tokens, ext: "jpg" });
  const values = {
    title: "Sample post: hello, world",
    date,
    slug: next.slug,
    description: "One or two sentences that sum up the post.",
    category: contract.categories?.[0] ?? "Sample",
    image: contract.images.ref.replace("{file}", heroFile),
    image_alt: "What the hero image shows",
    ai_label: contract.frontmatter.fields.ai_label ? AI_LABEL : null,
    tags: ["Sample"],
  };
  return {
    path: `${contract.posts.dir}/${next.file}`,
    image: `${contract.images.dir}/${heroFile}`,
    frontmatter: frontmatter(contract, values),
    url: contract.site + fill(contract.url, tokens),
  };
}

function localDate(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Checks a repo: the contract, then that both folders exist inside it and stay under the 1,000-entry cap. */
export function checkRepo(rootArg) {
  const root = path.resolve(rootArg);
  let text;
  try {
    text = fs.readFileSync(path.join(root, CONTRACT_FILE), "utf8");
  } catch {
    return { ok: false, problems: [`${CONTRACT_FILE}: not found at the repo root`] };
  }
  const r = checkContract(text);
  if (!r.ok) return r;
  const c = r.contract;
  const problems = [];
  let realRoot;
  try {
    realRoot = fs.realpathSync(root);
  } catch {
    return { ok: false, problems: ["repo: folder not found"] };
  }
  const listings = {};
  for (const [where, dir] of [["posts.dir", c.posts.dir], ["images.dir", c.images.dir]]) {
    try {
      const real = fs.realpathSync(path.join(root, dir));
      if (real !== realRoot && !real.startsWith(realRoot + path.sep)) {
        problems.push(`${where}: leaves the repo through a link`);
        continue;
      }
      if (!fs.statSync(real).isDirectory()) {
        problems.push(`${where}: is not a folder`);
        continue;
      }
      listings[where] = fs.readdirSync(real);
      if (listings[where].length >= MAX_FOLDER_ENTRIES) problems.push(`${where}: holds 1,000 or more entries, more than Orbit can list`);
    } catch {
      problems.push(`${where}: folder not found`);
    }
  }
  if (problems.length > 0) return { ok: false, problems };
  return { ok: true, contract: c, sample: sample(c, listings["posts.dir"], localDate()) };
}

function main(args) {
  if (args.length > 1 || args[0] === "-h" || args[0] === "--help") {
    console.error("usage: node check-orbit-blog.mjs [repoRoot]");
    return 2;
  }
  const r = checkRepo(args[0] ?? ".");
  if (!r.ok) {
    for (const p of r.problems) console.error(p);
    return 1;
  }
  const s = r.sample;
  console.log(`${CONTRACT_FILE}: ok`);
  console.log(`Next post: ${s.path}`);
  console.log(`Hero: ${s.image}`);
  console.log(`Live URL: ${s.url}`);
  console.log("Frontmatter:");
  console.log(s.frontmatter.trimEnd());
  return 0;
}

const self = import.meta.filename ?? decodeURIComponent(new URL(import.meta.url).pathname);
if (typeof process !== "undefined" && process.argv?.[1] && path.resolve(process.argv[1]) === path.resolve(self)) {
  process.exitCode = main(process.argv.slice(2));
}
