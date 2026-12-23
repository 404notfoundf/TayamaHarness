package com.tayama.prd.ingestion.service;

import com.tayama.prd.ingestion.model.feasibility.CapabilityBoundary;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * 规则评分器单元测试：覆盖 7 维评分规则、加权总分、裁决阈值与退化路径。
 */
class RuleBasedFeasibilityScorerTest {

    // ==================== 高分场景 ====================

    @Test
    void score_详实PRD含验收标准与上线策略_判定放行() {
        RuleBasedFeasibilityScorer.FeatureContext ctx = ctx(
                "用户登录模块改造需求：\n" +
                        "前置条件：用户已注册。\n" +
                        "业务规则：必须支持扫码登录。\n" +
                        "验收标准 AC-1：登录成功率 99.9%。\n" +
                        "AC-2：支持灰度发布与回滚，上线方案明确，需配置监控告警与部署脚本。\n" +
                        "AC-3：涉及数据迁移与定时任务调度。\n".repeat(12), 5, 2, 1, 1);

        RuleBasedFeasibilityScorer.ScoreResult r = RuleBasedFeasibilityScorer.score(ctx);

        assertTrue(r.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_CLARITY) >= 70,
                "详实内容+验收标准应得高清晰度分，实际 " + r.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_CLARITY));
        assertTrue(r.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_RISK) >= 90,
                "有明确上线/灰度/回滚策略应加分");
        assertTrue(r.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_DELIVERY) >= 80,
                "交付形态明确（验收/灰度/迁移/监控）应得高分");
        assertTrue(r.weightedTotal(defaultWeights()) >= RuleBasedFeasibilityScorer.PASS_THRESHOLD);
        assertEquals("pass", RuleBasedFeasibilityScorer.ScoreResult.verdict(r.weightedTotal(defaultWeights())));
    }

    // ==================== 低分场景 ====================

    @Test
    void score_短内容带模糊词命中资金链路_判定拦截() {
        RuleBasedFeasibilityScorer.FeatureContext ctx = ctx("支付流程待定，后续再议，等等再说。", 0, 0, 0, 0);

        RuleBasedFeasibilityScorer.ScoreResult r = RuleBasedFeasibilityScorer.score(ctx);

        assertTrue(r.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_CLARITY) < 50,
                "内容过短+模糊词应显著扣分");
        assertTrue(r.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_RISK) <= 70,
                "涉及支付/资金链路应扣风险分");
        assertTrue(r.weightedTotal(defaultWeights()) < RuleBasedFeasibilityScorer.PASS_THRESHOLD,
                "总分应低于 60 触发拦截");
        assertEquals("reject", RuleBasedFeasibilityScorer.ScoreResult.verdict(r.weightedTotal(defaultWeights())));
    }

    // ==================== 能力边界 ====================

    @Test
    void score_命中不支持能力边界_仓库匹配度扣分() {
        RuleBasedFeasibilityScorer.FeatureContext ctx = ctx("需求要求接入区块链存证能力。", 1, 0, 0, 0);
        CapabilityBoundary b = new CapabilityBoundary();
        b.setItemType("unsupported");
        b.setEnabled(true);
        b.setTitle("区块链");
        b.setDescription("区块链存证");
        ctx.setBoundaries(List.of(b));
        ctx.setProjectKeywords(List.of("Java", "Spring"));

        RuleBasedFeasibilityScorer.ScoreResult r = RuleBasedFeasibilityScorer.score(ctx);

        int repoMatch = r.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_REPO_MATCH);
        assertTrue(repoMatch < 70, "命中[不支持]边界应扣分，实际 " + repoMatch);
        assertFalse(r.getEvidence().get(RuleBasedFeasibilityScorer.DIM_REPO_MATCH).isEmpty());
    }

    // ==================== 改动范围 / 复杂度 ====================

    @Test
    void score_接口与实体多_改动范围与技术复杂度扣分() {
        RuleBasedFeasibilityScorer.FeatureContext ctx = ctx(
                "涉及 20 个接口、25 个实体的存量改造，跨系统对接，分布式一致性要求高。", 3, 20, 25, 3);

        RuleBasedFeasibilityScorer.ScoreResult r = RuleBasedFeasibilityScorer.score(ctx);

        assertTrue(r.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_SCOPE) <= 50,
                "接口/实体过多应扣满范围分");
        assertTrue(r.getDimensionScores().get(RuleBasedFeasibilityScorer.DIM_COMPLEXITY) <= 60,
                "架构决策+难点词应扣复杂度分");
    }

    // ==================== 权重与退化 ====================

    @Test
    void verdictTotal_按权重加权_全零权重退化为算术平均() {
        Integer[] scores = {80, 80, 80, 80, 80, 80, 80};
        Map<String, Integer> weights = Map.of(
                "clarity", 20, "repo_match", 20, "scope", 15, "complexity", 15,
                "dependency", 10, "risk", 10, "delivery", 10);
        assertEquals(80, RuleBasedFeasibilityScorer.verdictTotal(scores, weights));

        Map<String, Integer> zeroWeights = Map.of(
                "clarity", 0, "repo_match", 0, "scope", 0, "complexity", 0,
                "dependency", 0, "risk", 0, "delivery", 0);
        assertEquals(80, RuleBasedFeasibilityScorer.verdictTotal(scores, zeroWeights),
                "权重全 0 应退化为算术平均");

        Integer[] partial = {100, 50, null, null, null, null, null};
        Map<String, Integer> w2 = Map.of("clarity", 20, "repo_match", 20);
        assertEquals(75, RuleBasedFeasibilityScorer.verdictTotal(partial, w2),
                "部分维度缺失应按已命中维度加权");
    }

    @Test
    void verdictTotal_空数组返回0() {
        assertEquals(0, RuleBasedFeasibilityScorer.verdictTotal(new Integer[0], Map.of()));
        assertEquals(0, RuleBasedFeasibilityScorer.verdictTotal(null, Map.of()));
    }

    // ==================== 裁决阈值 ====================

    @Test
    void verdict_阈值边界_59拦截_60放行() {
        assertEquals("reject", RuleBasedFeasibilityScorer.ScoreResult.verdict(59));
        assertEquals("pass", RuleBasedFeasibilityScorer.ScoreResult.verdict(60));
        assertEquals("pass", RuleBasedFeasibilityScorer.ScoreResult.verdict(100));
        assertEquals("reject", RuleBasedFeasibilityScorer.ScoreResult.verdict(0));
    }

    // ==================== 工具 ====================

    private RuleBasedFeasibilityScorer.FeatureContext ctx(String content, int reqs, int ifaces, int entities, int decisions) {
        RuleBasedFeasibilityScorer.FeatureContext c = new RuleBasedFeasibilityScorer.FeatureContext();
        c.setTitle("测试需求");
        c.setPrdContent(content);
        c.setRequirementCount(reqs);
        c.setInterfaceCount(ifaces);
        c.setEntityCount(entities);
        c.setArchDecisionCount(decisions);
        return c;
    }

    private Map<String, Integer> defaultWeights() {
        return Map.of(
                "clarity", 20, "repo_match", 20, "scope", 15, "complexity", 15,
                "dependency", 10, "risk", 10, "delivery", 10);
    }
}
