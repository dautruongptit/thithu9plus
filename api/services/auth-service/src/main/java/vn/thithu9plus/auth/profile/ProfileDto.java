package vn.thithu9plus.auth.profile;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The optional details of an account; name and email stay on /api/auth/me. */
public record ProfileDto(
        @Pattern(regexp = "[0-9 +]{0,20}", message = "Số điện thoại không hợp lệ") String phone,
        @Pattern(regexp = "|(0[1-9]|[12][0-9]|3[01])/(0[1-9]|1[0-2])", message = "Ngày sinh ghi dạng ngày/tháng, ví dụ 15/08") String birthDay,
        @Min(value = 1950, message = "Năm sinh không hợp lệ") @Max(value = 2030, message = "Năm sinh không hợp lệ") Integer birthYear,
        @Pattern(regexp = "vi|en", message = "Ngôn ngữ không hợp lệ") String language,
        @Size(max = 300, message = "Tiểu sử tối đa 300 ký tự") String bio,
        // Only the account name: the site writes the address in front of it, so a link can lead nowhere else.
        @Pattern(regexp = ProfileDto.HANDLE, message = "Tên tài khoản Facebook không hợp lệ") String facebook,
        @Pattern(regexp = ProfileDto.HANDLE, message = "Tên tài khoản Instagram không hợp lệ") String instagram,
        @Pattern(regexp = ProfileDto.HANDLE, message = "Tên tài khoản TikTok không hợp lệ") String tiktok,
        @Pattern(regexp = ProfileDto.HANDLE, message = "Tên tài khoản Threads không hợp lệ") String threads,
        @Pattern(regexp = "PRIVATE|FRIENDS|PUBLIC", message = "Chế độ hiển thị không hợp lệ") String visibility
) {
    static final String HANDLE = "[A-Za-z0-9._-]{0,60}";
}
