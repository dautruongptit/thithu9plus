package vn.thithu9plus.document.dto;

import java.time.Instant;

public record DocumentResponse(
        Long id,
        String title,
        String subject,
        String topic,
        String description,
        long fileSize,
        String contentType,
        long downloads,
        Instant createdAt
) {
}
