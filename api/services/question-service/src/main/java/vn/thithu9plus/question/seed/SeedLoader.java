package vn.thithu9plus.question.seed;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.question.domain.Question;
import vn.thithu9plus.question.domain.QuestionOption;
import vn.thithu9plus.question.domain.Subject;
import vn.thithu9plus.question.domain.Topic;
import vn.thithu9plus.question.repository.QuestionRepository;
import vn.thithu9plus.question.repository.SubjectRepository;
import vn.thithu9plus.question.repository.TopicRepository;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Idempotent upsert of one seed subject into {@code question_db} via Spring Data JPA.
 *
 * <p>Natural keys avoid duplicates on re-run (no schema change):
 * <ul>
 *   <li>{@code subject.code} unique;</li>
 *   <li>{@code topic (subject_id, code)} unique;</li>
 *   <li>questions have no natural key, so an existing question is recognised by its
 *       trimmed {@code content} within the topic; already-present content is skipped.</li>
 * </ul>
 * Each subject loads in its own transaction.
 */
@Service
public class SeedLoader {

    private static final Logger log = LoggerFactory.getLogger(SeedLoader.class);

    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final QuestionRepository questionRepository;

    public SeedLoader(SubjectRepository subjectRepository,
                      TopicRepository topicRepository,
                      QuestionRepository questionRepository) {
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.questionRepository = questionRepository;
    }

    public record Stats(int topics, int questionsInserted, int questionsSkipped, int optionsInserted) {
    }

    @Transactional
    public Stats loadSubject(SeedData.Subject subject) {
        Subject savedSubject = upsertSubject(subject.code(), subject.name());
        int topics = 0;
        int inserted = 0;
        int skipped = 0;
        int options = 0;

        List<SeedData.Topic> topicList = subject.topics() == null ? List.of() : subject.topics();
        for (SeedData.Topic topic : topicList) {
            Topic savedTopic = upsertTopic(savedSubject.getId(), topic.code(), topic.name());
            topics++;

            Set<String> seen = new HashSet<>();
            for (String c : questionRepository.findContentsByTopicId(savedTopic.getId())) {
                if (c != null) {
                    seen.add(c.trim());
                }
            }

            List<SeedData.Question> questions = topic.questions() == null ? List.of() : topic.questions();
            for (SeedData.Question q : questions) {
                String content = q.content() == null ? "" : q.content().trim();
                if (content.isEmpty()) {
                    log.warn("Skipping empty question in subject={} topic={}", subject.code(), topic.code());
                    continue;
                }
                if (!seen.add(content)) {
                    skipped++;
                    continue; // already in DB or duplicated within this file
                }
                Question question = new Question();
                question.setTopicId(savedTopic.getId());
                question.setType(q.typeOrDefault());
                question.setContent(content);
                question.setDifficulty(clampDifficulty(q.difficulty()));
                question.setExplanation(q.explanation());
                if (q.answers() != null && !q.answers().isEmpty()) {
                    question.setAcceptedAnswers(q.answers());
                }

                List<SeedData.Option> opts = q.options() == null ? List.of() : q.options();
                for (SeedData.Option o : opts) {
                    QuestionOption option = new QuestionOption();
                    option.setContent(o.content());
                    option.setCorrect(o.correct());
                    option.setPosition(o.position());
                    question.addOption(option);
                    options++;
                }
                questionRepository.save(question);
                inserted++;
            }
        }

        Stats stats = new Stats(topics, inserted, skipped, options);
        log.info("Seeded subject '{}' ({}): topics={}, questions +{} (skipped {}), options +{}",
                subject.name(), subject.code(), topics, inserted, skipped, options);
        return stats;
    }

    private Subject upsertSubject(String code, String name) {
        Subject subject = subjectRepository.findByCode(code).orElseGet(Subject::new);
        subject.setCode(code);
        subject.setName(name);
        return subjectRepository.save(subject);
    }

    private Topic upsertTopic(Long subjectId, String code, String name) {
        Topic topic = topicRepository.findBySubjectIdAndCode(subjectId, code).orElseGet(Topic::new);
        topic.setSubjectId(subjectId);
        topic.setCode(code);
        topic.setName(name);
        return topicRepository.save(topic);
    }

    private static int clampDifficulty(int difficulty) {
        if (difficulty < 1) {
            return 1;
        }
        return Math.min(difficulty, 10);
    }
}
