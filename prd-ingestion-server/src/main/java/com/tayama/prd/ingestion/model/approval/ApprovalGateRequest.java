package com.tayama.prd.ingestion.model.approval;

/**
 * 审批介入点配置创建/更新请求。
 */
public class ApprovalGateRequest {

    private String name;
    private String description;
    /** 作用对象：change / ingestion（默认 change） */
    private String targetType;
    /** 触发阶段：drafting/reviewing/approved/completed */
    private String triggerStage;
    /** 所需角色：owner/maintainer/admin */
    private String requiredRole;
    private Boolean enabled;
    private Integer sortOrder;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getTargetType() { return targetType; }
    public void setTargetType(String targetType) { this.targetType = targetType; }
    public String getTriggerStage() { return triggerStage; }
    public void setTriggerStage(String triggerStage) { this.triggerStage = triggerStage; }
    public String getRequiredRole() { return requiredRole; }
    public void setRequiredRole(String requiredRole) { this.requiredRole = requiredRole; }
    public Boolean getEnabled() { return enabled; }
    public void setEnabled(Boolean enabled) { this.enabled = enabled; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
}