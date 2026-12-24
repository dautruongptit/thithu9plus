package vn.thithu9plus.support.upload.web;

import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import vn.thithu9plus.support.auth.AuthSupport;
import vn.thithu9plus.support.upload.UploadService;
import vn.thithu9plus.support.upload.dto.UploadResponse;

@RestController
@RequestMapping("/api/support/uploads")
public class UploadController {

    private static final String ACCESS_COOKIE = "auth_token";

    private final UploadService uploadService;
    private final AuthSupport authSupport;

    public UploadController(UploadService uploadService, AuthSupport authSupport) {
        this.uploadService = uploadService;
        this.authSupport = authSupport;
    }

    @PostMapping
    public UploadResponse upload(@RequestParam("file") MultipartFile file,
                                 @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        authSupport.requireUserId(token);
        String name = uploadService.store(file);
        return new UploadResponse(name, "/uploads/" + name);
    }
}
