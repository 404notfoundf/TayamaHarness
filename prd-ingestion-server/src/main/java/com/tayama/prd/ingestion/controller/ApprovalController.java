package com.tayama.prd.ingestion.controller;

import com.tayama.prd.ingestion.auth.AuthorizationService;
import com.tayama.prd.ingestion.model.approval.ApprovalActionRequest;
import com.tayama.prd.ingestion.model.approval.ApprovalGate;
import com.tayama.prd.ingestion.model.approval.ApprovalGateRequest;
import com.tayama.prd.ingestion.model.approval.ApprovalTask;
import com.tayama.prd.ingestion.model.response.BaseResponse;
import com.tayama.prd.ingestion.repository.ApprovalRepository;
import com.tayama.prd.ingestion.service.ApprovalService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 审批门禁 REST 控制器。
 *
 * <p>端点对照 prd-platform-api.md「审批门禁」章节：门禁配置、审批任务、审批动作。</p>
 */
@RestController
@RequestMapping("/approval")
public class ApprovalController {

    private final ApprovalService service;
    private final AuthorizationService authz;

    public ApprovalController(ApprovalService service, AuthorizationService authz) {
        this.service = service;
        this.authz = authz;
    }

    // ==================== 介入点配置 ====================

    /**
     * GET /api/v1/approval/gates - 门禁配置列表（全局模板 + 项目级）。
     */
    @GetMapping("/gates")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<List<ApprovalGate>>> listGates() {
        return ResponseEntity.ok(BaseResponse.ok(service.listGates()));
    }

    /**
     * POST /api/v1/approval/gates - 新增门禁介入点。
     */
    @PostMapping("/gates")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer')")
    public ResponseEntity<BaseResponse<ApprovalGate>> createGate(@RequestBody ApprovalGateRequest request) {
        return ResponseEntity.ok(BaseResponse.ok(service.createGate(request)));
    }

    /**
     * PUT /api/v1/approval/gates/{gateId} - 更新门禁配置。
     */
    @PutMapping("/gates/{gateId}")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer')")
    public ResponseEntity<BaseResponse<Void>> updateGate(
            @PathVariable String gateId, @RequestBody ApprovalGateRequest request) {
        service.updateGate(gateId, request);
        return ResponseEntity.ok(BaseResponse.ok(null));
    }

    /**
     * DELETE /api/v1/approval/gates/{gateId} - 停用门禁。
     */
    @DeleteMapping("/gates/{gateId}")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer')")
    public ResponseEntity<BaseResponse<Void>> deleteGate(@PathVariable String gateId) {
        service.deleteGate(gateId);
        return ResponseEntity.ok(BaseResponse.ok(null));
    }

    // ==================== 审批任务 ====================

    /**
     * GET /api/v1/approval/tasks?status=pending - 审批任务列表（可按状态过滤）。
     */
    @GetMapping("/tasks")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<List<ApprovalTask>>> listTasks(
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(BaseResponse.ok(service.listTasks(status)));
    }

    /**
     * GET /api/v1/approval/tasks/{approvalId} - 审批任务详情。
     */
    @GetMapping("/tasks/{approvalId}")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<ApprovalTask>> getTask(@PathVariable String approvalId) {
        ApprovalTask t = service.byId(approvalId);
        if (t == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(BaseResponse.error("NOT_FOUND", "审批任务不存在"));
        }
        return ResponseEntity.ok(BaseResponse.ok(t));
    }

    /**
     * POST /api/v1/approval/request - 手动发起/重新发起审批。
     * body: {gateId, targetType, targetId}
     */
    @PostMapping("/request")
    @PreAuthorize("isAuthenticated() && @authz.hasProjectRole('owner', 'maintainer', 'contributor')")
    public ResponseEntity<BaseResponse<ApprovalTask>> request(
            @RequestBody Map<String, String> body) {
        String gateId = body.get("gateId");
        String targetType = body.getOrDefault("targetType", "change");
        String targetId = body.get("targetId");
        if (gateId == null || targetId == null || targetId.isBlank()) {
            throw new IllegalArgumentException("gateId / targetId 不能为空");
        }
        return ResponseEntity.ok(BaseResponse.ok(
                service.requestApproval(gateId, targetType, targetId)));
    }

    /**
     * POST /api/v1/approval/tasks/{approvalId}/approve - 审批通过。
     */
    @PostMapping("/tasks/{approvalId}/approve")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<ApprovalTask>> approve(
            @PathVariable String approvalId, @RequestBody(required = false) ApprovalActionRequest request) {
        String comment = request == null ? null : request.getComment();
        return ResponseEntity.ok(BaseResponse.ok(
                service.approve(approvalId, comment, authz.getCurrentUserId())));
    }

    /**
     * POST /api/v1/approval/tasks/{approvalId}/reject - 审批驳回。
     */
    @PostMapping("/tasks/{approvalId}/reject")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<ApprovalTask>> reject(
            @PathVariable String approvalId, @RequestBody(required = false) ApprovalActionRequest request) {
        String comment = request == null ? null : request.getComment();
        return ResponseEntity.ok(BaseResponse.ok(
                service.reject(approvalId, comment, authz.getCurrentUserId())));
    }

    /**
     * GET /api/v1/approval/records - 审批操作记录（近 100 条）。
     */
    @GetMapping("/records")
    @PreAuthorize("isAuthenticated() && @authz.isProjectMember()")
    public ResponseEntity<BaseResponse<List<ApprovalRepository.ApprovalRecordRow>>> records() {
        return ResponseEntity.ok(BaseResponse.ok(service.listRecords()));
    }
}