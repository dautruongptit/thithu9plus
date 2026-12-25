package vn.thithu9plus.document.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

/** A bundled document an admin deleted; the seeder must not publish it again (Flyway V2). */
@Entity
@Table(name = "deleted_seeds")
public class DeletedSeed {

    @Id
    @Column(name = "file_path")
    private String filePath;

    @Column(name = "deleted_at", nullable = false)
    private Instant deletedAt = Instant.now();

    protected DeletedSeed() {
    }

    public DeletedSeed(String filePath) {
        this.filePath = filePath;
    }

    public String getFilePath() {
        return filePath;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }
}
