package com.tayama.prd.ingestion.repository;

import com.tayama.prd.ingestion.model.approval.ApprovalGate;
import com.tayama.prd.ingestion.model.approval.ApprovalTask;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * 审批门禁数据访问（门禁配置 / 审批任务 / 审批记录）。
 */
@Repository
public class ApprovalRepository {

    private final JdbcTemplate jdbc;

    public ApprovalRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ==================== 门禁配置 ====================

    /**
     * 查询推进到某阶段时应检查的门禁：项目级优先，其次全局模板。
     */
    public ApprovalGate findGateForStage(String projectId, String targetType, String stage) {
        List<ApprovalGate> projectGates = jdbc.query(
                "SELECT * FROM prd_approval_gate WHERE project_id=? AND target_type=? AND trigger_stage=? AND enabled=1 ORDER BY sort_order",
                gateMapper(), projectId, targetType, stage);
        if (!projectGates.isEmpty()) {
            return projectGates.get(0);
        }
        List<ApprovalGate> globalGates = jdbc.query(
                "SELECT * FROM prd_approval_gate WHERE project_id IS NULL AND target_type=? AND trigger_stage=? AND enabled=1 ORDER BY sort_order",
                gateMapper(), targetType, stage);
        return globalGates.isEmpty() ? null : globalGates.get(0);
    }

    /**
     * 门禁配置列表（管理页用：全局模板 + 项目级，含停用项）。
     */
    public List<ApprovalGate> listGates(String projectId) {
        return jdbc.query(
                "SELECT * FROM prd_approval_gate WHERE project_id=? OR project_id IS NULL ORDER BY sort_order, created_at",
                gateMapper(), projectId);
    }

    public ApprovalGate findGateById(String gateId) {
        List<ApprovalGate> list = jdbc.query(
                "SELECT * FROM prd_approval_gate WHERE gate_id=?", gateMapper(), gateId);
        return list.isEmpty() ? null : list.get(0);
    }

    public void insertGate(ApprovalGate gate) {
        jdbc.update("""
                INSERT INTO prd_approval_gate
                    (project_id, gate_id, name, description, target_type, trigger_stage, required_role, enabled, sort_order)
                VALUES (?,?,?,?,?,?,?,?,?)
                """,
                gate.getProjectId(), gate.getGateId(), gate.getName(), gate.getDescription(),
                gate.getTargetType(), gate.getTriggerStage(), gate.getRequiredRole(),
                gate.isEnabled() ? 1 : 0, gate.getSortOrder());
    }

    public void updateGate(String gateId, ApprovalGate gate) {
        jdbc.update("""
                UPDATE prd_approval_gate SET name=?, description=?, target_type=?, trigger_stage=?,
                    required_role=?, enabled=?, sort_order=?
                WHERE gate_id=?
                """,
                gate.getName(), gate.getDescription(), gate.getTargetType(), gate.getTriggerStage(),
                gate.getRequiredRole(), gate.isEnabled() ? 1 : 0, gate.getSortOrder(), gateId);
    }

    /** 软删：全局模板允许停用；项目级直接 enabled=0 */
    public void disableGate(String gateId) {
        jdbc.update("UPDATE prd_approval_gate SET enabled=0 WHERE gate_id=?", gateId);
    }

    private RowMapper<ApprovalGate> gateMapper() {
        return (rs, rn) -> {
            ApprovalGate g = new ApprovalGate();
            g.setGateId(rs.getString("gate_id"));
            g.setProjectId(rs.getString("project_id"));
            g.setName(rs.getString("name"));
            g.setDescription(rs.getString("description"));
            g.setTargetType(rs.getString("target_type"));
            g.setTriggerStage(rs.getString("trigger_stage"));
            g.setRequiredRole(rs.getString("required_role"));
            g.setEnabled(rs.getBoolean("enabled"));
            g.setSortOrder(rs.getInt("sort_order"));
            return g;
        };
    }

    // ==================== 审批任务 ====================

    /**
     * 查找某目标在某门禁下最新一条审批任务。
     */
    public ApprovalTask findLatestTask(String targetType, String targetId, String gateId) {
        List<ApprovalTask> list = jdbc.query(
                "SELECT * FROM prd_approval_task WHERE target_type=? AND target_id=? AND gate_id=? ORDER BY created_at DESC LIMIT 1",
                taskMapper(), targetType, targetId, gateId);
        return list.isEmpty() ? null : list.get(0);
    }

    public ApprovalTask findTaskById(String approvalId) {
        List<ApprovalTask> list = jdbc.query(
                "SELECT * FROM prd_approval_task WHERE approval_id=?", taskMapper(), approvalId);
        return list.isEmpty() ? null : list.get(0);
    }

    public List<ApprovalTask> listTasks(String projectId, String status) {
        String sql = "SELECT t.*, g.name AS gate_name FROM prd_approval_task t " +
                "LEFT JOIN prd_approval_gate g ON g.gate_id = t.gate_id WHERE t.project_id=?";
        if (status != null && !status.isBlank()) {
            sql += " AND t.status=? ORDER BY t.created_at DESC";
            return jdbc.query(sql, taskMapperWithGate(), projectId, status);
        }
        sql += " ORDER BY t.created_at DESC";
        return jdbc.query(sql, taskMapperWithGate(), projectId);
    }

    public void insertTask(ApprovalTask task) {
        jdbc.update("""
                INSERT INTO prd_approval_task
                    (project_id, approval_id, gate_id, target_type, target_id, title, description,
                     status, required_role, requested_by)
                VALUES (?,?,?,?,?,?,?,?,?,?)
                """,
                task.getProjectId(), task.getApprovalId(), task.getGateId(), task.getTargetType(),
                task.getTargetId(), task.getTitle(), task.getDescription(),
                "pending", task.getRequiredRole(), task.getRequestedBy());
    }

    public void updateTaskStatus(String approvalId, String status, String comment) {
        jdbc.update("""
                UPDATE prd_approval_task SET status=?, resolution_comment=?, resolved_at=NOW()
                WHERE approval_id=?
                """, status, comment, approvalId);
    }

    public void insertRecord(String approvalId, String approver, String action, String comment) {
        jdbc.update("""
                INSERT INTO prd_approval_record (approval_id, approver, action, comment)
                VALUES (?,?,?,?)
                """, approvalId, approver, action, comment);
    }

    public List<ApprovalRecordRow> listRecords(String projectId, int limit) {
        return jdbc.query("""
                SELECT r.approval_id, r.approver, r.action, r.comment, r.created_at, t.title
                FROM prd_approval_record r
                JOIN prd_approval_task t ON t.approval_id = r.approval_id
                WHERE t.project_id=? ORDER BY r.created_at DESC LIMIT ?
                """,
                (rs, rn) -> new ApprovalRecordRow(
                        rs.getString("approval_id"),
                        rs.getString("approver"),
                        rs.getString("action"),
                        rs.getString("comment"),
                        rs.getString("created_at"),
                        rs.getString("title")),
                projectId, limit);
    }

    /** 审批记录行（Controller 直接返回用） */
    public static class ApprovalRecordRow {
        private final String approvalId;
        private final String approver;
        private final String action;
        private final String comment;
        private final String createdAt;
        private final String title;

        public ApprovalRecordRow(String approvalId, String approver, String action,
                                 String comment, String createdAt, String title) {
            this.approvalId = approvalId;
            this.approver = approver;
            this.action = action;
            this.comment = comment;
            this.createdAt = createdAt;
            this.title = title;
        }

        public String getApprovalId() { return approvalId; }
        public String getApprover() { return approver; }
        public String getAction() { return action; }
        public String getComment() { return comment; }
        public String getCreatedAt() { return createdAt; }
        public String getTitle() { return title; }
    }

    private RowMapper<ApprovalTask> taskMapper() {
        return (rs, rn) -> {
            ApprovalTask t = new ApprovalTask();
            t.setApprovalId(rs.getString("approval_id"));
            t.setProjectId(rs.getString("project_id"));
            t.setGateId(rs.getString("gate_id"));
            t.setTargetType(rs.getString("target_type"));
            t.setTargetId(rs.getString("target_id"));
            t.setTitle(rs.getString("title"));
            t.setDescription(rs.getString("description"));
            t.setStatus(rs.getString("status"));
            t.setRequiredRole(rs.getString("required_role"));
            t.setRequestedBy(rs.getString("requested_by"));
            t.setRequestedAt(rs.getString("requested_at"));
            t.setResolvedAt(rs.getString("resolved_at"));
            t.setResolutionComment(rs.getString("resolution_comment"));
            return t;
        };
    }

    /** JOIN 门禁名称后的任务映射 */
    private RowMapper<ApprovalTask> taskMapperWithGate() {
        return (rs, rn) -> {
            ApprovalTask t = taskMapper().mapRow(rs, rn);
            t.setGateName(rs.getString("gate_name"));
            return t;
        };
    }
}