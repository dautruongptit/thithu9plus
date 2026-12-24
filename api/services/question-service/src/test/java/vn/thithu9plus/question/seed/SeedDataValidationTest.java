package vn.thithu9plus.question.seed;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

import java.io.InputStream;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Validates every seed file in {@code classpath:data/seed/*.json} without a database:
 * parsing, required fields, unique natural keys, exactly one correct option, unique
 * positions, and difficulty range. Guards the seed data the way a reviewer would.
 */
class SeedDataValidationTest {

    private final ObjectMapper mapper = new ObjectMapper();

    private List<Resource> seedFiles() throws Exception {
        Resource[] resources = new PathMatchingResourcePatternResolver()
                .getResources("classpath*:data/seed/*.json");
        return List.of(resources);
    }

    @Test
    void seedFilesExistAndParse() throws Exception {
        List<Resource> files = seedFiles();
        assertFalse(files.isEmpty(), "Expected at least one seed file under data/seed/");

        Set<String> subjectCodes = new HashSet<>();
        int totalTopics = 0;
        int totalQuestions = 0;

        for (Resource file : files) {
            SeedData.Subject subject;
            try (InputStream in = file.getInputStream()) {
                subject = mapper.readValue(in, SeedData.Subject.class);
            }
            String where = file.getFilename();
            assertNotNull(subject, "null subject in " + where);
            assertHasText(subject.code(), "subject.code in " + where);
            assertHasText(subject.name(), "subject.name in " + where);
            assertTrue(subjectCodes.add(subject.code()),
                    "Duplicate subject code '" + subject.code() + "' across files");

            assertNotNull(subject.topics(), "topics null in " + where);
            assertFalse(subject.topics().isEmpty(), "no topics in " + where);

            Set<String> topicCodes = new HashSet<>();
            for (SeedData.Topic topic : subject.topics()) {
                String tWhere = where + " / topic=" + topic.code();
                assertHasText(topic.code(), "topic.code in " + where);
                assertHasText(topic.name(), "topic.name in " + tWhere);
                assertTrue(topicCodes.add(topic.code()),
                        "Duplicate topic code '" + topic.code() + "' in subject " + subject.code());
                totalTopics++;

                assertNotNull(topic.questions(), "questions null in " + tWhere);
                assertFalse(topic.questions().isEmpty(), "no questions in " + tWhere);

                Set<String> contents = new HashSet<>();
                for (SeedData.Question q : topic.questions()) {
                    String qWhere = tWhere + " / question='" + preview(q.content()) + "'";
                    assertHasText(q.content(), "question.content in " + tWhere);
                    assertTrue(contents.add(q.content().trim()),
                            "Duplicate question content in " + tWhere);
                    assertTrue(q.difficulty() >= 1 && q.difficulty() <= 10,
                            "difficulty out of 1..10 in " + qWhere);

                    String type = q.typeOrDefault();
                    if ("SHORT_ANSWER".equals(type)) {
                        assertNotNull(q.answers(), "short-answer needs answers in " + qWhere);
                        assertFalse(q.answers().isEmpty(), "short-answer needs >= 1 accepted answer in " + qWhere);
                    } else {
                        assertNotNull(q.options(), "options null in " + qWhere);
                        assertTrue(q.options().size() >= 2, "need >= 2 options in " + qWhere);
                        int correct = 0;
                        Set<Integer> positions = new HashSet<>();
                        for (SeedData.Option o : q.options()) {
                            assertHasText(o.content(), "option.content in " + qWhere);
                            if (o.correct()) {
                                correct++;
                            }
                            assertTrue(positions.add(o.position()),
                                    "Duplicate option position " + o.position() + " in " + qWhere);
                        }
                        if ("TRUE_FALSE".equals(type)) {
                            assertTrue(correct >= 1 && correct <= q.options().size(),
                                    "true/false needs 1..n correct ý in " + qWhere);
                        } else {
                            assertEquals(1, correct, "exactly one correct option required in " + qWhere);
                        }
                    }
                    totalQuestions++;
                }
            }
        }

        // Project target: 3 subjects, 25 topics (22 + 3 "Tổng hợp" Đúng/Sai & Trả lời ngắn).
        assertEquals(3, subjectCodes.size(), "Expected 3 subjects");
        assertEquals(25, totalTopics, "Expected 25 topics");
        assertTrue(totalQuestions >= 22, "Expected a non-trivial question sample");
    }

    private static void assertHasText(String value, String what) {
        assertTrue(value != null && !value.isBlank(), "Missing/blank " + what);
    }

    private static String preview(String s) {
        if (s == null) {
            return "<null>";
        }
        return s.length() <= 40 ? s : s.substring(0, 40) + "…";
    }
}
