package vn.thithu9plus.auth.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank @Email String email,
        /* strength is checked by PasswordRules */
        @NotBlank @Size(max = 100) String password,
        @NotBlank @Size(max = 255) String name,
        /* set by the web form once the terms box is ticked; other clients may leave it out */
        Boolean acceptedTerms
) {
}
