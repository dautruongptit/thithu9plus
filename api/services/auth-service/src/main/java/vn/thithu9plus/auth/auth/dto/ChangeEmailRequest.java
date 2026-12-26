package vn.thithu9plus.auth.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangeEmailRequest(
        @NotBlank(message = "Vui lòng nhập email mới") @Email(message = "Email không hợp lệ") @Size(max = 255) String email,
        @NotBlank(message = "Vui lòng nhập mật khẩu hiện tại") String currentPassword
) {
}
