package com.berserkgym.social;

import com.berserkgym.security.AuthUser;
import com.berserkgym.social.StoryService.StoryView;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class StoryController {

    private final StoryService stories;

    public StoryController(StoryService stories) {
        this.stories = stories;
    }

    @GetMapping("/profiles/{profileId}/stories")
    public List<StoryView> list(@AuthenticationPrincipal AuthUser me, @PathVariable Long profileId) {
        return stories.list(me.id(), profileId);
    }

    @PostMapping(path = "/stories", consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public StoryView create(@AuthenticationPrincipal AuthUser me, @RequestPart("media") MultipartFile media,
                            @RequestParam(required = false) @Size(max = 300) String caption) {
        return stories.create(me.id(), media, caption);
    }

    @DeleteMapping("/stories/{storyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long storyId) {
        stories.delete(me.id(), storyId);
    }
}
