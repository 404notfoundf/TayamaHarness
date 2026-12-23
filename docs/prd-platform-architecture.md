# PRD 智能解析平台架构设计

> 本文档是 PRD 智能解析平台（Harness Flow）的完整架构说明，对应 `docs/arch/01-项目架构设计.svg` 架构图。

## 系统架构总览

![项目架构设计图](arch/01-项目架构设计.svg)

> 上图对应的 SVG 文件位于 `docs/arch/01-项目架构设计.svg`，可缩放查看细节。

## 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 前端框架 | Vue 3 + TypeScript | Vue 3.5+ |
| 构建工具 | Vite | 8.x |
| 状态管理 | Pinia | 3.x |
| 路由 | Vue Router | 5.x |
| 后端框架 | Spring Boot | 3.4.x |
| Java 版本 | JDK | 21 LTS |
| 构建工具 | Maven | 3.9+ |
| 数据库 | MySQL | 8.0 |
| 对象存储 | MinIO | 最新 |
| AI 接口 | OpenAI 兼容接口 | 任意 |

## 模块详解

### 前端模块

| 页面 | 路由 | 说明 |
|------|------|------|
| LoginView | `/login` | 登录页面，JWT Token 认证 |
| ProjectListView | `/projects` | 项目列表与创建入口；`/` 重定向到这里 |
| UserManagementView | `/users` | 全局用户管理（管理员） |
| PrdImportView | `/project/:projectId/prd/import` | PRD 粘贴/上传与解析 |
| ReviewView | `/project/:projectId/review` | 校验面板，对照并确认 4 类文档 |
| KanbanView | `/project/:projectId/kanban` | 需求看板，4 列展示所有 Change |
| TemplateView | `/project/:projectId/templates` | 模板管理 |
| PipelineView | `/project/:projectId/pipeline/:changeId?` | 流水线详情页，展示 Change 内容和阶段 |
| MemberView | `/project/:projectId/members` | 项目成员与角色 |
| FeasibilityView | `/project/:projectId/feasibility` | 可行性评估卡、失败案例上报与状态、能力边界增改停用 |
| ApprovalView | `/project/:projectId/approval` | 审批门禁配置与任务处理；触发阶段仅限 drafting / reviewing / approved / completed |
| MetricsView | `/project/:projectId/metrics` | 运营度量总览与报表 |

### 后端控制器

| 控制器 | 路径 | 说明 |
|--------|------|------|
| AuthController | `/api/v1/auth` | 登录/注册、当前用户、项目成员与用户管理 |
| PrdController | `/api/v1/prd` | PRD 文档导入/解析/确认/重解析 |
| DocumentController | `/api/v1/documents` | 4 篇文档 CRUD 与审批 |
| ChangeController | `/api/v1/changes` | Change CRUD + 重新生成 |
| PipelineController | `/api/v1/pipeline` | 流水线阶段推进/状态查询 |
| KanbanController | `/api/v1/kanban` | 看板统计 |
| RequirementController | `/api/v1/requirements` | 需求追溯树 |
| FeasibilityController | `/api/v1/feasibility` | 可行性评估、失败案例、能力边界 |
| ApprovalController | `/api/v1/approval` | 审批门禁配置与任务流转 |
| MetricsController | `/api/v1/metrics` | 运营度量总览与报表 |
| FileUploadController | `/api/v1/files` | 分片上传（MinIO） |
| ProjectController | `/api/v1/projects` | 项目 CRUD |
| LanguageController | `/api/v1/languages` | 语言字典 |
| FrameworkController | `/api/v1/frameworks` | 框架字典 |
| TemplateController | `/api/v1/templates` | 解析模板 |

### 后端服务

| 服务 | 说明 |
|------|------|
| AuthService / AuthorizationService | 登录鉴权、项目成员与角色校验 |
| AiService | AI/LLM 解析，支持 OpenAI 兼容接口，可开关 (`ai.enabled`) |
| PrdIngestionService | PRD 文档导入主流程编排 |
| DocumentService | 4 篇文档的 CRUD、确认与审批 |
| ChangeService | Change 的 CRUD + 重新生成；创建后自动做可行性评估 |
| PipelineService | 流水线阶段推进与看板统计；推进前校验可行性裁决与审批门禁，未通过返回 409 |
| FeasibilityService | 7 维规则评分、人工修正、失败案例、能力边界清单 |
| ApprovalService | 门禁配置与审批任务流转 |
| MetricsService | 汇总流水线、评估与审批数据 |
| FileUploadService | 文件上传/分片合并/MinIO 操作，可开关 (`minio.enabled`) |
| ProjectService | 项目 CRUD |
| TemplateService | 解析模板维护 |
| LanguageService / FrameworkService | 语言与框架字典 |

### 解析引擎（6 个组件）

| 组件 | 说明 |
|------|------|
| DomainTemplateRegistry | 预设 8 个领域模板，用于模板匹配解析 |
| AiService | LLM 解析，调用 AI 接口解析 PRD 文档 |
| PrdSectionParser | 章节层级解析器，构建章节树 |
| SectionTypeClassifier | 章节类型分类器，加权评分判断章节属于哪个文档类型 |
| RequirementExtractor / DataEntityExtractor / InterfaceExtractor / ArchDecisionExtractor | 4 个正交提取器（业务模型/数据模型/接口协议/架构决策） |
| ChangeComposer | 8 个合成模块，从 4 文档合成 Change.md 内容 |

### 数据库表

| 表名 | 说明 |
|------|------|
| `prd_language` / `prd_framework` | 语言与框架字典 |
| `prd_project` / `prd_project_framework` / `prd_project_template` | 项目及其框架、模板关联 |
| `prd_ingestion` | PRD 文档导入记录 |
| `prd_document` / `prd_document_approval` | 4 篇结构化文档及审批记录 |
| `prd_requirement` | 需求条目 |
| `prd_data_entity` / `prd_data_entity_attribute` / `prd_data_entity_relation` | 数据模型 |
| `prd_interface` | 接口协议 |
| `prd_architecture_decision` | 架构决策 |
| `prd_change` | Change 主表 |
| `prd_change_document_ref` | Change 关联文档 |
| `prd_change_acceptance_criteria` | 验收标准 |
| `prd_pipeline_stage` | 流水线阶段记录 |
| `prd_change_log` | 操作日志 |
| `prd_template` / `prd_template_version` | 解析模板及版本 |
| `prd_kanban_list` / `prd_kanban_card` | 看板列与卡片 |
| `prd_file_metadata` / `prd_file_chunks` | 上传文件与分片 |
| `sys_user` / `sys_role` / `sys_user_role` | 用户与角色 |
| `sys_permission` / `sys_role_permission` | 权限 |
| `sys_project_member` | 项目成员 |
| `prd_llm_result` | LLM 解析结果 |
| `prd_feasibility_dimension` | 可行性评分维度配置（7 维 + 权重） |
| `prd_feasibility_assessment` | 可行性评估卡（规则评分 + 人工修正） |
| `prd_failure_case` | 失败案例日志 |
| `prd_capability_boundary` | 能力边界清单 |
| `prd_approval_gate` | 审批门禁介入点配置 |
| `prd_approval_task` | 审批任务实例 |
| `prd_approval_record` | 审批操作记录 |

## 评估拦截、审批放行与度量反馈

```
PRD 导入 → Change 创建 → 自动可行性评估（规则评分） → 总分 <60 拦截并记录失败案例
   → 流水线推进（目标阶段校验审批门禁） → 运营度量聚合（吞吐/耗时/失败分布/审批周转）
```

推进接口在可行性裁决为 `reject` 时返回 `409 FEASIBILITY_REJECTED`；目标阶段存在未通过审批时返回 `409 APPROVAL_REQUIRED`。看板仍是原来的四列。

## 可开关组件

系统支持通过配置开关控制 AI 和 MinIO 组件的启用：

| 配置 | 环境变量 | 默认值 | 说明 |
|------|---------|--------|------|
| `ai.enabled` | `AI_ENABLED` | `true` | 是否启用 AI 解析 |
| `minio.enabled` | `MINIO_ENABLED` | `true` | 是否启用 MinIO 文件存储 |

关闭后，对应组件不会加载，系统以降级模式运行（AI 关闭时 fallback 到模板/章节算法，MinIO 关闭时文件操作返回 503）。