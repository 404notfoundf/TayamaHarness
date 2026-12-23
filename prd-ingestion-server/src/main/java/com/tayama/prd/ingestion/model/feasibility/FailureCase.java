package com.tayama.prd.ingestion.model.feasibility;

/**
 * 可行性失败案例日志（prd_failure_case）。
 *
 * <p>平台侧运营数据：失败案例的分布（阶段/类型/影响）用于月度校准
 * 能力边界清单与评分权重。</p>
 */
public class FailureCase {

    private String caseId;
    private String projectId;
    private String ingestionId;
    private String changeId;
    /** 失败阶段：feasibility/design/coding/review/testing/deploy */
    private String failureStage;
    /** 失败类型：score_miss/requirement_change/scope_grow/bug/dependency_fail/... */
    private String failureType;
    private String title;
    private String description;
    private String rootCause;
    /** 影响等级：low/medium/high/critical */
    private String impact;
    /** 可信度 0-100 */
    private Integer confidence;
    /** 状态：open/confirmed/closed */
    private String status;
    private String reportedBy;
    private String createdAt;

    public String getCaseId() { return caseId; }
    public void setCaseId(String caseId) { this.caseId = caseId; }
    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }
    public String getIngestionId() { return ingestionId; }
    public void setIngestionId(String ingestionId) { this.ingestionId = ingestionId; }
    public String getChangeId() { return changeId; }
    public void setChangeId(String changeId) { this.changeId = changeId; }
    public String getFailureStage() { return failureStage; }
    public void setFailureStage(String failureStage) { this.failureStage = failureStage; }
    public String getFailureType() { return failureType; }
    public void setFailureType(String failureType) { this.failureType = failureType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getRootCause() { return rootCause; }
    public void setRootCause(String rootCause) { this.rootCause = rootCause; }
    public String getImpact() { return impact; }
    public void setImpact(String impact) { this.impact = impact; }
    public Integer getConfidence() { return confidence; }
    public void setConfidence(Integer confidence) { this.confidence = confidence; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getReportedBy() { return reportedBy; }
    public void setReportedBy(String reportedBy) { this.reportedBy = reportedBy; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}