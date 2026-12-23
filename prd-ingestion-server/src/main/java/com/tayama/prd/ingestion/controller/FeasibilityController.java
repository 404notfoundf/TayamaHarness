package com.tayama.prd.ingestion.controller;

import com.tayama.prd.ingestion.auth.AuthorizationService;
import com.tayama.prd.ingestion.config.ProjectContext;
import com.tayama.prd.ingestion.model.feasibility.CapabilityBoundary;
import com.tayama.prd.ingestion.model.feasibility.CapabilityBoundaryRequest;
import com.tayama.prd.ingestion.model.feasibility.FeasibilityAssessment;
import com.tayama.prd.ingestion.model.feasibility.FeasibilityAssessmentSummary;
import com.tayama.prd.ingestion.model.feasibility.FailureCase;
import com.tayama.prd.ingestion.model.feasibility.FailureCaseRequest;
import com.tayama.prd.ingestion.model.feasibility.ManualScoreRequest;
import com.tayama.prd.ingestion.model.response.BaseResponse;
import com.tayama.prd.ingestion.service.FeasibilityService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 可行性评估 REST 控制器。
 *
 * <p>平台侧「可行性评估」能力：7 维评估卡（规则评分 + 人工修正 + 裁决确认）、
 * 失败案例日志、能力边界清单。评估结果与流水线推进联动（拦截上游）。</p>
 */
@RestController
@RequestMapping("/feasibility")
public class FeasibilityController {

    private final FeasibilityService service;
    private final AuthorizationService authz;

    public FeasibilityController(FeasibilityService service, AuthorizationService authz) {
        this.service = service;
        this.authz = authz;
    }

    /**
     * POST /api/v1/feasibility/assess/{changeId} - 对 Change 执行（或重新执行）规则评估。
     */
    @PostMapping("/assess/{changeId}")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer', 'contributor')")
    public ResponseEntity<BaseResponse<FeasibilityAssessment>> assessChange(@PathVariable String changeId) {
        return ResponseEntity.ok(BaseResponse.ok(service.assessChange(changeId)));
    }

    /**
     * GET /api/v1/feasibility/assessments - 当前项目评估卡列表。
     */
    @GetMapping("/assessments")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<List<FeasibilityAssessmentSummary>>> listAssessments() {
        return ResponseEntity.ok(BaseResponse.ok(service.listSummaries(ProjectContext.get())));
    }

    /**
     * GET /api/v1/feasibility/assessments/{assessmentId} - 评估卡详情（含 7 维分数）。
     */
    @GetMapping("/assessments/{assessmentId}")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<FeasibilityAssessment>> getAssessment(@PathVariable String assessmentId) {
        FeasibilityAssessment a = service.byId(assessmentId);
        if (a == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(BaseResponse.error("NOT_FOUND", "评估卡不存在"));
        }
        return ResponseEntity.ok(BaseResponse.ok(a));
    }

    /**
     * POST /api/v1/feasibility/assessments/{assessmentId}/score - 人工修正评分。
     */
    @PostMapping("/assessments/{assessmentId}/score")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer')")
    public ResponseEntity<BaseResponse<FeasibilityAssessment>> manualScore(
            @PathVariable String assessmentId, @RequestBody ManualScoreRequest request) {
        return ResponseEntity.ok(BaseResponse.ok(
                service.manualScore(assessmentId, request, authz.getCurrentUserId())));
    }

    /**
     * POST /api/v1/feasibility/assessments/{assessmentId}/confirm - 确认最终裁决（放行/拦截）。
     */
    @PostMapping("/assessments/{assessmentId}/confirm")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer')")
    public ResponseEntity<BaseResponse<FeasibilityAssessment>> confirm(
            @PathVariable String assessmentId, @RequestBody(required = false) ManualScoreRequest request) {
        return ResponseEntity.ok(BaseResponse.ok(
                service.confirm(assessmentId, request, authz.getCurrentUserId())));
    }

    // ==================== 失败案例日志 ====================

    /**
     * GET /api/v1/feasibility/failures - 失败案例列表。
     */
    @GetMapping("/failures")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<List<FailureCase>>> listFailureCases() {
        return ResponseEntity.ok(BaseResponse.ok(service.listFailureCases(ProjectContext.get())));
    }

    /**
     * POST /api/v1/feasibility/failures - 上报失败案例。
     */
    @PostMapping("/failures")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer', 'contributor')")
    public ResponseEntity<BaseResponse<FailureCase>> createFailureCase(@RequestBody FailureCaseRequest request) {
        return ResponseEntity.ok(BaseResponse.ok(
                service.createFailureCase(ProjectContext.get(), request, authz.getCurrentUserId())));
    }

    /**
     * PATCH /api/v1/feasibility/failures/{caseId}/status - 更新失败案例状态。
     */
    @PatchMapping("/failures/{caseId}/status")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer')")
    public ResponseEntity<BaseResponse<Void>> updateFailureCaseStatus(
            @PathVariable String caseId, @RequestBody java.util.Map<String, String> body) {
        service.updateFailureCaseStatus(caseId, body.get("status"));
        return ResponseEntity.ok(BaseResponse.ok(null));
    }

    // ==================== 能力边界清单 ====================

    /**
     * GET /api/v1/feasibility/boundaries - 能力边界清单（全局 + 项目级）。
     */
    @GetMapping("/boundaries")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<List<CapabilityBoundary>>> listBoundaries() {
        return ResponseEntity.ok(BaseResponse.ok(service.listBoundaries(ProjectContext.get())));
    }

    /**
     * POST /api/v1/feasibility/boundaries - 新增能力边界条目。
     */
    @PostMapping("/boundaries")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer')")
    public ResponseEntity<BaseResponse<CapabilityBoundary>> createBoundary(
            @RequestBody CapabilityBoundaryRequest request) {
        return ResponseEntity.ok(BaseResponse.ok(
                service.createBoundary(ProjectContext.get(), request, authz.getCurrentUserId())));
    }

    /**
     * PUT /api/v1/feasibility/boundaries/{boundaryId} - 更新能力边界条目（版本 +1）。
     */
    @PutMapping("/boundaries/{boundaryId}")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer')")
    public ResponseEntity<BaseResponse<Void>> updateBoundary(
            @PathVariable String boundaryId, @RequestBody CapabilityBoundaryRequest request) {
        service.updateBoundary(boundaryId, request);
        return ResponseEntity.ok(BaseResponse.ok(null));
    }

    /**
     * DELETE /api/v1/feasibility/boundaries/{boundaryId} - 停用能力边界条目（软删）。
     */
    @DeleteMapping("/boundaries/{boundaryId}")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer')")
    public ResponseEntity<BaseResponse<Void>> deleteBoundary(@PathVariable String boundaryId) {
        service.deleteBoundary(boundaryId);
        return ResponseEntity.ok(BaseResponse.ok(null));
    }
}