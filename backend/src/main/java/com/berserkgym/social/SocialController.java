package com.berserkgym.social;

import com.berserkgym.security.AuthUser;
import com.berserkgym.social.SocialDtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class SocialController {

    private final SocialService service;

    public SocialController(SocialService service) {
        this.service = service;
    }

    @GetMapping("/athletes/search")
    public List<AthleteResult> search(@AuthenticationPrincipal AuthUser me, @RequestParam String q) {
        return service.search(me.id(), q);
    }

    @GetMapping("/friends")
    public FriendsOverview friends(@AuthenticationPrincipal AuthUser me) {
        return service.overview(me.id());
    }

    @PostMapping("/follows/{userId}")
    public void follow(@AuthenticationPrincipal AuthUser me, @PathVariable Long userId) {
        service.follow(me.id(), userId);
    }

    @DeleteMapping("/follows/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unfollow(@AuthenticationPrincipal AuthUser me, @PathVariable Long userId) {
        service.unfollow(me.id(), userId);
    }

    @PostMapping("/friends/requests/{userId}")
    public AthleteResult request(@AuthenticationPrincipal AuthUser me, @PathVariable Long userId) {
        return service.request(me.id(), userId);
    }

    @PostMapping("/friends/{friendshipId}/accept")
    public AthleteResult accept(@AuthenticationPrincipal AuthUser me, @PathVariable Long friendshipId) {
        return service.accept(me.id(), friendshipId);
    }

    @DeleteMapping("/friends/{friendshipId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal AuthUser me, @PathVariable Long friendshipId) {
        service.remove(me.id(), friendshipId);
    }

    @GetMapping("/feed")
    public List<FeedItem> feed(@AuthenticationPrincipal AuthUser me, @RequestParam(defaultValue = "0") int page,
                               @RequestParam(defaultValue = "20") int size) {
        return service.feed(me.id(), page, size);
    }

    @PostMapping("/feed/{sessionId}/like")
    public LikeResult like(@AuthenticationPrincipal AuthUser me, @PathVariable Long sessionId) {
        return service.toggleLike(me.id(), sessionId);
    }

    @GetMapping("/feed/{sessionId}/comments")
    public List<CommentDto> comments(@AuthenticationPrincipal AuthUser me, @PathVariable Long sessionId) {
        return service.comments(me.id(), sessionId);
    }

    @PostMapping("/feed/{sessionId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentDto comment(@AuthenticationPrincipal AuthUser me, @PathVariable Long sessionId,
                              @Valid @RequestBody CommentRequest req) {
        return service.comment(me.id(), sessionId, req.body());
    }

    @DeleteMapping("/comments/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComment(@AuthenticationPrincipal AuthUser me, @PathVariable Long commentId) {
        service.deleteComment(me.id(), commentId);
    }
}
