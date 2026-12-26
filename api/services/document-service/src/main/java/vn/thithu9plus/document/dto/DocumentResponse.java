package vn.thithu9plus.document.dto;

import java.time.Instant;
import java.util.List;

public record DocumentResponse(
        Long id,
        String title,
        String subject,
        String topic,
        String description,
        long fileSize,
        String contentType,
        long downloads,
        Instant createdAt,
        Integer grade,
        String type,
        long views,
        List<String> tags
) {
}
