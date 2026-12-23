import { get } from '@/utils/request'
import type { BaseResponse } from '@/models/base'
import type { MetricsOverview, MetricsBundle } from '@/models/metrics'

/** ① 仪表盘总览卡片 */
export const getMetricsOverview = async () => {
  const res = await get<BaseResponse<MetricsOverview>>('/api/v1/metrics/overview')
  if (!res.data) throw new Error('指标数据不存在')
  return res.data
}

/** ② 完整报表（趋势/阶段耗时/失败分布/维度均值/审批分布） */
export const getMetricsReport = async () => {
  const res = await get<BaseResponse<MetricsBundle>>('/api/v1/metrics/report')
  if (!res.data) throw new Error('报表数据不存在')
  return res.data
}