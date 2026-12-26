package vn.thithu9plus.auth.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.auth.auth.dto.LoginRequest;
import vn.thithu9plus.auth.auth.dto.RegisterRequest;
import vn.thithu9plus.auth.auth.dto.UserResponse;
import vn.thithu9plus.auth.token.RefreshToken;
import vn.thithu9plus.auth.token.RefreshTokenRepository;
import vn.thithu9plus.auth.token.TokenCodec;
import vn.thithu9plus.auth.user.PasswordRules;
import vn.thithu9plus.auth.user.Role;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;
import vn.thithu9plus.auth.user.UserStatus;
import vn.thithu9plus.auth.user.UsernameRules;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.security.JwtUtil;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Optional;

/**
 * Business logic for authentication: registration, login, token rotation and logout.
 * Issues a short-lived HS256 access token and an opaque rotating refresh token
 * (only its SHA-256 hash is persisted).
 */
@Service
public class AuthService {

    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(VIETNAM);
    private static final DateTimeFormatter MINUTE = DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy").withZone(VIETNAM);

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final long accessTtlMs;
    private final long refreshTtlMs;

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil,
                       @Value("${app.jwt.access-ttl-ms}") long accessTtlMs,
                       @Value("${app.jwt.refresh-ttl-ms}") long refreshTtlMs) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.accessTtlMs = accessTtlMs;
        this.refreshTtlMs = refreshTtlMs;
    }

    /** Result of a successful auth: raw tokens (to set as cookies) + user view. */
    public record AuthTokens(String accessToken, String refreshToken, UserResponse user) {
    }

    @Transactional
    public UserResponse register(RegisterRequest req) {
        PasswordRules.check(req.password(), Role.USER);
        if (userRepository.existsByEmail(req.email())) {
            throw new BusinessException(409, "EMAIL_EXISTS", "Email đã được đăng ký");
        }
        User user = new User();
        user.setEmail(req.email());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setName(req.name());
        user.setUsername(UsernameRules.generate(name -> userRepository.findByUsername(name).isPresent()));
        user.setRole(Role.USER);
        if (Boolean.TRUE.equals(req.acceptedTerms())) {
            user.setTermsAcceptedAt(Instant.now());
        }
        User saved = userRepository.save(user);
        return toResponse(saved);
    }

    @Transactional
    public AuthTokens login(LoginRequest req) {
        String identifier = req.email().strip();
        Optional<User> found = identifier.contains("@")
                ? userRepository.findByEmail(identifier)
                : userRepository.findByUsername(UsernameRules.normalize(identifier));
        // One answer for an unknown account and a wrong password.
        User user = found.filter(u -> passwordEncoder.matches(req.password(), u.getPasswordHash()))
                .orElseThrow(() -> new BusinessException(401, "INVALID_CREDENTIALS",
                        "Email/tên đăng nhập hoặc mật khẩu không đúng"));
        // Only someone who knows the password is told that the account is blocked, and why.
        refuseBlocked(user);
        return issueTokens(user);
    }

    /**
     * Replaces the sign-in name, for the owner who knows the password. The name the service made can be
     * replaced at any time; a chosen one only three months after it was chosen. Sessions stay signed in.
     */
    @Transactional
    public UserResponse changeUsername(long userId, String currentPassword, String username) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(401, "UNAUTHENTICATED", "Người dùng không tồn tại"));
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BusinessException(400, "WRONG_PASSWORD", "Mật khẩu hiện tại không đúng");
        }
        // Keeping the same name changes nothing and does not count.
        if (UsernameRules.normalize(username).equals(user.getUsername())) {
            return toResponse(user);
        }
        String next = UsernameRules.check(username);
        Instant now = Instant.now();
        Instant wait = user.usernameChangeableAt(now);
        if (wait != null) {
            throw new BusinessException(400, "USERNAME_CHANGE_TOO_SOON",
                    "Bạn chỉ đổi được tên đăng nhập 3 tháng một lần. Đổi lại được từ ngày " + DAY.format(wait) + ".");
        }
        if (userRepository.findByUsername(next).isPresent()) {
            throw new BusinessException(409, "USERNAME_EXISTS", "Tên đăng nhập đã có người dùng");
        }
        user.chooseUsername(next, now);
        userRepository.save(user);
        return toResponse(user);
    }

    /** The account as it is now, not as it was when the access token was issued. */
    @Transactional(readOnly = true)
    public UserResponse me(long userId) {
        return userRepository.findById(userId).map(AuthService::toResponse)
                .orElseThrow(() -> new BusinessException(401, "UNAUTHENTICATED", "Người dùng không tồn tại"));
    }

    private static void refuseBlocked(User user) {
        UserStatus status = user.effectiveStatus(Instant.now());
        if (status == UserStatus.ACTIVE) {
            return;
        }
        String reason = user.getStatusReason() == null ? "" : " Lý do: " + user.getStatusReason();
        if (status == UserStatus.SUSPENDED) {
            throw new BusinessException(403, "ACCOUNT_SUSPENDED",
                    "Tài khoản bị tạm ngưng đến " + MINUTE.format(user.getSuspendedUntil()) + " (giờ Việt Nam)." + reason);
        }
        throw new BusinessException(403, "ACCOUNT_LOCKED",
                "Tài khoản đã bị khóa, hãy liên hệ quản trị viên để được mở lại." + reason);
    }

    @Transactional
    public AuthTokens refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new BusinessException(401, "NO_REFRESH_TOKEN", "Thiếu refresh token");
        }
        RefreshToken stored = refreshTokenRepository.findByTokenHash(TokenCodec.sha256(rawRefreshToken))
                .orElseThrow(() -> new BusinessException(401, "INVALID_REFRESH_TOKEN", "Refresh token không hợp lệ"));
        if (stored.isRevoked() || stored.getExpiresAt().isBefore(Instant.now())) {
            throw new BusinessException(401, "INVALID_REFRESH_TOKEN", "Refresh token hết hạn hoặc đã thu hồi");
        }
        // Rotation: revoke the used token, issue a fresh pair.
        stored.setRevoked(true);
        refreshTokenRepository.save(stored);

        User user = userRepository.findById(stored.getUserId())
                .orElseThrow(() -> new BusinessException(401, "INVALID_REFRESH_TOKEN", "Người dùng không tồn tại"));
        if (user.effectiveStatus(Instant.now()) != UserStatus.ACTIVE) {
            throw AccessTokens.blocked();
        }
        return issueTokens(user);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(TokenCodec.sha256(rawRefreshToken)).ifPresent(rt -> {
            rt.setRevoked(true);
            refreshTokenRepository.save(rt);
        });
    }

    /** The name is part of the access token, so a new pair replaces the current one. */
    @Transactional
    public AuthTokens rename(long userId, String name, String rawRefreshToken) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(401, "UNAUTHENTICATED", "Người dùng không tồn tại"));
        user.setName(name.strip());
        userRepository.save(user);
        logout(rawRefreshToken);
        return issueTokens(user);
    }

    private AuthTokens issueTokens(User user) {
        Map<String, Object> claims = Map.of(
                "id", user.getId(),
                "email", user.getEmail(),
                "role", user.getRole().name(),
                "name", user.getName()
        );
        String accessToken = jwtUtil.issue(claims, accessTtlMs);

        String rawRefresh = TokenCodec.randomToken();
        RefreshToken rt = new RefreshToken();
        rt.setUserId(user.getId());
        rt.setTokenHash(TokenCodec.sha256(rawRefresh));
        rt.setExpiresAt(Instant.now().plusMillis(refreshTtlMs));
        rt.setRevoked(false);
        refreshTokenRepository.save(rt);

        return new AuthTokens(accessToken, rawRefresh, toResponse(user));
    }

    private static UserResponse toResponse(User u) {
        return new UserResponse(u.getId(), u.getEmail(), u.getName(), u.getRole().name(), u.getUsername(),
                u.usernameChangeableAt(Instant.now()));
    }
}
