<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import {
  listAssessments,
  getAssessment,
  manualScore,
  confirmVerdict,
  listFailureCases,
  listBoundaries,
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

const verdictLabel: Record<string, string> = {
  pass: '✅ 放行',
  reject: '🚫 拦截',
  pending: '⏳ 待裁决',
}

const verdictClass = (v: string) => `verdict-${v}`

const sourceLabel = (s?: string) =>
  s === 'manual' ? '人工修正' : s === 'llm' ? 'LLM 建议' : s === 'rule' ? '规则评分' : (s || '')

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
    <table v-if="activeTab === 'failures'" class="table">
      <thead>
        <tr>
          <th>标题</th>
          <th>失败阶段</th>
          <th>类型</th>
          <th>置信度</th>
          <th>状态</th>
          <th>上报时间</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="f in failures" :key="f.caseId">
          <td>{{ f.title }}</td>
          <td>{{ f.failureStage }}</td>
          <td>{{ f.failureType }}</td>
          <td>{{ f.confidence }}</td>
          <td>{{ f.status }}</td>
          <td>{{ f.createdAt }}</td>
        </tr>
        <tr v-if="!failures.length">
          <td colspan="6" class="empty">暂无失败案例</td>
        </tr>
      </tbody>
    </table>

    <!-- 能力边界清单 -->
    <table v-if="activeTab === 'boundaries'" class="table">
      <thead>
        <tr>
          <th>条目</th>
          <th>类型</th>
          <th>分类</th>
          <th>版本</th>
          <th>原因</th>
          <th>创建时间</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="b in boundaries" :key="b.boundaryId">
          <td>{{ b.title }}</td>
          <td>{{ b.itemType }}</td>
          <td>{{ b.category }}</td>
          <td>v{{ b.version }}</td>
          <td>{{ b.reason }}</td>
          <td>{{ b.createdAt }}</td>
        </tr>
        <tr v-if="!boundaries.length">
          <td colspan="6" class="empty">暂无能力边界条目</td>
        </tr>
      </tbody>
    </table>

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
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.tabs { display: flex; gap: 8px; margin-bottom: 12px; }
.tab { padding: 6px 14px; border: 1px solid #ddd; background: #fff; border-radius: 6px; cursor: pointer; }
.tab.active { background: #2563eb; color: #fff; border-color: #2563eb; }
.table { width: 100%; border-collapse: collapse; background: #fff; }
.table th, .table td { border: 1px solid #eee; padding: 8px 10px; text-align: left; font-size: 13px; }
.table th { background: #f8fafc; }
.empty { color: #94a3b8; text-align: center; }
.error { color: #dc2626; }
.muted { color: #94a3b8; }
.btn { padding: 6px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; cursor: pointer; font-size: 13px; }
.btn.primary { background: #2563eb; color: #fff; border-color: #2563eb; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.verdict-pass { color: #16a34a; font-weight: 600; }
.verdict-reject { color: #dc2626; font-weight: 600; }
.verdict-pending { color: #d97706; font-weight: 600; }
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
.form-field textarea, .form-field input { width: 100%; box-sizing: border-box; }
.drawer-actions { display: flex; gap: 8px; margin-top: 12px; }
</style>
