import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { marked } from 'marked';
import {
  ArtifactRecordSchema,
  ChronicleRecordSchema,
  CuratorsRegistrySchema,
  EntityRecordSchema,
  ERA_IDS,
  EventRecordSchema,
} from '../schema/ledger.mjs';
import type { Locale } from '../i18n/ui';

const ROOT_DIR = process.cwd();
const LEDGER_DIR = path.join(ROOT_DIR, 'ledger');
const GOV_FILE = path.join(ROOT_DIR, 'governance', 'curators.yaml');

export type EraId = '1969-crt' | '1993-web1' | '1999-bbs' | '2006-web2' | '2011-skeuo' | '2024-ai';
export type EntityKind = 'person' | 'protocol' | 'platform' | 'community' | 'meme';

export interface EraSpan {
  start: EraId;
  end: EraId;
  years?: string;
}

export interface LoadedArtifact {
  id: string;
  title: { zh: string; en: string };
  kind: string;
  original_url?: string;
  wayback_url?: string;
  r2_mirror?: string;
  ipfs_cid?: string;
  sha256: string;
  captured_at: string;
  preview: string;
}

export interface LoadedEvent {
  id: string;
  domain: string;
  date: { start: string; end?: string; precision: 'day' | 'month' | 'year' | 'circa' };
  era: EraId;
  track: 'global' | 'cn' | 'both';
  layer: 'protocol' | 'hardware' | 'platform' | 'community' | 'culture' | 'entertainment';
  epistemic_tier: 'primary_fact' | 'oral_memory';
  title: { zh: string; en: string };
  summary: { zh: string; en: string };
  relations: Array<{
    target: string;
    kind: string;
    note: { zh: string; en: string };
  }>;
  artifacts: string[];
  curators_signed: string[];
  bodyHtml: { zh: string; en: string };
  translationStatus: 'complete' | 'zh_only' | 'en_only';
  rawYaml: string;
  repoRelativeDir: string;
}

export interface LoadedEntity {
  id: string;
  kind: EntityKind;
  name: { zh: string; en: string };
  summary: { zh: string; en: string };
  aliases: string[];
  era_span: EraSpan;
  track: 'global' | 'cn' | 'both';
  related_events: string[];
  curators_signed: string[];
  bodyHtml: { zh: string; en: string };
  translationStatus: 'complete' | 'zh_only' | 'en_only';
  rawYaml: string;
  repoRelativeDir: string;
}

export interface LoadedChronicle {
  id: string;
  title: { zh: string; en: string };
  subtitle: { zh: string; en: string };
  summary: { zh: string; en: string };
  era_span: EraSpan;
  track: 'global' | 'cn' | 'both';
  featured_events: string[];
  featured_entities: string[];
  curators_signed: string[];
  bodyHtml: { zh: string; en: string };
  translationStatus: 'complete' | 'zh_only' | 'en_only';
  rawYaml: string;
  repoRelativeDir: string;
}

export interface LoadedCuratorsRegistry {
  governance_version: string;
  approval_policy: {
    primary_fact_min_approvals: number;
    oral_memory_min_approvals: number;
    curator_rfc_quorum: number;
  };
  domains: Record<
    string,
    {
      category: 'content' | 'editorial';
      name: { zh: string; en: string };
      description?: { zh: string; en: string };
      tags?: { zh: string[]; en: string[] };
      paths: string[];
      min_approvals: number;
      curators: string[];
    }
  >;
  curators: Array<{
    id: string;
    github: string;
    display_name: { zh: string; en: string };
    domains: string[];
    pgp_fingerprint?: string;
    role: string;
    joined_at: string;
    status: string;
  }>;
}

function walkRecordDirs(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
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

function loadBilingualMarkdown(dir: string, fallback: { zh: string; en: string }) {
  const zhPath = path.join(dir, 'zh.md');
  const enPath = path.join(dir, 'en.md');
  const hasZh = fs.existsSync(zhPath);
  const hasEn = fs.existsSync(enPath);

  const zhMd = hasZh ? fs.readFileSync(zhPath, 'utf8') : fallback.zh;
  const enMd = hasEn ? fs.readFileSync(enPath, 'utf8') : fallback.en;
  const translationStatus: 'complete' | 'zh_only' | 'en_only' =
    hasZh && hasEn ? 'complete' : hasZh ? 'zh_only' : 'en_only';

  return {
    bodyHtml: {
      zh: marked.parse(zhMd, { async: false }) as string,
      en: marked.parse(enMd, { async: false }) as string,
    },
    translationStatus,
  };
}

export function loadCuratorsRegistry(): LoadedCuratorsRegistry {
  const raw = fs.readFileSync(GOV_FILE, 'utf8');
  return CuratorsRegistrySchema.parse(YAML.parse(raw)) as LoadedCuratorsRegistry;
}

export function loadArtifactsMap(): Map<string, LoadedArtifact> {
  const artDir = path.join(LEDGER_DIR, 'artifacts');
  const map = new Map<string, LoadedArtifact>();
  if (!fs.existsSync(artDir)) return map;

  for (const file of fs.readdirSync(artDir)) {
    if (!file.endsWith('.yaml') && !file.endsWith('.yml')) continue;
    const raw = fs.readFileSync(path.join(artDir, file), 'utf8');
    const parsed = ArtifactRecordSchema.parse(YAML.parse(raw)) as LoadedArtifact;
    map.set(parsed.id, parsed);
  }
  return map;
}

export function loadEvents(): LoadedEvent[] {
  const dirs = walkRecordDirs(path.join(LEDGER_DIR, 'events'));
  const events: LoadedEvent[] = [];

  for (const dir of dirs) {
    const rawYaml = fs.readFileSync(path.join(dir, 'record.yaml'), 'utf8');
    const parsed = EventRecordSchema.parse(YAML.parse(rawYaml));
    const { bodyHtml, translationStatus } = loadBilingualMarkdown(dir, parsed.summary);

    events.push({
      ...(parsed as Omit<LoadedEvent, 'bodyHtml' | 'translationStatus' | 'rawYaml' | 'repoRelativeDir'>),
      bodyHtml,
      translationStatus,
      rawYaml,
      repoRelativeDir: path.relative(ROOT_DIR, dir).replace(/\\/g, '/'),
    });
  }

  return events.sort((a, b) => a.date.start.localeCompare(b.date.start));
}

export function loadEntities(): LoadedEntity[] {
  const dirs = walkRecordDirs(path.join(LEDGER_DIR, 'entities'));
  const entities: LoadedEntity[] = [];

  for (const dir of dirs) {
    const rawYaml = fs.readFileSync(path.join(dir, 'record.yaml'), 'utf8');
    const parsed = EntityRecordSchema.parse(YAML.parse(rawYaml));
    const { bodyHtml, translationStatus } = loadBilingualMarkdown(dir, parsed.summary);

    entities.push({
      ...(parsed as Omit<LoadedEntity, 'bodyHtml' | 'translationStatus' | 'rawYaml' | 'repoRelativeDir'>),
      bodyHtml,
      translationStatus,
      rawYaml,
      repoRelativeDir: path.relative(ROOT_DIR, dir).replace(/\\/g, '/'),
    });
  }

  return entities.sort((a, b) => {
    const eraDiff = ERA_IDS.indexOf(a.era_span.start) - ERA_IDS.indexOf(b.era_span.start);
    return eraDiff !== 0 ? eraDiff : a.id.localeCompare(b.id);
  });
}

export function loadChronicles(): LoadedChronicle[] {
  const dirs = walkRecordDirs(path.join(LEDGER_DIR, 'chronicles'));
  const chronicles: LoadedChronicle[] = [];

  for (const dir of dirs) {
    const rawYaml = fs.readFileSync(path.join(dir, 'record.yaml'), 'utf8');
    const parsed = ChronicleRecordSchema.parse(YAML.parse(rawYaml));
    const { bodyHtml, translationStatus } = loadBilingualMarkdown(dir, parsed.summary);

    chronicles.push({
      ...(parsed as Omit<LoadedChronicle, 'bodyHtml' | 'translationStatus' | 'rawYaml' | 'repoRelativeDir'>),
      bodyHtml,
      translationStatus,
      rawYaml,
      repoRelativeDir: path.relative(ROOT_DIR, dir).replace(/\\/g, '/'),
    });
  }

  return chronicles.sort((a, b) => {
    const eraDiff = ERA_IDS.indexOf(a.era_span.start) - ERA_IDS.indexOf(b.era_span.start);
    return eraDiff !== 0 ? eraDiff : a.id.localeCompare(b.id);
  });
}

export function formatEventDate(date: LoadedEvent['date']): string {
  return date.end ? `${date.start} — ${date.end}` : date.start;
}

export function getLocalizedBody(
  record: { bodyHtml: { zh: string; en: string } },
  locale: Locale
): string {
  return record.bodyHtml[locale] || record.bodyHtml.zh || record.bodyHtml.en;
}

