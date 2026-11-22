package com.berserkgym.challenge;

import com.berserkgym.challenge.ChallengeDtos.*;
import com.berserkgym.challenge.ChallengeService.Scope;
import com.berserkgym.challenge.ChallengeService.Status;
import com.berserkgym.security.AuthUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/challenges")
public class ChallengeController {

    private final ChallengeService service;

    public ChallengeController(ChallengeService service) {
        this.service = service;
    }

    @GetMapping
    public List<ChallengeDto> list(@AuthenticationPrincipal AuthUser me,
                                   @RequestParam(defaultValue = "ALL") Scope scope,
                                   @RequestParam(defaultValue = "ACTIVE") Status status) {
        return service.list(me, scope, status);
    }

    @GetMapping("/{id}")
    public ChallengeDetail detail(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.detail(me, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChallengeDto create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody CreateChallengeRequest req) {
        return service.create(me, req);
    }

    @PostMapping("/{id}/join")
    public ChallengeDto join(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.join(me, id);
    }

    @DeleteMapping("/{id}/join")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        service.leave(me, id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        service.delete(me, id);
    }
}
