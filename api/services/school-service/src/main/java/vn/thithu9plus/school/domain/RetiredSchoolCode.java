package vn.thithu9plus.school.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

/** A school code an admin deleted or renamed away; the seeder must not bring it back (Flyway V3). */
@Entity
@Table(name = "retired_school_codes")
public class RetiredSchoolCode {

    @Id
    @Column(length = 50)
    private String code;

    @Column(name = "retired_at", nullable = false)
    private Instant retiredAt = Instant.now();

    protected RetiredSchoolCode() {
    }

    public RetiredSchoolCode(String code) {
        this.code = code;
    }

    public String getCode() {
        return code;
    }

    public Instant getRetiredAt() {
        return retiredAt;
    }
}
