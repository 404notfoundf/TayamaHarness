// 审批门禁数据模型（对应后端 model/approval/*）

export interface ApprovalGate {
  gateId: string
  projectId?: string
  name: string
  description?: string
  targetType: 'change' | 'ingestion'
  triggerStage: string
  requiredRole: 'owner' | 'maintainer' | 'admin'
  enabled?: boolean
  sortOrder: number
}

export interface ApprovalTask {
  approvalId: string
  projectId?: string
  gateId: string
  gateName?: string
  targetType: 'change' | 'ingestion'
  targetId: string
  title: string
  description?: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  requiredRole: string
  requestedBy?: string
  requestedAt: string
  resolvedAt?: string
  resolutionComment?: string
}

export interface ApprovalActionPayload {
  comment?: string
}