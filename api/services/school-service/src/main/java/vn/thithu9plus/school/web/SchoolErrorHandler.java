package vn.thithu9plus.school.web;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import vn.thithu9plus.common.response.ErrorResponse;

import java.time.Instant;

/** Errors the shared handler would report as 500 with an internal message. */
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class SchoolErrorHandler {

    /** Two admins saving the same code at once: the unique key rejects the second one. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> conflict(HttpServletRequest req) {
        return error(409, "DUPLICATE_CODE", "Mã trường hoặc mã ngành đã tồn tại. Hãy tải lại trang rồi thử lại.", req);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> unreadable(HttpServletRequest req) {
        return error(400, "BAD_REQUEST", "Dữ liệu gửi lên không đúng định dạng (điểm phải là số)", req);
    }

    private static ResponseEntity<ErrorResponse> error(int status, String code, String message, HttpServletRequest req) {
        return ResponseEntity.status(status)
                .body(new ErrorResponse(Instant.now(), status, code, message, req.getRequestURI()));
    }
}
