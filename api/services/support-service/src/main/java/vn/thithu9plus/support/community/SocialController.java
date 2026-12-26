package vn.thithu9plus.support.community;

import org.springframework.http.HttpStatus;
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

import java.util.List;
import java.util.Map;

/**
 * Everything under /api/support/social: friends, blocking and messages. Signing in is checked for all of
 * it by SignInInterceptor. A suspended or locked account may still read, leave and block, but not send.
 */
@RestController
@RequestMapping("/api/support/social")
public class SocialController {

    public record MessageBody(String text, Long fileId, Long postId, Long replyToId) {
    }

    public record StateBody(Boolean pinned, Boolean unread, Boolean hidden) {
    }

    private final CommunityAccess access;
    private final FriendService friends;
    private final ChatService chats;

    public SocialController(CommunityAccess access, FriendService friends, ChatService chats) {
        this.access = access;
        this.friends = friends;
        this.chats = chats;
    }

    @GetMapping("/counts")
    public Views.Counts counts(@RequestAttribute(SignInInterceptor.USER) long me) {
        return new Views.Counts(friends.waiting(me), chats.waiting(me));
    }

    // ---- members and friends

    @GetMapping("/members")
    public List<Views.Person> search(@RequestAttribute(SignInInterceptor.USER) long me,
                                     @RequestParam(defaultValue = "") String q) {
        return friends.search(me, q);
    }

    @GetMapping("/members/{id}")
    public Views.Relation relation(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return friends.relationWith(me, id);
    }

    @GetMapping("/friends")
    public List<Views.Person> friendList(@RequestAttribute(SignInInterceptor.USER) long me,
                                         @RequestParam(required = false) Long user) {
        return friends.friends(me, user == null ? me : user);
    }

    @DeleteMapping("/friends/{id}")
    public Views.Relation unfriend(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return friends.unfriend(me, id);
    }

    @GetMapping("/requests")
    public Views.Requests requests(@RequestAttribute(SignInInterceptor.USER) long me) {
        return friends.requests(me);
    }

    @GetMapping("/suggestions")
    public List<Views.Person> suggestions(@RequestAttribute(SignInInterceptor.USER) long me) {
        return friends.suggestions(me);
    }

    @PutMapping("/requests/{id}")
    public Views.Relation request(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return friends.request(access.writer(me), id);
    }

    @DeleteMapping("/requests/{id}")
    public Views.Relation cancel(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return friends.cancel(me, id);
    }

    @PostMapping("/requests/{id}/accept")
    public Views.Relation accept(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return friends.accept(access.writer(me), id);
    }

    @PostMapping("/requests/{id}/decline")
    public Views.Relation decline(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return friends.decline(me, id);
    }

    // ---- blocking and privacy

    @GetMapping("/blocks")
    public List<Views.Person> blocked(@RequestAttribute(SignInInterceptor.USER) long me) {
        return friends.blocked(me);
    }

    @PutMapping("/blocks/{id}")
    public Views.Relation block(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return friends.block(me, id);
    }

    @DeleteMapping("/blocks/{id}")
    public Views.Relation unblock(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        return friends.unblock(me, id);
    }

    @GetMapping("/settings")
    public Views.Settings settings(@RequestAttribute(SignInInterceptor.USER) long me) {
        return friends.settings(me);
    }

    @PutMapping("/settings")
    public Views.Settings saveSettings(@RequestAttribute(SignInInterceptor.USER) long me, @RequestBody Views.Settings body) {
        return friends.saveSettings(me, body);
    }

    // ---- messages

    @GetMapping("/conversations")
    public List<Views.Conversation> inbox(@RequestAttribute(SignInInterceptor.USER) long me) {
        return chats.inbox(me);
    }

    @PutMapping("/conversations/with/{userId}")
    public Map<String, Long> open(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long userId) {
        return Map.of("id", chats.open(me, userId));
    }

    @GetMapping("/conversations/{id}")
    public Views.Chat chat(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id,
                           @RequestParam(defaultValue = "30") int size) {
        return chats.chat(me, id, size);
    }

    @PostMapping("/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public Views.Message send(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id,
                              @RequestBody MessageBody body) {
        return chats.send(access.writer(me), id, body.text(), body.fileId(), body.postId(), body.replyToId());
    }

    @PostMapping("/conversations/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        chats.read(me, id);
    }

    @PutMapping("/conversations/{id}/state")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void state(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id,
                      @RequestBody StateBody body) {
        chats.change(me, id, body.pinned(), body.unread(), body.hidden());
    }

    @PostMapping("/messages/{id}/recall")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void recall(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        chats.recall(me, id);
    }

    @DeleteMapping("/messages/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestAttribute(SignInInterceptor.USER) long me, @PathVariable long id) {
        chats.deleteForMe(me, id);
    }
}
