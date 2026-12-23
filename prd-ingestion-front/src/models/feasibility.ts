// 可行性评估数据模型（对应后端 model/feasibility/*）

export interface DimensionScore {
  dimKey: string
  name: string
  weight: number
  score: number | null
}

export interface FeasibilityAssessment {
  assessmentId: string
  projectId?: string
  ingestionId?: string
  changeId?: string
  title: string
  clarityScore: number | null
  repoMatchScore: number | null
  scopeScore: number | null
  complexityScore: number | null
  dependencyScore: number | null
  riskScore: number | null
  deliveryScore: number | null
  totalScore: number
  verdict: 'pass' | 'reject' | 'pending'
  status: string
  source: 'rule' | 'manual' | 'llm'
  evidence?: string
  dimensions?: DimensionScore[]
  comment?: string
  evaluatedBy?: string
  passedAt?: string
  createdAt: string
  updatedAt: string
}

export interface FeasibilityAssessmentSummary {
  assessmentId: string
  ingestionId?: string
  changeId?: string
  title: string
  totalScore: number
  verdict: 'pass' | 'reject' | 'pending'
  status: string
  source: 'rule' | 'manual' | 'llm'
  createdAt: string
  updatedAt: string
}

export interface FeasibilityDimension {
  dimKey: string
  name: string
  description: string
  weight: number
  sortOrder: number
}

export interface FailureCase {
  caseId: string
  projectId?: string
  ingestionId?: string
  changeId?: string
  failureStage: string
  failureType: string
  title: string
  description?: string
  rootCause?: string
  impact?: string
  confidence: number
  status: string
  reportedBy?: string
  createdAt: string
}

export interface CapabilityBoundary {
  boundaryId: string
  projectId?: string
  version: number
  itemType: string
  category: string
  title: string
  description?: string
  reason?: string
  createdBy?: string
  createdAt: string
}

export interface FailureCaseRequest {
  ingestionId?: string
  changeId?: string
  failureStage: string
  failureType: string
  title: string
  description?: string
  rootCause?: string
  impact?: string
  confidence?: number
}

export interface CapabilityBoundaryRequest {
  itemType: string
  category?: string
  title: string
  description?: string
  reason?: string
  enabled?: boolean
}

export interface ManualScorePayload {
  comment?: string
  clarityScore?: number
  repoMatchScore?: number
  scopeScore?: number
  complexityScore?: number
  dependencyScore?: number
  riskScore?: number
  deliveryScore?: number
}