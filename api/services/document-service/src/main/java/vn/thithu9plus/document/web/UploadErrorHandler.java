package vn.thithu9plus.document.web;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.ResponseEntity;
import org.springframework.util.unit.DataSize;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;
import vn.thithu9plus.common.response.ErrorResponse;

import java.time.Instant;

/** Upload errors raised before the controller runs; the shared handler would report them as 500. */
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class UploadErrorHandler {

    private final DataSize maxFileSize;

    public UploadErrorHandler(@Value("${spring.servlet.multipart.max-file-size}") DataSize maxFileSize) {
        this.maxFileSize = maxFileSize;
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> tooLarge(HttpServletRequest req) {
        return error(413, "FILE_TOO_LARGE", "Tệp quá lớn, tối đa " + maxFileSize.toMegabytes() + " MB", req);
    }

    @ExceptionHandler(MultipartException.class)
    public ResponseEntity<ErrorResponse> badMultipart(HttpServletRequest req) {
        return error(400, "BAD_UPLOAD", "Không đọc được tệp tải lên. Hãy thử lại.", req);
    }

    private static ResponseEntity<ErrorResponse> error(int status, String code, String message, HttpServletRequest req) {
        return ResponseEntity.status(status)
                .body(new ErrorResponse(Instant.now(), status, code, message, req.getRequestURI()));
    }
}
