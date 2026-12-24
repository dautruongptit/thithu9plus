package vn.thithu9plus.question.web;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.question.dto.DrawRequest;
import vn.thithu9plus.question.dto.QuestionDto;
import vn.thithu9plus.question.service.QuestionService;

import java.util.List;

/**
 * Service-to-service endpoints (guarded by x-internal-token via InternalTokenFilter).
 */
@RestController
@RequestMapping("/internal/questions")
public class InternalQuestionController {

    private final QuestionService questionService;

    public InternalQuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    /** Draw random questions (with options + correctness) for exam-service. */
    @PostMapping("/draw")
    public List<QuestionDto> draw(@Valid @RequestBody DrawRequest request) {
        return questionService.draw(request);
    }

    /** Fetch questions by ids (for grading / showing solutions). */
    @GetMapping
    public List<QuestionDto> byIds(@RequestParam("ids") List<Long> ids) {
        return questionService.byIds(ids);
    }
}
