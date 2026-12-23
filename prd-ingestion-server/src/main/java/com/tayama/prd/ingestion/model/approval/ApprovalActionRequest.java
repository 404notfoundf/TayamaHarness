package com.tayama.prd.ingestion.model.approval;

/**
 * 审批动作请求（通过/驳回/重提）。
 */
public class ApprovalActionRequest {

    /** approve / reject / re-request */
    private String action;
    private String comment;

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }
}