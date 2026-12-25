export type Locale = 'zh' | 'en';

export interface EraMeta {
  id: '1969-crt' | '1993-web1' | '1999-bbs' | '2006-web2' | '2011-skeuo' | '2024-ai';
  span: string;
  icon: string;
  address: string;
  short: Record<Locale, string>;
  title: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  tags: Record<Locale, string[]>;
}

export const ERAS: EraMeta[] = [
  {
    id: '1969-crt',
    span: '1969 — 1990',
    icon: '>_',
    address: 'ARPANET://IMP-01/UCLA-TO-SRI',
    short: { zh: '69终端', en: '69 CRT' },
    title: { zh: '前万维网与磷绿终端纪元', en: 'Pre-Web & Phosphor Terminal Era' },
    subtitle: {
      zh: 'ARPANET · TCP/IP · 电子邮件破冰 · 只有命令行与绿字荧光屏的网络黎明',
      en: 'ARPANET · TCP/IP · First Cross-Border Emails · Dawn of Packet Switching',
    },
    tags: {
      zh: ['TCP/IP', 'RFC', 'UUCP', 'VT100', '第一封越洋邮件'],
      en: ['TCP/IP', 'RFC', 'Packet Switching', 'VT100', 'CANET'],
    },
  },
  {
    id: '1993-web1',
    span: '1991 — 1997',
    icon: 'W3',
    address: 'http://info.cern.ch/hypertext/WWW/TheProject.html',
    short: { zh: '93万维网', en: '93 Web1' },
    title: { zh: '万维网启蒙与 64K 专线接入', en: 'Dawn of the Web & China 64K Link' },
    subtitle: {
      zh: 'Mosaic 灰底蓝链 · 超文本向公众敞开 · 中国全功能连入国际互联网',
      en: 'Mosaic Gray & Blue Links · Public Domain WWW · Chinese Campus BBS Begins',
    },
    tags: {
      zh: ['HTTP/0.9', 'Mosaic', '64K专线', '水木清华', 'Telnet'],
      en: ['HTTP/0.9', 'Mosaic', 'CERN Public Domain', 'Shuimu BBS', 'Telnet'],
    },
  },
  {
    id: '1999-bbs',
    span: '1998 — 2004',
    icon: '■',
    address: 'telnet://bbs.tsinghua.edu.cn:23  [VISITOR #0049821]',
    short: { zh: '99 BBS', en: '99 BBS' },
    title: { zh: '黄金 BBS、门户与 56K 拨号猫', en: 'Golden BBS, Search & 56K Dial-Up' },
    subtitle: {
      zh: '深蓝 ANSI 字符画 · Win98 窗口 · 即时通讯与天涯社区塑造第一代中文公共广场',
      en: 'Deep ANSI Blue · Win98 Chrome · PageRank, OICQ & Early Mass Netizen Culture',
    },
    tags: {
      zh: ['PageRank', 'OICQ', '天涯社区', '56K拨号', 'ANSI'],
      en: ['PageRank', 'OICQ', 'Tianya Club', '56K Modem', 'ANSI'],
    },
  },
  {
    id: '2006-web2',
    span: '2005 — 2010',
    icon: 'RSS',
    address: 'https://reader.web2.chronicle/feed.xml · 140-char stream',
    short: { zh: '06 Web2', en: '06 Web2' },
    title: { zh: 'Web 2.0、RSS 与微博客理想主义', en: 'Web 2.0, RSS & Microblogging Idealism' },
    subtitle: {
      zh: '高光渐变与圆角 · 人人皆可创作 · 豆瓣/贴吧/饭否与开放订阅制的黄金年代',
      en: 'Glossy Gradients · Independent Blogs · RSS Feeds, Twitter & Fanfou/Weibo',
    },
    tags: {
      zh: ['RSS 2.0', '豆瓣', '贴吧', 'Twitter', '饭否/微博'],
      en: ['RSS 2.0', 'Twitter', 'Fanfou', 'Weibo', 'Open APIs'],
    },
  },
  {
    id: '2011-skeuo',
    span: '2011 — 2014',
    icon: '◈',
    address: 'mobile://superapp.timeline/moments · 3G/4G',
    short: { zh: '11拟物', en: '11 Mobile' },
    title: { zh: '移动启蒙、拟物设计与超级 App 分叉', en: 'Mobile Dawn, Skeuomorphism & Super-Apps' },
    subtitle: {
      zh: '触摸屏上的纸纹与皮革 · 微信定义封闭生态 · RSS 退场与开源安全警钟',
      en: 'Linen & Leather UI · WeChat Super-App Divergence · RSS Sunset & Heartbleed',
    },
    tags: {
      zh: ['微信', '朋友圈', 'Google Reader谢幕', 'Heartbleed', '拟物化'],
      en: ['WeChat', 'Super-App', 'Google Reader Sunset', 'Heartbleed', 'OpenSSL'],
    },
  },
  {
    id: '2024-ai',
    span: '2015 — 2026',
    icon: '✦',
    address: 'chronicle://net.archive/ai-stream · IPFS Verified',
    short: { zh: '24现代AI', en: '24 AI Era' },
    title: { zh: '算法接管、数字腐烂与生成式 AI', en: 'Algorithmic Feeds, Digital Rot & Generative AI' },
    subtitle: {
      zh: '自然语言成为新入口 · 对抗断链的纯文本 Git 与去中心化抢救归档运动',
      en: 'Natural Language Interfaces · Fighting Link Rot via Plain-Text & Decentralized Archives',
    },
    tags: {
      zh: ['ChatGPT', '数字腐烂', 'WACZ归档', 'Git账本', '去中心化史馆'],
      en: ['ChatGPT', 'Link Rot', 'WACZ Archive', 'Git-as-Ledger', 'IPFS'],
    },
  },
];

export const UI_TEXT = {
  zh: {
    siteTitle: '赛博通史 · Chronicle of the Net',
    siteSubtitle: '全球技术 × 中文互联网文化 · 去中心化双语史书',
    navTimeline: '双轨编年',
    navGraph: '演化图谱',
    navEntities: '实体档案',
    navChronicles: '专题史卷',
    navSearch: '全文检索',
    navGovernance: '史官治理',
    navArchiveJson: '下载开放数据',
    searchTitle: '全站双语全文检索',
    searchPlaceholder: '检索事件、协议、BBS、人物、专题或文物…（支持中英文）',
    searchEmpty: '未找到匹配的史料词条，请尝试更短的关键词或切换为「中英全库」检索。',
    searchNoIndexHint:
      '全文检索索引（/pagefind/pagefind.js）尚未生成。在本地开发模式下，请先运行 npm run build && npm run preview 以生成并体验 Pagefind 静态全文检索。',
    readerModeOn: '退出纯阅读',
    readerModeOff: '纯阅读',
    timeMachineOn: '时光机: 开',
    timeMachineOff: '已锁定皮肤',
    submitProposal: '+ GitHub 投稿',
    filterAllTracks: '双轨交织',
    filterGlobal: '全球技术',
    filterCn: '中文互联网',
    filterAllTiers: '全部来源',
    filterPrimary: '已考证',
    filterOral: '亲历口述',
    globalRail: 'GLOBAL TRACK · 全球技术协议与范式演进',
    cnRail: 'CN TRACK · 中文互联网生态与集体记忆',
    heroEyebrow: 'GIT-AS-LEDGER · GITHUB 分主题史官协同 · 双语统一账本',
    heroHeading: '一部活着的互联网通史：从 1969 磷绿终端到 2026 生成式网络',
    heroDesc:
      '核心事实元数据与 SHA-256 文物归档唯一存管，中英正文独立演进。向下滚动体验 6 个年代的界面演变，按主题卷筛选或点击任意词条检验一手史料。',
    currentEraLabel: '当前视觉年代',
    recordsCountLabel: '已校验词条',
    archiveLabel: '开放镜像',
    inspectDetail: '全文与史料 →',
    quickPreview: '快速检验',
    primaryBadge: '已考证史实',
    oralBadge: '亲历者口述',
    backToTimeline: '← 返回双轨编年',
    editOnGithub: '在 GitHub 上勘误 / 补充翻译',
    artifactHeading: '一手数字文物与防断链验证',
    relationsHeading: '跨洋与演化脉络',
    curatorsHeading: '主题审校人签名',
    rawSourceHeading: 'Git 单一事实来源（record.yaml）',
    governanceTitle: '去中心化主题治理与开放镜像',
    governanceDesc:
      '按普通人直觉划分 6 大内容主题卷，所有词条合并由 governance/curators.yaml 与 .github/CODEOWNERS 公开路由，随时可在配置文件中零代码扩展新主题卷。',
    footerLicense: '内容采用 CC BY-SA 4.0 协议 · Git 仓库即史书本体，构建自动生成开放 JSON 归档包供全网自由镜像。',
  },
  en: {
    siteTitle: 'Chronicle of the Net · 赛博春秋',
    siteSubtitle: 'Global Tech × Chinese Cyber Culture · Bilingual Decentralized History',
    navTimeline: 'Dual Timeline',
    navGraph: 'Lineage Graph',
    navEntities: 'Entities',
    navChronicles: 'Chronicles',
    navSearch: 'Search',
    navGovernance: 'Governance',
    navArchiveJson: 'Open Bundle',
    searchTitle: 'Bilingual Full-Text Search',
    searchPlaceholder: 'Search events, games, protocols, BBS, entities, chronicles, or artifacts (ZH / EN)…',
    searchEmpty: 'No matching chronicle entries found. Try shorter keywords or switch scope to All (ZH + EN).',
    searchNoIndexHint:
      'The static search index (/pagefind/pagefind.js) is not built yet. During local development, run npm run build && npm run preview to generate and query the Pagefind index.',
    readerModeOn: 'Exit Reader',
    readerModeOff: 'Reader Mode',
    timeMachineOn: 'Time Machine: ON',
    timeMachineOff: 'Skin Locked',
    submitProposal: '+ Submit via GitHub',
    filterAllTracks: 'Dual-Track',
    filterGlobal: 'Global Tech',
    filterCn: 'Chinese Net',
    filterAllTiers: 'All Sources',
    filterPrimary: 'Verified',
    filterOral: 'Oral Memory',
    globalRail: 'GLOBAL TRACK · Protocols, Standards & Paradigm Shifts',
    cnRail: 'CN TRACK · Chinese Internet Ecosystem & Collective Memory',
    heroEyebrow: 'GIT-AS-LEDGER · GITHUB TOPIC CURATORS · BILINGUAL SSOT',
    heroHeading: 'A Living History of the Internet: From 1969 CRT Terminals to 2026 AI',
    heroDesc:
      'Language-agnostic facts and SHA-256 archived artifacts live once in Git while Chinese and English narratives evolve side by side. Scroll to watch the UI morph across 6 eras.',
    currentEraLabel: 'Active Visual Era',
    recordsCountLabel: 'Verified Entries',
    archiveLabel: 'Open Mirrors',
    inspectDetail: 'Full Entry →',
    quickPreview: 'Quick Inspect',
    primaryBadge: 'Verified Fact',
    oralBadge: 'Oral Memory',
    backToTimeline: '← Back to Dual-Track Timeline',
    editOnGithub: 'Edit / Translate on GitHub',
    artifactHeading: 'Primary Digital Artifacts & Anti-Link-Rot Proof',
    relationsHeading: 'Cross-Border & Causal Lineage',
    curatorsHeading: 'Topic Curator Signatures',
    rawSourceHeading: 'Git Single Source of Truth (record.yaml)',
    governanceTitle: 'Decentralized Topic Governance & Open Mirrors',
    governanceDesc:
      'Organized into 6 intuitive public topics driven by governance/curators.yaml and .github/CODEOWNERS. New topics can be added directly in YAML without changing site code.',
    footerLicense: 'Licensed under CC BY-SA 4.0 · The Git repository is the book itself; every build exports an open JSON archive for permissionless mirroring.',
  },
} as const;

export const LAYER_LABELS: Record<Locale, Record<string, string>> = {
  zh: {
    protocol: '协议/基建',
    hardware: '硬件终端',
    platform: '产品/平台',
    community: '社区/论坛',
    culture: '文化/记忆',
    entertainment: '游戏/娱乐',
  },
  en: {
    protocol: 'Protocol',
    hardware: 'Hardware',
    platform: 'Platform',
    community: 'Community',
    culture: 'Culture',
    entertainment: 'Games & Media',
  },
};

export function getAltLocale(locale: Locale): Locale {
  return locale === 'zh' ? 'en' : 'zh';
}

export const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

export function withBase(path: string): string {
  if (!path.startsWith('/')) return path;
  if (!BASE_URL) return path;
  if (path === BASE_URL || path.startsWith(`${BASE_URL}/`)) return path;
  return `${BASE_URL}${path}`;
}

