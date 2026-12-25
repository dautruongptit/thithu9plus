package vn.thithu9plus.auth.saved;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface SavedItemRepository extends JpaRepository<SavedItem, Long> {

    List<SavedItem> findByUserIdOrderByIdDesc(Long userId);

    boolean existsByUserIdAndKindAndItemKey(Long userId, SavedItem.Kind kind, String itemKey);

    long countByUserId(Long userId);

    @Transactional
    @Modifying
    @Query("delete from SavedItem s where s.userId = :userId and s.kind = :kind and s.itemKey = :itemKey")
    void remove(Long userId, SavedItem.Kind kind, String itemKey);
}
