package vn.thithu9plus.document.web;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.document.auth.AuthSupport;
import vn.thithu9plus.document.dto.DocumentResponse;
import vn.thithu9plus.document.service.DocumentService;
import vn.thithu9plus.document.service.DownloadFile;

import java.util.List;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private static final String ACCESS_COOKIE = "auth_token";

    private final DocumentService documentService;
    private final AuthSupport authSupport;

    public DocumentController(DocumentService documentService, AuthSupport authSupport) {
        this.documentService = documentService;
        this.authSupport = authSupport;
    }

    /**
     * Without {@code page} this is every matching document. With it, one page, and the
     * number of matches comes in {@code X-Total-Count}. {@code sort}: newest (default),
     * downloads, views or title.
     */
    @GetMapping
    public ResponseEntity<List<DocumentResponse>> list(
            @RequestParam(name = "subject", required = false) String subject,
            @RequestParam(name = "q", required = false) String keyword,
            @RequestParam(name = "grade", required = false) Integer grade,
            @RequestParam(name = "type", required = false) String type,
            @RequestParam(name = "sort", required = false) String sort,
            @RequestParam(name = "page", required = false) Integer page,
            @RequestParam(name = "size", defaultValue = "6") int size) {
        Page<DocumentResponse> found = documentService.list(subject, keyword, grade, type, sort, page, size);
        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(found.getTotalElements()))
                .body(found.getContent());
    }

    @GetMapping("/{id}/related")
    public List<DocumentResponse> related(@PathVariable long id) {
        return documentService.related(id);
    }

    @PostMapping("/{id}/view")
    public ResponseEntity<Void> view(@PathVariable long id) {
        documentService.view(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}")
    public DocumentResponse get(@PathVariable long id) {
        return documentService.get(id);
    }

    /** {@code ?inline=1} shows the PDF in the browser and does not count as a download. */
    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable long id,
                                             @RequestParam(name = "inline", defaultValue = "false") boolean inline) {
        DownloadFile file = inline ? documentService.preview(id) : documentService.download(id);
        Resource resource = new FileSystemResource(file.path());
        if (!resource.exists()) {
            throw new BusinessException(404, "FILE_MISSING", "Tệp không tồn tại");
        }
        // Uploads keep the content type the client sent, so inline always answers as PDF:
        // a mislabelled file must not be rendered as a web page on our own origin.
        MediaType type = inline || file.contentType() == null
                ? MediaType.APPLICATION_PDF
                : MediaType.parseMediaType(file.contentType());
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, (inline ? "inline" : "attachment") + "; filename=\"" + file.downloadName() + "\"")
                .body(resource);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DocumentResponse upload(@RequestParam(name = "file", required = false) MultipartFile file,
                                   @RequestParam(name = "title", required = false) String title,
                                   @RequestParam(name = "subject", required = false) String subject,
                                   @RequestParam(name = "topic", required = false) String topic,
                                   @RequestParam(name = "description", required = false) String description,
                                   @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        long adminId = authSupport.requireAdmin(token);
        return documentService.upload(adminId, title, subject, topic, description, file);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id,
                                       @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        authSupport.requireAdmin(token);
        documentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
