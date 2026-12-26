package vn.thithu9plus.support.community;

import vn.thithu9plus.common.exception.BusinessException;

final class Text {

    static final int MAX_POST = 8000;

    private Text() {
    }

    /** A post has no title: lists and notices go by its first line. */
    static String headline(String content) {
        String line = content.replaceAll("!\\[[^\\]]*\\]\\([^)]*\\)", "")
                .replaceAll("\\[([^\\]]+)\\]\\([^)]*\\)", "$1")
                .replace("**", "")
                // a formula reads better without its $ marks in a one-line title
                .replaceAll("\\${1,2}([^$\n]+)\\${1,2}", "$1").strip();
        int end = line.indexOf('\n');
        if (end >= 0) {
            line = line.substring(0, end).strip();
        }
        if (line.isEmpty()) {
            return "Bài viết bằng ảnh";
        }
        return line.codePointCount(0, line.length()) <= 80 ? line
                : line.substring(0, line.offsetByCodePoints(0, 79)).stripTrailing() + "…";
    }

    static String required(String value, int min, int max, String what) {
        String text = value == null ? "" : value.strip();
        if (text.length() < min) {
            throw new BusinessException(400, "CONTENT_TOO_SHORT",
                    min == 1 ? "Hãy nhập " + what : what + " cần ít nhất " + min + " ký tự");
        }
        if (text.length() > max) {
            throw new BusinessException(400, "CONTENT_TOO_LONG", what + " tối đa " + max + " ký tự");
        }
        return text;
    }
}
