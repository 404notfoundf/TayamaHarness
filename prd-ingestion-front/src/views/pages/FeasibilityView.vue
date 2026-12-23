<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import {
  listAssessments,
  getAssessment,
  manualScore,
  confirmVerdict,
  listFailureCases,
  createFailureCase,
  updateFailureCaseStatus,
  listBoundaries,
  createBoundary,
  updateBoundary,
  deleteBoundary,
} from '@/services/feasibility'
import type {
  FeasibilityAssessmentSummary,
  FeasibilityAssessment,
  FailureCase,
  CapabilityBoundary,
} from '@/models/feasibility'

const loading = ref(false)
const error = ref('')
const assessments = ref<FeasibilityAssessmentSummary[]>([])
const detail = ref<FeasibilityAssessment | null>(null)
const failures = ref<FailureCase[]>([])
const boundaries = ref<CapabilityBoundary[]>([])
const activeTab = ref<'assessments' | 'failures' | 'boundaries'>('assessments')

// 人工修正表单
const manualScores = ref<Record<string, number | null>>({
  clarityScore: null,
  repoMatchScore: null,
  scopeScore: null,
  complexityScore: null,
  dependencyScore: null,
  riskScore: null,
  deliveryScore: null,
})
const manualComment = ref('')
const saving = ref(false)

const showFailureForm = ref(false)
const failureForm = ref({
  title: '',
  failureStage: 'feasibility',
  failureType: 'score_miss',
  changeId: '',
  description: '',
  rootCause: '',
  impact: 'medium',
  confidence: 80,
})

const showBoundaryForm = ref(false)
const editingBoundary = ref<CapabilityBoundary | null>(null)
const boundaryForm = ref({
  itemType: 'guardrail',
  category: '',
  title: '',
  description: '',
  reason: '',
})

const verdictLabel: Record<string, string> = {
  pass: '✅ 放行',
  reject: '🚫 拦截',
  pending: '⏳ 待裁决',
}

const verdictClass = (v: string) => `verdict-${v}`

const sourceLabel = (s?: string) =>
  s === 'manual' ? '人工修正' : s === 'llm' ? 'LLM 建议' : s === 'rule' ? '规则评分' : (s || '')

const failureStatusLabel: Record<string, string> = {
  open: '待确认',
  confirmed: '已确认',
  closed: '已关闭',
}

const itemTypeLabel: Record<string, string> = {
  supported: '支持',
  unsupported: '不支持',
  guardrail: '约束',
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    assessments.value = await listAssessments()
    failures.value = await listFailureCases()
    boundaries.value = await listBoundaries()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    loading.value = false
  }
}

async function openDetail(summary: FeasibilityAssessmentSummary) {
  try {
    detail.value = await getAssessment(summary.assessmentId)
    const d = detail.value
    manualScores.value = {
      clarityScore: d.clarityScore,
      repoMatchScore: d.repoMatchScore,
      scopeScore: d.scopeScore,
      complexityScore: d.complexityScore,
      dependencyScore: d.dependencyScore,
      riskScore: d.riskScore,
      deliveryScore: d.deliveryScore,
    }
    manualComment.value = d.comment ?? ''
  } catch (e) {
    error.value = e instanceof Error ? e.message : '加载失败'
  }
}

async function saveManualScore() {
  if (!detail.value) return
  saving.value = true
  error.value = ''
  try {
    detail.value = await manualScore(detail.value.assessmentId, {
      ...manualScores.value,
      comment: manualComment.value || undefined,
    })
  } catch (e) {
    error.value = e instanceof Error ? e.message : '保存失败'
  } finally {
    saving.value = false
  }
}

async function confirm() {
  if (!detail.value) return
  saving.value = true
  error.value = ''
  try {
    detail.value = await confirmVerdict(detail.value.assessmentId)
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '确认失败'
  } finally {
    saving.value = false
  }
}

function openFailureForm() {
  failureForm.value = {
    title: '',
    failureStage: 'feasibility',
    failureType: 'score_miss',
    changeId: '',
    description: '',
    rootCause: '',
    impact: 'medium',
    confidence: 80,
  }
  showFailureForm.value = true
}

async function saveFailure() {
  if (!failureForm.value.title.trim()) return
  saving.value = true
  error.value = ''
  try {
    await createFailureCase({
      title: failureForm.value.title.trim(),
      failureStage: failureForm.value.failureStage,
      failureType: failureForm.value.failureType,
      changeId: failureForm.value.changeId.trim() || undefined,
      description: failureForm.value.description.trim() || undefined,
      rootCause: failureForm.value.rootCause.trim() || undefined,
      impact: failureForm.value.impact,
      confidence: failureForm.value.confidence,
    })
    showFailureForm.value = false
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '上报失败'
  } finally {
    saving.value = false
  }
}

async function changeFailureStatus(item: FailureCase, status: string) {
  if (item.status === status) return
  saving.value = true
  error.value = ''
  try {
    await updateFailureCaseStatus(item.caseId, status)
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '更新失败'
  } finally {
    saving.value = false
  }
}

function openCreateBoundary() {
  editingBoundary.value = null
  boundaryForm.value = {
    itemType: 'guardrail',
    category: '',
    title: '',
    description: '',
    reason: '',
  }
  showBoundaryForm.value = true
}

function openEditBoundary(item: CapabilityBoundary) {
  editingBoundary.value = item
  boundaryForm.value = {
    itemType: item.itemType,
    category: item.category ?? '',
    title: item.title,
    description: item.description ?? '',
    reason: item.reason ?? '',
  }
  showBoundaryForm.value = true
}

async function saveBoundary() {
  if (!boundaryForm.value.title.trim()) return
  saving.value = true
  error.value = ''
  try {
    const payload = {
      itemType: boundaryForm.value.itemType,
      category: boundaryForm.value.category.trim(),
      title: boundaryForm.value.title.trim(),
      description: boundaryForm.value.description.trim() || undefined,
      reason: boundaryForm.value.reason.trim() || undefined,
      enabled: true,
    }
    if (editingBoundary.value) {
      await updateBoundary(editingBoundary.value.boundaryId, payload)
    } else {
      await createBoundary(payload)
    }
    showBoundaryForm.value = false
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '保存失败'
  } finally {
    saving.value = false
  }
}

async function removeBoundary(item: CapabilityBoundary) {
  if (!window.confirm(`确定停用能力边界「${item.title}」？`)) return
  saving.value = true
  error.value = ''
  try {
    await deleteBoundary(item.boundaryId)
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '停用失败'
  } finally {
    saving.value = false
  }
}

const dimensionRows = computed(() => {
  const d = detail.value
  if (!d) return []
  return [
    { key: 'clarityScore', label: '需求清晰度', score: d.clarityScore, max: 100 },
    { key: 'repoMatchScore', label: '仓库匹配度', score: d.repoMatchScore, max: 100 },
    { key: 'scopeScore', label: '改动范围', score: d.scopeScore, max: 100 },
    { key: 'complexityScore', label: '技术复杂度', score: d.complexityScore, max: 100 },
    { key: 'dependencyScore', label: '外部依赖', score: d.dependencyScore, max: 100 },
    { key: 'riskScore', label: '风险等级', score: d.riskScore, max: 100 },
    { key: 'deliveryScore', label: '交付形态', score: d.deliveryScore, max: 100 },
  ]
})

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h2>可行性评估</h2>
      <button class="btn primary" :disabled="loading" @click="load">刷新</button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading" class="muted">加载中…</p>

    <div class="tabs">
      <button
        :class="['tab', { active: activeTab === 'assessments' }]"
        @click="activeTab = 'assessments'"
      >
        评估卡（{{ assessments.length }}）
      </button>
      <button :class="['tab', { active: activeTab === 'failures' }]" @click="activeTab = 'failures'">
        失败案例（{{ failures.length }}）
      </button>
      <button :class="['tab', { active: activeTab === 'boundaries' }]" @click="activeTab = 'boundaries'">
        能力边界（{{ boundaries.length }}）
      </button>
    </div>

    <!-- 评估卡列表 -->
    <table v-if="activeTab === 'assessments'" class="table">
      <thead>
        <tr>
          <th>标题</th>
          <th>总分</th>
          <th>裁决</th>
          <th>来源</th>
          <th>更新时间</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="a in assessments" :key="a.assessmentId">
          <td>{{ a.title }}</td>
          <td>{{ a.totalScore }}</td>
          <td><span :class="verdictClass(a.verdict)">{{ verdictLabel[a.verdict] ?? a.verdict }}</span></td>
          <td>{{ sourceLabel(a.source) }}</td>
          <td>{{ a.updatedAt }}</td>
          <td><button class="btn" @click="openDetail(a)">详情/修正</button></td>
        </tr>
        <tr v-if="!assessments.length">
          <td colspan="6" class="empty">暂无评估卡，请在流水线创建 Change 后自动生成或手动触发评估</td>
        </tr>
      </tbody>
    </table>

    <!-- 失败案例 -->
    <div v-if="activeTab === 'failures'">
      <div class="section-header">
        <p class="muted">规则评分拦截会自动沉淀失败案例，也可在此手工上报。</p>
        <button class="btn" @click="openFailureForm">＋ 上报失败案例</button>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>标题</th>
            <th>失败阶段</th>
            <th>类型</th>
            <th>置信度</th>
            <th>状态</th>
            <th>上报时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="f in failures" :key="f.caseId">
            <td>{{ f.title }}</td>
            <td>{{ f.failureStage }}</td>
            <td>{{ f.failureType }}</td>
            <td>{{ f.confidence }}</td>
            <td>{{ failureStatusLabel[f.status] ?? f.status }}</td>
            <td>{{ f.createdAt }}</td>
            <td>
              <select
                class="select"
                :value="f.status"
                :disabled="saving"
                @change="changeFailureStatus(f, ($event.target as HTMLSelectElement).value)"
              >
                <option value="open">待确认</option>
                <option value="confirmed">已确认</option>
                <option value="closed">已关闭</option>
              </select>
            </td>
          </tr>
          <tr v-if="!failures.length">
            <td colspan="7" class="empty">暂无失败案例</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 能力边界清单 -->
    <div v-if="activeTab === 'boundaries'">
      <div class="section-header">
        <p class="muted">维护本项目支持、不支持和约束条目。停用后不再出现在清单中。</p>
        <button class="btn" @click="openCreateBoundary">＋ 新增条目</button>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>条目</th>
            <th>类型</th>
            <th>分类</th>
            <th>版本</th>
            <th>原因</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="b in boundaries" :key="b.boundaryId">
            <td>{{ b.title }}</td>
            <td>{{ itemTypeLabel[b.itemType] ?? b.itemType }}</td>
            <td>{{ b.category }}</td>
            <td>v{{ b.version }}</td>
            <td>{{ b.reason }}</td>
            <td>{{ b.createdAt }}</td>
            <td>
              <button class="btn" @click="openEditBoundary(b)">编辑</button>
              <button class="btn danger" @click="removeBoundary(b)">停用</button>
            </td>
          </tr>
          <tr v-if="!boundaries.length">
            <td colspan="7" class="empty">暂无能力边界条目</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 详情抽屉 -->
    <div v-if="detail" class="drawer-mask" @click.self="detail = null">
      <div class="drawer">
        <div class="drawer-header">
          <h3>{{ detail.title }}</h3>
          <button class="btn" @click="detail = null">✕ 关闭</button>
        </div>

        <div class="detail-meta">
          <span :class="verdictClass(detail.verdict)">{{ verdictLabel[detail.verdict] ?? detail.verdict }}</span>
          <span>总分 {{ detail.totalScore }}</span>
          <span>来源：{{ sourceLabel(detail.source) }}</span>
          <span>评估人：{{ detail.evaluatedBy ?? '-' }}</span>
        </div>

        <h4>7 维评分</h4>
        <div v-for="row in dimensionRows" :key="row.key" class="score-row">
          <span class="score-name">{{ row.label }}</span>
          <div class="score-bar">
            <div class="score-fill" :style="{ width: ((row.score ?? 0) / row.max) * 100 + '%' }" />
          </div>
          <input
            v-model.number="manualScores[row.key]"
            class="score-input"
            type="number"
            min="0"
            max="100"
          />
        </div>

        <div class="form-field">
          <label>人工修正意见</label>
          <textarea v-model="manualComment" rows="2" placeholder="说明修正理由（可选）" />
        </div>

        <div class="drawer-actions">
          <button class="btn" :disabled="saving" @click="saveManualScore">保存修正分</button>
          <button class="btn primary" :disabled="saving || detail.verdict === 'pass'" @click="confirm">
            {{ detail.verdict === 'pass' ? '已放行' : '确认裁决（放行）' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 失败案例上报表单 -->
    <div v-if="showFailureForm" class="drawer-mask" @click.self="showFailureForm = false">
      <div class="drawer">
        <div class="drawer-header">
          <h3>上报失败案例</h3>
          <button class="btn" @click="showFailureForm = false">✕ 关闭</button>
        </div>
        <div class="form-field">
          <label>标题 *</label>
          <input v-model="failureForm.title" placeholder="如：支付对账规则评分未达标" />
        </div>
        <div class="form-field">
          <label>失败阶段 *</label>
          <select v-model="failureForm.failureStage" class="select">
            <option value="assess">评估</option>
            <option value="feasibility">可行性</option>
            <option value="design">设计</option>
            <option value="coding">编码</option>
            <option value="review">评审</option>
            <option value="testing">测试</option>
            <option value="deploy">部署</option>
          </select>
        </div>
        <div class="form-field">
          <label>失败类型 *</label>
          <select v-model="failureForm.failureType" class="select">
            <option value="feasibility_reject">可行性拦截</option>
            <option value="score_miss">评分未达标</option>
            <option value="requirement_change">需求变更</option>
            <option value="scope_grow">范围膨胀</option>
            <option value="bug">缺陷</option>
            <option value="dependency_fail">依赖失败</option>
          </select>
        </div>
        <div class="form-field">
          <label>关联 Change ID</label>
          <input v-model="failureForm.changeId" placeholder="可选" />
        </div>
        <div class="form-field">
          <label>影响等级</label>
          <select v-model="failureForm.impact" class="select">
            <option value="low">低</option>
            <option value="medium">中</option>
            <option value="high">高</option>
            <option value="critical">严重</option>
          </select>
        </div>
        <div class="form-field">
          <label>置信度（0-100）</label>
          <input v-model.number="failureForm.confidence" type="number" min="0" max="100" />
        </div>
        <div class="form-field">
          <label>描述</label>
          <textarea v-model="failureForm.description" rows="2" placeholder="失败经过（可选）" />
        </div>
        <div class="form-field">
          <label>根因</label>
          <textarea v-model="failureForm.rootCause" rows="2" placeholder="根因分析（可选）" />
        </div>
        <div class="drawer-actions">
          <button class="btn" :disabled="saving" @click="showFailureForm = false">取消</button>
          <button class="btn primary" :disabled="saving || !failureForm.title.trim()" @click="saveFailure">上报</button>
        </div>
      </div>
    </div>

    <!-- 能力边界表单 -->
    <div v-if="showBoundaryForm" class="drawer-mask" @click.self="showBoundaryForm = false">
      <div class="drawer">
        <div class="drawer-header">
          <h3>{{ editingBoundary ? '编辑能力边界' : '新增能力边界' }}</h3>
          <button class="btn" @click="showBoundaryForm = false">✕ 关闭</button>
        </div>
        <div class="form-field">
          <label>标题 *</label>
          <input v-model="boundaryForm.title" placeholder="如：不支持跨库分布式事务" />
        </div>
        <div class="form-field">
          <label>类型 *</label>
          <select v-model="boundaryForm.itemType" class="select">
            <option value="supported">支持</option>
            <option value="unsupported">不支持</option>
            <option value="guardrail">约束</option>
          </select>
        </div>
        <div class="form-field">
          <label>分类</label>
          <input v-model="boundaryForm.category" placeholder="如 payment / security / migration" />
        </div>
        <div class="form-field">
          <label>描述</label>
          <textarea v-model="boundaryForm.description" rows="2" placeholder="条目说明（可选）" />
        </div>
        <div class="form-field">
          <label>原因</label>
          <textarea v-model="boundaryForm.reason" rows="2" placeholder="边界理由或历史踩坑（可选）" />
        </div>
        <div class="drawer-actions">
          <button class="btn" :disabled="saving" @click="showBoundaryForm = false">取消</button>
          <button class="btn primary" :disabled="saving || !boundaryForm.title.trim()" @click="saveBoundary">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.section-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
.tabs { display: flex; gap: 8px; margin-bottom: 12px; }
.tab { padding: 6px 14px; border: 1px solid #ddd; background: #fff; border-radius: 6px; cursor: pointer; }
.tab.active { background: #2563eb; color: #fff; border-color: #2563eb; }
.table { width: 100%; border-collapse: collapse; background: #fff; }
.table th, .table td { border: 1px solid #eee; padding: 8px 10px; text-align: left; font-size: 13px; }
.table th { background: #f8fafc; }
.empty { color: #94a3b8; text-align: center; }
.error { color: #dc2626; }
.muted { color: #94a3b8; }
.btn { padding: 6px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; cursor: pointer; font-size: 13px; margin-right: 4px; }
.btn.primary { background: #2563eb; color: #fff; border-color: #2563eb; }
.btn.danger { color: #dc2626; border-color: #fecaca; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.verdict-pass { color: #16a34a; font-weight: 600; }
.verdict-reject { color: #dc2626; font-weight: 600; }
.verdict-pending { color: #d97706; font-weight: 600; }
.select { padding: 5px 8px; border: 1px solid #cbd5e1; border-radius: 6px; }
.drawer-mask { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.35); display: flex; justify-content: flex-end; z-index: 50; }
.drawer { width: 480px; max-width: 95vw; background: #fff; height: 100%; overflow-y: auto; padding: 16px; }
.drawer-header { display: flex; align-items: center; justify-content: space-between; }
.detail-meta { display: flex; gap: 12px; margin: 8px 0; font-size: 13px; }
.score-row { display: flex; align-items: center; gap: 8px; margin: 6px 0; }
.score-name { width: 90px; font-size: 13px; }
.score-bar { flex: 1; height: 10px; background: #e2e8f0; border-radius: 5px; overflow: hidden; }
.score-fill { height: 100%; background: #2563eb; }
.score-input { width: 64px; }
.form-field { margin: 10px 0; }
.form-field label { display: block; font-size: 13px; margin-bottom: 4px; }
.form-field textarea, .form-field input, .form-field select { width: 100%; box-sizing: border-box; }
.drawer-actions { display: flex; gap: 8px; margin-top: 12px; }
</style>
