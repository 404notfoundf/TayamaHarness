package com.tayama.prd.ingestion.model.feasibility;

/**
 * 能力边界条目创建/更新请求。
 */
public class CapabilityBoundaryRequest {

    private String itemType;
    private String category;
    private String title;
    private String description;
    private String reason;
    private Boolean enabled;

    public String getItemType() { return itemType; }
    public void setItemType(String itemType) { this.itemType = itemType; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public Boolean getEnabled() { return enabled; }
    public void setEnabled(Boolean enabled) { this.enabled = enabled; }
}