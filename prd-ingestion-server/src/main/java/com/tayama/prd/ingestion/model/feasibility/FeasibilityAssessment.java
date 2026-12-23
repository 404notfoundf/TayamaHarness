package com.tayama.prd.ingestion.model.feasibility;

import java.util.List;

/**
 * 可行性评估卡：7 维评分 + 加权总分 + 放行判定。
 *
 * <p>对应 OK 平台「可行性评估 AI」的保护机制：总分 ≥ 60 才能进入开发流水线，
 * 否则拦截上游。7 维默认权重：清晰度 20% / 匹配度 20% / 范围 15% / 复杂度 15% /
 * 依赖 10% / 风险 10% / 交付 10%。</p>
 */
public class FeasibilityAssessment {

    /** 业务唯一标识（fa-xxx） */
    private String assessmentId;
    private String projectId;
    /** 关联 PRD 导入 ID */
    private String ingestionId;
    /** 关联 Change ID */
    private String changeId;
    private String title;

    // ---- 7 维分数（0-100） ----
    private Integer clarityScore;
    private Integer repoMatchScore;
    private Integer scopeScore;
    private Integer complexityScore;
    private Integer dependencyScore;
    private Integer riskScore;
    private Integer deliveryScore;

    /** 加权总分（0-100） */
    private Integer totalScore;
    /** 判定：pending（未评分）/ pass（放行）/ reject（拦截） */
    private String verdict;
    /** 状态：created / scored / reviewing / assessed / rejected */
    private String status;
    /** 评分来源：rule（规则评分）/ manual（人工修正）/ llm（预留） */
    private String source;
    /** 评分证据（JSON 字符串，含每维扣分/加分原因） */
    private String evidence;
    /** 每维实际采用的权重（人工修整后重算总分使用） */
    private List<DimensionScore> dimensions;

    private String comment;
    private String evaluatedBy;
    private String passedAt;
    private String createdAt;
    private String updatedAt;

    /** 维度分（前端渲染条形图用） */
    public static class DimensionScore {
        private String dimKey;
        private String name;
        private int weight;
        private Integer score;

        public DimensionScore() {
        }

        public DimensionScore(String dimKey, String name, int weight, Integer score) {
            this.dimKey = dimKey;
            this.name = name;
            this.weight = weight;
            this.score = score;
        }

        public String getDimKey() { return dimKey; }
        public void setDimKey(String dimKey) { this.dimKey = dimKey; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public int getWeight() { return weight; }
        public void setWeight(int weight) { this.weight = weight; }
        public Integer getScore() { return score; }
        public void setScore(Integer score) { this.score = score; }
    }

    public String getAssessmentId() { return assessmentId; }
    public void setAssessmentId(String assessmentId) { this.assessmentId = assessmentId; }
    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }
    public String getIngestionId() { return ingestionId; }
    public void setIngestionId(String ingestionId) { this.ingestionId = ingestionId; }
    public String getChangeId() { return changeId; }
    public void setChangeId(String changeId) { this.changeId = changeId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public Integer getClarityScore() { return clarityScore; }
    public void setClarityScore(Integer clarityScore) { this.clarityScore = clarityScore; }
    public Integer getRepoMatchScore() { return repoMatchScore; }
    public void setRepoMatchScore(Integer repoMatchScore) { this.repoMatchScore = repoMatchScore; }
    public Integer getScopeScore() { return scopeScore; }
    public void setScopeScore(Integer scopeScore) { this.scopeScore = scopeScore; }
    public Integer getComplexityScore() { return complexityScore; }
    public void setComplexityScore(Integer complexityScore) { this.complexityScore = complexityScore; }
    public Integer getDependencyScore() { return dependencyScore; }
    public void setDependencyScore(Integer dependencyScore) { this.dependencyScore = dependencyScore; }
    public Integer getRiskScore() { return riskScore; }
    public void setRiskScore(Integer riskScore) { this.riskScore = riskScore; }
    public Integer getDeliveryScore() { return deliveryScore; }
    public void setDeliveryScore(Integer deliveryScore) { this.deliveryScore = deliveryScore; }
    public Integer getTotalScore() { return totalScore; }
    public void setTotalScore(Integer totalScore) { this.totalScore = totalScore; }
    public String getVerdict() { return verdict; }
    public void setVerdict(String verdict) { this.verdict = verdict; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getEvidence() { return evidence; }
    public void setEvidence(String evidence) { this.evidence = evidence; }
    public List<DimensionScore> getDimensions() { return dimensions; }
    public void setDimensions(List<DimensionScore> dimensions) { this.dimensions = dimensions; }
    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }
    public String getEvaluatedBy() { return evaluatedBy; }
    public void setEvaluatedBy(String evaluatedBy) { this.evaluatedBy = evaluatedBy; }
    public String getPassedAt() { return passedAt; }
    public void setPassedAt(String passedAt) { this.passedAt = passedAt; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}