import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import ApprovalView from './ApprovalView.vue'
import type { ApprovalGate, ApprovalTask } from '@/models/approval'
import {
  listGates,
  createGate,
  updateGate,
  deleteGate,
  listTasks,
  getTask,
  requestApproval,
  approveTask,
  rejectTask,
  listApprovalRecords,
} from '@/services/approval'

vi.mock('@/services/approval', () => ({
  listGates: vi.fn(),
  createGate: vi.fn(),
  updateGate: vi.fn(),
  deleteGate: vi.fn(),
  listTasks: vi.fn(),
  getTask: vi.fn(),
  requestApproval: vi.fn(),
  approveTask: vi.fn(),
  rejectTask: vi.fn(),
  listApprovalRecords: vi.fn(),
}))

// ---- 复现场景 ----
// 审批门禁页：展示门禁介入点配置与审批任务列表；
// 对 pending 任务可打开处理抽屉执行通过/驳回。
const gate: ApprovalGate = {
  gateId: 'gate-release',
  name: '发版审批',
  description: '进入发版/上线阶段前需 maintainer 及以上审批',
  targetType: 'change',
  triggerStage: 'completed',
  requiredRole: 'maintainer',
  enabled: true,
  sortOrder: 1,
}

const task: ApprovalTask = {
  approvalId: 'ap-1',
  gateId: 'gate-release',
  gateName: '发版审批',
  targetType: 'change',
  targetId: 'chg-1',
  title: '用户登录模块实现 发版审批',
  description: '',
  status: 'pending',
  requiredRole: 'maintainer',
  requestedBy: 'alice',
  requestedAt: '2026-08-20T10:00:00Z',
}

describe('ApprovalView', () => {
  beforeEach(() => {
    vi.mocked(listGates).mockResolvedValue([gate])
    vi.mocked(listTasks).mockResolvedValue([task])
    vi.mocked(approveTask).mockResolvedValue({ ...task, status: 'approved' })
    vi.mocked(rejectTask).mockResolvedValue({ ...task, status: 'rejected' })
    vi.mocked(createGate).mockResolvedValue(gate)
  })

  it('加载后展示门禁配置与审批任务', async () => {
    const wrapper = mount(ApprovalView)
    await flushPromises()

    expect(listGates).toHaveBeenCalled()
    expect(listTasks).toHaveBeenCalled()
    expect(wrapper.text()).toContain('发版审批')
    expect(wrapper.text()).toContain('maintainer')
    expect(wrapper.text()).toContain('待审批')
  })

  it('对 pending 任务执行审批通过', async () => {
    const wrapper = mount(ApprovalView)
    await flushPromises()

    const handleBtn = wrapper.findAll('button').find((b) => b.text().includes('处理'))
    expect(handleBtn).toBeTruthy()
    await handleBtn!.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('审批意见')
    const approveBtn = wrapper.findAll('button').find((b) => b.text() === '通过')
    await approveBtn!.trigger('click')
    await flushPromises()

    expect(approveTask).toHaveBeenCalledWith('ap-1', {})
    expect(listTasks).toHaveBeenCalled()
  })

  it('新增门禁表单保存', async () => {
    const wrapper = mount(ApprovalView)
    await flushPromises()

    await wrapper.findAll('button').find((b) => b.text().includes('新增门禁'))!.trigger('click')
    await wrapper.find('input').setValue('资金链路审批')
    await wrapper.findAll('button').find((b) => b.text() === '保存')!.trigger('click')
    await flushPromises()

    expect(createGate).toHaveBeenCalledWith(
      expect.objectContaining({ name: '资金链路审批', targetType: 'change' }),
    )
  })

  it('新增门禁只提供平台真实阶段', async () => {
    const wrapper = mount(ApprovalView)
    await flushPromises()

    await wrapper.findAll('button').find((b) => b.text().includes('新增门禁'))!.trigger('click')
    const options = wrapper.findAll('option').map((o) => o.attributes('value'))
    expect(options).toEqual(expect.arrayContaining(['drafting', 'reviewing', 'approved', 'completed']))
    expect(options).not.toContain('coding')
    expect(options).not.toContain('testing')
    expect(options).not.toContain('verifying')
  })
})
