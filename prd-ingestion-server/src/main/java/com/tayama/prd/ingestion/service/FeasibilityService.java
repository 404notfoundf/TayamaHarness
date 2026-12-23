package com.tayama.prd.ingestion.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tayama.prd.ingestion.config.ProjectContext;
import com.tayama.prd.ingestion.model.change.ChangeDetail;
import com.tayama.prd.ingestion.model.feasibility.CapabilityBoundary;
import com.tayama.prd.ingestion.model.feasibility.CapabilityBoundaryRequest;
import com.tayama.prd.ingestion.model.feasibility.FeasibilityAssessment;
import com.tayama.prd.ingestion.model.feasibility.FeasibilityAssessmentSummary;
import com.tayama.prd.ingestion.model.feasibility.FeasibilityDimension;
import com.tayama.prd.ingestion.model.feasibility.FailureCase;
import com.tayama.prd.ingestion.model.feasibility.FailureCaseRequest;
import com.tayama.prd.ingestion.model.feasibility.ManualScoreRequest;
import com.tayama.prd.ingestion.model.project.Project;
import com.tayama.prd.ingestion.repository.ChangeRepository;
import com.tayama.prd.ingestion.repository.FeasibilityRepository;
import com.tayama.prd.ingestion.repository.PrdIngestionRepository;
import com.tayama.prd.ingestion.repository.ProjectRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * 可行性评估业务：为 Change 生成 7 维评估卡、人工修正/确认裁决，失败案例与能力边界清单维护。
 *
 * <p>平台侧承载评分器、失败案例日志、能力边界清单版本化，供运营数据校准权重。</p>
 */
@Service
public class FeasibilityService {

    private final FeasibilityRepository feasibilityRepository;
    private final ChangeRepository changeRepository;
    private final PrdIngestionRepository prdIngestionRepository;
    private final ProjectRepository projectRepository;
    private final ObjectMapper objectMapper;

    public FeasibilityService(FeasibilityRepository feasibilityRepository,
                              ChangeRepository changeRepository,
                              PrdIngestionRepository prdIngestionRepository,
                              ProjectRepository projectRepository,
                              ObjectMapper objectMapper) {
        this.feasibilityRepository = feasibilityRepository;
        this.changeRepository = changeRepository;
        this.prdIngestionRepository = prdIngestionRepository;
        this.projectRepository = projectRepository;
        this.objectMapper = objectMapper;
    }

    // ==================== 评估卡 ====================

    /**
     * 为 Change 生成/刷新评估卡（规则评分 + 加权总分 + 放行判定）。
     * Change 创建时自动调用；也可由用户在评估页手动触发重新评估。
     */
    public FeasibilityAssessment assessChange(String changeId) {
        String projectId = ProjectContext.get();
        if (projectId == null || projectId.isBlank()) {
            projectId = changeRepository.findProjectId(changeId);
        }
        ChangeDetail detail = changeRepository.findChangeDetail(changeId);

        String ingestionId = changeRepository.findIngestionId(changeId);
        String content = ingestionId == null ? "" : prdIngestionRepository.findContent(ingestionId);
        String title = detail != null && detail.getTitle() != null ? detail.getTitle()
                : (ingestionId == null ? "" : prdIngestionRepository.findTitle(ingestionId));

        // 组装特征
        RuleBasedFeasibilityScorer.FeatureContext ctx = new RuleBasedFeasibilityScorer.FeatureContext();
        ctx.setTitle(title);
        ctx.setPrdContent(content);
        if (ingestionId != null) {
            ctx.setRequirementCount(feasibilityRepository.countRequirements(ingestionId));
            ctx.setInterfaceCount(feasibilityRepository.countInterfaces(ingestionId));
            ctx.setEntityCount(feasibilityRepository.countEntities(ingestionId));
            ctx.setArchDecisionCount(feasibilityRepository.countArchDecisions(ingestionId));
        }
        ctx.setBoundaries(feasibilityRepository.listBoundaries(projectId));
        ctx.setProjectKeywords(collectProjectKeywords(projectId));

        RuleBasedFeasibilityScorer.ScoreResult scoreResult = RuleBasedFeasibilityScorer.score(ctx);
        Map<String, Integer> weights = feasibilityRepository.findWeights();
        int total = scoreResult.weightedTotal(weights);
        String verdict = RuleBasedFeasibilityScorer.ScoreResult.verdict(total);
        String evidenceJson = toJson(scoreResult.getEvidence());

        Integer[] scores = {
                scoreResult.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_CLARITY),
                scoreResult.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_REPO_MATCH),
                scoreResult.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_SCOPE),
                scoreResult.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_COMPLEXITY),
                scoreResult.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_DEPENDENCY),
                scoreResult.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_RISK),
                scoreResult.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_DELIVERY),
        };

        FeasibilityAssessment existing = feasibilityRepository.findByChangeId(changeId);
        if (existing == null) {
            FeasibilityAssessment assessment = new FeasibilityAssessment();
            assessment.setAssessmentId("fa-" + ts() + "-" + uuid8());
            assessment.setProjectId(projectId);
            assessment.setIngestionId(ingestionId);
            assessment.setChangeId(changeId);
            assessment.setTitle(title);
            assessment.setClarityScore(scores[0]);
            assessment.setRepoMatchScore(scores[1]);
            assessment.setScopeScore(scores[2]);
            assessment.setComplexityScore(scores[3]);
            assessment.setDependencyScore(scores[4]);
            assessment.setRiskScore(scores[5]);
            assessment.setDeliveryScore(scores[6]);
            assessment.setTotalScore(total);
            assessment.setVerdict(verdict);
            assessment.setStatus("scored");
            assessment.setSource("rule");
            assessment.setEvidence(evidenceJson);
            feasibilityRepository.insertAssessment(assessment);
            recordRejectFailure(projectId, changeId, title, total);
            return assessment;
        }

        if (existing.getVerdict() != null && "pass".equals(existing.getVerdict())
                && "assessed".equals(existing.getStatus())) {
            // 已人工确认放行：重评估只刷新分数与证据，保留人工裁决，避免被自动判定覆盖拦截
            feasibilityRepository.updateScoresKeepVerdict(
                    existing.getAssessmentId(), scores, total, evidenceJson);
            return byId(existing.getAssessmentId());
        }

        feasibilityRepository.updateScores(existing.getAssessmentId(), scores, total, verdict, "rule", evidenceJson);
        recordRejectFailure(projectId, changeId, title, total);
        return byId(existing.getAssessmentId());
    }

    /**
     * 规则评估同时作为对已有 PRD 导入的一次「入库检查」：PRD 已存在评估卡时返回，否则跳过。
     * 仅用于 API 提供「按 ingestion 创建评估」的前置校验。
     */
    public String findChangeForIngestion(String ingestionId) {
        return changeRepository.findChangeIdByIngestionId(ingestionId);
    }

    public List<FeasibilityAssessmentSummary> listSummaries(String projectId) {
        return feasibilityRepository.listSummaries(projectId);
    }

    public FeasibilityAssessment byId(String assessmentId) {
        FeasibilityAssessment a = feasibilityRepository.findById(assessmentId);
        if (a == null) {
            return null;
        }
        attachDimensions(a, feasibilityRepository.findDimensions());
        return a;
    }

    /**
     * 人工修正评分：覆盖部分维度分数后重算总分与判定，来源标记为 manual。
     */
    public FeasibilityAssessment manualScore(String assessmentId, ManualScoreRequest request, String username) {
        FeasibilityAssessment a = feasibilityRepository.findById(assessmentId);
        if (a == null) {
            throw new IllegalArgumentException("评估卡不存在: " + assessmentId);
        }
        Integer[] scores = {
                request.getClarityScore() != null ? request.getClarityScore() : a.getClarityScore(),
                request.getRepoMatchScore() != null ? request.getRepoMatchScore() : a.getRepoMatchScore(),
                request.getScopeScore() != null ? request.getScopeScore() : a.getScopeScore(),
                request.getComplexityScore() != null ? request.getComplexityScore() : a.getComplexityScore(),
                request.getDependencyScore() != null ? request.getDependencyScore() : a.getDependencyScore(),
                request.getRiskScore() != null ? request.getRiskScore() : a.getRiskScore(),
                request.getDeliveryScore() != null ? request.getDeliveryScore() : a.getDeliveryScore(),
        };
        Map<String, Integer> weights = feasibilityRepository.findWeights();
        int total = RuleBasedFeasibilityScorer.verdictTotal(scores, weights);
        String verdict = RuleBasedFeasibilityScorer.ScoreResult.verdict(total);
        String evidenceJson = a.getEvidence();
        if (request.getComment() != null && !request.getComment().isBlank()) {
            evidenceJson = mergeManualComment(evidenceJson, request.getComment(), username);
        }

        feasibilityRepository.updateScores(assessmentId, scores, total, verdict, "manual", evidenceJson);
        return byId(assessmentId);
    }

    /**
     * 人工确认最终裁决（pass 放行 / reject 拦截），独立于自动判定。
     */
    public FeasibilityAssessment confirm(String assessmentId, ManualScoreRequest request, String username) {
        FeasibilityAssessment a = feasibilityRepository.findById(assessmentId);
        if (a == null) {
            throw new IllegalArgumentException("评估卡不存在: " + assessmentId);
        }
        String verdict = request.getVerdict();
        if (verdict == null || verdict.isBlank()) {
            verdict = a.getVerdict() == null ? "reject" : a.getVerdict();
        }
        if (!"pass".equals(verdict) && !"reject".equals(verdict)) {
            throw new IllegalArgumentException("verdict 只允许 pass 或 reject");
        }
        String status = "pass".equals(verdict) ? "assessed" : "rejected";
        feasibilityRepository.updateDecision(
                assessmentId, verdict, status, request.getComment(), username);
        if ("pass".equals(verdict)) {
            // 人工确认放行后关闭该 Change 的可行性拦截失败案例，避免 openFailures/失败分布虚增
            feasibilityRepository.closeRejectFailureByChange(a.getChangeId());
        }
        return byId(assessmentId);
    }

    // ==================== 失败案例日志 ====================

    public FailureCase createFailureCase(String projectId, FailureCaseRequest req, String username) {
        if (req.getTitle() == null || req.getTitle().isBlank()) {
            throw new IllegalArgumentException("失败案例标题不能为空");
        }
        FailureCase fc = new FailureCase();
        fc.setCaseId("fc-" + ts() + "-" + uuid8());
        fc.setProjectId(projectId);
        fc.setIngestionId(req.getIngestionId());
        fc.setChangeId(req.getChangeId());
        fc.setFailureStage(req.getFailureStage());
        fc.setFailureType(req.getFailureType());
        fc.setTitle(req.getTitle());
        fc.setDescription(req.getDescription());
        fc.setRootCause(req.getRootCause());
        fc.setImpact(req.getImpact());
        fc.setConfidence(req.getConfidence());
        fc.setStatus("open");
        fc.setReportedBy(username);
        feasibilityRepository.insertFailureCase(fc);
        return fc;
    }

    public List<FailureCase> listFailureCases(String projectId) {
        return feasibilityRepository.listFailureCases(projectId);
    }

    public void updateFailureCaseStatus(String caseId, String status) {
        if (!"open".equals(status) && !"confirmed".equals(status) && !"closed".equals(status)) {
            throw new IllegalArgumentException("status 只允许 open/confirmed/closed");
        }
        feasibilityRepository.updateFailureCaseStatus(caseId, status);
    }

    /**
     * 规则评分未达标（总分 < 60）时自动沉淀失败案例（失败阶段=assess，类型=feasibility_reject），
     * 作为运营度量「失败分布」与能力边界月度校准的数据源；同一 Change 已记录则跳过。
     */
    private void recordRejectFailure(String projectId, String changeId, String title, int total) {
        if (total >= 60) {
            return;
        }
        for (FailureCase fc : feasibilityRepository.listFailureCases(projectId)) {
            if (changeId.equals(fc.getChangeId()) && "feasibility_reject".equals(fc.getFailureType())) {
                return;
            }
        }
        FailureCase fc = new FailureCase();
        fc.setCaseId("fc-" + ts() + "-" + uuid8());
        fc.setProjectId(projectId);
        fc.setChangeId(changeId);
        fc.setTitle(title);
        fc.setFailureStage("assess");
        fc.setFailureType("feasibility_reject");
        fc.setDescription("可行性规则评分总分 " + total + "（<60），未通过拦截");
        fc.setRootCause("规则评分未达标");
        fc.setImpact("medium");
        fc.setConfidence(90);
        fc.setStatus("open");
        fc.setReportedBy("system");
        feasibilityRepository.insertFailureCase(fc);
    }

    // ==================== 能力边界清单 ====================

    public List<CapabilityBoundary> listBoundaries(String projectId) {
        return feasibilityRepository.listBoundaries(projectId);
    }

    public CapabilityBoundary createBoundary(String projectId, CapabilityBoundaryRequest req, String username) {
        if (req.getTitle() == null || req.getTitle().isBlank()) {
            throw new IllegalArgumentException("条目标题不能为空");
        }
        String type = req.getItemType() == null ? "guardrail" : req.getItemType();
        if (!"supported".equals(type) && !"unsupported".equals(type) && !"guardrail".equals(type)) {
            throw new IllegalArgumentException("item_type 只允许 supported/unsupported/guardrail");
        }
        CapabilityBoundary b = new CapabilityBoundary();
        b.setBoundaryId("cb-" + ts() + "-" + uuid8());
        b.setProjectId(projectId);
        b.setItemType(type);
        b.setCategory(req.getCategory() == null ? "" : req.getCategory());
        b.setTitle(req.getTitle());
        b.setDescription(req.getDescription());
        b.setReason(req.getReason());
        b.setEnabled(req.getEnabled() == null || req.getEnabled());
        b.setCreatedBy(username);
        feasibilityRepository.insertBoundary(b);
        return b;
    }

    public void updateBoundary(String boundaryId, CapabilityBoundaryRequest req) {
        CapabilityBoundary exist = findBoundary(boundaryId);
        if (exist == null) {
            throw new IllegalArgumentException("能力边界条目不存在: " + boundaryId);
        }
        exist.setItemType(req.getItemType() == null ? exist.getItemType() : req.getItemType());
        exist.setCategory(req.getCategory() == null ? exist.getCategory() : req.getCategory());
        exist.setTitle(req.getTitle() == null ? exist.getTitle() : req.getTitle());
        exist.setDescription(req.getDescription());
        exist.setReason(req.getReason());
        exist.setEnabled(req.getEnabled() == null || req.getEnabled());
        feasibilityRepository.updateBoundary(boundaryId, exist);
    }

    public void deleteBoundary(String boundaryId) {
        feasibilityRepository.deleteBoundary(boundaryId);
    }

    private CapabilityBoundary findBoundary(String boundaryId) {
        for (CapabilityBoundary b : feasibilityRepository.listBoundaries(ProjectContext.get())) {
            if (b.getBoundaryId().equals(boundaryId)) {
                return b;
            }
        }
        return null;
    }

    // ==================== 内部工具 ====================

    private List<String> collectProjectKeywords(String projectId) {
        List<String> keywords = new ArrayList<>();
        Project project = projectRepository.findByProjectId(projectId);
        if (project == null) {
            return keywords;
        }
        if (project.getName() != null) {
            keywords.add(project.getName());
        }
        if (project.getDescription() != null) {
            keywords.add(project.getDescription());
        }
        if (project.getLanguageName() != null) {
            keywords.add(project.getLanguageName());
        }
        if (project.getFrameworkNames() != null) {
            keywords.addAll(project.getFrameworkNames());
        }
        return keywords;
    }

    private void attachDimensions(FeasibilityAssessment a, List<FeasibilityDimension> dims) {
        List<FeasibilityAssessment.DimensionScore> list = new ArrayList<>();
        for (FeasibilityDimension d : dims) {
            Integer score = null;
            switch (d.getDimKey()) {
                case RuleBasedFeasibilityScorer.DIM_CLARITY -> score = a.getClarityScore();
                case RuleBasedFeasibilityScorer.DIM_REPO_MATCH -> score = a.getRepoMatchScore();
                case RuleBasedFeasibilityScorer.DIM_SCOPE -> score = a.getScopeScore();
                case RuleBasedFeasibilityScorer.DIM_COMPLEXITY -> score = a.getComplexityScore();
                case RuleBasedFeasibilityScorer.DIM_DEPENDENCY -> score = a.getDependencyScore();
                case RuleBasedFeasibilityScorer.DIM_RISK -> score = a.getRiskScore();
                case RuleBasedFeasibilityScorer.DIM_DELIVERY -> score = a.getDeliveryScore();
                default -> { }
            }
            list.add(new FeasibilityAssessment.DimensionScore(d.getDimKey(), d.getName(), d.getWeight(), score));
        }
        a.setDimensions(list);
    }

    private String toJson(Object o) {
        try {
            return objectMapper.writeValueAsString(o);
        } catch (Exception e) {
            return "{}";
        }
    }

    private String mergeManualComment(String evidenceJson, String comment, String username) {
        Map<String, Object> map = new LinkedHashMap<>();
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> parsed = objectMapper.readValue(evidenceJson, Map.class);
            map.putAll(parsed);
        } catch (Exception ignored) {
            // 证据不是 JSON 时直接覆盖
        }
        map.put("manual", username + " 人工修正：" + comment);
        return toJson(map);
    }

    private static String ts() {
        return String.valueOf(System.currentTimeMillis());
    }

    private static String uuid8() {
        return UUID.randomUUID().toString().substring(0, 8);
    }
}