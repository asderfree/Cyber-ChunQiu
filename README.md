# 赛博春秋 · Cyber-ChunQiu (Chronicle of the Net)

一部**全球技术史 × 中文互联网文化史双轨交织**、**基于 GitHub 分主题史官协同**、**抗数字腐烂**且**随滚动切换 6 大年代 UI** 的开源双语互联网史书。

在线预览 / Live Site: https://asderfree.github.io/Cyber-ChunQiu/zh/

## 六大内容主题卷（可扩展 · Extensible Content Domains）

所有主题均以数据驱动定义在 `governance/curators.yaml` 中（`category: content`），前端筛选栏、投稿表单、治理页与 `.github/CODEOWNERS` 自动同步：

| Domain ID | 中文主题卷 | English Topic | 涵盖范围 |
| :--- | :--- | :--- | :--- |
| `tech` | 技术与基建 | Tech & Infrastructure | 协议、网线专线、浏览器、开源底座、安全漏洞 |
| `products` | 产品与工具 | Apps & Products | 搜索引擎、门户、超级 App、AI 应用、工具软件 |
| `community` | 社区与社交 | Social & Communities | BBS、论坛、贴吧、豆瓣、博客、RSS、微博 |
| `games` | 游戏与娱乐 | Games & Entertainment | 端游/网游、Flash 与页游、电竞、二次元、弹幕与直播 |
| `culture` | 文化与记忆 | Culture & Memories | 拨号与网吧体感、热梗、表情包、早期网文与口述史 |
| `society` | 公共与归档 | Society & Archives | 平台停服、数字腐烂抢救、隐私规则、行业大战 |

### 如何 3 步新增一个主题卷（零改前端代码）
1. 在 `governance/curators.yaml` 的 `domains:` 下新增一个 `category: content` 条目（配置 `name`、`description`、`tags`、`paths`、`curators`）。
2. 运行 `npm run ledger:sync-codeowners` 自动更新 `.github/CODEOWNERS`。
3. 在 `ledger/events/<new-domain>/<event-id>/` 下添加 `record.yaml`、`zh.md`、`en.md`，运行 `npm run build` 即可全站自动生效。

## 常用命令 / Commands

```bash
npm install
npm run ledger:sync-codeowners   # 同步 governance/curators.yaml -> .github/CODEOWNERS
npm run ledger:validate          # 校验 Zod 契约、SHA-256 摘要、引用完整性与双语覆盖
npm run ledger:archive-check     # 防断链镜像检查
npm run build                    # 校验 + 导出开放归档包 + Astro 构建 + Pagefind 双语索引
npm run dev                      # 本地开发预览
```

## 绑定自定义域名与 RSS 订阅 / Custom Domain (CNAME) & RSS Feeds

### 1 文件自动切换自定义域名（1-File CNAME Setup）
1. 在仓库根目录创建 `CNAME` 文件，仅写入目标域名（例如 `chronicle.example.com`，不要加 `https://`），提交并推送至 `main`。
2. 在域名 DNS 服务商处添加指向 `<owner>.github.io` 的 `CNAME` 记录（根域名使用 GitHub Pages 的 `A`/`ALIAS` 记录），并在仓库 **Settings → Pages** 中确认 Custom domain 与 **Enforce HTTPS**。
3. `.github/workflows/deploy-pages.yml` 会自动检测根目录 `CNAME`：
   - **存在 `CNAME`**：自动设置 `SITE_URL="https://<domain>"`、`BASE_PATH="/"`，并在构建后复制 `CNAME` 至 `dist/CNAME`。
   - **不存在 `CNAME`**：自动回退为 GitHub Pages 子路径 `https://<owner>.github.io/<repo>/`。

### 双语 RSS 2.0 订阅源 / Bilingual RSS 2.0 Feeds
每次静态构建都会自动生成包含全量校验词条、纪元/主题分类与双语摘要的标准 RSS 2.0 XML：
- **中文 RSS 2.0**：`https://asderfree.github.io/Cyber-ChunQiu/zh/rss.xml`（绑定自定义域名后为 `https://<your-domain>/zh/rss.xml`）
- **English RSS 2.0**：`https://asderfree.github.io/Cyber-ChunQiu/en/rss.xml`（自定义域名后为 `https://<your-domain>/en/rss.xml`）

