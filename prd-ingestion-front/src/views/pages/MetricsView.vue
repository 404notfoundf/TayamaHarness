<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getMetricsOverview, getMetricsReport } from '@/services/metrics'
import type { MetricsOverview, MetricsBundle } from '@/models/metrics'

const loading = ref(false)
const error = ref('')
const overview = ref<MetricsOverview | null>(null)
const report = ref<MetricsBundle | null>(null)

const stageLabel: Record<string, string> = {
  drafting: '起草',
  reviewing: '评审',
  approved: '已批准',
  coding: '编码',
  testing: '测试',
  verifying: '验证',
  completed: '完成',
}

const verdictLabel: Record<string, string> = {
  pass: '放行',
  reject: '拦截',
  pending: '待裁决',
}

const approvalLabel: Record<string, string> = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  cancelled: '已取消',
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [o, r] = await Promise.all([getMetricsOverview(), getMetricsReport()])
    overview.value = o
    report.value = r
  } catch (e) {
    error.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    loading.value = false
  }
}

const cards = () => {
  const o = overview.value
  if (!o) return []
  return [
    { label: '需求入库', value: o.totalIngestions, hint: 'PRD 导入总数' },
    { label: 'Change 总数', value: o.totalChanges, hint: `近 7 天新建 ${o.changeThroughput7d}` },
    { label: '完成率', value: o.completionRate + '%', hint: `已完成 ${o.completedChanges}` },
    { label: '平均耗时', value: o.avgTimeHours + 'h', hint: `两小时完成率 ${o.twoHourRate}%` },
    { label: '拦截数', value: o.blockedCount, hint: `待审批 ${o.pendingApprovals}` },
    { label: '失败案例', value: o.openFailures, hint: '未关闭' },
  ]
}

const maxTrend = () =>
  Math.max(1, ...(report.value?.trend ?? []).map((t) => Math.max(t.ingested, t.completed)))

const maxStageMinutes = () =>
  Math.max(1, ...(report.value?.stageDurations ?? []).map((s) => s.p95Minutes))

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h2>运营度量</h2>
      <button class="btn primary" :disabled="loading" @click="load">刷新</button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading" class="muted">加载中…</p>

    <!-- 总览卡片 -->
    <div v-if="overview" class="cards">
      <div v-for="c in cards()" :key="c.label" class="card">
        <div class="card-value">{{ c.value }}</div>
        <div class="card-label">{{ c.label }}</div>
        <div class="card-hint">{{ c.hint }}</div>
      </div>
    </div>

    <template v-if="report">
      <!-- 趋势 -->
      <div class="section">
        <h3>近 14 天需求吞吐</h3>
        <table class="table">
          <thead>
            <tr>
              <th>日期</th>
              <th>入库量</th>
              <th>完成量</th>
              <th>趋势</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in report.trend" :key="t.date">
              <td>{{ t.date }}</td>
              <td>{{ t.ingested }}</td>
              <td>{{ t.completed }}</td>
              <td>
                <div class="bar-wrap">
                  <div class="bar ingested" :style="{ width: (t.ingested / maxTrend()) * 100 + '%' }" />
                  <div class="bar completed" :style="{ width: (t.completed / maxTrend()) * 100 + '%' }" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 阶段耗时 -->
      <div class="section">
        <h3>阶段耗时（平均 / P95）</h3>
        <table class="table">
          <thead>
            <tr>
              <th>阶段</th>
              <th>样本数</th>
              <th>平均（分钟）</th>
              <th>P95（分钟）</th>
              <th>耗时对比</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in report.stageDurations" :key="s.stage">
              <td>{{ stageLabel[s.stage] ?? s.stage }}</td>
              <td>{{ s.sampleCount }}</td>
              <td>{{ s.avgMinutes }}</td>
              <td>{{ s.p95Minutes }}</td>
              <td>
                <div class="bar-wrap">
                  <div class="bar p95" :style="{ width: (s.p95Minutes / maxStageMinutes()) * 100 + '%' }" />
                </div>
              </td>
            </tr>
            <tr v-if="!report.stageDurations.length">
              <td colspan="5" class="empty">暂无阶段耗时数据</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 失败分布 -->
      <div class="section grid-2">
        <div>
          <h3>失败分布（按阶段）</h3>
          <table class="table">
            <thead>
              <tr><th>阶段</th><th>数量</th><th>占比</th></tr>
            </thead>
            <tbody>
              <tr v-for="f in report.failureByStage" :key="f.name">
                <td>{{ stageLabel[f.name] ?? f.name }}</td>
                <td>{{ f.count }}</td>
                <td>{{ f.percent }}%</td>
              </tr>
              <tr v-if="!report.failureByStage.length"><td colspan="3" class="empty">无数据</td></tr>
            </tbody>
          </table>
        </div>
        <div>
          <h3>失败分布（按类型）</h3>
          <table class="table">
            <thead>
              <tr><th>类型</th><th>数量</th><th>占比</th></tr>
            </thead>
            <tbody>
              <tr v-for="f in report.failureByType" :key="f.name">
                <td>{{ f.name }}</td>
                <td>{{ f.count }}</td>
                <td>{{ f.percent }}%</td>
              </tr>
              <tr v-if="!report.failureByType.length"><td colspan="3" class="empty">无数据</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 可行性维度均值 -->
      <div class="section">
        <h3>可行性 7 维平均分</h3>
        <table class="table">
          <thead>
            <tr>
              <th>维度</th>
              <th>权重</th>
              <th>平均分</th>
              <th>分布</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in report.dimensionAverages" :key="d.dimKey">
              <td>{{ d.name }}</td>
              <td>{{ d.weight }}</td>
              <td>{{ d.avgScore }}</td>
              <td>
                <div class="bar-wrap">
                  <div class="bar dim" :style="{ width: (d.avgScore / 100) * 100 + '%' }" />
                </div>
              </td>
            </tr>
            <tr v-if="!report.dimensionAverages.length">
              <td colspan="4" class="empty">暂无评估数据</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 评估判定 + 审批分布 -->
      <div class="section grid-2">
        <div>
          <h3>评估判定分布</h3>
          <table class="table">
            <thead>
              <tr><th>判定</th><th>数量</th><th>占比</th></tr>
            </thead>
            <tbody>
              <tr v-for="v in report.verdictCounts" :key="v.name">
                <td>{{ verdictLabel[v.name] ?? v.name }}</td>
                <td>{{ v.count }}</td>
                <td>{{ v.percent }}%</td>
              </tr>
              <tr v-if="!report.verdictCounts.length"><td colspan="3" class="empty">无数据</td></tr>
            </tbody>
          </table>
        </div>
        <div>
          <h3>审批分布（共 {{ report.approvalTotal }} 次，平均周转 {{ report.approvalAvgHours }}h）</h3>
          <table class="table">
            <thead>
              <tr><th>状态</th><th>数量</th><th>占比</th></tr>
            </thead>
            <tbody>
              <tr v-for="a in report.approvalByStatus" :key="a.name">
                <td>{{ approvalLabel[a.name] ?? a.name }}</td>
                <td>{{ a.count }}</td>
                <td>{{ a.percent }}%</td>
              </tr>
              <tr v-if="!report.approvalByStatus.length"><td colspan="3" class="empty">无数据</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-bottom: 20px; }
.card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; }
.card-value { font-size: 26px; font-weight: 700; color: #1e293b; }
.card-label { font-size: 13px; color: #64748b; margin-top: 4px; }
.card-hint { font-size: 12px; color: #94a3b8; margin-top: 2px; }
.section { margin-bottom: 24px; }
.section h3 { margin-bottom: 8px; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.table { width: 100%; border-collapse: collapse; background: #fff; }
.table th, .table td { border: 1px solid #eee; padding: 8px 10px; text-align: left; font-size: 13px; }
.table th { background: #f8fafc; }
.empty { color: #94a3b8; text-align: center; }
.error { color: #dc2626; }
.muted { color: #94a3b8; }
.btn { padding: 6px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; cursor: pointer; font-size: 13px; }
.btn.primary { background: #2563eb; color: #fff; border-color: #2563eb; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.bar-wrap { display: flex; gap: 2px; height: 12px; align-items: flex-end; }
.bar { border-radius: 3px; }
.bar.ingested { background: #3b82f6; }
.bar.completed { background: #10b981; }
.bar.p95 { background: #f59e0b; }
.bar.dim { background: #8b5cf6; }
</style>
