package com.tayama.prd.ingestion.model.metrics;

/**
 * 可行性评估 7 维平均分（漏斗质量视图）。
 */
public class DimAverage {

    private String dimKey;
    private String name;
    private int weight;
    private double avgScore;

    public DimAverage() {
    }

    public DimAverage(String dimKey, String name, int weight, double avgScore) {
        this.dimKey = dimKey;
        this.name = name;
        this.weight = weight;
        this.avgScore = avgScore;
    }

    public String getDimKey() { return dimKey; }
    public void setDimKey(String dimKey) { this.dimKey = dimKey; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public int getWeight() { return weight; }
    public void setWeight(int weight) { this.weight = weight; }
    public double getAvgScore() { return avgScore; }
    public void setAvgScore(double avgScore) { this.avgScore = avgScore; }
}