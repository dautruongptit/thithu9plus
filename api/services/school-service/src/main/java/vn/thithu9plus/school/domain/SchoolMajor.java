package vn.thithu9plus.school.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;

/**
 * Maps {@code school_majors} (Flyway V2): one admission benchmark row — a major
 * at a school under a given method, with its scores by year.
 */
@Entity
@Table(name = "school_majors")
public class SchoolMajor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "school_id", nullable = false)
    private School school;

    @Column(nullable = false, length = 50)
    private String code;

    @Column(nullable = false)
    private String name;

    /** Comma-separated subject combos, e.g. {@code "A00,A01"}. */
    @Column
    private String combos;

    /** Admission method: {@code THPT}, {@code THPT40}, {@code TSA} or {@code TONGHOP}. */
    @Column(nullable = false, length = 50)
    private String method = "THPT";

    @Column(name = "score_2023")
    private BigDecimal score2023;

    @Column(name = "floor_score")
    private BigDecimal floorScore;

    @Column
    private Integer quota;

    @Column(name = "score_2024")
    private BigDecimal score2024;

    @Column(name = "score_2025")
    private BigDecimal score2025;

    @Column(name = "score_2026")
    private BigDecimal score2026;

    @Column(nullable = false)
    private int position;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public School getSchool() {
        return school;
    }

    public void setSchool(School school) {
        this.school = school;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCombos() {
        return combos;
    }

    public void setCombos(String combos) {
        this.combos = combos;
    }

    public String getMethod() {
        return method;
    }

    public void setMethod(String method) {
        this.method = method;
    }

    public BigDecimal getScore2024() {
        return score2024;
    }

    public void setScore2024(BigDecimal score2024) {
        this.score2024 = score2024;
    }

    public BigDecimal getScore2025() {
        return score2025;
    }

    public void setScore2025(BigDecimal score2025) {
        this.score2025 = score2025;
    }

    public BigDecimal getScore2026() {
        return score2026;
    }

    public void setScore2026(BigDecimal score2026) {
        this.score2026 = score2026;
    }

    public int getPosition() {
        return position;
    }

    public void setPosition(int position) {
        this.position = position;
    }

    public BigDecimal getScore2023() {
        return score2023;
    }

    public void setScore2023(BigDecimal score2023) {
        this.score2023 = score2023;
    }

    public BigDecimal getFloorScore() {
        return floorScore;
    }

    public void setFloorScore(BigDecimal floorScore) {
        this.floorScore = floorScore;
    }

    public Integer getQuota() {
        return quota;
    }

    public void setQuota(Integer quota) {
        this.quota = quota;
    }
}
