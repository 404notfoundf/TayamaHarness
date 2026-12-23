package com.tayama.prd.ingestion.controller;

import com.tayama.prd.ingestion.auth.AuthorizationService;
import com.tayama.prd.ingestion.model.metrics.MetricsOverview;
import com.tayama.prd.ingestion.model.response.BaseResponse;
import com.tayama.prd.ingestion.service.MetricsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 运营度量 REST 控制器。
 *
 * <p>组织级报表：总览卡片（吞吐/完成率/拦截/耗时）、趋势（入库与完成）、
 * 阶段耗时（平均/P95）、失败分布、可性维度均值、审批状态分布。</p>
 */
@RestController
@RequestMapping("/metrics")
public class MetricsController {

    private final MetricsService service;
    private final AuthorizationService authz;

    public MetricsController(MetricsService service, AuthorizationService authz) {
        this.service = service;
        this.authz = authz;
    }

    /**
     * GET /api/v1/metrics/overview - 仪表盘总览卡片数据。
     */
    @GetMapping("/overview")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<MetricsOverview>> overview() {
        return ResponseEntity.ok(BaseResponse.ok(service.overview()));
    }

    /**
     * GET /api/v1/metrics/report - 完整报表（趋势/阶段耗时/失败分布/维度均值/审批分布）。
     */
    @GetMapping("/report")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<MetricsOverview.Bundle>> report() {
        return ResponseEntity.ok(BaseResponse.ok(service.report()));
    }
}