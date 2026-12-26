package vn.thithu9plus.exam.dto;

/** A paper in the list: everything but its questions. */
public record PaperSummary(long id, String title, String subjectCode, int year, String type, String level,
                           String source, int attempts, int minutes, int questionCount) {
}
