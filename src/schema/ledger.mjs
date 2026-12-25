import { z } from 'zod';

/** @type {readonly ['1969-crt', '1993-web1', '1999-bbs', '2006-web2', '2011-skeuo', '2024-ai']} */
export const ERA_IDS = [
  '1969-crt',
  '1993-web1',
  '1999-bbs',
  '2006-web2',
  '2011-skeuo',
  '2024-ai',
];

export const LocalizedStringSchema = z.object({
  zh: z.string().min(1, 'zh text is required'),
  en: z.string().min(1, 'en text is required'),
});

export const EraIdSchema = z.enum(ERA_IDS);
export const TrackSchema = z.enum(['global', 'cn', 'both']);
export const LayerSchema = z.enum(['protocol', 'hardware', 'platform', 'community', 'culture', 'entertainment']);
export const EpistemicTierSchema = z.enum(['primary_fact', 'oral_memory']);
export const RelationKindSchema = z.enum([
  'built_on',
  'forked_from',
  'localized_as',
  'lagged_echo',
  'diverged_from',
  'influenced',
  'replaced',
  'controversy',
]);

export const EventDateSchema = z.object({
  start: z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, 'Use YYYY, YYYY-MM, or YYYY-MM-DD'),
  end: z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/).optional(),
  precision: z.enum(['day', 'month', 'year', 'circa']),
});

export const RelationSchema = z.object({
  target: z.string().regex(/^evt-\d{4}-[a-z0-9-]+$/),
  kind: RelationKindSchema,
  note: LocalizedStringSchema,
});

export const EventRecordSchema = z
  .object({
    id: z.string().regex(/^evt-\d{4}-[a-z0-9-]+$/, 'Event ID must match evt-YYYY-slug'),
    domain: z.string().min(1),
    date: EventDateSchema,
    era: EraIdSchema,
    track: TrackSchema,
    layer: LayerSchema,
    epistemic_tier: EpistemicTierSchema,
    title: LocalizedStringSchema,
    summary: LocalizedStringSchema,
    relations: z.array(RelationSchema).default([]),
    artifacts: z.array(z.string().regex(/^art-\d{4}-[a-z0-9-]+$/)).default([]),
    curators_signed: z.array(z.string().regex(/^@[a-z0-9-]+$/i)).min(1),
  })
  .superRefine((val, ctx) => {
    if (val.epistemic_tier === 'primary_fact' && val.artifacts.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['artifacts'],
        message: 'primary_fact events must cite at least one archived Artifact ID',
      });
    }
  });

export const ArtifactRecordSchema = z.object({
  id: z.string().regex(/^art-\d{4}-[a-z0-9-]+$/, 'Artifact ID must match art-YYYY-slug'),
  title: LocalizedStringSchema,
  kind: z.enum(['web_snapshot', 'rfc_doc', 'telnet_ansi', 'log_excerpt', 'ui_capture', 'oral_transcript']),
  original_url: z.string().url().optional(),
  wayback_url: z.string().url().optional(),
  r2_mirror: z.string().min(1).optional(),
  ipfs_cid: z.string().min(1).optional(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i, 'sha256 must be a 64-char hex digest'),
  captured_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  preview: z.string().min(1),
});

export const CuratorEntrySchema = z.object({
  id: z.string().regex(/^@[a-z0-9-]+$/i),
  github: z.string().regex(/^@[a-zA-Z0-9-]+$/),
  display_name: LocalizedStringSchema,
  domains: z.array(z.string().min(1)).min(1),
  pgp_fingerprint: z.string().optional(),
  role: z.enum(['domain_curator', 'bilingual_editor', 'archivist']),
  joined_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['active', 'emeritus']),
});

export const CuratorsRegistrySchema = z.object({
  governance_version: z.string(),
  approval_policy: z.object({
    primary_fact_min_approvals: z.number().int().min(1),
    oral_memory_min_approvals: z.number().int().min(1),
    curator_rfc_quorum: z.number().min(0.5).max(1),
  }),
  domains: z.record(
    z.string(),
    z.object({
      category: z.enum(['content', 'editorial']).default('content'),
      name: LocalizedStringSchema,
      description: LocalizedStringSchema.optional(),
      tags: z
        .object({
          zh: z.array(z.string().min(1)),
          en: z.array(z.string().min(1)),
        })
        .optional(),
      paths: z.array(z.string().min(1)).min(1),
      min_approvals: z.number().int().min(1),
      curators: z.array(z.string().regex(/^@[a-z0-9-]+$/i)).min(1),
    })
  ),
  curators: z.array(CuratorEntrySchema).min(1),
});

export const EntityKindSchema = z.enum(['person', 'protocol', 'platform', 'community', 'meme']);

export const EraSpanSchema = z
  .object({
    start: EraIdSchema,
    end: EraIdSchema,
    years: z.string().min(1).optional(),
  })
  .superRefine((val, ctx) => {
    if (ERA_IDS.indexOf(val.start) > ERA_IDS.indexOf(val.end)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end'],
        message: `era_span.end (${val.end}) must not precede era_span.start (${val.start})`,
      });
    }
  });

export const EntityRecordSchema = z.object({
  id: z.string().regex(/^ent-[a-z0-9-]+$/, 'Entity ID must match ent-slug'),
  kind: EntityKindSchema,
  name: LocalizedStringSchema,
  summary: LocalizedStringSchema,
  aliases: z.array(z.string().min(1)).default([]),
  era_span: EraSpanSchema,
  track: TrackSchema,
  related_events: z.array(z.string().regex(/^evt-\d{4}-[a-z0-9-]+$/)).min(1),
  curators_signed: z.array(z.string().regex(/^@[a-z0-9-]+$/i)).min(1),
});

export const ChronicleRecordSchema = z.object({
  id: z.string().regex(/^chr-[a-z0-9-]+$/, 'Chronicle ID must match chr-slug'),
  title: LocalizedStringSchema,
  subtitle: LocalizedStringSchema,
  summary: LocalizedStringSchema,
  era_span: EraSpanSchema,
  track: TrackSchema.default('both'),
  featured_events: z.array(z.string().regex(/^evt-\d{4}-[a-z0-9-]+$/)).min(1),
  featured_entities: z.array(z.string().regex(/^ent-[a-z0-9-]+$/)).min(1),
  curators_signed: z.array(z.string().regex(/^@[a-z0-9-]+$/i)).min(1),
});

