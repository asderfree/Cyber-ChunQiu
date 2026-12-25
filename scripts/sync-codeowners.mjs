import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { CuratorsRegistrySchema } from '../src/schema/ledger.mjs';

const ROOT = process.cwd();
const checkOnly = process.argv.includes('--check');

const govRaw = fs.readFileSync(path.join(ROOT, 'governance/curators.yaml'), 'utf8');
const gov = CuratorsRegistrySchema.parse(YAML.parse(govRaw));

const curatorGithubById = new Map(
  gov.curators.filter((c) => c.status === 'active').map((c) => [c.id, c.github])
);

const allActiveGithubHandles = Array.from(new Set(curatorGithubById.values())).sort();

const lines = [
  '# AUTO-GENERATED FROM governance/curators.yaml — DO NOT EDIT MANUALLY',
  '# Run `npm run ledger:sync-codeowners` after updating governance/curators.yaml',
  '',
  '# Governance files require curator committee review',
  `/governance/curators.yaml ${allActiveGithubHandles.slice(0, 3).join(' ')}`,
  `/.github/CODEOWNERS ${allActiveGithubHandles.slice(0, 3).join(' ')}`,
  '',
];

for (const [domainKey, domain] of Object.entries(gov.domains)) {
  const handles = Array.from(
    new Set(domain.curators.map((id) => curatorGithubById.get(id)).filter(Boolean))
  );
  lines.push(`# Domain: ${domainKey} (${domain.name.zh} / ${domain.name.en})`);
  for (const p of domain.paths) {
    lines.push(`${p} ${handles.join(' ')}`);
  }
  lines.push('');
}

const nextContent = lines.join('\n');
const targetPath = path.join(ROOT, '.github/CODEOWNERS');

if (checkOnly) {
  const current = fs.existsSync(targetPath) ? fs.readFileSync(targetPath, 'utf8') : '';
  if (current !== nextContent) {
    console.error('✗ .github/CODEOWNERS is out of sync with governance/curators.yaml. Run `npm run ledger:sync-codeowners`.');
    process.exit(1);
  }
  console.log('✓ .github/CODEOWNERS is in sync with governance/curators.yaml.');
} else {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, nextContent, 'utf8');
  console.log(`✓ Synced ${targetPath} from governance/curators.yaml (${Object.keys(gov.domains).length} domains).`);
}
