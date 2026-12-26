package vn.thithu9plus.auth.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.time.ZoneId;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    /** In lower case. Every account made by this version has one. */
    @Column(unique = true, length = 30)
    private String username;

    /** Null while the name is still the one the service made. */
    @Column(name = "username_changed_at")
    private Instant usernameChangedAt;

    @Column(name = "previous_password_hash")
    private String previousPasswordHash;

    /** When the terms of use were agreed to; null for accounts made without that step. */
    @Column(name = "terms_accepted_at")
    private Instant termsAcceptedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private UserStatus status = UserStatus.ACTIVE;

    @Column(name = "suspended_until")
    private Instant suspendedUntil;

    @Column(name = "status_reason", length = 300)
    private String statusReason;

    @Column(name = "status_changed_at")
    private Instant statusChangedAt;

    @Column(name = "status_changed_by")
    private Long statusChangedBy;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.USER;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    /** Names are changed once in three months; the day is counted in Vietnam. */
    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");

    /** When the name may be changed again, or null when it may be changed now. */
    public Instant usernameChangeableAt(Instant now) {
        if (usernameChangedAt == null) {
            return null;
        }
        Instant next = usernameChangedAt.atZone(VIETNAM).toLocalDate().plusMonths(3).atStartOfDay(VIETNAM).toInstant();
        return next.isAfter(now) ? next : null;
    }

    public void chooseUsername(String username, Instant now) {
        this.username = username;
        this.usernameChangedAt = now;
    }

    public Instant getUsernameChangedAt() {
        return usernameChangedAt;
    }

    public void setUsernameChangedAt(Instant usernameChangedAt) {
        this.usernameChangedAt = usernameChangedAt;
    }

    public Instant getTermsAcceptedAt() {
        return termsAcceptedAt;
    }

    public void setTermsAcceptedAt(Instant termsAcceptedAt) {
        this.termsAcceptedAt = termsAcceptedAt;
    }

    public String getPreviousPasswordHash() {
        return previousPasswordHash;
    }

    /** Keeps the replaced hash, so that password cannot be chosen again next time. */
    public void replacePassword(String newHash) {
        this.previousPasswordHash = passwordHash;
        this.passwordHash = newHash;
    }

    /** A suspension that has run out counts as active. */
    public UserStatus effectiveStatus(Instant now) {
        if (status == UserStatus.SUSPENDED && (suspendedUntil == null || !suspendedUntil.isAfter(now))) {
            return UserStatus.ACTIVE;
        }
        return status;
    }

    public void changeStatus(UserStatus status, Instant until, String reason, Long changedBy, Instant now) {
        this.status = status;
        this.suspendedUntil = until;
        this.statusReason = reason;
        this.statusChangedBy = changedBy;
        this.statusChangedAt = now;
    }

    public UserStatus getStatus() {
        return status;
    }

    public Instant getSuspendedUntil() {
        return suspendedUntil;
    }

    public void setSuspendedUntil(Instant suspendedUntil) {
        this.suspendedUntil = suspendedUntil;
    }

    public String getStatusReason() {
        return statusReason;
    }

    public Instant getStatusChangedAt() {
        return statusChangedAt;
    }

    public Long getStatusChangedBy() {
        return statusChangedBy;
    }
}
