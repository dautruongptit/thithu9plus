package vn.thithu9plus.auth.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangeUsernameRequest(
        @NotBlank(message = "Vui lòng nhập tên đăng nhập") @Size(max = 100) String username,
        @NotBlank(message = "Vui lòng nhập mật khẩu hiện tại") String currentPassword
) {
}
