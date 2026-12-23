package com.tayama.prd.ingestion.model.metrics;

import java.util.ArrayList;
import java.util.List;

/**
 * 运营度量概览（仪表盘顶部卡片数据）。
 */
public class MetricsOverview {

    /** 需求入库数（PRD 导入数） */
    private long totalIngestions;
    /** Change 总数 */
    private long totalChanges;
    /** 已完成 Change 数 */
    private long completedChanges;
    /** 完成率（%） */
    private double completionRate;
    /** 拦截数：可行性 reject 卡 + 审批中任务 */
    private long blockedCount;
    /** 待办审批数 */
    private long pendingApprovals;
    /** 未关闭失败案例数 */
    private long openFailures;
    /** 端到端平均耗时（小时） */
    private double avgTimeHours;
    /** 两小时完成率（%） */
    private double twoHourRate;
    /** 近 7 天新建 Change 数（吞吐） */
    private long changeThroughput7d;

    public long getTotalIngestions() { return totalIngestions; }
    public void setTotalIngestions(long totalIngestions) { this.totalIngestions = totalIngestions; }
    public long getTotalChanges() { return totalChanges; }
    public void setTotalChanges(long totalChanges) { this.totalChanges = totalChanges; }
    public long getCompletedChanges() { return completedChanges; }
    public void setCompletedChanges(long completedChanges) { this.completedChanges = completedChanges; }
    public double getCompletionRate() { return completionRate; }
    public void setCompletionRate(double completionRate) { this.completionRate = completionRate; }
    public long getBlockedCount() { return blockedCount; }
    public void setBlockedCount(long blockedCount) { this.blockedCount = blockedCount; }
    public long getPendingApprovals() { return pendingApprovals; }
    public void setPendingApprovals(long pendingApprovals) { this.pendingApprovals = pendingApprovals; }
    public long getOpenFailures() { return openFailures; }
    public void setOpenFailures(long openFailures) { this.openFailures = openFailures; }
    public double getAvgTimeHours() { return avgTimeHours; }
    public void setAvgTimeHours(double avgTimeHours) { this.avgTimeHours = avgTimeHours; }
    public double getTwoHourRate() { return twoHourRate; }
    public void setTwoHourRate(double twoHourRate) { this.twoHourRate = twoHourRate; }
    public long getChangeThroughput7d() { return changeThroughput7d; }
    public void setChangeThroughput7d(long changeThroughput7d) { this.changeThroughput7d = changeThroughput7d; }

    /**
     * 组合统计体（MetricsService 一次查询填充全部字段）。
     */
    public static class Bundle {
        private List<TrendPoint> trend = new ArrayList<>();
        private List<StageDurationStat> stageDurations = new ArrayList<>();
        private List<NameCount> failureByStage = new ArrayList<>();
        private List<NameCount> failureByType = new ArrayList<>();
        private List<DimAverage> dimensionAverages = new ArrayList<>();
        private List<NameCount> verdictCounts = new ArrayList<>();
        private List<NameCount> approvalByStatus = new ArrayList<>();
        private long approvalTotal;
        private double approvalAvgHours;

        public List<TrendPoint> getTrend() { return trend; }
        public void setTrend(List<TrendPoint> trend) { this.trend = trend; }
        public List<StageDurationStat> getStageDurations() { return stageDurations; }
        public void setStageDurations(List<StageDurationStat> stageDurations) { this.stageDurations = stageDurations; }
        public List<NameCount> getFailureByStage() { return failureByStage; }
        public void setFailureByStage(List<NameCount> failureByStage) { this.failureByStage = failureByStage; }
        public List<NameCount> getFailureByType() { return failureByType; }
        public void setFailureByType(List<NameCount> failureByType) { this.failureByType = failureByType; }
        public List<DimAverage> getDimensionAverages() { return dimensionAverages; }
        public void setDimensionAverages(List<DimAverage> dimensionAverages) { this.dimensionAverages = dimensionAverages; }
        public List<NameCount> getVerdictCounts() { return verdictCounts; }
        public void setVerdictCounts(List<NameCount> verdictCounts) { this.verdictCounts = verdictCounts; }
        public List<NameCount> getApprovalByStatus() { return approvalByStatus; }
        public void setApprovalByStatus(List<NameCount> approvalByStatus) { this.approvalByStatus = approvalByStatus; }
        public long getApprovalTotal() { return approvalTotal; }
        public void setApprovalTotal(long approvalTotal) { this.approvalTotal = approvalTotal; }
        public double getApprovalAvgHours() { return approvalAvgHours; }
        public void setApprovalAvgHours(double approvalAvgHours) { this.approvalAvgHours = approvalAvgHours; }
    }
}