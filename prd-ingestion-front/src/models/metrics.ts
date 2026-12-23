// 运营度量数据模型（对应后端 model/metrics/*）

export interface MetricsOverview {
  totalIngestions: number
  totalChanges: number
  completedChanges: number
  completionRate: number
  blockedCount: number
  pendingApprovals: number
  openFailures: number
  avgTimeHours: number
  twoHourRate: number
  changeThroughput7d: number
}

export interface TrendPoint {
  date: string
  ingested: number
  completed: number
}

export interface StageDurationStat {
  stage: string
  sampleCount: number
  avgMinutes: number
  p95Minutes: number
}

export interface NameCount {
  name: string
  count: number
  percent: number
}

export interface DimAverage {
  dimKey: string
  name: string
  weight: number
  avgScore: number
}

export interface MetricsBundle {
  trend: TrendPoint[]
  stageDurations: StageDurationStat[]
  failureByStage: NameCount[]
  failureByType: NameCount[]
  dimensionAverages: DimAverage[]
  verdictCounts: NameCount[]
  approvalByStatus: NameCount[]
  approvalTotal: number
  approvalAvgHours: number
}