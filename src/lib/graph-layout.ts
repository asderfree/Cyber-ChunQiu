import { formatEventDate, type LoadedEvent } from './ledger';

export type EraId = LoadedEvent['era'];
export type TrackId = LoadedEvent['track'];

export const ERA_ORDER: readonly EraId[] = [
  '1969-crt',
  '1993-web1',
  '1999-bbs',
  '2006-web2',
  '2011-skeuo',
  '2024-ai',
] as const;

export const CORE_RELATION_KINDS = [
  'localized_as',
  'built_on',
  'influenced',
  'replaced',
  'diverged_from',
  'lagged_echo',
] as const;

export interface GraphColumnLayout {
  eraId: EraId;
  index: number;
  x: number;
  width: number;
  centerX: number;
}

export interface GraphLaneLayout {
  track: TrackId;
  y: number;
  height: number;
  centerY: number;
}

export interface GraphNode {
  id: string;
  era: EraId;
  eraIndex: number;
  track: TrackId;
  layer: LoadedEvent['layer'];
  epistemic_tier: LoadedEvent['epistemic_tier'];
  domain: string;
  dateStart: string;
  dateLabel: string;
  title: { zh: string; en: string };
  summary: { zh: string; en: string };
  curators_signed: string[];
  artifactCount: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rectX: number;
  rectY: number;
  inDegree: number;
  outDegree: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: string;
  note: { zh: string; en: string };
  path: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  labelX: number;
  labelY: number;
  isReciprocal: boolean;
  crossTrack: boolean;
}

export interface GraphLayout {
  width: number;
  height: number;
  headerHeight: number;
  nodeWidth: number;
  nodeHeight: number;
  columns: GraphColumnLayout[];
  lanes: GraphLaneLayout[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  relationKinds: string[];
}

export interface GraphLayoutOptions {
  nodeWidth?: number;
  nodeHeight?: number;
  columnWidth?: number;
  columnGap?: number;
  paddingLeft?: number;
  paddingRight?: number;
  headerHeight?: number;
  topArcSpace?: number;
  bottomArcSpace?: number;
  laneGap?: number;
  stackGap?: number;
}

interface Point {
  x: number;
  y: number;
}

function cubicPointAt(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Deterministic SVG text wrapper supporting both CJK wide glyphs and Latin words.
 */
export function wrapSvgLabel(text: string, maxUnits = 24, maxLines = 2): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [''];

  const charUnits = (ch: string): number => {
    const code = ch.charCodeAt(0);
    // CJK Unified Ideographs, CJK punctuation, Fullwidth forms
    if (
      (code >= 0x2e80 && code <= 0x9fff) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xff00 && code <= 0xffef) ||
      (code >= 0x3000 && code <= 0x303f)
    ) {
      return 1.85;
    }
    if (ch === ' ') return 0.55;
    if (/[A-ZMW@]/.test(ch)) return 1.15;
    if (/[ilI1.,:;|!'"]/.test(ch)) return 0.6;
    return 0.96;
  };

  const lines: string[] = [];
  let remaining = clean;

  while (remaining.length > 0 && lines.length < maxLines) {
    let units = 0;
    let cutIdx = remaining.length;
    let lastBreakIdx = -1;

    for (let i = 0; i < remaining.length; i++) {
      const ch = remaining[i];
      const u = charUnits(ch);
      if (units + u > maxUnits) {
        cutIdx = i;
        break;
      }
      units += u;
      if (ch === ' ' || ch === '：' || ch === '·' || ch === '、' || ch === '，' || ch === '/' || ch === '-') {
        lastBreakIdx = i + 1;
      }
    }

    if (cutIdx === remaining.length) {
      lines.push(remaining.trim());
      remaining = '';
      break;
    }

    const isLastLine = lines.length === maxLines - 1;
    if (isLastLine) {
      // Trim back slightly to fit ellipsis cleanly
      let trimIdx = cutIdx;
      let trimUnits = units;
      while (trimIdx > 1 && trimUnits + 1.4 > maxUnits) {
        trimIdx--;
        trimUnits -= charUnits(remaining[trimIdx]);
      }
      lines.push(`${remaining.slice(0, trimIdx).trimEnd()}…`);
      remaining = '';
      break;
    }

    // Prefer natural break if it preserves at least ~55% of the line
    const breakAt = lastBreakIdx > Math.floor(cutIdx * 0.52) ? lastBreakIdx : cutIdx;
    lines.push(remaining.slice(0, breakAt).trim());
    remaining = remaining.slice(breakAt).trimStart();
  }

  return lines.length > 0 ? lines : [clean];
}

/**
 * Pure deterministic layout engine computing node positions across the 6 chronological Eras
 * and 3 horizontal track lanes (Global upper, Both middle, CN lower), plus non-overlapping
 * Bezier curves for all directed causal relations.
 */
export function computeGraphLayout(
  events: LoadedEvent[],
  options: GraphLayoutOptions = {}
): GraphLayout {
  const nodeWidth = options.nodeWidth ?? 208;
  const nodeHeight = options.nodeHeight ?? 86;
  const columnWidth = options.columnWidth ?? 254;
  const columnGap = options.columnGap ?? 40;
  const paddingLeft = options.paddingLeft ?? 100;
  const paddingRight = options.paddingRight ?? 56;
  const headerHeight = options.headerHeight ?? 76;
  const laneGap = options.laneGap ?? 68;
  const stackGap = options.stackGap ?? 26;

  const eraIndexMap = new Map<EraId, number>(ERA_ORDER.map((id, i) => [id, i]));
  const trackOrder: TrackId[] = ['global', 'both', 'cn'];

  // Deterministic sort of input events
  const sortedEvents = [...events].sort((a, b) => {
    const eraDiff = (eraIndexMap.get(a.era) ?? 0) - (eraIndexMap.get(b.era) ?? 0);
    if (eraDiff !== 0) return eraDiff;
    const dateDiff = a.date.start.localeCompare(b.date.start);
    if (dateDiff !== 0) return dateDiff;
    return a.id.localeCompare(b.id);
  });

  // Group into (era, track) cells to calculate dynamic lane heights without overlap
  const cellMap = new Map<string, LoadedEvent[]>();
  const maxPerLane: Record<TrackId, number> = { global: 1, both: 1, cn: 1 };
  const eventByIdRaw = new Map<string, LoadedEvent>(sortedEvents.map((e) => [e.id, e]));

  for (const evt of sortedEvents) {
    const key = `${evt.era}::${evt.track}`;
    const bucket = cellMap.get(key) ?? [];
    bucket.push(evt);
    cellMap.set(key, bucket);
    if (bucket.length > maxPerLane[evt.track]) {
      maxPerLane[evt.track] = bucket.length;
    }
  }

  // Estimate long-range same-lane arches so top/bottom corridors scale dynamically with dense ledgers (34+ events)
  let topLongArchCount = 0;
  let bottomLongArchCount = 0;
  for (const evt of sortedEvents) {
    const srcCol = eraIndexMap.get(evt.era) ?? 0;
    for (const rel of evt.relations) {
      const target = eventByIdRaw.get(rel.target);
      if (!target || target.id === evt.id) continue;
      const dstCol = eraIndexMap.get(target.era) ?? 0;
      if (target.track === evt.track && Math.abs(dstCol - srcCol) >= 2) {
        if (evt.track === 'global') topLongArchCount += 1;
        if (evt.track === 'cn') bottomLongArchCount += 1;
      }
    }
  }

  const topArcSpace =
    options.topArcSpace ?? Math.min(220, Math.max(118, 92 + Math.min(topLongArchCount, 6) * 20));
  const bottomArcSpace =
    options.bottomArcSpace ?? Math.min(220, Math.max(118, 92 + Math.min(bottomLongArchCount, 6) * 20));

  // Compute column bounds
  const columns: GraphColumnLayout[] = ERA_ORDER.map((eraId, index) => {
    const x = paddingLeft + index * (columnWidth + columnGap);
    return {
      eraId,
      index,
      x,
      width: columnWidth,
      centerX: x + columnWidth / 2,
    };
  });

  // Compute lane bounds dynamically so multi-event cells (5-7+ events/era) never overlap
  const lanes: GraphLaneLayout[] = [];
  let cursorY = headerHeight + topArcSpace;
  for (const track of trackOrder) {
    const count = maxPerLane[track];
    const minBandHeight = track === 'both' ? nodeHeight + 32 : nodeHeight + 36;
    const neededHeight = count * nodeHeight + Math.max(0, count - 1) * stackGap + 32;
    const height = Math.max(minBandHeight, neededHeight);
    lanes.push({
      track,
      y: cursorY,
      height,
      centerY: cursorY + height / 2,
    });
    cursorY += height + laneGap;
  }

  const totalWidth =
    paddingLeft + ERA_ORDER.length * columnWidth + (ERA_ORDER.length - 1) * columnGap + paddingRight;
  const totalHeight = cursorY - laneGap + bottomArcSpace;

  const laneByTrack = new Map<TrackId, GraphLaneLayout>(lanes.map((l) => [l.track, l]));

  // Place nodes deterministically inside each (era, track) cell
  const nodes: GraphNode[] = [];
  const nodeById = new Map<string, GraphNode>();
  const cellPosById = new Map<string, { index: number; total: number }>();

  for (const col of columns) {
    for (const track of trackOrder) {
      const bucket = cellMap.get(`${col.eraId}::${track}`) ?? [];
      if (bucket.length === 0) continue;

      const lane = laneByTrack.get(track)!;
      const totalStackHeight =
        bucket.length * nodeHeight + Math.max(0, bucket.length - 1) * stackGap;
      const startCenterY = lane.centerY - totalStackHeight / 2 + nodeHeight / 2;
      const maxStagger = Math.min(8, (columnWidth - nodeWidth) / 4);

      bucket.forEach((evt, idx) => {
        // Subtle deterministic horizontal stagger if multiple nodes share the same cell
        const staggerX = bucket.length > 1 ? (idx % 2 === 0 ? -1 : 1) * maxStagger : 0;
        const cx = round1(col.centerX + staggerX);
        const cy = round1(startCenterY + idx * (nodeHeight + stackGap));

        const node: GraphNode = {
          id: evt.id,
          era: evt.era,
          eraIndex: col.index,
          track: evt.track,
          layer: evt.layer,
          epistemic_tier: evt.epistemic_tier,
          domain: evt.domain,
          dateStart: evt.date.start,
          dateLabel: formatEventDate(evt.date),
          title: evt.title,
          summary: evt.summary,
          curators_signed: evt.curators_signed,
          artifactCount: evt.artifacts.length,
          x: cx,
          y: cy,
          width: nodeWidth,
          height: nodeHeight,
          rectX: round1(cx - nodeWidth / 2),
          rectY: round1(cy - nodeHeight / 2),
          inDegree: 0,
          outDegree: 0,
        };
        nodes.push(node);
        nodeById.set(node.id, node);
        cellPosById.set(node.id, { index: idx, total: bucket.length });
      });
    }
  }

  // Group nodes by column for vertical obstacle detection
  const nodesByCol = new Map<number, GraphNode[]>();
  for (const n of nodes) {
    const list = nodesByCol.get(n.eraIndex) ?? [];
    list.push(n);
    nodesByCol.set(n.eraIndex, list);
  }

  // Collect all valid directed edges and group by unordered endpoint pair to separate reciprocal/parallel curves
  interface RawEdge {
    source: GraphNode;
    target: GraphNode;
    kind: string;
    note: { zh: string; en: string };
    pairKey: string;
    relIndex: number;
  }

  const rawEdges: RawEdge[] = [];
  const pairGroups = new Map<string, RawEdge[]>();
  const seenKinds = new Set<string>(CORE_RELATION_KINDS);

  for (const evt of sortedEvents) {
    const sourceNode = nodeById.get(evt.id);
    if (!sourceNode) continue;

    evt.relations.forEach((rel, relIndex) => {
      const targetNode = nodeById.get(rel.target);
      if (!targetNode || targetNode.id === sourceNode.id) return;

      sourceNode.outDegree += 1;
      targetNode.inDegree += 1;
      seenKinds.add(rel.kind);

      const pairKey =
        sourceNode.id < targetNode.id
          ? `${sourceNode.id}<->${targetNode.id}`
          : `${targetNode.id}<->${sourceNode.id}`;

      const item: RawEdge = {
        source: sourceNode,
        target: targetNode,
        kind: rel.kind,
        note: rel.note,
        pairKey,
        relIndex,
      };
      rawEdges.push(item);
      const list = pairGroups.get(pairKey) ?? [];
      list.push(item);
      pairGroups.set(pairKey, list);
    });
  }

  // Track long-range corridor slots so stacked arches separate cleanly without colliding or clipping
  let globalArchSlot = 0;
  let cnArchSlot = 0;
  const colByIndex = new Map<number, GraphColumnLayout>(columns.map((c) => [c.index, c]));

  // Generate smooth, non-overlapping Bezier curves for every directed edge
  const edges: GraphEdge[] = rawEdges.map((item, globalIdx) => {
    const { source: s, target: t, kind, note, pairKey } = item;
    const group = pairGroups.get(pairKey) ?? [item];
    const siblingCount = group.length;
    const siblingPos = group.indexOf(item);
    const isReciprocal =
      siblingCount > 1 && group.some((g) => g.source.id === t.id && g.target.id === s.id);
    const crossTrack = s.track !== t.track;

    // Centered slot index: for 1 edge -> 0; for 2 edges -> -0.5, +0.5; for 3 -> -1, 0, +1
    const slot = siblingPos - (siblingCount - 1) / 2;
    const hw = nodeWidth / 2;
    const hh = nodeHeight / 2;
    const pad = 4; // slight breathing room so arrowheads touch cleanly outside border

    const colDiff = t.eraIndex - s.eraIndex;
    const colSpan = Math.abs(colDiff);
    const sameLane = s.track === t.track;

    let p0: Point;
    let p1: Point;
    let p2: Point;
    let p3: Point;

    if (colDiff === 0) {
      // Case A: Same Era column (same-cell stack link or vertical cross-track link)
      const goingDown = t.y > s.y;
      const minY = Math.min(s.y, t.y);
      const maxY = Math.max(s.y, t.y);
      const colNodes = nodesByCol.get(s.eraIndex) ?? [];
      const hasInterveningNode = colNodes.some(
        (n) => n.id !== s.id && n.id !== t.id && n.y > minY + hh && n.y < maxY - hh
      );

      if (hasInterveningNode) {
        // Route cleanly around the stack through the inter-column gap instead of cutting across nodes
        const col = colByIndex.get(s.eraIndex);
        const sideDir = siblingCount > 1 && siblingPos % 2 === 1 ? -1 : 1;
        const corridorX = col
          ? sideDir > 0
            ? col.x + col.width + 18 + Math.abs(slot) * 14
            : col.x - 18 - Math.abs(slot) * 14
          : s.x + sideDir * (hw + 38);

        p0 = {
          x: s.x + sideDir * (hw + pad),
          y: s.y + (goingDown ? 10 : -10),
        };
        p3 = {
          x: t.x + sideDir * (hw + pad),
          y: t.y + (goingDown ? -10 : 10),
        };
        const dy = p3.y - p0.y;
        p1 = { x: corridorX, y: p0.y + dy * 0.25 };
        p2 = { x: corridorX, y: p0.y + dy * 0.75 };
      } else {
        const anchorXOffset = siblingCount > 1 ? slot * 32 : 0;
        const bowX = siblingCount > 1 ? slot * 72 : 18;

        p0 = {
          x: s.x + anchorXOffset,
          y: goingDown ? s.y + hh + pad : s.y - hh - pad,
        };
        p3 = {
          x: t.x + anchorXOffset,
          y: goingDown ? t.y - hh - pad : t.y + hh + pad,
        };
        const dy = p3.y - p0.y;
        p1 = { x: p0.x + bowX, y: p0.y + dy * 0.34 };
        p2 = { x: p3.x + bowX, y: p0.y + dy * 0.66 };
      }
    } else if (sameLane && colSpan >= 2) {
      // Case B: Long-range horizontal jump within the same lane -> arch cleanly through outer lane corridor
      const lane = laneByTrack.get(s.track)!;
      const archUp = s.track === 'global' || (s.track === 'both' && slot <= 0);
      const dir = archUp ? -1 : 1;
      const goingRight = t.x > s.x;

      const sPos = cellPosById.get(s.id) ?? { index: 0, total: 1 };
      const tPos = cellPosById.get(t.id) ?? { index: 0, total: 1 };

      const sOuterClear = archUp ? sPos.index === 0 : sPos.index === sPos.total - 1;
      const tOuterClear = archUp ? tPos.index === 0 : tPos.index === tPos.total - 1;

      const tier = siblingCount > 1 ? siblingPos : 0;
      const laneArchIdx =
        s.track === 'global'
          ? globalArchSlot++
          : s.track === 'cn'
            ? cnArchSlot++
            : tier;

      // Compute safe corridor Y inside [headerHeight + 22, totalHeight - 24]
      let controlY: number;
      if (s.track === 'global') {
        const rawY = lane.y - (32 + (laneArchIdx % 5) * 20 + colSpan * 4);
        controlY = Math.max(headerHeight + 22, rawY);
      } else if (s.track === 'cn') {
        const rawY = lane.y + lane.height + (32 + (laneArchIdx % 5) * 20 + colSpan * 4);
        controlY = Math.min(totalHeight - 24, rawY);
      } else {
        // Middle ("both") lane arches cleanly into the adjacent inter-lane gap
        controlY = archUp
          ? lane.y - laneGap * 0.5 - tier * 14
          : lane.y + lane.height + laneGap * 0.5 + tier * 14;
      }

      const anchorXShift = (goingRight ? 1 : -1) * (16 + tier * 14);
      p0 = sOuterClear
        ? { x: s.x + anchorXShift, y: s.y + dir * (hh + pad) }
        : { x: s.x + (goingRight ? hw + pad : -(hw + pad)), y: s.y + dir * 16 };
      p3 = tOuterClear
        ? { x: t.x - anchorXShift, y: t.y + dir * (hh + pad) }
        : { x: t.x + (goingRight ? -(hw + pad) : hw + pad), y: t.y + dir * 16 };

      const dx = p3.x - p0.x;
      p1 = { x: p0.x + dx * 0.22, y: controlY };
      p2 = { x: p3.x - dx * 0.22, y: controlY };
    } else if (sameLane && colSpan === 1) {
      // Case C: Adjacent Era in the same lane -> smooth horizontal curve
      const goingRight = t.x > s.x;
      const anchorYOffset = siblingCount > 1 ? slot * 22 : 0;
      const archY = siblingCount > 1 ? slot * 44 : 0;

      p0 = {
        x: goingRight ? s.x + hw + pad : s.x - hw - pad,
        y: s.y + anchorYOffset,
      };
      p3 = {
        x: goingRight ? t.x - hw - pad : t.x + hw + pad,
        y: t.y + anchorYOffset,
      };
      const dx = p3.x - p0.x;
      p1 = { x: p0.x + dx * 0.38, y: p0.y + archY };
      p2 = { x: p3.x - dx * 0.38, y: p3.y + archY };
    } else {
      // Case D: Cross-lane & cross-era diagonal link
      const goingRight = t.x > s.x;
      const goingDown = t.y > s.y;
      const anchorYOffset = siblingCount > 1 ? slot * 16 : 0;

      // Connect from horizontal sides for smooth S-curves, nudged slightly toward target lane
      const sideBiasY = (goingDown ? 1 : -1) * 12;
      p0 = {
        x: goingRight ? s.x + hw + pad : s.x - hw - pad,
        y: s.y + sideBiasY + anchorYOffset,
      };
      p3 = {
        x: goingRight ? t.x - hw - pad : t.x + hw + pad,
        y: t.y - sideBiasY + anchorYOffset,
      };

      // Perpendicular separation for reciprocal cross-track ribbons
      const vx = p3.x - p0.x;
      const vy = p3.y - p0.y;
      const len = Math.hypot(vx, vy) || 1;
      const nx = -vy / len;
      const ny = vx / len;
      const sep = siblingCount > 1 ? slot * 40 : 0;

      // For multi-column diagonal jumps, route smoothly via middle corridor
      const midLift = colSpan >= 2 ? (goingDown ? 20 : -22) : 0;

      p1 = {
        x: p0.x + vx * 0.36 + nx * sep,
        y: p0.y + vy * 0.14 + ny * sep + midLift,
      };
      p2 = {
        x: p0.x + vx * 0.64 + nx * sep,
        y: p0.y + vy * 0.86 + ny * sep + midLift,
      };
    }

    const mid = cubicPointAt(p0, p1, p2, p3, 0.5);
    const path = `M ${round1(p0.x)} ${round1(p0.y)} C ${round1(p1.x)} ${round1(p1.y)}, ${round1(p2.x)} ${round1(p2.y)}, ${round1(p3.x)} ${round1(p3.y)}`;

    return {
      id: `edge-${globalIdx}-${s.id}--${t.id}--${kind}`,
      source: s.id,
      target: t.id,
      kind,
      note,
      path,
      startX: round1(p0.x),
      startY: round1(p0.y),
      endX: round1(p3.x),
      endY: round1(p3.y),
      labelX: round1(mid.x),
      labelY: round1(mid.y),
      isReciprocal,
      crossTrack,
    };
  });

  // Canonical order: core kinds first, then any extra kinds alphabetically
  const extraKinds = [...seenKinds]
    .filter((k) => !(CORE_RELATION_KINDS as readonly string[]).includes(k))
    .sort();

  return {
    width: totalWidth,
    height: totalHeight,
    headerHeight,
    nodeWidth,
    nodeHeight,
    columns,
    lanes,
    nodes,
    edges,
    relationKinds: [...CORE_RELATION_KINDS, ...extraKinds],
  };
}
