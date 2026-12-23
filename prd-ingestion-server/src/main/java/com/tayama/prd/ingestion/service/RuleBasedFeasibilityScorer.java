package com.tayama.prd.ingestion.service;

import com.tayama.prd.ingestion.model.feasibility.CapabilityBoundary;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 可行性评估规则评分器（第一版）：启发式规则，无需调用 LLM，结果稳定可单测。
 *
 * <p>7 维各 0-100 分，加权总分 ≥ 60（{@link #PASS_THRESHOLD}）才能进入开发流水线，
 * 否则拦截上游。评分依据来自 PRD 原文特征、提取产物（需求/接口/实体/架构决策）计数、
 * 能力边界清单与项目特征词。</p>
 *
 * <p>预留 LLM 维度：后续可新增 {@code source=llm} 的评分实现，接口形态与
 * {@link ScoreResult} 保持一致。</p>
 */
public final class RuleBasedFeasibilityScorer {

    /** 「总分 ≥ 60 进入开发流水线」的放行阈值（OK 平台文档口径） */
    public static final double PASS_THRESHOLD = 60.0;

    /** 7 维 key（与 prd_feasibility_dimension.dim_key 一致） */
    public static final String DIM_CLARITY = "clarity";
    public static final String DIM_REPO_MATCH = "repo_match";
    public static final String DIM_SCOPE = "scope";
    public static final String DIM_COMPLEXITY = "complexity";
    public static final String DIM_DEPENDENCY = "dependency";
    public static final String DIM_RISK = "risk";
    public static final String DIM_DELIVERY = "delivery";

    private RuleBasedFeasibilityScorer() {
    }

    /**
     * 评分输入特征：从 PRD 内容、提取产物、仓库上下文聚合而来。
     */
    public static class FeatureContext {
        private String title = "";
        private String prdContent = "";
        private int requirementCount;
        private int interfaceCount;
        private int entityCount;
        private int archDecisionCount;
        /** 能力边界清单（全局 + 项目级） */
        private List<CapabilityBoundary> boundaries = List.of();
        /** 项目特征词（项目名、描述关键词、语言名、框架名），用于 repo_match 加分 */
        private List<String> projectKeywords = List.of();

        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title == null ? "" : title; }
        public String getPrdContent() { return prdContent; }
        public void setPrdContent(String prdContent) { this.prdContent = prdContent == null ? "" : prdContent; }
        public int getRequirementCount() { return requirementCount; }
        public void setRequirementCount(int requirementCount) { this.requirementCount = requirementCount; }
        public int getInterfaceCount() { return interfaceCount; }
        public void setInterfaceCount(int interfaceCount) { this.interfaceCount = interfaceCount; }
        public int getEntityCount() { return entityCount; }
        public void setEntityCount(int entityCount) { this.entityCount = entityCount; }
        public int getArchDecisionCount() { return archDecisionCount; }
        public void setArchDecisionCount(int archDecisionCount) { this.archDecisionCount = archDecisionCount; }
        public List<CapabilityBoundary> getBoundaries() { return boundaries; }
        public void setBoundaries(List<CapabilityBoundary> boundaries) { this.boundaries = boundaries == null ? List.of() : boundaries; }
        public List<String> getProjectKeywords() { return projectKeywords; }
        public void setProjectKeywords(List<String> projectKeywords) { this.projectKeywords = projectKeywords == null ? List.of() : projectKeywords; }
    }

    /**
     * 评分结果：7 维分数 + 每维原因（evidence）。
     */
    public static class ScoreResult {
        /** dimKey -> score（0-100） */
        private final Map<String, Integer> dimensionScores = new LinkedHashMap<>();
        /** dimKey -> 原因列表（供前端展示与失败复盘） */
        private final Map<String, List<String>> evidence = new LinkedHashMap<>();

        public void putScore(String dimKey, int score) {
            dimensionScores.put(dimKey, clamp(score));
        }

        public void addEvidence(String dimKey, String message) {
            evidence.computeIfAbsent(dimKey, k -> new ArrayList<>()).add(message);
        }

        public Map<String, Integer> getDimensionScores() {
            return dimensionScores;
        }

        public Map<String, List<String>> getEvidence() {
            return evidence;
        }

        /** 计算加权总分（0-100）。
         * 权重全部缺失/为零时退化为算术平均；部分维度无权重时该维被剔除、不计入分母。 */
        public int weightedTotal(Map<String, Integer> weights) {
            if (dimensionScores.isEmpty()) {
                return 0;
            }
            double total = 0.0;
            int sum = 0;
            for (Map.Entry<String, Integer> e : dimensionScores.entrySet()) {
                int w = weights.getOrDefault(e.getKey(), 0);
                total += (double) e.getValue() * w;
                sum += w;
            }
            if (sum <= 0) {
                sum = dimensionScores.size();
                for (int v : dimensionScores.values()) {
                    total += v;
                }
            }
            return (int) Math.round(total / sum);
        }

        /** 「总分 ≥ 60 才放行」 */
        public static String verdict(int totalScore) {
            return totalScore >= PASS_THRESHOLD ? "pass" : "reject";
        }
    }

    /** 7 维 key 顺序（与 manualScore 的 scores 数组一一对应） */
    public static final String[] DIM_KEYS = {
            DIM_CLARITY, DIM_REPO_MATCH, DIM_SCOPE, DIM_COMPLEXITY,
            DIM_DEPENDENCY, DIM_RISK, DIM_DELIVERY
    };

    /**
     * 依据现成分数数组与权重计算加权总分（人工修正后重算用）。
     * scores 顺序与 {@link #DIM_KEYS} 一致，允许 null（按 0 计并跳过权重分摊）。
     */
    public static int verdictTotal(Integer[] scores, Map<String, Integer> weights) {
        if (scores == null || scores.length == 0) {
            return 0;
        }
        double total = 0.0;
        int sum = 0;
        for (int i = 0; i < DIM_KEYS.length && i < scores.length; i++) {
            Integer s = scores[i];
            if (s == null) {
                continue;
            }
            int w = weights.getOrDefault(DIM_KEYS[i], 0);
            total += s * w;
            sum += w;
        }
        if (sum <= 0) {
            sum = 0;
            for (Integer s : scores) {
                if (s != null) {
                    total += s;
                    sum++;
                }
            }
        }
        return sum <= 0 ? 0 : (int) Math.round(total / sum);
    }

    /**
     * 执行规则评分。
     */
    public static ScoreResult score(FeatureContext ctx) {
        ScoreResult result = new ScoreResult();
        String content = ctx.getPrdContent();
        String lower = content.toLowerCase();

        // ---- 需求清晰度 ----
        int clarity = 50;
        int len = content.length();
        if (len >= 3000) {
            clarity += 20;
            result.addEvidence(DIM_CLARITY, "PRD 内容详实（" + len + " 字符）");
        } else if (len >= 1000) {
            clarity += 10;
            result.addEvidence(DIM_CLARITY, "PRD 内容较完整（" + len + " 字符）");
        }
        if (len < 100) {
            clarity -= 5;
            result.addEvidence(DIM_CLARITY, "内容过短（仅 " + len + " 字符）");
        }
        int acHits = countMatches(content, new String[]{"验收标准", "AC-", "前置条件", "业务规则", "必须"});
        if (acHits > 0) {
            clarity += Math.min(acHits * 5, 15);
            result.addEvidence(DIM_CLARITY, "含明确验收标准/规则描述（命中 " + acHits + " 处）");
        }
        int vague = countMatches(content, new String[]{"待定", "TBD", "等等", "后续再", "暂不明确", "视情况"});
        if (vague > 0) {
            clarity -= Math.min(vague * 10, 30);
            result.addEvidence(DIM_CLARITY, "含模糊词 " + vague + " 处（待定/等等/后续再）");
        }
        if (ctx.getRequirementCount() >= 3) {
            clarity += 15;
            result.addEvidence(DIM_CLARITY, "结构化需求条目 " + ctx.getRequirementCount() + " 条");
        } else if (ctx.getRequirementCount() == 0) {
            clarity -= 20;
            result.addEvidence(DIM_CLARITY, "未提取到结构化需求条目");
        }
        result.putScore(DIM_CLARITY, clarity);

        // ---- 仓库匹配度 ----
        int repoMatch = 70;
        int unsupportedHits = 0;
        for (CapabilityBoundary b : ctx.getBoundaries()) {
            if (!"unsupported".equals(b.getItemType()) || !b.isEnabled()) {
                continue;
            }
            if (content.contains(safe(b.getTitle())) || content.contains(safe(b.getDescription()))) {
                unsupportedHits++;
                result.addEvidence(DIM_REPO_MATCH, "命中能力边界[不支持]条目：" + b.getTitle());
            }
        }
        repoMatch -= Math.min(unsupportedHits * 20, 60);
        int kwHits = 0;
        for (String kw : ctx.getProjectKeywords()) {
            if (!kw.isBlank() && content.contains(kw)) {
                kwHits++;
            }
        }
        if (kwHits > 0) {
            repoMatch += Math.min(kwHits * 10, 20);
            result.addEvidence(DIM_REPO_MATCH, "命中项目特征词 " + kwHits + " 个（语言/框架/项目描述）");
        }
        result.putScore(DIM_REPO_MATCH, repoMatch);

        // ---- 改动范围（分数=范围可控度，越大越低） ----
        int scope = 90;
        int ifacePenalty = Math.min((ctx.getInterfaceCount() / 2) * 10, 40);
        if (ifacePenalty > 0) {
            scope -= ifacePenalty;
            result.addEvidence(DIM_SCOPE, "接口数量 " + ctx.getInterfaceCount() + " 个，改动面较大");
        }
        int entityPenalty = Math.min((ctx.getEntityCount() / 5) * 10, 30);
        if (entityPenalty > 0) {
            scope -= entityPenalty;
            result.addEvidence(DIM_SCOPE, "数据实体 " + ctx.getEntityCount() + " 个，涉及存储层改动");
        }
        if (ctx.getRequirementCount() >= 8) {
            scope -= 10;
            result.addEvidence(DIM_SCOPE, "需求条目过多（" + ctx.getRequirementCount() + " 条）");
        }
        int crossHits = countMatches(content, new String[]{"跨系统", "跨模块", "多团队", "全链路", "存量改造", "重构"});
        if (crossHits > 0) {
            scope -= Math.min(crossHits * 5, 15);
            result.addEvidence(DIM_SCOPE, "涉及存量/跨模块改造（命中 " + crossHits + " 处）");
        }
        result.putScore(DIM_SCOPE, scope);

        // ---- 技术复杂度（分数=复杂度低，难点越多越低） ----
        int complexity = 80;
        int adPenalty = Math.min((ctx.getArchDecisionCount() / 2) * 10, 30);
        if (adPenalty > 0) {
            complexity -= adPenalty;
            result.addEvidence(DIM_COMPLEXITY, "架构决策 " + ctx.getArchDecisionCount() + " 条，方案自由度大");
        }
        int hardHits = countMatches(content, new String[]{"分布式", "并发", "一致性", "高可用", "幂等", "多租户", "分库分表", "异步", "最终一致"});
        if (hardHits > 0) {
            complexity -= Math.min(hardHits * 5, 30);
            result.addEvidence(DIM_COMPLEXITY, "涉及技术难点关键词 " + hardHits + " 处（分布式/一致性/并发等）");
        }
        int integHits = countMatches(content, new String[]{"对接", "集成", "第三方", "联调"});
        if (integHits > 0) {
            complexity -= Math.min(integHits * 5, 15);
            result.addEvidence(DIM_COMPLEXITY, "涉及系统集成/联调（命中 " + integHits + " 处）");
        }
        result.putScore(DIM_COMPLEXITY, complexity);

        // ---- 外部依赖（分数=依赖少） ----
        int dependency = 85;
        String[] extDeps = {"kafka", "rocketmq", "rabbitmq", "redis", "elasticsearch", "elastic search",
                "minio", "oss", "短信", "邮件", "支付", "微信", "钉钉", "网关", "第三方 api", "mq ", "消息队列"};
        int depHits = countMatches(lower, extDeps);
        if (depHits > 0) {
            dependency -= Math.min(depHits * 12, 60);
            result.addEvidence(DIM_DEPENDENCY, "依赖外部中间件/三方服务（命中 " + depHits + " 处）");
        }
        int depWord = countMatches(content, new String[]{"依赖"});
        if (depWord >= 3) {
            dependency -= Math.min(depWord * 5, 20);
            result.addEvidence(DIM_DEPENDENCY, "反复提及外部依赖（" + depWord + " 处）");
        }
        result.putScore(DIM_DEPENDENCY, dependency);

        // ---- 风险等级（分数=风险低） ----
        int risk = 85;
        int riskHits = countMatches(content, new String[]{"支付", "资金", "对账", "退款", "财务", "合规",
                "安全", "敏感", "审计", "账户余额", "风控", "反洗钱"});
        if (riskHits > 0) {
            risk -= Math.min(riskHits * 15, 60);
            result.addEvidence(DIM_RISK, "涉及敏感链路（资金/安全/合规，命中 " + riskHits + " 处）");
        }
        if (content.contains("灰度") || content.contains("回滚") || content.contains("上线方案")) {
            risk += 10;
            result.addEvidence(DIM_RISK, "有明确的上线/灰度/回滚策略");
        }
        result.putScore(DIM_RISK, risk);

        // ---- 交付形态 ----
        int delivery = 40;
        int deliveryHits = countMatches(content, new String[]{"验收标准", "灰度发布", "数据迁移", "定时任务",
                "上线方案", "回滚", "监控", "告警", "部署"});
        if (deliveryHits > 0) {
            delivery += Math.min(deliveryHits * 15, 50);
            result.addEvidence(DIM_DELIVERY, "交付形态明确（命中 " + deliveryHits + " 处：验收/上线/迁移/监控）");
        }
        if (len >= 1500) {
            delivery += 10;
            result.addEvidence(DIM_DELIVERY, "内容充分，交付链路可辨识");
        }
        result.putScore(DIM_DELIVERY, delivery);

        return result;
    }

    /**
     * 统计一组关键词在文本中的出现次数（多个目标可以互相覆盖计次）。
     */
    static int countMatches(String text, String[] keywords) {
        if (text == null || text.isEmpty()) {
            return 0;
        }
        int total = 0;
        for (String kw : keywords) {
            total += occurrencesOf(text, kw);
        }
        return total;
    }

    private static int occurrencesOf(String text, String word) {
        if (word == null || word.isEmpty()) {
            return 0;
        }
        int count = 0;
        int idx = 0;
        while ((idx = text.indexOf(word, idx)) >= 0) {
            count++;
            idx += word.length();
        }
        return count;
    }

    private static String safe(String s) {
        return s == null ? "" : s;
    }

    private static int clamp(int v) {
        return Math.max(0, Math.min(100, v));
    }
}