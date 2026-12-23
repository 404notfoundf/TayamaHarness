package com.tayama.prd.ingestion.model.metrics;

/**
 * 名称-计数对（失败分布 / 判定分布 / 审批状态分布通用）。
 */
public class NameCount {

    private String name;
    private long count;
    /** 百分比（0-100），命中时计算 */
    private double percent;

    public NameCount() {
    }

    public NameCount(String name, long count) {
        this.name = name;
        this.count = count;
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public long getCount() { return count; }
    public void setCount(long count) { this.count = count; }
    public double getPercent() { return percent; }
    public void setPercent(double percent) { this.percent = percent; }
}