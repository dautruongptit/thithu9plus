package vn.thithu9plus.auth.auth.dto;

import java.time.Instant;

public record UserResponse(
        Long id,
        String email,
        String name,
        String role,
        String username,
        /* null: the username may be changed now */
        Instant usernameChangeableAt
) {
}
