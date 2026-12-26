package vn.thithu9plus.auth.notice;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /** The student's own notices and the ones for everyone, newest first. */
    @Query("select n from Notification n where n.userId = :userId or n.userId is null order by n.createdAt desc, n.id desc limit 50")
    List<Notification> latest(@Param("userId") long userId);

    @Query("select count(n) from Notification n where (n.userId = :userId or n.userId is null) and n.createdAt > :since")
    long countSince(@Param("userId") long userId, @Param("since") Instant since);
}
