package vn.thithu9plus.school.seed;

import java.util.List;

/**
 * Illustrative university + benchmark data for the lookup/detail pages.
 * These are SAMPLE figures (the UI labels them "DỮ LIỆU MẪU"), not an official
 * admissions source. Seeded idempotently on startup when SEED_ON_START=true.
 */
final class SchoolSeedData {

    private SchoolSeedData() {
    }

    record SeedMajor(String code, String name, String combos, String method, Double s2024, Double s2025) {
    }

    record SeedSchool(String code, String name, String type, String region,
                      String address, String website, List<SeedMajor> majors) {
    }

    static final List<SeedSchool> ALL = List.of(
            new SeedSchool("BKA", "Đại học Bách khoa Hà Nội", "Công lập", "Hà Nội",
                    "Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội", "hust.edu.vn", List.of(
                    new SeedMajor("IT1", "Khoa học máy tính", "A00,A01", "THPT", 28.4, 28.7),
                    new SeedMajor("IT2", "Kỹ thuật máy tính", "A00,A01", "THPT", 28.0, 28.2),
                    new SeedMajor("IT-E10", "Khoa học dữ liệu và Trí tuệ nhân tạo", "A00,A01", "THPT", 27.9, 28.1),
                    new SeedMajor("EE2", "Kỹ thuật Điều khiển và Tự động hóa", "A00,A01", "THPT", 27.6, 27.4),
                    new SeedMajor("ME1", "Kỹ thuật Cơ điện tử", "A00,A01", "THPT", 26.8, 26.8),
                    new SeedMajor("IT1", "Khoa học máy tính", "K00", "TSA", 83.5, 85.0))),
            new SeedSchool("QHI", "Trường Đại học Công nghệ – ĐHQGHN", "Công lập", "Hà Nội",
                    "144 Xuân Thủy, Cầu Giấy, Hà Nội", "uet.vnu.edu.vn", List.of(
                    new SeedMajor("CN1", "Công nghệ thông tin", "A00,A01,D01", "THPT", 28.1, 28.4),
                    new SeedMajor("CN8", "Trí tuệ nhân tạo", "A00,A01", "THPT", 27.8, 28.0),
                    new SeedMajor("CN6", "Công nghệ kỹ thuật điện tử - viễn thông", "A00,A01", "THPT", 26.5, 26.7))),
            new SeedSchool("QSB", "Trường Đại học Bách khoa – ĐHQG TP.HCM", "Công lập", "TP. Hồ Chí Minh",
                    "268 Lý Thường Kiệt, Quận 10, TP.HCM", "hcmut.edu.vn", List.of(
                    new SeedMajor("KHMT", "Khoa học máy tính", "A00,A01", "THPT", 26.5, 26.8),
                    new SeedMajor("KTD", "Kỹ thuật Điện - Điện tử", "A00,A01", "THPT", 25.9, 26.1),
                    new SeedMajor("KTCK", "Kỹ thuật Cơ khí", "A00,A01", "THPT", 24.8, 25.0))),
            new SeedSchool("DDK", "Trường Đại học Bách khoa – ĐH Đà Nẵng", "Công lập", "Đà Nẵng",
                    "54 Nguyễn Lương Bằng, Liên Chiểu, Đà Nẵng", "dut.udn.vn", List.of(
                    new SeedMajor("CNTT", "Công nghệ thông tin", "A00,A01", "THPT", 26.4, 26.6),
                    new SeedMajor("KTD", "Kỹ thuật Điện tử - Viễn thông", "A00,A01", "THPT", 24.5, 24.9),
                    new SeedMajor("KTXD", "Kỹ thuật Xây dựng", "A00,A01", "THPT", 22.0, 22.3))),
            new SeedSchool("NEU", "Đại học Kinh tế Quốc dân", "Công lập", "Hà Nội",
                    "207 Giải Phóng, Hai Bà Trưng, Hà Nội", "neu.edu.vn", List.of(
                    new SeedMajor("EP01", "Kinh tế quốc tế", "A00,A01,D01", "THPT", 27.8, 28.0),
                    new SeedMajor("BA01", "Quản trị kinh doanh", "A00,A01,D01", "THPT", 27.0, 27.2),
                    new SeedMajor("MK01", "Marketing", "A00,A01,D01", "THPT", 27.4, 27.6))),
            new SeedSchool("NTH", "Trường Đại học Ngoại thương", "Công lập", "Hà Nội",
                    "91 Chùa Láng, Đống Đa, Hà Nội", "ftu.edu.vn", List.of(
                    new SeedMajor("KTE", "Kinh tế đối ngoại", "A00,A01,D01", "THPT", 28.0, 28.2),
                    new SeedMajor("QTKD", "Quản trị kinh doanh quốc tế", "A00,A01,D01", "THPT", 27.5, 27.7),
                    new SeedMajor("TCNH", "Tài chính - Ngân hàng", "A00,A01,D01", "THPT", 27.2, 27.4))));
}
