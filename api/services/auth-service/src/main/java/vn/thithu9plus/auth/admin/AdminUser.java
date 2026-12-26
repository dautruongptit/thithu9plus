package vn.thithu9plus.auth.admin;

import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserStatus;

import java.time.Instant;

/** An account as the administration screen sees it. Status and its details are the ones in force now. */
public record AdminUser(
        Long id,
        String email,
        String username,
        String name,
        String role,
        UserStatus status,
        Instant suspendedUntil,
        String statusReason,
        Instant statusChangedAt,
        Instant createdAt
) {
    static AdminUser of(User u, Instant now) {
        UserStatus status = u.effectiveStatus(now);
        return new AdminUser(u.getId(), u.getEmail(), u.getUsername(), u.getName(), u.getRole().name(), status,
                status == UserStatus.SUSPENDED ? u.getSuspendedUntil() : null,
                status == UserStatus.ACTIVE ? null : u.getStatusReason(),
                u.getStatusChangedAt(), u.getCreatedAt());
    }
}
