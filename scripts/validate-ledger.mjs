import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import YAML from 'yaml';
import {
  ArtifactRecordSchema,
  ChronicleRecordSchema,
  CuratorsRegistrySchema,
  EntityRecordSchema,
  EventRecordSchema,
} from '../src/schema/ledger.mjs';

const ROOT = process.cwd();
const errors = [];
const warnings = [];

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

// 1. Validate governance/curators.yaml
const govRaw = fs.readFileSync(path.join(ROOT, 'governance/curators.yaml'), 'utf8');
const govRes = CuratorsRegistrySchema.safeParse(YAML.parse(govRaw));
if (!govRes.success) {
  errors.push(`governance/curators.yaml schema error:\n${govRes.error.toString()}`);
}
const gov = govRes.success ? govRes.data : null;
const activeCurators = new Set((gov?.curators || []).filter((c) => c.status === 'active').map((c) => c.id));
const validDomains = new Set(Object.keys(gov?.domains || {}));

// 2. Validate ledger/artifacts/*.yaml + SHA-256 verification
const artDir = path.join(ROOT, 'ledger/artifacts');
const artifactIds = new Set();
for (const file of fs.readdirSync(artDir)) {
  if (!file.endsWith('.yaml') && !file.endsWith('.yml')) continue;
  const fullPath = path.join(artDir, file);
  const parsed = ArtifactRecordSchema.safeParse(YAML.parse(fs.readFileSync(fullPath, 'utf8')));
  if (!parsed.success) {
    errors.push(`Artifact ${file} invalid:\n${parsed.error.toString()}`);
    continue;
  }
  const art = parsed.data;
  if (artifactIds.has(art.id)) {
    errors.push(`Duplicate artifact ID: ${art.id}`);
  }
  artifactIds.add(art.id);

  // Verify preview SHA-256 integrity
  const actualHash = crypto.createHash('sha256').update(art.preview, 'utf8').digest('hex');
  if (actualHash !== art.sha256.toLowerCase()) {
    errors.push(`Artifact ${art.id} SHA-256 mismatch: expected ${art.sha256}, computed ${actualHash}`);
  }
  // Anti-link-rot rule: external URL must have a redundant mirror
  if (art.original_url && !art.wayback_url && !art.r2_mirror && !art.ipfs_cid) {
    errors.push(`Artifact ${art.id} has original_url without any anti-link-rot mirror (wayback_url/r2_mirror/ipfs_cid)`);
  }
}

// 3. Validate ledger/events/<domain>/<id>/record.yaml + bilingual files
const eventDirs = walkRecordDirs(path.join(ROOT, 'ledger/events'));
const events = [];
const eventIds = new Set();

for (const dir of eventDirs) {
  const relDir = path.relative(ROOT, dir).replace(/\\/g, '/');
  const raw = fs.readFileSync(path.join(dir, 'record.yaml'), 'utf8');
  const parsed = EventRecordSchema.safeParse(YAML.parse(raw));
  if (!parsed.success) {
    errors.push(`Event ${relDir}/record.yaml invalid:\n${parsed.error.toString()}`);
    continue;
  }
  const evt = parsed.data;
  if (eventIds.has(evt.id)) {
    errors.push(`Duplicate event ID: ${evt.id}`);
  }
  eventIds.add(evt.id);

  // Enforce domain directory alignment for GitHub CODEOWNERS security
  const pathSegments = relDir.split('/');
  const folderDomain = pathSegments[2];
  const folderId = pathSegments[3];
  if (folderDomain !== evt.domain) {
    errors.push(`Event ${evt.id} domain "${evt.domain}" does not match directory "${folderDomain}"`);
  }
  if (folderId !== evt.id) {
    errors.push(`Event ${evt.id} folder name "${folderId}" must equal event id`);
  }
  if (validDomains.size && !validDomains.has(evt.domain)) {
    errors.push(`Event ${evt.id} references unknown governance domain "${evt.domain}"`);
  }

  // Bilingual narrative coverage
  const hasZh = fs.existsSync(path.join(dir, 'zh.md'));
  const hasEn = fs.existsSync(path.join(dir, 'en.md'));
  if (!hasZh && !hasEn) {
    errors.push(`Event ${evt.id} must have at least zh.md or en.md`);
  } else if (!hasZh || !hasEn) {
    warnings.push(`Event ${evt.id} is missing ${hasZh ? 'en.md' : 'zh.md'} (partial bilingual translation)`);
  }

  events.push(evt);
}

// 4. Validate ledger/entities/<id>/record.yaml + bilingual files
const entityDirs = walkRecordDirs(path.join(ROOT, 'ledger/entities'));
const entities = [];
const entityIds = new Set();

for (const dir of entityDirs) {
  const relDir = path.relative(ROOT, dir).replace(/\\/g, '/');
  const raw = fs.readFileSync(path.join(dir, 'record.yaml'), 'utf8');
  const parsed = EntityRecordSchema.safeParse(YAML.parse(raw));
  if (!parsed.success) {
    errors.push(`Entity ${relDir}/record.yaml invalid:\n${parsed.error.toString()}`);
    continue;
  }
  const ent = parsed.data;
  if (entityIds.has(ent.id)) {
    errors.push(`Duplicate entity ID: ${ent.id}`);
  }
  entityIds.add(ent.id);

  const folderId = path.basename(dir);
  if (folderId !== ent.id) {
    errors.push(`Entity ${ent.id} folder name "${folderId}" must equal entity id`);
  }

  const hasZh = fs.existsSync(path.join(dir, 'zh.md'));
  const hasEn = fs.existsSync(path.join(dir, 'en.md'));
  if (!hasZh && !hasEn) {
    errors.push(`Entity ${ent.id} must have at least zh.md or en.md`);
  } else if (!hasZh || !hasEn) {
    warnings.push(`Entity ${ent.id} is missing ${hasZh ? 'en.md' : 'zh.md'} (partial bilingual translation)`);
  }

  entities.push(ent);
}

// 5. Validate ledger/chronicles/<id>/record.yaml + bilingual files
const chronicleDirs = walkRecordDirs(path.join(ROOT, 'ledger/chronicles'));
const chronicles = [];
const chronicleIds = new Set();

for (const dir of chronicleDirs) {
  const relDir = path.relative(ROOT, dir).replace(/\\/g, '/');
  const raw = fs.readFileSync(path.join(dir, 'record.yaml'), 'utf8');
  const parsed = ChronicleRecordSchema.safeParse(YAML.parse(raw));
  if (!parsed.success) {
    errors.push(`Chronicle ${relDir}/record.yaml invalid:\n${parsed.error.toString()}`);
    continue;
  }
  const chr = parsed.data;
  if (chronicleIds.has(chr.id)) {
    errors.push(`Duplicate chronicle ID: ${chr.id}`);
  }
  chronicleIds.add(chr.id);

  const folderId = path.basename(dir);
  if (folderId !== chr.id) {
    errors.push(`Chronicle ${chr.id} folder name "${folderId}" must equal chronicle id`);
  }

  const hasZh = fs.existsSync(path.join(dir, 'zh.md'));
  const hasEn = fs.existsSync(path.join(dir, 'en.md'));
  if (!hasZh && !hasEn) {
    errors.push(`Chronicle ${chr.id} must have at least zh.md or en.md`);
  } else if (!hasZh || !hasEn) {
    warnings.push(`Chronicle ${chr.id} is missing ${hasZh ? 'en.md' : 'zh.md'} (partial bilingual translation)`);
  }

  chronicles.push(chr);
}

// 6. Cross-reference checks across events, entities, chronicles, artifacts, curators
for (const evt of events) {
  for (const rel of evt.relations) {
    if (!eventIds.has(rel.target)) {
      errors.push(`Event ${evt.id} has broken relation target: ${rel.target}`);
    }
  }
  for (const artId of evt.artifacts) {
    if (!artifactIds.has(artId)) {
      errors.push(`Event ${evt.id} references missing artifact: ${artId}`);
    }
  }
  for (const curId of evt.curators_signed) {
    if (activeCurators.size && !activeCurators.has(curId)) {
      errors.push(`Event ${evt.id} signed by unknown/inactive curator: ${curId}`);
    }
  }
}

for (const ent of entities) {
  for (const evtId of ent.related_events) {
    if (!eventIds.has(evtId)) {
      errors.push(`Entity ${ent.id} references missing related_event: ${evtId}`);
    }
  }
  for (const curId of ent.curators_signed) {
    if (activeCurators.size && !activeCurators.has(curId)) {
      errors.push(`Entity ${ent.id} signed by unknown/inactive curator: ${curId}`);
    }
  }
}

for (const chr of chronicles) {
  for (const evtId of chr.featured_events) {
    if (!eventIds.has(evtId)) {
      errors.push(`Chronicle ${chr.id} references missing featured_event: ${evtId}`);
    }
  }
  for (const entId of chr.featured_entities) {
    if (!entityIds.has(entId)) {
      errors.push(`Chronicle ${chr.id} references missing featured_entity: ${entId}`);
    }
  }
  for (const curId of chr.curators_signed) {
    if (activeCurators.size && !activeCurators.has(curId)) {
      errors.push(`Chronicle ${chr.id} signed by unknown/inactive curator: ${curId}`);
    }
  }
}

if (warnings.length) {
  console.warn(`Warnings (${warnings.length}):\n- ${warnings.join('\n- ')}`);
}
if (errors.length) {
  console.error(`Ledger validation FAILED with ${errors.length} error(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

console.log(
  `✓ Ledger validated cleanly: ${events.length} events, ${entities.length} entities, ${chronicles.length} chronicles, ${artifactIds.size} SHA-256 artifacts, ${activeCurators.size} active curators, 0 broken links.`
);

