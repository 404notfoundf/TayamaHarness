package com.tayama.prd.ingestion.model.feasibility;

/**
 * 人工修正评分请求（source=manual）或确认裁决请求。
 */
public class ManualScoreRequest {

    /** 可选：人工覆盖的 7 维分数（为 null 的维度保持原值） */
    private Integer clarityScore;
    private Integer repoMatchScore;
    private Integer scopeScore;
    private Integer complexityScore;
    private Integer dependencyScore;
    private Integer riskScore;
    private Integer deliveryScore;
    /** 可选：评分说明 */
    private String comment;
    /** 可选：最终裁决（pass/reject），不传则按总分 ≥60 自动判定 */
    private String verdict;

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
    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }
    public String getVerdict() { return verdict; }
    public void setVerdict(String verdict) { this.verdict = verdict; }
}