import type { APIRoute } from 'astro';
import { ERAS, UI_TEXT, getAltLocale, withBase, type Locale } from '../../i18n/ui';
import { formatEventDate, loadCuratorsRegistry, loadEvents } from '../../lib/ledger';

export function getStaticPaths() {
  return [{ params: { lang: 'zh' } }, { params: { lang: 'en' } }];
}

function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsoluteUrl(site: URL | undefined, pathname: string): string {
  const origin = (site ? site.toString() : 'https://asderfree.github.io').replace(/\/+$/, '') + '/';
  return new URL(withBase(pathname), origin).toString();
}

function toRfc822Date(dateStr: string): string {
  const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(dateStr.trim());
  const year = match ? Number(match[1]) : 1969;
  const month = match?.[2] ? Math.min(12, Math.max(1, Number(match[2]))) : 1;
  const day = match?.[3] ? Math.min(31, Math.max(1, Number(match[3]))) : 1;
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return Number.isNaN(dt.getTime()) ? new Date().toUTCString() : dt.toUTCString();
}

export const GET: APIRoute = ({ params, site }) => {
  const locale: Locale = params.lang === 'en' ? 'en' : 'zh';
  const altLocale = getAltLocale(locale);
  const t = UI_TEXT[locale];

  const events = [...loadEvents()].sort(
    (a, b) => b.date.start.localeCompare(a.date.start) || b.id.localeCompare(a.id)
  );
  const registry = loadCuratorsRegistry();
  const eraById = new Map(ERAS.map((e) => [e.id, e]));

  const channelLink = toAbsoluteUrl(site, `/${locale}/`);
  const selfLink = toAbsoluteUrl(site, `/${locale}/rss.xml`);
  const altFeedLink = toAbsoluteUrl(site, `/${altLocale}/rss.xml`);
  const lastBuildDate = new Date().toUTCString();

  const channelTitle =
    locale === 'zh'
      ? `${t.siteTitle} · 中文编年订阅 (RSS 2.0)`
      : `${t.siteTitle} · English Chronicle Feed (RSS 2.0)`;

  const channelDescription =
    locale === 'zh'
      ? `${t.siteSubtitle} — 收录 ${events.length} 条经史官校验的双语互联网历史词条（含中英对照与 SHA-256 抗断链档案）。`
      : `${t.siteSubtitle} — ${events.length} curator-verified bilingual internet history entries with SHA-256 anti-link-rot artifacts.`;

  const itemsXml = events
    .map((evt) => {
      const itemUrl = toAbsoluteUrl(site, `/${locale}/events/${evt.id}/`);
      const eraMeta = eraById.get(evt.era);
      const eraLabel = eraMeta ? `${eraMeta.span} ${eraMeta.title[locale]}` : evt.era;
      const domainMeta = registry.domains[evt.domain];
      const domainLabel = domainMeta?.name[locale] ?? evt.domain;
      const trackLabel =
        evt.track === 'global'
          ? locale === 'zh'
            ? '全球技术'
            : 'Global Tech'
          : evt.track === 'cn'
            ? locale === 'zh'
              ? '中文互联网'
              : 'Chinese Internet'
            : locale === 'zh'
              ? '双轨交汇'
              : 'Global × CN';
      const tierLabel = evt.epistemic_tier === 'oral_memory' ? t.oralBadge : t.primaryBadge;
      const formattedDate = formatEventDate(evt.date);

      const itemTitle = `[${evt.date.start.slice(0, 4)}] ${evt.title[locale]}`;
      const descParts = [
        evt.summary[locale],
        `${locale === 'zh' ? '时间' : 'Date'}: ${formattedDate} | ${locale === 'zh' ? '纪元' : 'Era'}: ${eraLabel} | ${locale === 'zh' ? '主题' : 'Topic'}: ${domainLabel} | ${trackLabel} (${tierLabel})`,
        `${altLocale === 'en' ? 'EN' : '中文'}: ${evt.title[altLocale]} — ${evt.summary[altLocale]}`,
      ];

      const categories = [
        evt.era,
        eraMeta?.short[locale] ?? evt.era,
        evt.domain,
        domainLabel,
        trackLabel,
      ];

      return [
        '    <item>',
        `      <title>${escapeXml(itemTitle)}</title>`,
        `      <link>${escapeXml(itemUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(itemUrl)}</guid>`,
        `      <pubDate>${escapeXml(toRfc822Date(evt.date.start))}</pubDate>`,
        ...categories.map((cat) => `      <category>${escapeXml(cat)}</category>`),
        `      <description>${escapeXml(descParts.join('\n\n'))}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(channelTitle)}</title>`,
    `    <link>${escapeXml(channelLink)}</link>`,
    `    <description>${escapeXml(channelDescription)}</description>`,
    `    <language>${locale === 'zh' ? 'zh-cn' : 'en-us'}</language>`,
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    '    <generator>Chronicle of the Net · Astro Static RSS 2.0</generator>',
    `    <atom:link href="${escapeXml(selfLink)}" rel="self" type="application/rss+xml" />`,
    `    <atom:link href="${escapeXml(altFeedLink)}" rel="alternate" hreflang="${altLocale}" type="application/rss+xml" />`,
    itemsXml,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
};
