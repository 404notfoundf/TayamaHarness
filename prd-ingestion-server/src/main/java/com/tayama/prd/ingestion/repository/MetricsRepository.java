package com.tayama.prd.ingestion.repository;

import com.tayama.prd.ingestion.model.metrics.NameCount;
import com.tayama.prd.ingestion.model.metrics.TrendPoint;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * 运营度量聚合数据访问：全部基于现有流水线/评审/评估/审批数据，
 * 不新增指标表（指标是视图职责）。
 */
@Repository
public class MetricsRepository {

    private final JdbcTemplate jdbc;

    public MetricsRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public long countIngestions(String projectId) {
        return count("SELECT COUNT(*) FROM prd_ingestion WHERE project_id=?", projectId);
    }

    public long countChanges(String projectId) {
        return count("SELECT COUNT(*) FROM prd_change WHERE project_id=?", projectId);
    }

    public long countChangesByStatus(String projectId, String status) {
        return count("SELECT COUNT(*) FROM prd_change WHERE project_id=? AND status=?", projectId, status);
    }

    /** 近 N 天新建 Change 数（吞吐） */
    public long countChangesSince(String projectId, int days) {
        return count("""
                SELECT COUNT(*) FROM prd_change
                WHERE project_id=? AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
                """, projectId, days);
    }

    /** 每个已完成 Change 的端到端耗时（分钟） */
    public List<Long> completedChangeDurations(String projectId) {
        return jdbc.query("""
                SELECT TIMESTAMPDIFF(MINUTE, c.created_at, ps.completed_at) AS minutes
                FROM prd_change c
                JOIN prd_pipeline_stage ps
                  ON ps.change_id = c.change_id AND ps.stage='completed' AND ps.status='completed'
                WHERE c.project_id=? AND c.status='completed'
                """, (rs, rn) -> rs.getLong("minutes"), projectId);
    }

    /** 拦截数：可行性 reject 卡 + 审批 pending 任务 */
    public long countBlocked(String projectId) {
        Long n = jdbc.queryForObject("""
                SELECT (
                    (SELECT COUNT(*) FROM prd_feasibility_assessment WHERE project_id=? AND verdict='reject')
                    + (SELECT COUNT(*) FROM prd_approval_task WHERE project_id=? AND status='pending')
                )
                """, Long.class, projectId, projectId);
        return n == null ? 0 : n;
    }

    public long countPendingApprovals(String projectId) {
        return count("SELECT COUNT(*) FROM prd_approval_task WHERE project_id=? AND status='pending'", projectId);
    }

    public long countOpenFailures(String projectId) {
        return count("SELECT COUNT(*) FROM prd_failure_case WHERE project_id=? AND status <> 'closed'", projectId);
    }

    /** 需求趋势（入库量） */
    public List<TrendPoint> trendIngested(String projectId, int days) {
        return jdbc.query("""
                SELECT DATE(created_at) AS d, COUNT(*) AS c
                FROM prd_ingestion WHERE project_id=? AND created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
                GROUP BY DATE(created_at)
                """, (rs, rn) -> new TrendPoint(rs.getString("d"), rs.getLong("c"), 0), projectId, days);
    }

    /** 需求趋势（完成量） */
    public List<TrendPoint> trendCompleted(String projectId, int days) {
        return jdbc.query("""
                SELECT DATE(updated_at) AS d, COUNT(*) AS c
                FROM prd_change WHERE project_id=? AND status='completed'
                  AND updated_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
                GROUP BY DATE(updated_at)
                """, (rs, rn) -> new TrendPoint(rs.getString("d"), 0, rs.getLong("c")), projectId, days);
    }

    /** 各阶段耗时明细（分钟） */
    public List<StageMinutes> stageDurations(String projectId) {
        return jdbc.query("""
                SELECT stage, TIMESTAMPDIFF(MINUTE, started_at, completed_at) AS minutes
                FROM prd_pipeline_stage
                WHERE project_id=? AND status='completed' AND started_at IS NOT NULL AND completed_at IS NOT NULL
                """, (rs, rn) -> new StageMinutes(rs.getString("stage"), rs.getDouble("minutes")), projectId);
    }

    public record StageMinutes(String stage, double minutes) { }

    public List<NameCount> failureByStage(String projectId) {
        return grouped("SELECT failure_stage AS name, COUNT(*) AS c FROM prd_failure_case WHERE project_id=? GROUP BY failure_stage", projectId);
    }

    public List<NameCount> failureByType(String projectId) {
        return grouped("SELECT failure_type AS name, COUNT(*) AS c FROM prd_failure_case WHERE project_id=? GROUP BY failure_type", projectId);
    }

    public List<NameCount> verdictCounts(String projectId) {
        return grouped("SELECT verdict AS name, COUNT(*) AS c FROM prd_feasibility_assessment WHERE project_id=? GROUP BY verdict", projectId);
    }

    public List<NameCount> approvalByStatus(String projectId) {
        return grouped("SELECT status AS name, COUNT(*) AS c FROM prd_approval_task WHERE project_id=? GROUP BY status", projectId);
    }

    public double approvalAvgMinutes(String projectId) {
        Double n = jdbc.queryForObject("""
                SELECT AVG(TIMESTAMPDIFF(MINUTE, requested_at, resolved_at))
                FROM prd_approval_task
                WHERE project_id=? AND resolved_at IS NOT NULL
                """, Double.class, projectId);
        return n == null ? 0 : n;
    }

    public double[] dimensionAverages(String projectId) {
        return jdbc.queryForObject("""
                SELECT AVG(clarity_score), AVG(repo_match_score), AVG(scope_score),
                       AVG(complexity_score), AVG(dependency_score), AVG(risk_score), AVG(delivery_score)
                FROM prd_feasibility_assessment WHERE project_id=?
                """, (rs, rn) -> new double[]{
                        rs.getDouble(1), rs.getDouble(2), rs.getDouble(3), rs.getDouble(4),
                        rs.getDouble(5), rs.getDouble(6), rs.getDouble(7)
                }, projectId);
    }

    private long count(String sql, Object... args) {
        Long n = jdbc.queryForObject(sql, Long.class, args);
        return n == null ? 0 : n;
    }

    private List<NameCount> grouped(String sql, String projectId) {
        return jdbc.query(sql, (rs, rn) -> new NameCount(rs.getString("name"), rs.getLong("c")), projectId);
    }
}