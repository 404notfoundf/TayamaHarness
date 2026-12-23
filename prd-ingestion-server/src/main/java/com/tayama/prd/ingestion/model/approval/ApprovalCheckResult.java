package com.tayama.prd.ingestion.model.approval;

/**
 * 流水线推进时的门禁检查结果。
 */
public class ApprovalCheckResult {

    private boolean blocked;
    /** 命中门禁（无门禁时 null） */
    private ApprovalGate gate;
    /** 阻塞时对应的审批任务 ID（有 pending 或刚创建时非 null） */
    private String approvalId;
    /** 阻塞原因（用户提示文案） */
    private String message;

    public static ApprovalCheckResult allowed() {
        ApprovalCheckResult r = new ApprovalCheckResult();
        r.blocked = false;
        return r;
    }

    public static ApprovalCheckResult blocked(ApprovalGate gate, String approvalId, String message) {
        ApprovalCheckResult r = new ApprovalCheckResult();
        r.blocked = true;
        r.gate = gate;
        r.approvalId = approvalId;
        r.message = message;
        return r;
    }

    public boolean isBlocked() { return blocked; }
    public void setBlocked(boolean blocked) { this.blocked = blocked; }
    public ApprovalGate getGate() { return gate; }
    public void setGate(ApprovalGate gate) { this.gate = gate; }
    public String getApprovalId() { return approvalId; }
    public void setApprovalId(String approvalId) { this.approvalId = approvalId; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}