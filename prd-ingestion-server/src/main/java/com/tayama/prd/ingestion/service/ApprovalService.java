package com.tayama.prd.ingestion.service;

import com.tayama.prd.ingestion.auth.AuthRepository;
import com.tayama.prd.ingestion.auth.AuthorizationService;
import com.tayama.prd.ingestion.config.ProjectContext;
import com.tayama.prd.ingestion.model.approval.ApprovalCheckResult;
import com.tayama.prd.ingestion.model.approval.ApprovalGate;
import com.tayama.prd.ingestion.model.approval.ApprovalGateRequest;
import com.tayama.prd.ingestion.model.approval.ApprovalTask;
import com.tayama.prd.ingestion.repository.ApprovalRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * 审批门禁业务：介入点配置 CRUD、流水线推进门禁检查、审批动作（通过/驳回/重提）。
 *
 * <p>对应 OK 平台「多角色协同 / 审批门禁」：DBA 审批、发版审批、资金链路审批等
 * Human-in-the-loop 插入点。规则：推进到绑定门禁的阶段时，必须有「已通过」的
 * 审批任务，否则自动创建待审批任务并阻塞推进。</p>
 */
@Service
public class ApprovalService {

    private static final String[] STAGES = {"drafting", "reviewing", "approved", "coding", "testing", "verifying", "completed"};
    private static final String[] ROLES = {"owner", "maintainer", "admin"};

    private final ApprovalRepository approvalRepository;
    private final AuthorizationService authz;
    private final AuthRepository authRepository;

    public ApprovalService(ApprovalRepository approvalRepository,
                           AuthorizationService authz,
                           AuthRepository authRepository) {
        this.approvalRepository = approvalRepository;
        this.authz = authz;
        this.authRepository = authRepository;
    }

    // ==================== 门禁配置 ====================

    public List<ApprovalGate> listGates() {
        return approvalRepository.listGates(ProjectContext.get());
    }

    public ApprovalGate createGate(ApprovalGateRequest req) {
        validateGateRequest(req);
        ApprovalGate gate = new ApprovalGate();
        gate.setGateId("gate-" + UUID.randomUUID().toString().substring(0, 8));
        gate.setProjectId(ProjectContext.get());
        gate.setName(req.getName());
        gate.setDescription(req.getDescription());
        gate.setTargetType(req.getTargetType() == null ? "change" : req.getTargetType());
        gate.setTriggerStage(req.getTriggerStage());
        gate.setRequiredRole(req.getRequiredRole() == null ? "owner" : req.getRequiredRole());
        gate.setEnabled(req.getEnabled() == null || req.getEnabled());
        gate.setSortOrder(req.getSortOrder() == null ? 99 : req.getSortOrder());
        approvalRepository.insertGate(gate);
        return gate;
    }

    public void updateGate(String gateId, ApprovalGateRequest req) {
        ApprovalGate exist = approvalRepository.findGateById(gateId);
        if (exist == null) {
            throw new IllegalArgumentException("门禁配置不存在: " + gateId);
        }
        if (req.getName() != null) exist.setName(req.getName());
        if (req.getDescription() != null) exist.setDescription(req.getDescription());
        if (req.getTargetType() != null) exist.setTargetType(req.getTargetType());
        if (req.getTriggerStage() != null) exist.setTriggerStage(req.getTriggerStage());
        if (req.getRequiredRole() != null) exist.setRequiredRole(req.getRequiredRole());
        if (req.getEnabled() != null) exist.setEnabled(req.getEnabled());
        if (req.getSortOrder() != null) exist.setSortOrder(req.getSortOrder());
        validateGateRequest(reqOf(exist));
        approvalRepository.updateGate(gateId, exist);
    }

    public void deleteGate(String gateId) {
        approvalRepository.disableGate(gateId);
    }

    private void validateGateRequest(ApprovalGateRequest req) {
        if (req.getName() == null || req.getName().isBlank()) {
            throw new IllegalArgumentException("门禁名称不能为空");
        }
        if (req.getTriggerStage() == null || !contains(STAGES, req.getTriggerStage())) {
            throw new IllegalArgumentException("trigger_stage 必须是流水线阶段: " + String.join("/", STAGES));
        }
        if (req.getRequiredRole() != null && !contains(ROLES, req.getRequiredRole())) {
            throw new IllegalArgumentException("required_role 只允许 owner/maintainer/admin");
        }
    }

    private ApprovalGateRequest reqOf(ApprovalGate g) {
        ApprovalGateRequest r = new ApprovalGateRequest();
        r.setName(g.getName());
        r.setDescription(g.getDescription());
        r.setTargetType(g.getTargetType());
        r.setTriggerStage(g.getTriggerStage());
        r.setRequiredRole(g.getRequiredRole());
        r.setEnabled(g.isEnabled());
        r.setSortOrder(g.getSortOrder());
        return r;
    }

    // ==================== 门禁检查（流水线推进时调用） ====================

    /**
     * 检查把 {targetId} 推进到 {stage} 是否被审批门禁拦截。
     * 无绑定门禁或有已通过审批 → 放行；否则创建/复用待审批任务并返回阻塞。
     */
    public ApprovalCheckResult checkGate(String targetType, String targetId, String stage) {
        String projectId = ProjectContext.get();
        ApprovalGate gate = approvalRepository.findGateForStage(projectId, targetType, stage);
        if (gate == null) {
            return ApprovalCheckResult.allowed();
        }
        ApprovalTask task = approvalRepository.findLatestTask(targetType, targetId, gate.getGateId());
        if (task == null) {
            String approvalId = createTask(gate, targetType, targetId);
            return ApprovalCheckResult.blocked(gate, approvalId, gate.getName() + "需要审批（已创建审批任务），审批通过后才能推进");
        }
        if ("approved".equals(task.getStatus())) {
            return ApprovalCheckResult.allowed();
        }
        if ("pending".equals(task.getStatus())) {
            return ApprovalCheckResult.blocked(gate, task.getApprovalId(), gate.getName() + "审批中，等待审批后放行");
        }
        // rejected / cancelled：需要重新发起
        String approvalId = createTask(gate, targetType, targetId);
        return ApprovalCheckResult.blocked(gate, approvalId,
                "上一次" + gate.getName() + "未通过，已重新发起审批（" + task.getStatus() + " → pending）");
    }

    private String createTask(ApprovalGate gate, String targetType, String targetId) {
        String approvalId = "ap-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 8);
        ApprovalTask task = new ApprovalTask();
        task.setApprovalId(approvalId);
        task.setProjectId(ProjectContext.get());
        task.setGateId(gate.getGateId());
        task.setTargetType(targetType);
        task.setTargetId(targetId);
        task.setTitle(gate.getName() + " — " + targetId);
        task.setDescription(gate.getDescription());
        task.setRequiredRole(gate.getRequiredRole());
        task.setRequestedBy(authz.getCurrentUserId());
        approvalRepository.insertTask(task);
        return approvalId;
    }

    /**
     * 手动发起/重新发起审批（被驳回后由用户主动触发）。
     */
    public ApprovalTask requestApproval(String gateId, String targetType, String targetId) {
        ApprovalGate gate = approvalRepository.findGateById(gateId);
        if (gate == null) {
            throw new IllegalArgumentException("门禁配置不存在: " + gateId);
        }
        ApprovalTask last = approvalRepository.findLatestTask(targetType, targetId, gateId);
        if (last != null && "pending".equals(last.getStatus())) {
            throw new IllegalArgumentException("已存在待审批任务: " + last.getApprovalId());
        }
        String approvalId = createTask(gate, targetType, targetId);
        return approvalRepository.findTaskById(approvalId);
    }

    // ==================== 审批动作 ====================

    public ApprovalTask approve(String approvalId, String comment, String username) {
        return resolve(approvalId, "approve", "approved", comment, username);
    }

    public ApprovalTask reject(String approvalId, String comment, String username) {
        return resolve(approvalId, "reject", "rejected", comment, username);
    }

    private ApprovalTask resolve(String approvalId, String action, String newStatus, String comment, String username) {
        ApprovalTask task = approvalRepository.findTaskById(approvalId);
        if (task == null) {
            throw new IllegalArgumentException("审批任务不存在: " + approvalId);
        }
        if (!"pending".equals(task.getStatus())) {
            throw new IllegalArgumentException("审批任务已处理（当前状态: " + task.getStatus() + "）");
        }
        ApprovalGate gate = approvalRepository.findGateById(task.getGateId());
        if (gate != null) {
            checkActorRole(gate.getRequiredRole(), task);
        }
        approvalRepository.updateTaskStatus(approvalId, newStatus, comment);
        approvalRepository.insertRecord(approvalId, username, action, comment);
        return approvalRepository.findTaskById(approvalId);
    }

    /**
     * 校验当前用户满足审批所需角色：admin 全通过；owner/maintainer 按项目角色。
     */
    private void checkActorRole(String requiredRole, ApprovalTask task) {
        String userId = authz.getCurrentUserId();
        if (userId == null || authRepository.isAdmin(userId)) {
            return;
        }
        boolean ok;
        if ("admin".equals(requiredRole)) {
            ok = false;
        } else if ("maintainer".equals(requiredRole)) {
            ok = authz.hasProjectRole("owner", "maintainer");
        } else {
            ok = authz.hasProjectRole("owner");
        }
        if (!ok) {
            throw new BusinessException(
                    "APPROVAL_FORBIDDEN",
                    "需要 " + requiredRole + " 及以上角色才能审批（任务: " + task.getApprovalId() + "）",
                    HttpStatus.FORBIDDEN,
                    Map.of("approvalId", task.getApprovalId(), "requiredRole", requiredRole));
        }
    }

    // ==================== 查询 ====================

    public List<ApprovalTask> listTasks(String status) {
        return approvalRepository.listTasks(ProjectContext.get(), status);
    }

    public List<ApprovalRepository.ApprovalRecordRow> listRecords() {
        return approvalRepository.listRecords(ProjectContext.get(), 100);
    }

    public ApprovalTask byId(String approvalId) {
        return approvalRepository.findTaskById(approvalId);
    }

    /** 门禁阻塞响应体（前端提示 + 跳转审批中心） */
    public static Map<String, Object> blockedDetails(ApprovalCheckResult result) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("approvalId", result.getApprovalId());
        details.put("gateName", result.getGate() == null ? "" : result.getGate().getName());
        details.put("requiredRole", result.getGate() == null ? "" : result.getGate().getRequiredRole());
        return details;
    }

    private static boolean contains(String[] arr, String v) {
        if (v == null) return false;
        for (String s : arr) {
            if (s.equals(v)) return true;
        }
        return false;
    }
}