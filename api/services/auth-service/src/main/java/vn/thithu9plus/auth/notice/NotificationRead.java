package vn.thithu9plus.auth.notice;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "notification_reads")
public class NotificationRead {

    @Id
    @Column(name = "user_id")
    private Long userId;
    @Column(name = "read_at", nullable = false)
    private Instant readAt;

    protected NotificationRead() {
    }

    public NotificationRead(Long userId, Instant readAt) {
        this.userId = userId;
        this.readAt = readAt;
    }

    public Instant getReadAt() { return readAt; }
}
