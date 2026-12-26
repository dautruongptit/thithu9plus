package vn.thithu9plus.exam.service;

import java.util.Map;

/**
 * Official THPT exam rules per subject (Quyết định 764/QĐ-BGDĐT, from 2025):
 * duration, number of questions per part and points per question. The server owns
 * these so a client cannot choose its own duration or scoring. A full paper is
 * worth exactly 10 points.
 */
record ExamBlueprint(int minutes, int multipleChoice, int trueFalse, int shortAnswer, double shortAnswerPoints) {

    static final double MULTIPLE_CHOICE_POINTS = 0.25;
    static final double TRUE_FALSE_POINTS = 1.0;

    private static final Map<String, ExamBlueprint> BY_CODE = Map.of(
            "TOAN", new ExamBlueprint(90, 12, 4, 6, 0.5),
            "VATLI", new ExamBlueprint(50, 18, 4, 6, 0.25),
            "HOA", new ExamBlueprint(50, 18, 4, 6, 0.25),
            "SINH", new ExamBlueprint(50, 18, 4, 6, 0.25),
            "ANH", new ExamBlueprint(50, 40, 0, 0, 0),
            "SU", new ExamBlueprint(50, 24, 4, 0, 0));

    static ExamBlueprint forSubject(String code) {
        return BY_CODE.get(code);
    }

    int countOf(String type) {
        return switch (type) {
            case "TRUE_FALSE" -> trueFalse;
            case "SHORT_ANSWER" -> shortAnswer;
            default -> multipleChoice;
        };
    }

    double pointsOf(String type) {
        return switch (type) {
            case "TRUE_FALSE" -> TRUE_FALSE_POINTS;
            case "SHORT_ANSWER" -> shortAnswerPoints;
            default -> MULTIPLE_CHOICE_POINTS;
        };
    }

    double totalPoints() {
        return multipleChoice * MULTIPLE_CHOICE_POINTS + trueFalse * TRUE_FALSE_POINTS
                + shortAnswer * shortAnswerPoints;
    }
}
