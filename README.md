# 赛博春秋 · Cyber-ChunQiu (Chronicle of the Net)

一部**全球技术史 × 中文互联网文化史双轨交织**、**基于 GitHub 分领域史官协同**、**抗数字腐烂**且**随滚动切换 6 大年代 UI** 的开源双语互联网史书。

A bilingual (`ZH` / `EN`), Git-as-Ledger, anti-link-rot history of the Internet weaving global protocol evolution with Chinese cyber culture—rendered through a scroll-driven 6-era UI engine.

## 目录架构 / Repository Architecture

```text
chronicle-of-the-net/
├── governance/
│   └── curators.yaml               # 分领域史官注册表与共识策略 / Domain curator governance
├── .github/
│   ├── CODEOWNERS                  # 由 curators.yaml 自动同步生成 / Auto-synced review routing
│   ├── PULL_REQUEST_TEMPLATE.md    # 双语投稿核验清单 / Bilingual PR checklist
│   └── workflows/
│       └── verify-and-archive.yml  # Schema、SHA-256、防断链与静态构建 CI
├── ledger/                         # 单一事实来源 (SSOT) / Plain-Text Ledger
│   ├── artifacts/*.yaml            # 独立数字文物与 SHA-256 哈希
│   └── events/<domain>/<id>/
│       ├── record.yaml             # 语言无关的唯一事实元数据 + 双语标题摘要 + 跨洋关系
│       ├── zh.md                   # 中文叙事正文
│       └── en.md                   # 英文叙事正文
├── scripts/
│   ├── validate-ledger.mjs         # Zod 契约 + SHA-256 + CODEOWNERS 路径一致性校验
│   ├── sync-codeowners.mjs         # governance/curators.yaml -> .github/CODEOWNERS
│   ├── archive-check.mjs           # 外链防断链校验
│   └── export-archive.mjs          # 导出 CC BY-SA 开放归档包 (chronicle-bundle.json)
└── src/
    ├── i18n/ui.ts                  # 双语界面词典与 6 大年代元数据
    ├── schema/ledger.mjs           # 共享 Zod Schema 契约
    ├── lib/ledger.ts               # 构建期账本加载器
    ├── styles/era-tokens.css       # Zero-CLS 6 大年代视觉 Token 引擎 + 纯阅读模式
    └── pages/
        ├── index.astro             # 默认跳转 /zh/
        └── [lang]/                 # /zh/ 与 /en/ 双语路由
            ├── index.astro         # 双轨编年时间轴 + 滚动年代变身 + GitHub 提案生成器
            ├── governance.astro    # 史官治理与开放镜像页
            └── events/[id].astro   # 每个词条的独立双语永久页面
```

## 常用命令 / Commands

```bash
npm install
npm run ledger:sync-codeowners   # 同步 governance/curators.yaml -> .github/CODEOWNERS
npm run ledger:validate          # 校验 Zod 契约、SHA-256 摘要、引用完整性与双语覆盖
npm run ledger:archive-check     # 防断链镜像检查
npm run build                    # 校验 + 导出开放归档包 + 构建 /zh/ & /en/ 静态站点
npm run dev                      # 启动本地开发预览
```
