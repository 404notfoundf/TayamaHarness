package com.tayama.prd.ingestion.service;

import org.springframework.http.HttpStatus;

import java.util.Map;

/**
 * 业务异常：携带错误码、HTTP 状态与附加数据（如审批任务 ID）。
 *
 * <p>审批门禁拦截使用 code=APPROVAL_REQUIRED + 409，body 的 data 携带
 * approvalId/gate，前端据此提示并引导到审批门禁页。</p>
 */
public class BusinessException extends RuntimeException {

    private final String code;
    private final HttpStatus status;
    private final Map<String, Object> details;

    public BusinessException(String code, String message) {
        this(code, message, HttpStatus.BAD_REQUEST, null);
    }

    public BusinessException(String code, String message, HttpStatus status, Map<String, Object> details) {
        super(message);
        this.code = code;
        this.status = status;
        this.details = details;
    }

    public String getCode() { return code; }
    public HttpStatus getStatus() { return status; }
    public Map<String, Object> getDetails() { return details; }
}