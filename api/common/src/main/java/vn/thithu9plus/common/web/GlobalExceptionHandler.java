package vn.thithu9plus.common.web;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.response.ErrorResponse;

import java.time.Instant;

/**
 * Translates exceptions into the uniform {@link ErrorResponse}.
 * Picked up by each service via component scanning of the {@code vn.thithu9plus} base package.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorResponse> handleBusiness(BusinessException ex, HttpServletRequest req) {
        return ResponseEntity
                .status(ex.getStatus())
                .body(new ErrorResponse(Instant.now(), ex.getStatus(), ex.getCode(), ex.getMessage(), req.getRequestURI()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex, HttpServletRequest req) {
        return ResponseEntity
                .status(500)
                .body(new ErrorResponse(Instant.now(), 500, "INTERNAL_ERROR", ex.getMessage(), req.getRequestURI()));
    }
}
