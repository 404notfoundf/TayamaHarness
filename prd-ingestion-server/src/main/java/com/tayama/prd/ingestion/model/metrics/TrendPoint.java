package com.tayama.prd.ingestion.model.metrics;

/**
 * 趋势点：某天的需求入库量与 Change 完成量。
 */
public class TrendPoint {

    private String date;
    private long ingested;
    private long completed;

    public TrendPoint() {
    }

    public TrendPoint(String date, long ingested, long completed) {
        this.date = date;
        this.ingested = ingested;
        this.completed = completed;
    }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public long getIngested() { return ingested; }
    public void setIngested(long ingested) { this.ingested = ingested; }
    public long getCompleted() { return completed; }
    public void setCompleted(long completed) { this.completed = completed; }
}