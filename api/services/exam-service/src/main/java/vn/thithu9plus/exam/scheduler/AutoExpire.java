package vn.thithu9plus.exam.scheduler;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.exam.repository.ExamSessionRepository;

/**
 * Periodically closes sessions whose whole-paper clock (durationSeconds + grace)
 * has elapsed but were never submitted.
 */
@Component
public class AutoExpire {

    private static final Logger log = LoggerFactory.getLogger(AutoExpire.class);

    private final ExamSessionRepository sessionRepository;
    private final int graceSeconds;

    public AutoExpire(ExamSessionRepository sessionRepository,
                      @Value("${app.exam.auto-expire-grace-seconds:30}") int graceSeconds) {
        this.sessionRepository = sessionRepository;
        this.graceSeconds = graceSeconds;
    }

    @Scheduled(fixedDelayString = "${app.exam.auto-expire-interval-ms:60000}")
    @Transactional
    public void expireOverdueSessions() {
        int expired = sessionRepository.expireOverdue(graceSeconds);
        if (expired > 0) {
            log.info("Auto-expired {} overdue exam session(s)", expired);
        }
    }
}
