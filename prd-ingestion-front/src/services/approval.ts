import { get, post, put, del } from '@/utils/request'
import type { BaseResponse } from '@/models/base'
import type { ApprovalGate, ApprovalTask, ApprovalActionPayload } from '@/models/approval'

/** ① 门禁配置列表 */
export const listGates = async () => {
  const res = await get<BaseResponse<ApprovalGate[]>>('/api/v1/approval/gates')
  return res.data ?? []
}

/** ② 新增门禁介入点 */
export const createGate = async (payload: Record<string, unknown>) => {
  const res = await post<BaseResponse<ApprovalGate>>('/api/v1/approval/gates', { body: payload })
  if (!res.data) throw new Error('新增失败')
  return res.data
}

/** ③ 更新门禁配置 */
export const updateGate = async (gateId: string, payload: Record<string, unknown>) => {
  await put<BaseResponse<void>>(`/api/v1/approval/gates/${gateId}`, { body: payload })
}

/** ④ 停用门禁 */
export const deleteGate = async (gateId: string) => {
  await del<BaseResponse<void>>(`/api/v1/approval/gates/${gateId}`)
}

/** ⑤ 审批任务列表（可按状态过滤） */
export const listTasks = async (status?: string) => {
  const res = await get<BaseResponse<ApprovalTask[]>>('/api/v1/approval/tasks', {
    params: status ? { status } : {},
  })
  return res.data ?? []
}

/** ⑥ 审批任务详情 */
export const getTask = async (approvalId: string) => {
  const res = await get<BaseResponse<ApprovalTask>>(`/api/v1/approval/tasks/${approvalId}`)
  if (!res.data) throw new Error('审批任务不存在')
  return res.data
}

/** ⑦ 发起审批（body: {gateId, targetType, targetId}） */
export const requestApproval = async (payload: { gateId: string; targetType: string; targetId: string }) => {
  const res = await post<BaseResponse<ApprovalTask>>('/api/v1/approval/request', {
    body: payload as unknown as Record<string, unknown>,
  })
  if (!res.data) throw new Error('发起失败')
  return res.data
}

/** ⑧ 审批通过 */
export const approveTask = async (approvalId: string, payload: ApprovalActionPayload = {}) => {
  const res = await post<BaseResponse<ApprovalTask>>(`/api/v1/approval/tasks/${approvalId}/approve`, {
    body: payload as unknown as Record<string, unknown>,
  })
  if (!res.data) throw new Error('审批失败')
  return res.data
}

/** ⑨ 审批驳回 */
export const rejectTask = async (approvalId: string, payload: ApprovalActionPayload = {}) => {
  const res = await post<BaseResponse<ApprovalTask>>(`/api/v1/approval/tasks/${approvalId}/reject`, {
    body: payload as unknown as Record<string, unknown>,
  })
  if (!res.data) throw new Error('审批失败')
  return res.data
}

/** ⑩ 审批操作记录 */
export const listApprovalRecords = async () => {
  const res = await get<BaseResponse<unknown[]>>('/api/v1/approval/records')
  return res.data ?? []
}