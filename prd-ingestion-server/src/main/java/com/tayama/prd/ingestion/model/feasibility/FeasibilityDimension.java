package com.tayama.prd.ingestion.model.feasibility;

/**
 * 可行性评估维度配置（来自表 prd_feasibility_dimension）。
 */
public class FeasibilityDimension {

    private String dimKey;
    private String name;
    private String description;
    private int weight;
    private int sortOrder;
    private boolean enabled;

    public FeasibilityDimension() {
    }

    public String getDimKey() { return dimKey; }
    public void setDimKey(String dimKey) { this.dimKey = dimKey; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public int getWeight() { return weight; }
    public void setWeight(int weight) { this.weight = weight; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
}