package vn.thithu9plus.question.web;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.question.dto.QuestionDto;
import vn.thithu9plus.question.dto.SubjectDto;
import vn.thithu9plus.question.dto.TopicDto;
import vn.thithu9plus.question.service.QuestionService;

import java.util.List;

@RestController
@RequestMapping("/api/questions")
public class QuestionController {

    private final QuestionService questionService;

    public QuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    @GetMapping("/subjects")
    public List<SubjectDto> subjects() {
        return questionService.subjects();
    }

    @GetMapping("/topics")
    public List<TopicDto> topics(@RequestParam(name = "subjectId", required = false) Long subjectId) {
        return questionService.topics(subjectId);
    }

    @GetMapping("/{id}")
    public QuestionDto question(@PathVariable Long id) {
        return questionService.question(id);
    }
}
