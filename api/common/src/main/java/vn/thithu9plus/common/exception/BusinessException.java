package vn.thithu9plus.common.exception;

/**
 * Base exception for recoverable, business-level errors.
 * Carries the HTTP status and a stable machine-readable code so the
 * global handler can produce a consistent error response.
 */
public class BusinessException extends RuntimeException {

    private final int status;
    private final String code;

    public BusinessException(int status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public int getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
