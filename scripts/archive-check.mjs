import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const ROOT = process.cwd();
const onlineMode = process.argv.includes('--online');
const artDir = path.join(ROOT, 'ledger/artifacts');

const files = fs.readdirSync(artDir).filter((f) => f.endsWith('.yaml') || f.endsWith('.yml')).sort();
let failures = 0;

for (const file of files) {
  const art = YAML.parse(fs.readFileSync(path.join(artDir, file), 'utf8'));
  const hasMirror = Boolean(art.wayback_url || art.r2_mirror || art.ipfs_cid);

  if (art.original_url && !hasMirror) {
    console.error(`✗ ${art.id}: external URL without archive mirror (${art.original_url})`);
    failures++;
    continue;
  }

  if (onlineMode && art.wayback_url) {
    try {
      const res = await fetch(art.wayback_url, { method: 'HEAD', redirect: 'follow' });
      if (!res.ok) {
        console.warn(`! ${art.id}: Wayback returned HTTP ${res.status} (${art.wayback_url})`);
      }
    } catch (err) {
      console.warn(`! ${art.id}: Wayback check skipped (${err.message})`);
    }
  }
}

if (failures > 0) {
  process.exit(1);
}
console.log(`✓ Anti-link-rot check passed for ${files.length} artifacts (mode: ${onlineMode ? 'online' : 'offline'}).`);
