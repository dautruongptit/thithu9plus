package vn.thithu9plus.school.service;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Groupings used as filters. Derived from the text, so rows an admin adds are grouped too. */
final class MajorGroups {

    static final String IT = "Công nghệ thông tin";
    static final String ENGINEERING = "Kỹ thuật - Công nghệ";
    static final String BUSINESS = "Kinh tế - Quản lý";
    static final String HEALTH = "Y - Dược";
    static final String EDUCATION = "Sư phạm";
    static final String OTHER = "Ngành khác";

    private static final Set<String> CENTRAL = Set.of("Thanh Hóa", "Nghệ An", "Hà Tĩnh", "Quảng Trị", "Huế",
            "Đà Nẵng", "Quảng Ngãi", "Gia Lai", "Khánh Hòa", "Lâm Đồng", "Đắk Lắk");
    private static final Set<String> SOUTH = Set.of("TP. Hồ Chí Minh", "Đồng Nai", "Tây Ninh", "Cần Thơ",
            "Vĩnh Long", "Đồng Tháp", "Cà Mau", "An Giang");
    private static final Set<String> NORTH = Set.of("Hà Nội", "Hải Phòng", "Quảng Ninh", "Bắc Ninh", "Ninh Bình",
            "Hưng Yên", "Phú Thọ", "Thái Nguyên", "Lào Cai", "Tuyên Quang", "Lạng Sơn", "Cao Bằng", "Lai Châu",
            "Điện Biên", "Sơn La");

    private MajorGroups() {
    }

    static String of(String majorName) {
        String n = majorName == null ? "" : majorName.toLowerCase(Locale.ROOT);
        if (has(n, "công nghệ thông tin", "máy tính", "phần mềm", "trí tuệ nhân tạo", "dữ liệu", "an toàn thông tin")) {
            return IT;
        }
        if (has(n, "y khoa", "dược", "điều dưỡng", "răng")) {
            return HEALTH;
        }
        if (has(n, "sư phạm", "giáo dục")) {
            return EDUCATION;
        }
        if (has(n, "kinh tế", "kinh doanh", "quản trị", "marketing", "tài chính", "ngân hàng", "kế toán")) {
            return BUSINESS;
        }
        if (has(n, "kỹ thuật", "công nghệ", "cơ ", "điện", "xây dựng")) {
            return ENGINEERING;
        }
        return OTHER;
    }

    /** "Miền Bắc", "Miền Trung", "Miền Nam", or null for a province not listed. */
    static String area(String province) {
        if (province == null) {
            return null;
        }
        return NORTH.contains(province) ? "Miền Bắc"
                : CENTRAL.contains(province) ? "Miền Trung"
                : SOUTH.contains(province) ? "Miền Nam" : null;
    }

    private static boolean has(String name, String... words) {
        return List.of(words).stream().anyMatch(name::contains);
    }
}
