import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import YAML from 'yaml';
import { ERA_IDS } from '../src/schema/ledger.mjs';

const ROOT = process.cwd();

function walkRecordDirs(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (fs.existsSync(path.join(full, 'record.yaml'))) {
        results.push(full);
      } else {
        results.push(...walkRecordDirs(full));
      }
    }
  }
  return results;
}

function readBilingualRecord(dir) {
  const record = YAML.parse(fs.readFileSync(path.join(dir, 'record.yaml'), 'utf8'));
  const zhPath = path.join(dir, 'zh.md');
  const enPath = path.join(dir, 'en.md');
  return {
    ...record,
    body_markdown: {
      zh: fs.existsSync(zhPath) ? fs.readFileSync(zhPath, 'utf8').trim() : null,
      en: fs.existsSync(enPath) ? fs.readFileSync(enPath, 'utf8').trim() : null,
    },
  };
}

const governance = YAML.parse(fs.readFileSync(path.join(ROOT, 'governance/curators.yaml'), 'utf8'));

const artifacts = fs
  .readdirSync(path.join(ROOT, 'ledger/artifacts'))
  .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'))
  .sort()
  .map((f) => YAML.parse(fs.readFileSync(path.join(ROOT, 'ledger/artifacts', f), 'utf8')));

const events = walkRecordDirs(path.join(ROOT, 'ledger/events'))
  .map(readBilingualRecord)
  .sort((a, b) => a.date.start.localeCompare(b.date.start));

const entities = walkRecordDirs(path.join(ROOT, 'ledger/entities'))
  .map(readBilingualRecord)
  .sort((a, b) => {
    const eraDiff = ERA_IDS.indexOf(a.era_span.start) - ERA_IDS.indexOf(b.era_span.start);
    return eraDiff !== 0 ? eraDiff : a.id.localeCompare(b.id);
  });

const chronicles = walkRecordDirs(path.join(ROOT, 'ledger/chronicles'))
  .map(readBilingualRecord)
  .sort((a, b) => {
    const eraDiff = ERA_IDS.indexOf(a.era_span.start) - ERA_IDS.indexOf(b.era_span.start);
    return eraDiff !== 0 ? eraDiff : a.id.localeCompare(b.id);
  });

const graphEdges = events.flatMap((e) =>
  (e.relations || []).map((r) => ({
    source: e.id,
    target: r.target,
    kind: r.kind,
    note: r.note,
  }))
);

const bundlePayload = {
  schema_version: '1.1.0',
  license: 'CC-BY-SA-4.0',
  generated_at: new Date().toISOString(),
  stats: {
    events: events.length,
    entities: entities.length,
    chronicles: chronicles.length,
    artifacts: artifacts.length,
    edges: graphEdges.length,
    curators: governance.curators.length,
  },
  governance,
  artifacts,
  events,
  entities,
  chronicles,
  graph: { edges: graphEdges },
};

const jsonStr = JSON.stringify(bundlePayload, null, 2) + '\n';
const bundleSha256 = crypto.createHash('sha256').update(jsonStr, 'utf8').digest('hex');

const outDir = path.join(ROOT, 'public/archive');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'chronicle-bundle.json'), jsonStr, 'utf8');
fs.writeFileSync(path.join(outDir, 'chronicle-bundle.sha256'), `${bundleSha256}  chronicle-bundle.json\n`, 'utf8');

console.log(
  `✓ Exported open archive bundle (${events.length} events, ${entities.length} entities, ${chronicles.length} chronicles, ${graphEdges.length} edges) · SHA-256: ${bundleSha256.slice(0, 16)}...`
);

