## 提案类型 / Proposal Type

- [ ] 新增历史事件 (`ledger/events/<domain>/<id>/`) / New Historical Event
- [ ] 新增数字文物归档 (`ledger/artifacts/<id>.yaml`) / New Digital Artifact
- [ ] 补充或润色双语翻译 (`zh.md` / `en.md`) / Bilingual Translation Update
- [ ] 史官治理提案 (`governance/curators.yaml`) / Curator Governance RFC

## 史料层级与防断链核验 / Epistemic Tier & Anti-Link-Rot Checklist

- [ ] 已明确区分 `primary_fact`（信史）或 `oral_memory`（口述记忆）
- [ ] 若为 `primary_fact`，已关联至少一个带 `sha256` 及冗余镜像（Wayback / R2 / IPFS）的 `Artifact`
- [ ] 本地已通过 `npm run ledger:validate` 与 `npm run build`
- [ ] 若修改了 `governance/curators.yaml`，已运行 `npm run ledger:sync-codeowners`
