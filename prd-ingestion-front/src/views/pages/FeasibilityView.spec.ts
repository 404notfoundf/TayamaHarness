import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import FeasibilityView from './FeasibilityView.vue'
import type { FeasibilityAssessmentSummary, FeasibilityAssessment } from '@/models/feasibility'
import {
  listAssessments,
  getAssessment,
  manualScore,
  confirmVerdict,
  listFailureCases,
  listBoundaries,
} from '@/services/feasibility'

vi.mock('@/services/feasibility', () => ({
  listAssessments: vi.fn(),
  getAssessment: vi.fn(),
  manualScore: vi.fn(),
  confirmVerdict: vi.fn(),
  listFailureCases: vi.fn(),
  listBoundaries: vi.fn(),
}))

// ---- 复现场景 ----
// 可行性评估页：进入页面自动加载评估卡列表（规则评分卡），
// 点击「详情/修正」打开抽屉展示 7 维分数与人工修正表单。
const summary = (
  assessmentId: string,
  title: string,
  totalScore: number,
  verdict: 'pass' | 'reject',
): FeasibilityAssessmentSummary => ({
  assessmentId,
  ingestionId: 'ing-1',
  changeId: 'chg-1',
  title,
  totalScore,
  verdict,
  status: 'open',
  source: 'rule',
  createdAt: '2026-08-20T10:00:00Z',
  updatedAt: '2026-08-20T10:00:00Z',
})

const detail: FeasibilityAssessment = {
  assessmentId: 'as-1',
  changeId: 'chg-1',
  title: '用户登录模块实现',
  clarityScore: 80,
  repoMatchScore: 70,
  scopeScore: 60,
  complexityScore: 55,
  dependencyScore: 50,
  riskScore: 65,
  deliveryScore: 75,
  totalScore: 66,
  verdict: 'pass',
  status: 'open',
  source: 'rule',
  comment: '',
  evaluatedBy: 'system',
  createdAt: '2026-08-20T10:00:00Z',
  updatedAt: '2026-08-20T10:00:00Z',
}

describe('FeasibilityView', () => {
  beforeEach(() => {
    vi.mocked(listAssessments).mockResolvedValue([
      summary('as-1', '用户登录模块实现', 66, 'pass'),
      summary('as-2', '支付对账链路改造', 42, 'reject'),
    ])
    vi.mocked(listFailureCases).mockResolvedValue([])
    vi.mocked(listBoundaries).mockResolvedValue([])
    vi.mocked(getAssessment).mockResolvedValue(detail)
    vi.mocked(manualScore).mockResolvedValue({ ...detail, source: 'manual', totalScore: 70 })
    vi.mocked(confirmVerdict).mockResolvedValue({ ...detail, verdict: 'pass' })
  })

  it('加载后展示评估卡列表（总分与裁决）', async () => {
    const wrapper = mount(FeasibilityView)
    await flushPromises()

    expect(wrapper.text()).toContain('用户登录模块实现')
    expect(wrapper.text()).toContain('支付对账链路改造')
    expect(wrapper.text()).toContain('66')
    expect(wrapper.text()).toContain('42')
    expect(wrapper.text()).toContain('🚫 拦截')
  })

  it('点击详情打开抽屉并展示 7 维评分', async () => {
    const wrapper = mount(FeasibilityView)
    await flushPromises()

    const buttons = wrapper.findAll('button')
    const detailBtn = buttons.find((b) => b.text().includes('详情/修正'))
    expect(detailBtn).toBeTruthy()
    await detailBtn!.trigger('click')
    await flushPromises()

    expect(getAssessment).toHaveBeenCalledWith('as-1')
    expect(wrapper.text()).toContain('需求清晰度')
    expect(wrapper.text()).toContain('技术复杂度')
    expect(wrapper.text()).toContain('人工修正意见')
  })

  it('保存人工修正分后调用 manualScore 并刷新列表', async () => {
    const wrapper = mount(FeasibilityView)
    await flushPromises()

    await wrapper.findAll('button').find((b) => b.text().includes('详情/修正'))!.trigger('click')
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text().includes('保存修正分'))!.trigger('click')
    await flushPromises()

    expect(manualScore).toHaveBeenCalledWith('as-1', expect.objectContaining({ clarityScore: 80 }))
    expect(listAssessments).toHaveBeenCalled()
  })
})
