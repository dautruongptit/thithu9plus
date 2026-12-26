package vn.thithu9plus.auth.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** {@code email} holds an email address or a username; the field keeps its name for existing clients. */
public record LoginRequest(
        @NotBlank @Size(max = 255) String email,
        @NotBlank String password
) {
}
