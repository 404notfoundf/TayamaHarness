package com.tayama.prd.ingestion.model.feasibility;

/**
 * 失败案例上报/更新请求。
 */
public class FailureCaseRequest {

    private String ingestionId;
    private String changeId;
    private String failureStage;
    private String failureType;
    private String title;
    private String description;
    private String rootCause;
    private String impact;
    private Integer confidence;
    /** 仅更新用：open/confirmed/closed */
    private String status;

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
}