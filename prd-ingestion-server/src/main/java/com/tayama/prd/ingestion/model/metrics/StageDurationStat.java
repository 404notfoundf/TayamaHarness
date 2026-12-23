package com.tayama.prd.ingestion.model.metrics;

/**
 * 阶段耗时统计（平均 / P95 分钟）。
 */
public class StageDurationStat {

    private String stage;
    private long sampleCount;
    private double avgMinutes;
    private double p95Minutes;

    public StageDurationStat() {
    }

    public StageDurationStat(String stage, long sampleCount, double avgMinutes, double p95Minutes) {
        this.stage = stage;
        this.sampleCount = sampleCount;
        this.avgMinutes = avgMinutes;
        this.p95Minutes = p95Minutes;
    }

    public String getStage() { return stage; }
    public void setStage(String stage) { this.stage = stage; }
    public long getSampleCount() { return sampleCount; }
    public void setSampleCount(long sampleCount) { this.sampleCount = sampleCount; }
    public double getAvgMinutes() { return avgMinutes; }
    public void setAvgMinutes(double avgMinutes) { this.avgMinutes = avgMinutes; }
    public double getP95Minutes() { return p95Minutes; }
    public void setP95Minutes(double p95Minutes) { this.p95Minutes = p95Minutes; }
}