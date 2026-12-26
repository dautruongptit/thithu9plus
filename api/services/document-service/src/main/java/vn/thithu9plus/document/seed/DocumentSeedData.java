package vn.thithu9plus.document.seed;

import java.util.List;

/**
 * Self-written study PDFs shipped in the jar under {@code data/documents/}.
 * Sources and the build script live in {@code tools/pdf}. They have not been
 * reviewed by a teacher, and each PDF says so.
 */
public final class DocumentSeedData {

    static final String RESOURCE_DIR = "data/documents/";

    /** Uploads are stored as 32 hex characters, so this prefix can never clash with one. */
    static final String STORED_PREFIX = "seed-";

    private static final String SUMMARY = "Tổng hợp kiến thức";
    private static final String PRACTICE = "Bài tập tự luyện";
    private static final String NOTE = " Tài liệu tự soạn, chưa được giáo viên thẩm định.";

    private DocumentSeedData() {
    }

    /** {@code file} is both the resource name and, prefixed with "seed-", the stored name. */
    record SeedDocument(String file, String title, String subject, String topic, String description) {

        /** All bundled documents prepare for the THPT exam. */
        int grade() {
            return 12;
        }

        String type() {
            return PRACTICE.equals(topic) ? "Bài tập" : "Lý thuyết";
        }

        String tags() {
            return String.join(",", subject, "Lớp " + grade(), type(), "Ôn thi THPT");
        }

        String storedName() {
            return STORED_PREFIX + file;
        }
    }

    /** Whether a stored file came from this list rather than from an admin upload. */
    public static boolean isSeedFile(String filePath) {
        return filePath != null && filePath.startsWith(STORED_PREFIX);
    }

    /** Display order. The list API sorts newest first, so the seeder inserts these in reverse. */
    static final List<SeedDocument> ALL = List.of(
            new SeedDocument("toan-cong-thuc-trong-tam.pdf", "Công thức trọng tâm Toán 12", "Toán", SUMMARY,
                    "Hàm số, tích phân, tọa độ không gian, thống kê ghép nhóm, xác suất có điều kiện." + NOTE),
            new SeedDocument("toan-bai-tap-tu-luyen.pdf", "Bài tập tự luyện Toán 12 (có đáp án)", "Toán", PRACTICE,
                    "14 câu theo ba dạng của đề thi tốt nghiệp THPT, có lời giải." + NOTE),
            new SeedDocument("vat-li-cong-thuc-trong-tam.pdf", "Công thức trọng tâm Vật lí 12", "Vật lí", SUMMARY,
                    "Vật lí nhiệt, khí lí tưởng, từ trường, vật lí hạt nhân." + NOTE),
            new SeedDocument("vat-li-bai-tap-tu-luyen.pdf", "Bài tập tự luyện Vật lí 12 (có đáp án)", "Vật lí", PRACTICE,
                    "14 câu theo ba dạng của đề thi tốt nghiệp THPT, có lời giải." + NOTE),
            new SeedDocument("hoa-hoc-kien-thuc-trong-tam.pdf", "Kiến thức trọng tâm Hóa học 12", "Hóa học", SUMMARY,
                    "Ester, carbohydrate, hợp chất nitrogen, polymer, pin điện, điện phân, kim loại." + NOTE),
            new SeedDocument("hoa-hoc-bai-tap-tu-luyen.pdf", "Bài tập tự luyện Hóa học 12 (có đáp án)", "Hóa học", PRACTICE,
                    "14 câu theo ba dạng của đề thi tốt nghiệp THPT, có lời giải." + NOTE),
            new SeedDocument("sinh-hoc-kien-thuc-trong-tam.pdf", "Kiến thức trọng tâm Sinh học 12", "Sinh học", SUMMARY,
                    "Di truyền phân tử, quy luật di truyền, quần thể, tiến hóa, sinh thái." + NOTE),
            new SeedDocument("sinh-hoc-bai-tap-tu-luyen.pdf", "Bài tập tự luyện Sinh học 12 (có đáp án)", "Sinh học", PRACTICE,
                    "14 câu theo ba dạng của đề thi tốt nghiệp THPT, có lời giải." + NOTE),
            new SeedDocument("tieng-anh-ngu-phap-trong-tam.pdf", "Ngữ pháp trọng tâm Tiếng Anh THPT", "Tiếng Anh", SUMMARY,
                    "Thì, câu điều kiện, bị động, tường thuật, mệnh đề quan hệ, cụm động từ." + NOTE),
            new SeedDocument("tieng-anh-bai-tap-tu-luyen.pdf", "Bài tập tự luyện Tiếng Anh THPT (có đáp án)", "Tiếng Anh", PRACTICE,
                    "17 câu ngữ pháp, sắp xếp và đọc hiểu, có giải thích." + NOTE));
}
