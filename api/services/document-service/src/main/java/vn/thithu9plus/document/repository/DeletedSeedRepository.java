package vn.thithu9plus.document.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.thithu9plus.document.domain.DeletedSeed;

public interface DeletedSeedRepository extends JpaRepository<DeletedSeed, String> {
}
