package vn.thithu9plus.question.service;

import org.springframework.stereotype.Service;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.question.dto.DrawRequest;
import vn.thithu9plus.question.dto.QuestionDto;
import vn.thithu9plus.question.dto.SubjectDto;
import vn.thithu9plus.question.dto.TopicDto;
import vn.thithu9plus.question.repository.QuestionRepository;

import java.util.ArrayList;
import java.util.List;

@Service
public class QuestionService {

    private final QuestionRepository repository;

    public QuestionService(QuestionRepository repository) {
        this.repository = repository;
    }

    public List<SubjectDto> subjects() {
        return repository.listSubjects();
    }

    public List<TopicDto> topics(Long subjectId) {
        return repository.listTopics(subjectId);
    }

    public QuestionDto question(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new BusinessException(404, "QUESTION_NOT_FOUND", "Không tìm thấy câu hỏi"));
    }

    /** Draws random questions per requested topic; levels (difficulty) optional. */
    public List<QuestionDto> draw(DrawRequest request) {
        List<QuestionDto> drawn = new ArrayList<>();
        for (DrawRequest.TopicCount tc : request.topics()) {
            if (tc.count() <= 0) {
                continue;
            }
            drawn.addAll(repository.drawFromTopic(tc.topicId(), request.levels(), tc.count()));
        }
        return drawn;
    }

    public List<QuestionDto> byIds(List<Long> ids) {
        return repository.findByIds(ids);
    }
}
