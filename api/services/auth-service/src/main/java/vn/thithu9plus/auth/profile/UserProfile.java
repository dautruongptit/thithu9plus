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
    private String bio;
    private String facebook;
    private String instagram;
    private String tiktok;
    private String threads;
    @Column(nullable = false)
    private String visibility = "PRIVATE";

    protected UserProfile() {
    }

    public UserProfile(Long userId) {
        this.userId = userId;
    }

    public String getPhone() { return phone; }
    public String getBirthDay() { return birthDay; }
    public Integer getBirthYear() { return birthYear; }
    public String getLanguage() { return language; }
    public String getBio() { return bio; }
    public String getFacebook() { return facebook; }
    public String getInstagram() { return instagram; }
    public String getTiktok() { return tiktok; }
    public String getThreads() { return threads; }
    public String getVisibility() { return visibility; }

    void update(ProfileDto dto) {
        phone = blankToNull(dto.phone());
        birthDay = blankToNull(dto.birthDay());
        birthYear = dto.birthYear();
        language = dto.language() == null ? "vi" : dto.language();
        bio = blankToNull(dto.bio());
        facebook = blankToNull(dto.facebook());
        instagram = blankToNull(dto.instagram());
        tiktok = blankToNull(dto.tiktok());
        threads = blankToNull(dto.threads());
        visibility = dto.visibility() == null ? "PRIVATE" : dto.visibility();
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
