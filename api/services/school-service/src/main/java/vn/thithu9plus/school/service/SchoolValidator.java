package vn.thithu9plus.school.service;

import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.school.dto.MajorRequest;
import vn.thithu9plus.school.dto.SchoolRequest;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Normalises an admin's school form (trimmed text, upper-case codes) and collects
 * every mistake into one Vietnamese message, so the admin can fix them in one go.
 */
final class SchoolValidator {

    /** Each admission method has its own scale; listed in the order their rows are shown. */
    static final List<String> METHODS = List.of("THPT", "THPT40", "TSA", "TONGHOP");

    /** The highest score a method can give. */
    private static int top(String method) {
        return switch (method) {
            case "THPT" -> 30;
            case "THPT40" -> 40;
            default -> 100;
        };
    }

    private static final Pattern CODE = Pattern.compile("[A-Z0-9][A-Z0-9-]{0,19}");
    private static final Pattern COMBO = Pattern.compile("[A-Z][0-9]{2}");
    private static final Pattern WEBSITE =
            Pattern.compile("(https?://)?([a-z0-9-]+\\.)+[a-z]{2,}(:\\d+)?(/\\S*)?", Pattern.CASE_INSENSITIVE);
    private static final int MAX_MAJORS = 300;
    private static final int MAX_COMBOS = 30;
    private static final int MAX_REPORTED = 8;

    private final List<String> errors = new ArrayList<>();

    private SchoolValidator() {
    }

    /** @throws BusinessException 400 listing what is wrong */
    static SchoolRequest check(SchoolRequest r) {
        SchoolValidator v = new SchoolValidator();
        SchoolRequest clean = v.school(r);
        if (!v.errors.isEmpty()) {
            int more = v.errors.size() - MAX_REPORTED;
            String message = String.join("; ", v.errors.subList(0, Math.min(MAX_REPORTED, v.errors.size())));
            throw new BusinessException(400, "VALIDATION_ERROR",
                    more > 0 ? message + "; và " + more + " lỗi khác" : message);
        }
        return clean;
    }

    private SchoolRequest school(SchoolRequest r) {
        String website = text("Website", r.website(), 255, false);
        if (website != null && !WEBSITE.matcher(website).matches()) {
            errors.add("Website không hợp lệ (ví dụ đúng: hust.edu.vn)");
        }
        if (r.employmentRate() != null && (r.employmentRate() < 0 || r.employmentRate() > 100)) {
            errors.add("Tỉ lệ có việc làm phải từ 0 đến 100");
        }
        if (r.rating() != null && !(r.rating() >= 0 && r.rating() <= 5)) {
            errors.add("Điểm đánh giá phải từ 0 đến 5");
        }
        return new SchoolRequest(
                code("Mã trường", r.code()),
                text("Tên trường", r.name(), 255, true),
                text("Loại trường", r.type(), 50, false),
                text("Khu vực", r.region(), 100, false),
                text("Địa chỉ", r.address(), 255, false),
                website,
                r.scores(),
                text("Học phí", r.tuition(), 100, false),
                r.employmentRate(),
                r.rating(),
                text("Nhận xét", r.review(), 1000, false),
                text("Giới thiệu", r.description(), 5000, false),
                majors(r.majors()));
    }

    private List<MajorRequest> majors(List<MajorRequest> rows) {
        if (rows == null) {
            return null;
        }
        if (rows.size() > MAX_MAJORS) {
            errors.add("Mỗi trường tối đa " + MAX_MAJORS + " dòng ngành");
            return List.of();
        }
        List<MajorRequest> out = new ArrayList<>();
        Map<String, Integer> firstRow = new HashMap<>();
        for (int i = 0; i < rows.size(); i++) {
            String at = "Ngành dòng " + (i + 1) + ": ";
            MajorRequest m = rows.get(i);
            if (m == null) {
                errors.add(at + "dòng trống");
                continue;
            }
            String code = code(at + "mã ngành", m.code());
            String name = text(at + "tên ngành", m.name(), 255, true);
            String method = m.method() == null ? "" : m.method().strip().toUpperCase(Locale.ROOT);
            boolean known = METHODS.contains(method);
            if (!known) {
                errors.add(at + "phương thức phải là " + String.join(", ", METHODS));
            }
            // a school does not always publish its combos, so a row may have none
            List<String> combos = combos(at, m.combos());
            if (known) {
                int max = top(method);
                score(at + "điểm 2024", m.score2024(), method, max);
                score(at + "điểm 2025", m.score2025(), method, max);
                score(at + "điểm 2026", m.score2026(), method, max);
                if (code != null) {
                    Integer first = firstRow.putIfAbsent(code + "|" + method, i + 1);
                    if (first != null) {
                        errors.add(at + "trùng mã " + code + " (" + method + ") với dòng " + first);
                    }
                }
            }
            out.add(new MajorRequest(code, name, combos, method, m.score2024(), m.score2025(), m.score2026()));
        }
        return out;
    }

    private List<String> combos(String at, List<String> combos) {
        List<String> out = new ArrayList<>();
        for (String raw : combos == null ? List.<String>of() : combos) {
            String c = raw == null ? "" : raw.strip().toUpperCase(Locale.ROOT);
            if (!COMBO.matcher(c).matches()) {
                errors.add(at + "tổ hợp \"" + shorten(c) + "\" không hợp lệ (ví dụ đúng: A00, D01)");
            } else if (!out.contains(c)) {
                out.add(c);
            }
        }
        if (out.size() > MAX_COMBOS) {
            errors.add(at + "tối đa " + MAX_COMBOS + " tổ hợp");
        }
        return out;
    }

    private void score(String label, BigDecimal score, String method, int max) {
        if (score == null) {
            return;
        }
        if (score.signum() < 0 || score.compareTo(BigDecimal.valueOf(max)) > 0) {
            errors.add(label + " phải từ 0 đến " + max + " (" + method + ")");
        } else if (score.stripTrailingZeros().scale() > 2) {
            errors.add(label + " chỉ được có tối đa 2 chữ số thập phân");
        }
    }

    private String code(String label, String value) {
        String c = text(label, value, 255, true);
        if (c == null) {
            return null;
        }
        c = c.toUpperCase(Locale.ROOT);
        if (!CODE.matcher(c).matches()) {
            errors.add(label + " \"" + shorten(c) + "\" chỉ được gồm chữ không dấu, số và dấu gạch ngang, tối đa 20 ký tự");
            return null;
        }
        return c;
    }

    private String text(String label, String value, int max, boolean required) {
        String v = value == null ? "" : value.strip();
        if (v.isEmpty()) {
            if (required) {
                errors.add(label + " không được để trống");
            }
            return null;
        }
        if (v.length() > max) {
            errors.add(label + " dài tối đa " + max + " ký tự");
        }
        return v;
    }

    private static String shorten(String s) {
        return s.length() <= 20 ? s : s.substring(0, 20) + "…";
    }
}
