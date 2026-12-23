import { get, post, put, patch, del } from '@/utils/request'
import type { BaseResponse } from '@/models/base'
import type {
  FeasibilityAssessment,
  FeasibilityAssessmentSummary,
  FeasibilityDimension,
  FailureCase,
  FailureCaseRequest,
  CapabilityBoundary,
  CapabilityBoundaryRequest,
  ManualScorePayload,
} from '@/models/feasibility'

/** ① 对 Change 执行（或重新执行）规则评估 */
export const assessChange = async (changeId: string) => {
  const res = await post<BaseResponse<FeasibilityAssessment>>(`/api/v1/feasibility/assess/${changeId}`)
  if (!res.data) throw new Error('评估失败')
  return res.data
}

/** ② 评估卡列表 */
export const listAssessments = async () => {
  const res = await get<BaseResponse<FeasibilityAssessmentSummary[]>>('/api/v1/feasibility/assessments')
  return res.data ?? []
}

/** ③ 评估卡详情（含 7 维分数） */
export const getAssessment = async (assessmentId: string) => {
  const res = await get<BaseResponse<FeasibilityAssessment>>(`/api/v1/feasibility/assessments/${assessmentId}`)
  if (!res.data) throw new Error('评估卡不存在')
  return res.data
}

/** ④ 人工修正评分 */
export const manualScore = async (assessmentId: string, payload: ManualScorePayload) => {
  const res = await post<BaseResponse<FeasibilityAssessment>>(
    `/api/v1/feasibility/assessments/${assessmentId}/score`,
    { body: payload as unknown as Record<string, unknown> },
  )
  if (!res.data) throw new Error('保存失败')
  return res.data
}

/** ⑤ 确认最终裁决（放行/拦截） */
export const confirmVerdict = async (assessmentId: string, comment?: string) => {
  const res = await post<BaseResponse<FeasibilityAssessment>>(`/api/v1/feasibility/assessments/${assessmentId}/confirm`, {
    body: comment ? { comment } : {},
  })
  if (!res.data) throw new Error('确认失败')
  return res.data
}

/** ⑥ 失败案例列表 */
export const listFailureCases = async () => {
  const res = await get<BaseResponse<FailureCase[]>>('/api/v1/feasibility/failures')
  return res.data ?? []
}

/** ⑦ 上报失败案例 */
export const createFailureCase = async (payload: FailureCaseRequest) => {
  const res = await post<BaseResponse<FailureCase>>('/api/v1/feasibility/failures', {
    body: payload as unknown as Record<string, unknown>,
  })
  if (!res.data) throw new Error('上报失败')
  return res.data
}

/** ⑦b 更新失败案例状态（open/confirmed/closed） */
export const updateFailureCaseStatus = async (caseId: string, status: string) => {
  await patch<BaseResponse<void>>(`/api/v1/feasibility/failures/${caseId}/status`, {
    body: { status },
  })
}

/** ⑧ 能力边界清单 */
export const listBoundaries = async () => {
  const res = await get<BaseResponse<CapabilityBoundary[]>>('/api/v1/feasibility/boundaries')
  return res.data ?? []
}

/** ⑨ 新增能力边界 */
export const createBoundary = async (payload: CapabilityBoundaryRequest) => {
  const res = await post<BaseResponse<CapabilityBoundary>>('/api/v1/feasibility/boundaries', {
    body: payload as unknown as Record<string, unknown>,
  })
  if (!res.data) throw new Error('新增失败')
  return res.data
}

/** ⑩ 更新能力边界（版本 +1） */
export const updateBoundary = async (boundaryId: string, payload: CapabilityBoundaryRequest) => {
  await put<BaseResponse<void>>(`/api/v1/feasibility/boundaries/${boundaryId}`, {
    body: payload as unknown as Record<string, unknown>,
  })
}

/** ⑪ 停用能力边界 */
export const deleteBoundary = async (boundaryId: string) => {
  await del<BaseResponse<void>>(`/api/v1/feasibility/boundaries/${boundaryId}`)
}

// 维度配置（供评估卡表格渲染维度名称）
export const listDimensions = async (): Promise<FeasibilityDimension[]> => {
  return []
}