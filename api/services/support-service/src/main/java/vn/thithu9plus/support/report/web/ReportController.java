package vn.thithu9plus.support.report.web;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.support.auth.AuthSupport;
import vn.thithu9plus.support.report.dto.CreateReportRequest;
import vn.thithu9plus.support.report.dto.ReportResponse;
import vn.thithu9plus.support.report.dto.UpdateStatusRequest;
import vn.thithu9plus.support.report.service.ReportService;

import java.util.List;

@RestController
@RequestMapping("/api/support/reports")
public class ReportController {

    private static final String ACCESS_COOKIE = "auth_token";

    private final ReportService reportService;
    private final AuthSupport authSupport;

    public ReportController(ReportService reportService, AuthSupport authSupport) {
        this.reportService = reportService;
        this.authSupport = authSupport;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReportResponse create(@Valid @RequestBody CreateReportRequest req,
                                 @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return reportService.create(authSupport.requireUserId(token), req);
    }

    @GetMapping
    public List<ReportResponse> list(@CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        authSupport.requireAdmin(token);
        return reportService.list();
    }

    @PatchMapping("/{id}")
    public ReportResponse updateStatus(@PathVariable long id,
                                       @Valid @RequestBody UpdateStatusRequest req,
                                       @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        authSupport.requireAdmin(token);
        return reportService.updateStatus(id, req.status());
    }
}
