package vn.thithu9plus.exam.dto;

import vn.thithu9plus.exam.client.dto.SubjectInfo;

import java.time.Instant;
import java.util.List;

/** How a student is doing, from handed-in papers. Papers handed in blank do not count. */
public record ProgressResponse(int papers, List<SubjectProgress> subjects) {

    /** Only subjects the student has done something in. {@code scores}: oldest first, at most the last ten. */
    public record SubjectProgress(SubjectInfo subject, int papers, Double average, Double best,
                                  List<PaperScore> scores, int toReview, List<TopicProgress> topics) {
    }

    public record PaperScore(Long id, double score, Instant submittedAt) {
    }

    /** Weakest topic first. */
    public record TopicProgress(Long id, String name, int correct, int total) {
    }
}
