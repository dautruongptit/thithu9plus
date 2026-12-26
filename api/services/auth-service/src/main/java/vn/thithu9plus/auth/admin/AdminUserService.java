package vn.thithu9plus.auth.admin;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.auth.token.RefreshTokenRepository;
import vn.thithu9plus.auth.user.Role;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;
import vn.thithu9plus.auth.user.UserStatus;
import vn.thithu9plus.common.exception.BusinessException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Finding accounts and suspending or locking them. */
@Service
public class AdminUserService {

    private static final int MAX_REASON = 300;
    /** MySQL's TIMESTAMP ends in 2038; anything longer than that is a lock. */
    private static final Instant LATEST_END = Instant.parse("2038-01-01T00:00:00Z");

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;

    public AdminUserService(UserRepository users, RefreshTokenRepository refreshTokens) {
        this.users = users;
        this.refreshTokens = refreshTokens;
    }

    public record Page(List<AdminUser> items, long total, int page, int size) {
    }

    /** Newest accounts first. {@code q} matches part of the email, username or name. */
    @Transactional(readOnly = true)
    public Page list(String q, UserStatus status, int page, int size) {
        Instant now = Instant.now();
        int number = Math.max(page, 0);
        int count = Math.min(Math.max(size, 1), 100);
        var found = users.findAll(matching(q, status, now), PageRequest.of(number, count, Sort.by(Sort.Direction.DESC, "id")));
        return new Page(found.stream().map(u -> AdminUser.of(u, now)).toList(), found.getTotalElements(), number, count);
    }

    private static Specification<User> matching(String q, UserStatus status, Instant now) {
        return (user, query, cb) -> {
            List<Predicate> all = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String like = "%" + q.strip().toLowerCase(Locale.ROOT)
                        .replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
                all.add(cb.or(
                        cb.like(cb.lower(user.get("email")), like, '!'),
                        cb.like(cb.lower(user.get("username")), like, '!'),
                        cb.like(cb.lower(user.get("name")), like, '!')));
            }
            if (status != null) {
                // the status in force now: a suspension that has run out is active again
                Predicate running = cb.and(cb.equal(user.get("status"), UserStatus.SUSPENDED),
                        cb.greaterThan(user.get("suspendedUntil"), now));
                all.add(switch (status) {
                    case SUSPENDED -> running;
                    case LOCKED -> cb.equal(user.get("status"), UserStatus.LOCKED);
                    case ACTIVE -> cb.or(cb.equal(user.get("status"), UserStatus.ACTIVE),
                            cb.and(cb.equal(user.get("status"), UserStatus.SUSPENDED),
                                    cb.lessThanOrEqualTo(user.get("suspendedUntil"), now)));
                });
            }
            return cb.and(all.toArray(Predicate[]::new));
        };
    }

    /** Suspending or locking also signs the account out everywhere. Administrators cannot be changed here. */
    @Transactional
    public AdminUser setStatus(long adminId, long userId, UserStatusRequest req) {
        User user = users.findById(userId)
                .orElseThrow(() -> new BusinessException(404, "USER_NOT_FOUND", "Không tìm thấy tài khoản"));
        if (user.getRole() == Role.ADMIN) {
            throw new BusinessException(400, "CANNOT_CHANGE_ADMIN", "Không thể khóa hay tạm ngưng tài khoản quản trị");
        }
        Instant now = Instant.now();
        String reason = null;
        Instant until = null;
        if (req.status() != UserStatus.ACTIVE) {
            reason = req.reason() == null ? "" : req.reason().strip();
            if (reason.isEmpty()) {
                throw new BusinessException(400, "REASON_REQUIRED", "Vui lòng nhập lý do");
            }
            if (reason.length() > MAX_REASON) {
                throw new BusinessException(400, "REASON_TOO_LONG", "Lý do tối đa " + MAX_REASON + " ký tự");
            }
        }
        if (req.status() == UserStatus.SUSPENDED) {
            until = req.until();
            if (until == null || !until.isAfter(now)) {
                throw new BusinessException(400, "INVALID_UNTIL", "Vui lòng chọn thời điểm hết tạm ngưng ở tương lai");
            }
            if (!until.isBefore(LATEST_END)) {
                throw new BusinessException(400, "INVALID_UNTIL", "Thời hạn quá xa, hãy dùng khóa tài khoản");
            }
        }
        user.changeStatus(req.status(), until, reason, adminId, now);
        users.save(user);
        if (req.status() != UserStatus.ACTIVE) {
            refreshTokens.revokeAll(userId);
        }
        return AdminUser.of(user, now);
    }
}
