package vn.thithu9plus.auth.notice;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class NotificationService {

    public record Item(long id, String message, String link, Instant createdAt, boolean unread) {
    }

    public record Feed(long unread, List<Item> items) {
    }

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notifications;
    private final NotificationReadRepository reads;
    private final UserDeviceRepository devices;

    public NotificationService(NotificationRepository notifications, NotificationReadRepository reads,
                               UserDeviceRepository devices) {
        this.notifications = notifications;
        this.reads = reads;
        this.devices = devices;
    }

    public Feed feed(long userId) {
        Instant since = reads.findById(userId).map(NotificationRead::getReadAt).orElse(Instant.EPOCH.plusSeconds(1));
        return new Feed(notifications.countSince(userId, since), notifications.latest(userId).stream()
                .map(n -> new Item(n.getId(), n.getMessage(), n.getLink(), n.getCreatedAt(), n.getCreatedAt().isAfter(since)))
                .toList());
    }

    public void markRead(long userId) {
        reads.save(new NotificationRead(userId, Instant.now()));
    }

    /**
     * Tells the student about a sign-in from a browser not seen before. The very first one is only
     * remembered. Never fails the sign-in itself.
     */
    public void signedIn(long userId, String userAgent) {
        try {
            String device = describe(userAgent);
            if (devices.existsById(new UserDevice.Key(userId, device))) {
                return;
            }
            boolean known = devices.existsByUserId(userId);
            devices.save(new UserDevice(userId, device));
            if (known) {
                notifications.save(new Notification(userId, "Đăng nhập mới từ thiết bị " + device, "/cai-dat"));
            }
        } catch (RuntimeException e) {
            log.warn("Could not record the sign-in device of user {}", userId, e);
        }
    }

    /** "Chrome trên Windows": browser and system, without versions so updates are not new devices. */
    static String describe(String userAgent) {
        String ua = userAgent == null ? "" : userAgent;
        String browser = ua.contains("Edg/") ? "Edge" : ua.contains("OPR/") ? "Opera" : ua.contains("Firefox/") ? "Firefox"
                : ua.contains("Chrome/") || ua.contains("CriOS/") ? "Chrome" : ua.contains("Safari/") ? "Safari" : "trình duyệt khác";
        String system = ua.contains("Android") ? "Android" : ua.contains("iPhone") || ua.contains("iPad") ? "iOS"
                : ua.contains("Windows") ? "Windows" : ua.contains("Mac OS") ? "macOS" : ua.contains("Linux") ? "Linux" : "hệ điều hành khác";
        return browser + " trên " + system;
    }
}
