package vn.thithu9plus.support.community;

import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.common.exception.BusinessException;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.List;

/** Everything under /api/support/community. Signing in is checked for all of it by SignInInterceptor. */
@RestController
@RequestMapping("/api/support/community")
public class CommunityController {

    public record PostBody(String content, List<Long> fileIds) {
    }

    public record CommentBody(String content, Long parentId) {
    }

    public record FileBody(String name, String data) {
    }

    public record ReportBody(String targetType, long targetId, String reason, String description) {
    }

    public record StepBody(String step) {
    }

    public record ReadBody(Long id) {
    }

    private final CommunityAccess access;
    private final PostService posts;
    private final ThreadService threads;
    private final FileService files;
    private final NoticeService notices;
    private final ModerationService moderation;
    private final ReputationService reputation;
    private final MemberDirectory directory;

    public CommunityController(CommunityAccess access, PostService posts, ThreadService threads, FileService files,
                               NoticeService notices, ModerationService moderation, ReputationService reputation,
                               MemberDirectory directory) {
        this.access = access;
        this.posts = posts;
        this.threads = threads;
        this.files = files;
        this.notices = notices;
        this.moderation = moderation;
        this.reputation = reputation;
        this.directory = directory;
    }

    // ---- posts

    @GetMapping("/posts")
    public Views.Page<Views.Post> list(@RequestAttribute(SignInInterceptor.USER) long me,
                                       @RequestParam(required = false) Long author,
                                       @RequestParam(defaultValue = "false") boolean saved,
                                       @RequestParam(defaultValue = "") String state,
                                       @RequestParam(defaultValue = "0") int days,
                                       @RequestParam(defaultValue = "false") boolean popular,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(defaultValue = "10") int size) {
        return posts.list(me, new PostService.Query(author, saved, state, days, popular, page, size));
    }

    @GetMapping("/posts/{id}")
    public Views.Post post(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        Views.Post post = posts.get(me, id);
        posts.viewed(me, id);
        return post;
    }

    @PostMapping("/posts")
    @ResponseStatus(HttpStatus.CREATED)
    public Views.Post create(@RequestAttribute(SignInInterceptor.USER) long me, @RequestBody PostBody body) {
        return posts.create(access.writer(me), body.content(), body.fileIds());
    }

    @PutMapping("/posts/{id}")
    public Views.Post update(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id,
                             @RequestBody PostBody body) {
        return posts.update(access.writer(me), id, body.content(), body.fileIds());
    }

    @DeleteMapping("/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        posts.delete(access.writer(me), id);
    }

    @PutMapping("/posts/{id}/like")
    public Views.Post like(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return posts.like(access.writer(me), id, true);
    }

    @DeleteMapping("/posts/{id}/like")
    public Views.Post unlike(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return posts.like(access.writer(me), id, false);
    }

    @PutMapping("/posts/{id}/save")
    public Views.Post save(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return posts.save(access.writer(me), id, true);
    }

    @DeleteMapping("/posts/{id}/save")
    public Views.Post unsave(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return posts.save(access.writer(me), id, false);
    }

    // ---- answers and comments; each change answers with the post's thread

    @GetMapping("/posts/{id}/answers")
    public List<Views.Answer> answers(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.thread(me, id);
    }

    @PostMapping("/posts/{id}/answers")
    @ResponseStatus(HttpStatus.CREATED)
    public List<Views.Answer> answer(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id,
                                     @RequestBody PostBody body) {
        return threads.create(access.writer(me), id, body.content(), body.fileIds());
    }

    @GetMapping("/me/answers")
    public Views.Page<Views.OwnAnswer> myAnswers(@RequestAttribute(SignInInterceptor.USER) long me,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "10") int size) {
        return threads.own(me, page, size);
    }

    @PutMapping("/answers/{id}")
    public List<Views.Answer> editAnswer(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id,
                                         @RequestBody PostBody body) {
        return threads.update(access.writer(me), id, body.content(), body.fileIds());
    }

    @DeleteMapping("/answers/{id}")
    public List<Views.Answer> deleteAnswer(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.delete(access.writer(me), id);
    }

    @PutMapping("/answers/{id}/like")
    public List<Views.Answer> likeAnswer(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.like(access.writer(me), id, true);
    }

    @DeleteMapping("/answers/{id}/like")
    public List<Views.Answer> unlikeAnswer(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.like(access.writer(me), id, false);
    }

    @PutMapping("/answers/{id}/accept")
    public List<Views.Answer> accept(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.accept(access.writer(me), id, true);
    }

    @DeleteMapping("/answers/{id}/accept")
    public List<Views.Answer> unaccept(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.accept(access.writer(me), id, false);
    }

    @PutMapping("/answers/{id}/verify")
    public List<Views.Answer> verify(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.verify(access.writer(me), id, true);
    }

    @DeleteMapping("/answers/{id}/verify")
    public List<Views.Answer> unverify(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.verify(access.writer(me), id, false);
    }

    @PostMapping("/answers/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public List<Views.Answer> comment(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id,
                                      @RequestBody CommentBody body) {
        return threads.reply(access.writer(me), id, body.content(), body.parentId());
    }

    @PutMapping("/comments/{id}")
    public List<Views.Answer> editComment(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id,
                                          @RequestBody CommentBody body) {
        return threads.editComment(access.writer(me), id, body.content());
    }

    @DeleteMapping("/comments/{id}")
    public List<Views.Answer> deleteComment(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.deleteComment(access.writer(me), id);
    }

    @PutMapping("/comments/{id}/like")
    public List<Views.Answer> likeComment(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.likeComment(access.writer(me), id, true);
    }

    @DeleteMapping("/comments/{id}/like")
    public List<Views.Answer> unlikeComment(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return threads.likeComment(access.writer(me), id, false);
    }

    // ---- files

    @PostMapping("/files")
    @ResponseStatus(HttpStatus.CREATED)
    public Views.FileView upload(@RequestAttribute(SignInInterceptor.USER) long me, @RequestBody FileBody body) {
        return files.upload(access.writer(me).id(), body.name(), body.data());
    }

    @GetMapping("/files/{id}")
    public ResponseEntity<byte[]> file(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        Member viewer = directory.members(List.of(me)).get(me);
        FileService.Download file = files.open(me, viewer != null && viewer.admin(), id);
        ResponseEntity.BodyBuilder response = ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(file.type()));
        if (!file.type().startsWith("image/")) {
            response.header(HttpHeaders.CONTENT_DISPOSITION,
                    ContentDisposition.attachment().filename(file.name(), StandardCharsets.UTF_8).build().toString());
        }
        return response.body(file.bytes());
    }

    // ---- members

    @GetMapping("/overview")
    public Views.Overview overview(@RequestAttribute(SignInInterceptor.USER) long me) {
        return new Views.Overview(reputation.top(me), posts.featured(me));
    }

    @GetMapping("/members/{id}")
    public Views.Profile member(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return reputation.profile(me, id);
    }

    @GetMapping("/members/{id}/avatar")
    public ResponseEntity<byte[]> avatar(@PathVariable long id) {
        String data = directory.avatar(id).orElse("");
        int comma = data.indexOf(";base64,");
        if (comma < 0 || !data.startsWith("data:image/")) {
            throw new BusinessException(404, "NO_AVATAR", "Không có ảnh đại diện");
        }
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(data.substring("data:".length(), comma)))
                .body(Base64.getDecoder().decode(data.substring(comma + ";base64,".length())));
    }

    // ---- notices

    @GetMapping("/notifications")
    public Views.Feed notifications(@RequestAttribute(SignInInterceptor.USER) long me) {
        return notices.feed(me);
    }

    @PostMapping("/notifications/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@RequestAttribute(SignInInterceptor.USER) long me, @RequestBody(required = false) ReadBody body) {
        notices.markRead(me, body == null ? null : body.id());
    }

    // ---- reports and moderation

    @PostMapping("/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public void report(@RequestAttribute(SignInInterceptor.USER) long me, @RequestBody ReportBody body) {
        moderation.report(access.writer(me), body.targetType(), body.targetId(), body.reason(), body.description());
    }

    @GetMapping("/moderation/reports")
    public List<Views.Report> reports(@RequestAttribute(SignInInterceptor.USER) long me,
                                      @RequestParam(defaultValue = "true") boolean open) {
        access.admin(me);
        return moderation.reports(open);
    }

    @PostMapping("/moderation/reports/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void moderate(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id, @RequestBody StepBody body) {
        moderation.moderate(access.admin(me), id, body.step());
    }

    @GetMapping("/moderation/log")
    public List<Views.LogEntry> log(@RequestAttribute(SignInInterceptor.USER) long me) {
        access.admin(me);
        return moderation.log();
    }
}
