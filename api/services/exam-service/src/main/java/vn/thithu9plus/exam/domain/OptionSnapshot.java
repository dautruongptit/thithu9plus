package vn.thithu9plus.exam.domain;

/** Snapshot of one answer option, stored as JSON inside session_questions.options_json. */
public record OptionSnapshot(Long id, String content, boolean correct, int position) {
}
