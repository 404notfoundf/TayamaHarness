# K8s 发布工具 — k8s-release-toolkit

> **技能标识**: `k8s-release-toolkit`
> **使用场景**: 生成 Deployment、HPA、探针、灰度发布与回滚检查
> **定位**: 没有探针、没有资源限制时，禁止部署到 K8s

## 它做什么？

生成 Kubernetes 部署清单和发布脚本：Deployment / Service、HPA、liveness/readiness 探针、灰度发布策略、回滚检查脚本。

## 什么时候用？

- 首次引入 K8s 部署或生产发布
- `coding-skill` 检测到 `k8s/`、`deployment.yaml`、`Dockerfile`

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `k8s-release-toolkit [deploy\|hpa\|probe\|rollout\|all]` |
| 自动加载 | 检测到 K8s 清单或 Dockerfile |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `deploy` | Deployment + Service |
| `hpa` | 自动扩缩容 |
| `probe` | 存活/就绪探针 |
| `rollout` | 灰度发布 + 回滚脚本 |
| `all`（默认） | 全部组件 |

产物按 `k8s/base` + `overlays/{dev,staging,prod}` 组织。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| K8s 清单与发布脚本 | **本技能** |
| 部署后冒烟 | `deploy-verify` |
| 编码 | `coding-skill` |
