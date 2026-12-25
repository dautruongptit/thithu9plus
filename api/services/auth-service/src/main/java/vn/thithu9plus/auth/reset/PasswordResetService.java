package vn.thithu9plus.auth.reset;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.auth.token.RefreshTokenRepository;
import vn.thithu9plus.auth.token.TokenCodec;
import vn.thithu9plus.auth.user.PasswordRules;
import vn.thithu9plus.auth.user.Role;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;
import vn.thithu9plus.common.exception.BusinessException;

import java.time.Duration;
import java.time.Instant;

/** Forgotten passwords: a one-time link by email, or one handed over by an administrator. */
@Service
public class PasswordResetService {

    /** A second request within this time does not send another email. */
    private static final Duration RESEND_AFTER = Duration.ofSeconds(60);

    private final UserRepository users;
    private final PasswordResetTokenRepository resets;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final ResetMailer mailer;
    private final long ttlMinutes;

    public PasswordResetService(UserRepository users, PasswordResetTokenRepository resets,
                                RefreshTokenRepository refreshTokens, PasswordEncoder passwordEncoder,
                                ResetMailer mailer,
                                @Value("${app.reset.ttl-minutes:30}") long ttlMinutes) {
        this.users = users;
        this.resets = resets;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.mailer = mailer;
        this.ttlMinutes = ttlMinutes;
    }

    /** Emails a link when the account exists. The caller always answers the same way. */
    @Transactional
    public void requestByEmail(String email) {
        if (!mailer.isConfigured()) {
            throw new BusinessException(503, "MAIL_NOT_CONFIGURED",
                    "Hệ thống chưa bật gửi email. Hãy liên hệ quản trị viên để nhận liên kết đặt lại mật khẩu.");
        }
        users.findByEmail(email).ifPresent(user -> {
            boolean justSent = resets.findFirstByUserIdOrderByIdDesc(user.getId())
                    .filter(t -> t.getCreatedAt().isAfter(Instant.now().minus(RESEND_AFTER)))
                    .isPresent();
            if (!justSent) {
                mailer.send(user.getEmail(), user.getName(), issueLink(user), ttlMinutes);
            }
        });
    }

    /** A link for an administrator to pass on to a student. Administrator accounts are excluded. */
    @Transactional
    public String createLink(String email) {
        User user = users.findByEmail(email)
                .orElseThrow(() -> new BusinessException(404, "USER_NOT_FOUND", "Không có tài khoản nào dùng email này"));
        if (user.getRole() == Role.ADMIN) {
            throw new BusinessException(403, "FORBIDDEN",
                    "Tài khoản quản trị chỉ đặt lại được mật khẩu bằng lệnh trên máy chủ");
        }
        return issueLink(user);
    }

    @Transactional
    public void reset(String rawToken, String newPassword) {
        PasswordRules.check(newPassword);
        String hash = TokenCodec.sha256(rawToken);
        PasswordResetToken token = resets.findByTokenHash(hash)
                .filter(t -> !t.isUsed() && t.getExpiresAt().isAfter(Instant.now()))
                .orElseThrow(PasswordResetService::invalidLink);
        if (resets.consume(hash) == 0) {
            throw invalidLink();
        }
        User user = users.findById(token.getUserId()).orElseThrow(PasswordResetService::invalidLink);
        changePassword(user, newPassword);
    }

    /** Changed by the signed-in owner, who has to know the current password. */
    @Transactional
    public void changeOwn(long userId, String currentPassword, String newPassword) {
        User user = users.findById(userId)
                .orElseThrow(() -> new BusinessException(401, "UNAUTHENTICATED", "Người dùng không tồn tại"));
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BusinessException(400, "WRONG_PASSWORD", "Mật khẩu hiện tại không đúng");
        }
        PasswordRules.check(newPassword);
        if (user.getRole() == Role.ADMIN && newPassword.length() < PasswordRules.ADMIN_MIN_LENGTH) {
            throw new BusinessException(400, "PASSWORD_TOO_SHORT",
                    "Mật khẩu của tài khoản quản trị cần ít nhất " + PasswordRules.ADMIN_MIN_LENGTH + " ký tự");
        }
        changePassword(user, newPassword);
    }

    /** Sets the password, signs the account out everywhere and cancels any open reset link. */
    void changePassword(User user, String newPassword) {
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        users.save(user);
        resets.cancelAll(user.getId());
        refreshTokens.revokeAll(user.getId());
    }

    private String issueLink(User user) {
        resets.cancelAll(user.getId());
        String raw = TokenCodec.randomToken();
        resets.save(new PasswordResetToken(user.getId(), TokenCodec.sha256(raw),
                Instant.now().plus(Duration.ofMinutes(ttlMinutes))));
        // After '#', so the token never reaches a server log or a Referer header.
        return "/#/dat-lai-mat-khau?token=" + raw;
    }

    private static BusinessException invalidLink() {
        return new BusinessException(400, "INVALID_RESET_TOKEN",
                "Liên kết không đúng, đã dùng hoặc đã hết hạn. Hãy yêu cầu liên kết mới.");
    }

    /** Used by the server command: creates the administrator, or resets an existing account into one. */
    @Transactional
    public boolean createOrResetAdmin(String email, String name, String password) {
        User user = users.findByEmail(email).orElse(null);
        boolean created = user == null;
        if (created) {
            user = new User();
            user.setEmail(email);
            user.setName(name);
            user.setRole(Role.ADMIN);
            user.setPasswordHash(passwordEncoder.encode(password));
            users.save(user);
        } else {
            // The old password goes too: whoever registered this address must not become an administrator.
            user.setRole(Role.ADMIN);
            changePassword(user, password);
        }
        return created;
    }
}
