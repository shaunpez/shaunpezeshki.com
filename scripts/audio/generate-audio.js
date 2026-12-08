// Records each post's audio with Google Text-to-Speech into public/audio/{slug}.mp3.
// A post is recorded when it has no audio, and re-recorded when its spoken text
// (the title and body, not frontmatter or link targets) changed since its last
// recording. hashes.json keeps a hash of the text each file was recorded from;
// a file with no hash yet is taken as current. Changing spokenText() changes every
// hash, so every post would be re-recorded.
//
//   npm run audio          record missing and changed posts (needs z_google/service-google-key.json)
//   npm run check:audio    list them and exit 1, without calling Google (free)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const matter = require('gray-matter');

const root = path.resolve(__dirname, '../..');
const blogDir = path.join(root, 'src/blog');
const audioDir = path.join(root, 'public/audio');
const hashFile = path.join(__dirname, 'hashes.json');

// Tables are read row by row ("RAG, 95%, 90%."), without the separator row.
function speakTables(markdown) {
  return markdown
    .split('\n')
    .filter((line) => !/^\s*\|[\s:|-]+$/.test(line))
    .map((line) => {
      if (!line.trim().startsWith('|')) return line;
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()).filter(Boolean);
      return `${cells.join(', ')}.`;
    })
    .join('\n');
}

function decodeEntities(text) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (m, name) => named[name.toLowerCase()] ?? m);
}

async function spokenText(title, markdown) {
  const { remark } = await import('remark');
  const html = (await import('remark-html')).default;
  const rendered = String(await remark().use(html).process(speakTables(markdown)));
  const plain = decodeEntities(
    rendered
      .replace(/([^.!?:])\s*<\/h([1-6])>/g, '$1.</h$2>') // pause after headings
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return `${title}. ${plain}`;
}

async function main() {
  const check = process.argv.includes('--check');
  const hashes = fs.existsSync(hashFile) ? JSON.parse(fs.readFileSync(hashFile, 'utf8')) : {};
  const files = fs
    .readdirSync(blogDir)
    .filter((f) => /^post-\d+\.md$/.test(f))
    .sort((a, b) => parseInt(a.slice(5), 10) - parseInt(b.slice(5), 10));

  const todo = [];
  for (const file of files) {
    const { data, content } = matter(fs.readFileSync(path.join(blogDir, file), 'utf8'));
    if (data.draft) continue;
    const text = await spokenText(data.title, content);
    const hash = crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
    const hasAudio = fs.existsSync(path.join(audioDir, `${data.slug}.mp3`));
    if (hasAudio && !hashes[data.slug]) hashes[data.slug] = hash;
    else if (!hasAudio) todo.push({ file, slug: data.slug, text, hash, why: 'no audio' });
    else if (hashes[data.slug] !== hash) todo.push({ file, slug: data.slug, text, hash, why: 'text changed' });
  }

  const chars = todo.reduce((sum, t) => sum + t.text.length, 0);
  for (const t of todo) console.log(`${t.file} (${t.slug}): ${t.why}, ${t.text.length} characters`);
  console.log(todo.length ? `${todo.length} to record, ${chars} characters` : 'All post audio is current.');

  if (check) process.exit(todo.length ? 1 : 0);

  const save = () => {
    const sorted = Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => a.localeCompare(b)));
    fs.writeFileSync(hashFile, `${JSON.stringify(sorted, null, 2)}\n`);
  };
  save();
  if (!todo.length) return;

  const { synthesizeSpeech } = require('./text-to-speech');
  for (const t of todo) {
    await synthesizeSpeech(t.text, t.slug);
    hashes[t.slug] = t.hash;
    save();
    console.log(`Recorded public/audio/${t.slug}.mp3`);
  }
}

module.exports = { spokenText };

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
