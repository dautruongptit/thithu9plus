package vn.thithu9plus.common.web;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.response.ErrorResponse;

import java.time.Instant;

/**
 * Translates exceptions into the uniform {@link ErrorResponse}.
 * Picked up by each service via component scanning of the {@code vn.thithu9plus} base package.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorResponse> handleBusiness(BusinessException ex, HttpServletRequest req) {
        return ResponseEntity
                .status(ex.getStatus())
                .body(new ErrorResponse(Instant.now(), ex.getStatus(), ex.getCode(), ex.getMessage(), req.getRequestURI()));
    }

    @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
            org.springframework.web.bind.MethodArgumentNotValidException ex, HttpServletRequest req) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .distinct()
                .reduce((a, b) -> a + "; " + b)
                .orElse("Dữ liệu không hợp lệ");
        return ResponseEntity
                .status(400)
                .body(new ErrorResponse(Instant.now(), 400, "VALIDATION_ERROR", message, req.getRequestURI()));
    }

    /** Malformed JSON, or a path/query value of the wrong type. */
    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ErrorResponse> handleUnreadable(Exception ex, HttpServletRequest req) {
        return badRequest(400, req);
    }

    /**
     * Everything else. Spring's own 4xx errors (missing parameter, unknown path, wrong method) keep
     * their status. The rest is a fault of ours: logged in full, but the client never sees the
     * exception text, which can contain SQL or class names.
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex, HttpServletRequest req) {
        if (ex instanceof org.springframework.web.ErrorResponse web && web.getStatusCode().is4xxClientError()) {
            return badRequest(web.getStatusCode().value(), req);
        }
        log.error("Unexpected error on {} {}", req.getMethod(), req.getRequestURI(), ex);
        return ResponseEntity
                .status(500)
                .body(new ErrorResponse(Instant.now(), 500, "INTERNAL_ERROR",
                        "Hệ thống đang gặp lỗi, vui lòng thử lại sau", req.getRequestURI()));
    }

    private static ResponseEntity<ErrorResponse> badRequest(int status, HttpServletRequest req) {
        return ResponseEntity
                .status(status)
                .body(new ErrorResponse(Instant.now(), status, "BAD_REQUEST", "Yêu cầu không hợp lệ", req.getRequestURI()));
    }
}
