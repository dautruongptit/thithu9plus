package vn.thithu9plus.auth.admin;

import jakarta.validation.constraints.NotNull;
import vn.thithu9plus.auth.user.UserStatus;

import java.time.Instant;

public record UserStatusRequest(
        @NotNull(message = "Vui lòng chọn trạng thái") UserStatus status,
        Instant until,
        String reason
) {
}
