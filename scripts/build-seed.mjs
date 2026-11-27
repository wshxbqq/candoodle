import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2];
if (!SRC) {
  console.error('Usage: node scripts/build-seed.mjs <person-dir>');
  process.exit(1);
}
const out = [];
const dirs = fs.readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory());

for (const dir of dirs) {
  const file = path.join(SRC, dir.name, '人物.json');
  if (!fs.existsSync(file)) continue;
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    continue;
  }
  if (!data.person || !Array.isArray(data.events) || data.events.length < 6) continue;
  // Avatars are base64 portraits used for video posters — irrelevant for the web player.
  delete data.avatars;
  delete data.userBeats;
  delete data.afterword;
  delete data.before;
  data.events = data.events.map((e) => ({
    year: e.year,
    phase: e.phase,
    label: e.label,
    title: e.title,
    detail: e.detail,
    close: e.close,
    beats: e.beats,
  }));
  out.push(data);
}

out.sort((a, b) => String(a.person).localeCompare(String(b.person), 'zh'));
fs.writeFileSync('seed/persons.json', JSON.stringify(out, null, 1));
console.log('persons:', out.length, 'bytes:', fs.statSync('seed/persons.json').size);
