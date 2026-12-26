package vn.thithu9plus.auth.profile;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

/** The optional details of an account; name and email stay on /api/auth/me. */
public record ProfileDto(
        @Pattern(regexp = "[0-9 +]{0,20}", message = "Số điện thoại không hợp lệ") String phone,
        @Pattern(regexp = "|(0[1-9]|[12][0-9]|3[01])/(0[1-9]|1[0-2])", message = "Ngày sinh ghi dạng ngày/tháng, ví dụ 15/08") String birthDay,
        @Min(value = 1950, message = "Năm sinh không hợp lệ") @Max(value = 2030, message = "Năm sinh không hợp lệ") Integer birthYear,
        @Pattern(regexp = "vi|en", message = "Ngôn ngữ không hợp lệ") String language
) {
}
