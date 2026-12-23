package com.tayama.prd.ingestion.model.approval;

/**
 * 审批介入点配置（prd_approval_gate）。
 *
 * <p>定义流水线推进到某阶段时需要哪种角色审批，作为 Human-in-the-loop 插入点。
 * NULL project_id 表示全局模板，项目级配置覆盖全局。</p>
 */
public class ApprovalGate {

    private String gateId;
    /** NULL 表示全局模板 */
    private String projectId;
    private String name;
    private String description;
    /** 作用对象：change / ingestion */
    private String targetType;
    /** 触发阶段：drafting/reviewing/approved/completed（推进到该阶段时检查） */
    private String triggerStage;
    /** 所需角色：owner/maintainer/admin */
    private String requiredRole;
    private boolean enabled;
    private int sortOrder;

    public String getGateId() { return gateId; }
    public void setGateId(String gateId) { this.gateId = gateId; }
    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }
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
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}