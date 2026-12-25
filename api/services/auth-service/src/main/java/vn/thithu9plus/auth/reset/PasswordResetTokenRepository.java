package vn.thithu9plus.auth.reset;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    Optional<PasswordResetToken> findFirstByUserIdOrderByIdDesc(Long userId);

    /** Uses the link at most once, even when two requests arrive together. Returns rows affected. */
    @Modifying(flushAutomatically = true)
    @Query("update PasswordResetToken t set t.used = true where t.tokenHash = :hash and t.used = false")
    int consume(@Param("hash") String tokenHash);

    @Modifying(flushAutomatically = true)
    @Query("update PasswordResetToken t set t.used = true where t.userId = :userId and t.used = false")
    void cancelAll(@Param("userId") Long userId);
}
