package com.tayama.prd.ingestion.service;

import com.tayama.prd.ingestion.config.ProjectContext;
import com.tayama.prd.ingestion.model.feasibility.FeasibilityDimension;
import com.tayama.prd.ingestion.model.metrics.*;
import com.tayama.prd.ingestion.repository.FeasibilityRepository;
import com.tayama.prd.ingestion.repository.MetricsRepository;import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 运营度量服务：汇总组织级流水线/评估/审批/失败数据，提供报表视图。
 */
@Service
public class MetricsService {

    private static final int TREND_DAYS = 14;

    private final MetricsRepository metricsRepo;
    private final FeasibilityRepository feasibilityRepo;

    public MetricsService(MetricsRepository metricsRepo, FeasibilityRepository feasibilityRepo) {
        this.metricsRepo = metricsRepo;
        this.feasibilityRepo = feasibilityRepo;
    }

    /** 仪表盘总览卡片 */
    public MetricsOverview overview() {
        String projectId = ProjectContext.get();

        MetricsOverview o = new MetricsOverview();
        o.setTotalIngestions(metricsRepo.countIngestions(projectId));
        o.setTotalChanges(metricsRepo.countChanges(projectId));
        o.setCompletedChanges(metricsRepo.countChangesByStatus(projectId, "completed"));
        o.setCompletionRate(pct(o.getCompletedChanges(), o.getTotalChanges()));
        o.setBlockedCount(metricsRepo.countBlocked(projectId));
        o.setPendingApprovals(metricsRepo.countPendingApprovals(projectId));
        o.setOpenFailures(metricsRepo.countOpenFailures(projectId));
        o.setChangeThroughput7d(metricsRepo.countChangesSince(projectId, 7));

        // 端到端耗时：平均 + 两小时完成率
        List<Long> durations = metricsRepo.completedChangeDurations(projectId);
        if (!durations.isEmpty()) {
            long totalMinutes = durations.stream().mapToLong(Long::longValue).sum();
            o.setAvgTimeHours(round1(totalMinutes / 60.0 / durations.size()));
            long withinTwoHours = durations.stream().filter(d -> d <= 120).count();
            o.setTwoHourRate(Math.round(withinTwoHours * 10000.0 / durations.size()) / 100.0);
        }
        return o;
    }

    /** 报表 Bundle：趋势、阶段耗时、失败分布、维度均值、判定分布、审批统计 */
    public MetricsOverview.Bundle report() {
        String projectId = ProjectContext.get();

        MetricsOverview.Bundle b = new MetricsOverview.Bundle();
        b.setTrend(buildTrend(projectId));
        b.setStageDurations(buildStageDurations(projectId));

        List<NameCount> failuresByStage = metricsRepo.failureByStage(projectId);
        fillPercent(failuresByStage);
        b.setFailureByStage(failuresByStage);
        List<NameCount> failuresByType = metricsRepo.failureByType(projectId);
        fillPercent(failuresByType);
        b.setFailureByType(failuresByType);
        b.setDimensionAverages(buildDimensionAverages(projectId));

        List<NameCount> verdicts = metricsRepo.verdictCounts(projectId);
        fillPercent(verdicts);
        b.setVerdictCounts(verdicts);

        List<NameCount> approvals = metricsRepo.approvalByStatus(projectId);
        fillPercent(approvals);
        b.setApprovalByStatus(approvals);
        long approvalTotal = approvals.stream().mapToLong(NameCount::getCount).sum();
        b.setApprovalTotal(approvalTotal);
        b.setApprovalAvgHours(round1(metricsRepo.approvalAvgMinutes(projectId) / 60.0));

        return b;
    }

    /** 近 N 天趋势（按天补零） */
    private List<TrendPoint> buildTrend(String projectId) {
        Map<String, TrendPoint> byDate = new HashMap<>();
        for (TrendPoint p : metricsRepo.trendIngested(projectId, TREND_DAYS)) {
            byDate.put(p.getDate(), p);
        }
        for (TrendPoint p : metricsRepo.trendCompleted(projectId, TREND_DAYS)) {
            byDate.merge(p.getDate(), p,
                    (a, b) -> new TrendPoint(a.getDate(), a.getIngested(), b.getCompleted()));
        }

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        List<TrendPoint> result = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (int i = TREND_DAYS - 1; i >= 0; i--) {
            String d = today.minusDays(i).format(fmt);
            TrendPoint p = byDate.get(d);
            result.add(p != null ? p : new TrendPoint(d, 0, 0));
        }
        return result;
    }

    /** 阶段耗时：avg + p95 */
    private List<StageDurationStat> buildStageDurations(String projectId) {
        Map<String, List<Double>> byStage = metricsRepo.stageDurations(projectId).stream()
                .collect(Collectors.groupingBy(
                        MetricsRepository.StageMinutes::stage,
                        Collectors.mapping(MetricsRepository.StageMinutes::minutes, Collectors.toList())));

        return byStage.entrySet().stream()
                .map(e -> {
                    List<Double> v = e.getValue();
                    Collections.sort(v);
                    double avg = v.stream().mapToDouble(Double::doubleValue).average().orElse(0);
                    int p95Idx = Math.min(v.size() - 1, (int) Math.ceil(v.size() * 0.95) - 1);
                    p95Idx = Math.max(0, p95Idx);
                    return new StageDurationStat(e.getKey(), v.size(), round1(avg), round1(v.get(p95Idx)));
                })
                .sorted(Comparator.comparing(StageDurationStat::getStage))
                .collect(Collectors.toList());
    }

    /** 维度平均分（对齐维度配置顺序与权重） */
    private List<DimAverage> buildDimensionAverages(String projectId) {
        List<FeasibilityDimension> dims = feasibilityRepo.findDimensions();
        double[] avgs = metricsRepo.dimensionAverages(projectId);

        // 维度分数列顺序：clarity/repo_match/scope/complexity/dependency/risk/delivery
        Map<String, Double> scoreByKey = new HashMap<>();
        String[] keys = {
                RuleBasedFeasibilityScorer.DIM_CLARITY, RuleBasedFeasibilityScorer.DIM_REPO_MATCH,
                RuleBasedFeasibilityScorer.DIM_SCOPE, RuleBasedFeasibilityScorer.DIM_COMPLEXITY,
                RuleBasedFeasibilityScorer.DIM_DEPENDENCY, RuleBasedFeasibilityScorer.DIM_RISK,
                RuleBasedFeasibilityScorer.DIM_DELIVERY
        };
        for (int i = 0; i < keys.length && i < avgs.length; i++) {
            scoreByKey.put(keys[i], round1(avgs[i]));
        }

        List<DimAverage> result = new ArrayList<>();
        for (FeasibilityDimension d : dims) {
            result.add(new DimAverage(d.getDimKey(), d.getName(), d.getWeight(),
                    scoreByKey.getOrDefault(d.getDimKey(), 0.0)));
        }
        return result;
    }

    private double pct(long part, long total) {
        return total <= 0 ? 0 : Math.round(part * 10000.0 / total) / 100.0;
    }

    private void fillPercent(List<NameCount> items) {
        long total = items.stream().mapToLong(NameCount::getCount).sum();
        for (NameCount n : items) {
            n.setPercent(total <= 0 ? 0 : Math.round(n.getCount() * 10000.0 / total) / 100.0);
        }
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}