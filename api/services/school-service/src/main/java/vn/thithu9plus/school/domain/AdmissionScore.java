package vn.thithu9plus.school.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

/**
 * Maps {@code admission_scores} (Flyway V9): one figure a school has published. The rows are written by
 * the data migration only, so there are no setters for the application; tests use the constructor.
 */
@Entity
@Table(name = "admission_scores")
public class AdmissionScore {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "school_id", nullable = false)
    private Long schoolId;

    @Column(nullable = false)
    private String campus;

    @Column
    private String province;

    @Column(name = "major_code", nullable = false)
    private String majorCode;

    @Column(name = "major_name", nullable = false)
    private String majorName;

    @Column(nullable = false)
    private String method;

    @Column(nullable = false)
    private int scale;

    @Column(nullable = false)
    private String audience;

    @Column(nullable = false)
    private String combos;

    @Column(name = "admission_year", nullable = false)
    private int year;

    @Column(nullable = false)
    private BigDecimal score;

    @Column
    private Integer quota;

    @Column(name = "floor_score")
    private BigDecimal floorScore;

    @Column(name = "source_url", nullable = false)
    private String sourceUrl;

    @Column
    private String note;

    protected AdmissionScore() {
    }

    public AdmissionScore(Long schoolId, String campus, String province, String majorCode, String majorName,
                          String method, int scale, String audience, String combos, int year, BigDecimal score,
                          Integer quota, BigDecimal floorScore, String sourceUrl, String note) {
        this.schoolId = schoolId;
        this.campus = campus;
        this.province = province;
        this.majorCode = majorCode;
        this.majorName = majorName;
        this.method = method;
        this.scale = scale;
        this.audience = audience;
        this.combos = combos;
        this.year = year;
        this.score = score;
        this.quota = quota;
        this.floorScore = floorScore;
        this.sourceUrl = sourceUrl;
        this.note = note;
    }

    public Long getSchoolId() {
        return schoolId;
    }

    public String getCampus() {
        return campus;
    }

    public String getProvince() {
        return province;
    }

    public String getMajorCode() {
        return majorCode;
    }

    public String getMajorName() {
        return majorName;
    }

    public String getMethod() {
        return method;
    }

    public int getScale() {
        return scale;
    }

    public String getAudience() {
        return audience;
    }

    public String getCombos() {
        return combos;
    }

    public int getYear() {
        return year;
    }

    public BigDecimal getScore() {
        return score;
    }

    public Integer getQuota() {
        return quota;
    }

    public BigDecimal getFloorScore() {
        return floorScore;
    }

    public String getSourceUrl() {
        return sourceUrl;
    }

    public String getNote() {
        return note;
    }
}
