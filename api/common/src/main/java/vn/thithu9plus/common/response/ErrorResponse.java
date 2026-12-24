package vn.thithu9plus.common.response;

import java.time.Instant;

/**
 * Uniform error payload returned by every service.
 */
public record ErrorResponse(
        Instant timestamp,
        int status,
        String code,
        String message,
        String path
) {
}
