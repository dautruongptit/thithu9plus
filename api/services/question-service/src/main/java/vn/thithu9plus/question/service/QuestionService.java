package vn.thithu9plus.question.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.question.domain.Question;
import vn.thithu9plus.question.domain.QuestionOption;
import vn.thithu9plus.question.domain.Subject;
import vn.thithu9plus.question.domain.Topic;
import vn.thithu9plus.question.dto.DrawRequest;
import vn.thithu9plus.question.dto.OptionDto;
import vn.thithu9plus.question.dto.QuestionDto;
import vn.thithu9plus.question.dto.SubjectDto;
import vn.thithu9plus.question.dto.TopicDto;
import vn.thithu9plus.question.repository.QuestionRepository;
import vn.thithu9plus.question.repository.SubjectRepository;
import vn.thithu9plus.question.repository.TopicRepository;

import java.util.ArrayList;
import java.util.List;

@Service
public class QuestionService {

    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final QuestionRepository questionRepository;

    public QuestionService(SubjectRepository subjectRepository,
                           TopicRepository topicRepository,
                           QuestionRepository questionRepository) {
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.questionRepository = questionRepository;
    }

    @Transactional(readOnly = true)
    public List<SubjectDto> subjects() {
        return subjectRepository.findAllByOrderById().stream()
                .map(s -> new SubjectDto(s.getId(), s.getCode(), s.getName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TopicDto> topics(Long subjectId) {
        List<Topic> topics = subjectId == null
                ? topicRepository.findAllByOrderById()
                : topicRepository.findBySubjectIdOrderById(subjectId);
        return topics.stream()
                .map(t -> new TopicDto(t.getId(), t.getSubjectId(), t.getCode(), t.getName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public QuestionDto question(Long id) {
        return questionRepository.findById(id)
                .map(QuestionService::toDto)
                .orElseThrow(() -> new BusinessException(404, "QUESTION_NOT_FOUND", "Không tìm thấy câu hỏi"));
    }

    /**
     * Draws random questions. Whole-subject mode when {@code subjectId}+{@code count}
     * are set (draws across all the subject's topics); otherwise per-topic mode.
     * Difficulty levels optional in both modes.
     */
    @Transactional(readOnly = true)
    public List<QuestionDto> draw(DrawRequest request) {
        boolean hasLevels = request.levels() != null && !request.levels().isEmpty();
        List<QuestionDto> drawn = new ArrayList<>();

        if (request.subjectId() != null && request.count() != null && request.count() > 0) {
            List<Question> questions = request.type() != null
                    ? questionRepository.drawBySubjectAndType(request.subjectId(), request.type(), request.count())
                    : hasLevels
                    ? questionRepository.drawBySubjectAndLevels(request.subjectId(), request.levels(), request.count())
                    : questionRepository.drawBySubject(request.subjectId(), request.count());
            for (Question q : questions) {
                drawn.add(toDto(q));
            }
            return drawn;
        }

        if (request.topics() == null) {
            return drawn;
        }
        for (DrawRequest.TopicCount tc : request.topics()) {
            if (tc.count() <= 0) {
                continue;
            }
            List<Question> questions = hasLevels
                    ? questionRepository.drawByLevels(tc.topicId(), request.levels(), tc.count())
                    : questionRepository.drawAny(tc.topicId(), tc.count());
            for (Question q : questions) {
                drawn.add(toDto(q));
            }
        }
        return drawn;
    }

    @Transactional(readOnly = true)
    public List<QuestionDto> byIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return questionRepository.findByIdIn(ids).stream()
                .map(QuestionService::toDto)
                .toList();
    }

    private static QuestionDto toDto(Question q) {
        List<OptionDto> options = q.getOptions().stream()
                .map(QuestionService::toDto)
                .toList();
        return new QuestionDto(q.getId(), q.getTopicId(), q.getType(), q.getContent(), q.getDifficulty(),
                q.getExplanation(), q.getAcceptedAnswers(), options);
    }

    private static OptionDto toDto(QuestionOption o) {
        return new OptionDto(o.getId(), o.getContent(), o.isCorrect(), o.getPosition());
    }
}
