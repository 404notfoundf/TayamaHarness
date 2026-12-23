package com.tayama.prd.ingestion.model.feasibility;

/**
 * 能力边界清单条目（prd_capability_boundary）。
 */
public class CapabilityBoundary {

    private String boundaryId;
    /** NULL 表示全局条目 */
    private String projectId;
    private int version;
    /** supported / unsupported / guardrail */
    private String itemType;
    /** 领域分类：payment/security/migration/... */
    private String category;
    private String title;
    private String description;
    private String reason;
    private boolean enabled;
    private String createdBy;
    private String createdAt;

    public String getBoundaryId() { return boundaryId; }
    public void setBoundaryId(String boundaryId) { this.boundaryId = boundaryId; }
    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }
    public int getVersion() { return version; }
    public void setVersion(int version) { this.version = version; }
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
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}