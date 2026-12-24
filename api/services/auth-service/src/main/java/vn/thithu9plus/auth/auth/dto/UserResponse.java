package vn.thithu9plus.auth.auth.dto;

public record UserResponse(
        Long id,
        String email,
        String name,
        String role
) {
}
