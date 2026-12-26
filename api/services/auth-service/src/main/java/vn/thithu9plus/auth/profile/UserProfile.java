package vn.thithu9plus.auth.profile;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "user_profiles")
public class UserProfile {

    @Id
    @Column(name = "user_id")
    private Long userId;
    private String phone;
    @Column(name = "birth_day")
    private String birthDay;
    @Column(name = "birth_year")
    private Integer birthYear;
    @Column(nullable = false)
    private String language = "vi";

    protected UserProfile() {
    }

    public UserProfile(Long userId) {
        this.userId = userId;
    }

    public String getPhone() { return phone; }
    public String getBirthDay() { return birthDay; }
    public Integer getBirthYear() { return birthYear; }
    public String getLanguage() { return language; }

    void update(ProfileDto dto) {
        phone = blankToNull(dto.phone());
        birthDay = blankToNull(dto.birthDay());
        birthYear = dto.birthYear();
        language = dto.language() == null ? "vi" : dto.language();
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
