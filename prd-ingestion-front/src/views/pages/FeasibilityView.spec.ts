import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import FeasibilityView from './FeasibilityView.vue'
import type {
  FeasibilityAssessmentSummary,
  FeasibilityAssessment,
  FailureCase,
  CapabilityBoundary,
} from '@/models/feasibility'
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

vi.mock('@/services/feasibility', () => ({
  listAssessments: vi.fn(),
  getAssessment: vi.fn(),
  manualScore: vi.fn(),
  confirmVerdict: vi.fn(),
  listFailureCases: vi.fn(),
  createFailureCase: vi.fn(),
  updateFailureCaseStatus: vi.fn(),
  listBoundaries: vi.fn(),
  createBoundary: vi.fn(),
  updateBoundary: vi.fn(),
  deleteBoundary: vi.fn(),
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

const failure: FailureCase = {
  caseId: 'fc-1',
  changeId: 'chg-1',
  failureStage: 'assess',
  failureType: 'feasibility_reject',
  title: '支付对账规则评分未达标',
  confidence: 90,
  status: 'open',
  createdAt: '2026-08-20T10:00:00Z',
}

const boundary: CapabilityBoundary = {
  boundaryId: 'cb-1',
  version: 1,
  itemType: 'unsupported',
  category: 'payment',
  title: '不支持跨库分布式事务',
  reason: '当前仓库没有分布式事务组件',
  createdAt: '2026-08-20T10:00:00Z',
}

describe('FeasibilityView', () => {
  beforeEach(() => {
    vi.mocked(listAssessments).mockResolvedValue([
      summary('as-1', '用户登录模块实现', 66, 'pass'),
      summary('as-2', '支付对账链路改造', 42, 'reject'),
    ])
    vi.mocked(listFailureCases).mockResolvedValue([failure])
    vi.mocked(listBoundaries).mockResolvedValue([boundary])
    vi.mocked(getAssessment).mockResolvedValue(detail)
    vi.mocked(manualScore).mockResolvedValue({ ...detail, source: 'manual', totalScore: 70 })
    vi.mocked(confirmVerdict).mockResolvedValue({ ...detail, verdict: 'pass' })
    vi.mocked(createFailureCase).mockResolvedValue(failure)
    vi.mocked(updateFailureCaseStatus).mockResolvedValue()
    vi.mocked(createBoundary).mockResolvedValue(boundary)
    vi.mocked(updateBoundary).mockResolvedValue()
    vi.mocked(deleteBoundary).mockResolvedValue()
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

  it('失败案例页可上报并改状态', async () => {
    const wrapper = mount(FeasibilityView)
    await flushPromises()

    await wrapper.findAll('button').find((b) => b.text().includes('失败案例'))!.trigger('click')
    expect(wrapper.text()).toContain('支付对账规则评分未达标')

    await wrapper.findAll('button').find((b) => b.text().includes('上报失败案例'))!.trigger('click')
    const titleInput = wrapper.findAll('input').find((el) => el.attributes('placeholder')?.includes('支付对账'))
    expect(titleInput).toBeTruthy()
    await titleInput!.setValue('手工上报的失败案例')
    await wrapper.findAll('button').find((b) => b.text() === '上报')!.trigger('click')
    await flushPromises()

    expect(createFailureCase).toHaveBeenCalledWith(
      expect.objectContaining({ title: '手工上报的失败案例', failureStage: 'feasibility' }),
    )

    const statusSelect = wrapper.find('select')
    await statusSelect.setValue('confirmed')
    await flushPromises()
    expect(updateFailureCaseStatus).toHaveBeenCalledWith('fc-1', 'confirmed')
  })

  it('能力边界页可新增、编辑和停用', async () => {
    const wrapper = mount(FeasibilityView)
    await flushPromises()

    await wrapper.findAll('button').find((b) => b.text().includes('能力边界'))!.trigger('click')
    expect(wrapper.text()).toContain('不支持跨库分布式事务')

    await wrapper.findAll('button').find((b) => b.text().includes('新增条目'))!.trigger('click')
    const titleInput = wrapper.findAll('input').find((el) => el.attributes('placeholder')?.includes('跨库'))
    expect(titleInput).toBeTruthy()
    await titleInput!.setValue('支持本地事务')
    await wrapper.findAll('button').find((b) => b.text() === '保存')!.trigger('click')
    await flushPromises()
    expect(createBoundary).toHaveBeenCalledWith(
      expect.objectContaining({ title: '支持本地事务', itemType: 'guardrail' }),
    )

    await wrapper.findAll('button').find((b) => b.text() === '编辑')!.trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === '保存')!.trigger('click')
    await flushPromises()
    expect(updateBoundary).toHaveBeenCalledWith(
      'cb-1',
      expect.objectContaining({ title: '不支持跨库分布式事务' }),
    )

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await wrapper.findAll('button').find((b) => b.text() === '停用')!.trigger('click')
    await flushPromises()
    expect(deleteBoundary).toHaveBeenCalledWith('cb-1')
  })
})
