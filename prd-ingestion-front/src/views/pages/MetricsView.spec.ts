import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import MetricsView from './MetricsView.vue'
import { getMetricsOverview, getMetricsReport } from '@/services/metrics'

vi.mock('@/services/metrics', () => ({
  getMetricsOverview: vi.fn(),
  getMetricsReport: vi.fn(),
}))

// ---- 复现场景 ----
// 运营度量页：进入页面并行加载总览卡片与完整报表，
// 展示趋势、阶段耗时、失败分布、维度均值、审批分布。

const overview = {
  totalIngestions: 120,
  totalChanges: 96,
  completedChanges: 60,
  completionRate: 62.5,
  blockedCount: 5,
  pendingApprovals: 3,
  openFailures: 2,
  avgTimeHours: 3.4,
  twoHourRate: 45.8,
  changeThroughput7d: 14,
}

const report = {
  trend: [
    { date: '2026-08-14', ingested: 8, completed: 3 },
    { date: '2026-08-15', ingested: 12, completed: 6 },
  ],
  stageDurations: [
    { stage: 'reviewing', sampleCount: 40, avgMinutes: 80.5, p95Minutes: 210 },
  ],
  failureByStage: [{ name: 'testing', count: 3, percent: 60 }],
  failureByType: [{ name: '边界情况', count: 3, percent: 60 }],
  dimensionAverages: [{ dimKey: 'clarity', name: '需求清晰度', weight: 20, avgScore: 75.5 }],
  verdictCounts: [{ name: 'pass', count: 50, percent: 62.5 }],
  approvalByStatus: [{ name: 'approved', count: 20, percent: 80 }],
  approvalTotal: 25,
  approvalAvgHours: 2.1,
}

describe('MetricsView', () => {
  beforeEach(() => {
    vi.mocked(getMetricsOverview).mockResolvedValue(overview)
    vi.mocked(getMetricsReport).mockResolvedValue(report)
  })

  it('加载后展示总览卡片', async () => {
    const wrapper = mount(MetricsView)
    await flushPromises()

    expect(getMetricsOverview).toHaveBeenCalled()
    expect(getMetricsReport).toHaveBeenCalled()
    expect(wrapper.text()).toContain('需求入库')
    expect(wrapper.text()).toContain('120')
    expect(wrapper.text()).toContain('62.5%')
  })

  it('展示趋势、阶段耗时与失败分布', async () => {
    const wrapper = mount(MetricsView)
    await flushPromises()

    expect(wrapper.text()).toContain('2026-08-14')
    expect(wrapper.text()).toContain('评审')
    expect(wrapper.text()).toContain('80.5')
    expect(wrapper.text()).toContain('210')
    expect(wrapper.text()).toContain('失败分布')
  })

  it('展示可行性维度均值与审批分布', async () => {
    const wrapper = mount(MetricsView)
    await flushPromises()

    expect(wrapper.text()).toContain('需求清晰度')
    expect(wrapper.text()).toContain('75.5')
    expect(wrapper.text()).toContain('审批分布')
    expect(wrapper.text()).toContain('平均周转 2.1h')
  })
})
