package com.tayama.prd.ingestion.repository;

import com.tayama.prd.ingestion.model.feasibility.CapabilityBoundary;
import com.tayama.prd.ingestion.model.feasibility.FeasibilityAssessment;
import com.tayama.prd.ingestion.model.feasibility.FeasibilityAssessmentSummary;
import com.tayama.prd.ingestion.model.feasibility.FeasibilityDimension;
import com.tayama.prd.ingestion.model.feasibility.FailureCase;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

/**
 * 可行性评估 / 失败案例 / 能力边界数据访问。
 */
@Repository
public class FeasibilityRepository {

    private final JdbcTemplate jdbc;

    public FeasibilityRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ==================== 维度配置 ====================

    public List<FeasibilityDimension> findDimensions() {
        return jdbc.query(
                "SELECT dim_key, name, description, weight, sort_order, enabled FROM prd_feasibility_dimension WHERE enabled=1 ORDER BY sort_order",
                (rs, rn) -> mapDimension(rs));
    }

    public Map<String, Integer> findWeights() {
        List<FeasibilityDimension> dims = findDimensions();
        java.util.LinkedHashMap<String, Integer> weights = new java.util.LinkedHashMap<>();
        for (FeasibilityDimension d : dims) {
            weights.put(d.getDimKey(), d.getWeight());
        }
        return weights;
    }

    private FeasibilityDimension mapDimension(ResultSet rs) throws SQLException {
        FeasibilityDimension d = new FeasibilityDimension();
        d.setDimKey(rs.getString("dim_key"));
        d.setName(rs.getString("name"));
        d.setDescription(rs.getString("description"));
        d.setWeight(rs.getInt("weight"));
        d.setSortOrder(rs.getInt("sort_order"));
        d.setEnabled(rs.getBoolean("enabled"));
        return d;
    }

    // ==================== 评估卡 ====================

    public void insertAssessment(FeasibilityAssessment a) {
        jdbc.update("""
                INSERT INTO prd_feasibility_assessment
                    (project_id, assessment_id, ingestion_id, change_id, title,
                     clarity_score, repo_match_score, scope_score, complexity_score,
                     dependency_score, risk_score, delivery_score,
                     total_score, verdict, status, source, evidence)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                """,
                a.getProjectId(), a.getAssessmentId(), a.getIngestionId(), a.getChangeId(), a.getTitle(),
                a.getClarityScore(), a.getRepoMatchScore(), a.getScopeScore(), a.getComplexityScore(),
                a.getDependencyScore(), a.getRiskScore(), a.getDeliveryScore(),
                a.getTotalScore(), a.getVerdict(), a.getStatus(), a.getSource(), a.getEvidence());
    }

    public void updateScores(String assessmentId, Integer[] scores, Integer total, String verdict,
                             String source, String evidence) {
        jdbc.update("""
                UPDATE prd_feasibility_assessment SET
                    clarity_score=?, repo_match_score=?, scope_score=?, complexity_score=?,
                    dependency_score=?, risk_score=?, delivery_score=?,
                    total_score=?, verdict=?, source=?, evidence=?,
                    status='scored'
                WHERE assessment_id=?
                """,
                scores[0], scores[1], scores[2], scores[3],
                scores[4], scores[5], scores[6],
                total, verdict, source, evidence, assessmentId);
    }

    public void updateDecision(String assessmentId, String verdict, String status, String comment,
                               String evaluatedBy) {
        String passedAtSql = "pass".equals(verdict) ? ", passed_at=NOW()" : "";
        jdbc.update("UPDATE prd_feasibility_assessment SET verdict=?, status=?, comment=?, evaluated_by=?"
                        + passedAtSql +
                        " WHERE assessment_id=?",
                verdict, status, comment, evaluatedBy, assessmentId);
    }

    /**
     * 重评估只刷新分数与证据，保留已人工确认的裁决（verdict/status/source 不动），
     * 避免重评估把人工放行覆盖回自动拦截。
     */
    public void updateScoresKeepVerdict(String assessmentId, Integer[] scores, Integer total, String evidence) {
        jdbc.update("""
                UPDATE prd_feasibility_assessment SET
                    clarity_score=?, repo_match_score=?, scope_score=?, complexity_score=?,
                    dependency_score=?, risk_score=?, delivery_score=?,
                    total_score=?, evidence=?
                WHERE assessment_id=?
                """,
                scores[0], scores[1], scores[2], scores[3],
                scores[4], scores[5], scores[6],
                total, evidence, assessmentId);
    }

    /** 关闭某 Change 的可行性拦截失败案例（评分修正 ≥60 / 人工确认放行后调用） */
    public void closeRejectFailureByChange(String changeId) {
        jdbc.update("""
                UPDATE prd_failure_case SET status='closed', resolved_at=NOW()
                WHERE change_id=? AND failure_type='feasibility_reject' AND status='open'
                """, changeId);
    }

    public FeasibilityAssessment findByChangeId(String changeId) {
        List<FeasibilityAssessment> list = jdbc.query(
                "SELECT * FROM prd_feasibility_assessment WHERE change_id=?", mapper(), changeId);
        return list.isEmpty() ? null : list.get(0);
    }

    /** 取 Change 最新评估卡的裁决（pass/reject），无评估卡返回 null */
    public String findVerdictByChangeId(String changeId) {
        List<String> rows = jdbc.query(
                "SELECT verdict FROM prd_feasibility_assessment WHERE change_id=? ORDER BY created_at DESC LIMIT 1",
                (rs, i) -> rs.getString("verdict"), changeId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public FeasibilityAssessment findById(String assessmentId) {
        List<FeasibilityAssessment> list = jdbc.query(
                "SELECT * FROM prd_feasibility_assessment WHERE assessment_id=?", mapper(), assessmentId);
        return list.isEmpty() ? null : list.get(0);
    }

    public List<FeasibilityAssessmentSummary> listSummaries(String projectId) {
        return jdbc.query(
                """
                SELECT assessment_id, ingestion_id, change_id, title, total_score, verdict, status,
                       source, created_at, updated_at
                FROM prd_feasibility_assessment
                WHERE project_id=? ORDER BY created_at DESC
                """,
                (rs, rn) -> {
                    FeasibilityAssessmentSummary s = new FeasibilityAssessmentSummary();
                    s.setAssessmentId(rs.getString("assessment_id"));
                    s.setIngestionId(rs.getString("ingestion_id"));
                    s.setChangeId(rs.getString("change_id"));
                    s.setTitle(rs.getString("title"));
                    s.setTotalScore((Integer) rs.getObject("total_score"));
                    s.setVerdict(rs.getString("verdict"));
                    s.setStatus(rs.getString("status"));
                    s.setSource(rs.getString("source"));
                    s.setCreatedAt(rs.getString("created_at"));
                    s.setUpdatedAt(rs.getString("updated_at"));
                    return s;
                }, projectId);
    }

    private RowMapper<FeasibilityAssessment> mapper() {
        return (rs, rn) -> {
            FeasibilityAssessment a = new FeasibilityAssessment();
            a.setAssessmentId(rs.getString("assessment_id"));
            a.setProjectId(rs.getString("project_id"));
            a.setIngestionId(rs.getString("ingestion_id"));
            a.setChangeId(rs.getString("change_id"));
            a.setTitle(rs.getString("title"));
            a.setClarityScore((Integer) rs.getObject("clarity_score"));
            a.setRepoMatchScore((Integer) rs.getObject("repo_match_score"));
            a.setScopeScore((Integer) rs.getObject("scope_score"));
            a.setComplexityScore((Integer) rs.getObject("complexity_score"));
            a.setDependencyScore((Integer) rs.getObject("dependency_score"));
            a.setRiskScore((Integer) rs.getObject("risk_score"));
            a.setDeliveryScore((Integer) rs.getObject("delivery_score"));
            a.setTotalScore((Integer) rs.getObject("total_score"));
            a.setVerdict(rs.getString("verdict"));
            a.setStatus(rs.getString("status"));
            a.setSource(rs.getString("source"));
            a.setEvidence(rs.getString("evidence"));
            a.setComment(rs.getString("comment"));
            a.setEvaluatedBy(rs.getString("evaluated_by"));
            a.setPassedAt(rs.getString("passed_at"));
            a.setCreatedAt(rs.getString("created_at"));
            a.setUpdatedAt(rs.getString("updated_at"));
            return a;
        };
    }

    // ==================== PRD 提取产物计数（规则评分输入） ====================

    public int countRequirements(String ingestionId) {
        Integer c = jdbc.queryForObject(
                "SELECT COUNT(*) FROM prd_requirement WHERE ingestion_id=?", Integer.class, ingestionId);
        return c == null ? 0 : c;
    }

    public int countInterfaces(String ingestionId) {
        Integer c = jdbc.queryForObject(
                "SELECT COUNT(*) FROM prd_interface WHERE ingestion_id=?", Integer.class, ingestionId);
        return c == null ? 0 : c;
    }

    public int countEntities(String ingestionId) {
        Integer c = jdbc.queryForObject(
                "SELECT COUNT(*) FROM prd_data_entity WHERE ingestion_id=?", Integer.class, ingestionId);
        return c == null ? 0 : c;
    }

    public int countArchDecisions(String ingestionId) {
        Integer c = jdbc.queryForObject(
                "SELECT COUNT(*) FROM prd_architecture_decision WHERE ingestion_id=?", Integer.class, ingestionId);
        return c == null ? 0 : c;
    }

    // ==================== 失败案例日志 ====================

    public void insertFailureCase(FailureCase fc) {
        jdbc.update("""
                INSERT INTO prd_failure_case
                    (project_id, case_id, ingestion_id, change_id, failure_stage, failure_type,
                     title, description, root_cause, impact, confidence, status, reported_by)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
                """,
                fc.getProjectId(), fc.getCaseId(), fc.getIngestionId(), fc.getChangeId(),
                fc.getFailureStage(), fc.getFailureType(), fc.getTitle(), fc.getDescription(),
                fc.getRootCause(), fc.getImpact(), fc.getConfidence(),
                fc.getStatus() == null ? "open" : fc.getStatus(), fc.getReportedBy());
    }

    public List<FailureCase> listFailureCases(String projectId) {
        return jdbc.query("""
                SELECT case_id, project_id, ingestion_id, change_id, failure_stage, failure_type,
                       title, description, root_cause, impact, confidence, status, reported_by, created_at
                FROM prd_failure_case WHERE project_id=? ORDER BY created_at DESC
                """,
                (rs, rn) -> {
                    FailureCase fc = new FailureCase();
                    fc.setCaseId(rs.getString("case_id"));
                    fc.setProjectId(rs.getString("project_id"));
                    fc.setIngestionId(rs.getString("ingestion_id"));
                    fc.setChangeId(rs.getString("change_id"));
                    fc.setFailureStage(rs.getString("failure_stage"));
                    fc.setFailureType(rs.getString("failure_type"));
                    fc.setTitle(rs.getString("title"));
                    fc.setDescription(rs.getString("description"));
                    fc.setRootCause(rs.getString("root_cause"));
                    fc.setImpact(rs.getString("impact"));
                    fc.setConfidence((Integer) rs.getObject("confidence"));
                    fc.setStatus(rs.getString("status"));
                    fc.setReportedBy(rs.getString("reported_by"));
                    fc.setCreatedAt(rs.getString("created_at"));
                    return fc;
                }, projectId);
    }

    public void updateFailureCaseStatus(String caseId, String status) {
        jdbc.update("UPDATE prd_failure_case SET status=?, resolved_at=NOW() WHERE case_id=?", status, caseId);
    }

    // ==================== 能力边界清单 ====================

    public List<CapabilityBoundary> listBoundaries(String projectId) {
        return jdbc.query("""
                SELECT boundary_id, project_id, version, item_type, category, title, description,
                       reason, enabled, created_by, created_at
                FROM prd_capability_boundary
                WHERE (project_id=? OR project_id IS NULL) AND enabled=1
                ORDER BY item_type, category, created_at DESC
                """,
                (rs, rn) -> mapBoundary(rs), projectId);
    }

    public void insertBoundary(CapabilityBoundary b) {
        jdbc.update("""
                INSERT INTO prd_capability_boundary
                    (project_id, boundary_id, version, item_type, category, title, description, reason, enabled, created_by)
                VALUES (?,?,?,?,?,?,?,?,?,?)
                """,
                b.getProjectId(), b.getBoundaryId(), 1, b.getItemType(), b.getCategory(),
                b.getTitle(), b.getDescription(), b.getReason(), b.isEnabled() ? 1 : 0, b.getCreatedBy());
    }

    public void updateBoundary(String boundaryId, CapabilityBoundary b) {
        jdbc.update("""
                UPDATE prd_capability_boundary SET
                    version = version + 1, item_type=?, category=?, title=?, description=?, reason=?, enabled=?
                WHERE boundary_id=?
                """,
                b.getItemType(), b.getCategory(), b.getTitle(), b.getDescription(),
                b.getReason(), b.isEnabled() ? 1 : 0, boundaryId);
    }

    public void deleteBoundary(String boundaryId) {
        jdbc.update("UPDATE prd_capability_boundary SET enabled=0 WHERE boundary_id=?", boundaryId);
    }

    private CapabilityBoundary mapBoundary(ResultSet rs) throws SQLException {
        CapabilityBoundary b = new CapabilityBoundary();
        b.setBoundaryId(rs.getString("boundary_id"));
        b.setProjectId(rs.getString("project_id"));
        b.setVersion(rs.getInt("version"));
        b.setItemType(rs.getString("item_type"));
        b.setCategory(rs.getString("category"));
        b.setTitle(rs.getString("title"));
        b.setDescription(rs.getString("description"));
        b.setReason(rs.getString("reason"));
        b.setEnabled(rs.getBoolean("enabled"));
        b.setCreatedBy(rs.getString("created_by"));
        b.setCreatedAt(rs.getString("created_at"));
        return b;
    }
}