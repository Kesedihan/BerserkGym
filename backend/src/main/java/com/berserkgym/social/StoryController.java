package com.berserkgym.social;

import com.berserkgym.security.AuthUser;
import com.berserkgym.social.StoryService.StoryCollectionView;
import com.berserkgym.social.StoryService.StoryView;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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

    @GetMapping("/profiles/{profileId}/story-collections")
    public List<StoryCollectionView> listCollections(@AuthenticationPrincipal AuthUser me,
                                                       @PathVariable Long profileId) {
        return stories.listCollections(me.id(), profileId);
    }

    @PostMapping("/story-collections")
    @ResponseStatus(HttpStatus.CREATED)
    public StoryCollectionView createCollection(@AuthenticationPrincipal AuthUser me,
                                                @Valid @RequestBody CreateStoryCollectionRequest request) {
        return stories.createCollection(me.id(), request.name(), request.storyIds());
    }

    @PutMapping("/story-collections/{collectionId}")
    public StoryCollectionView updateCollection(@AuthenticationPrincipal AuthUser me,
                                                @PathVariable Long collectionId,
                                                @Valid @RequestBody UpdateStoryCollectionRequest request) {
        return stories.updateCollection(me.id(), collectionId, request.name(), request.storyIds());
    }

    @PutMapping("/stories/{storyId}/collections")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void replaceStoryCollections(@AuthenticationPrincipal AuthUser me, @PathVariable Long storyId,
                                        @Valid @RequestBody CollectionIdsRequest request) {
        stories.replaceStoryCollections(me.id(), storyId, request.collectionIds());
    }

    @DeleteMapping("/story-collections/{collectionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCollection(@AuthenticationPrincipal AuthUser me, @PathVariable Long collectionId) {
        stories.deleteCollection(me.id(), collectionId);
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

    public record CreateStoryCollectionRequest(@NotBlank @Size(max = 60) String name, List<Long> storyIds) {}

    public record UpdateStoryCollectionRequest(@NotBlank @Size(max = 60) String name,
                                               @NotNull List<@NotNull Long> storyIds) {}

    public record CollectionIdsRequest(@NotNull List<@NotNull Long> collectionIds) {}
}
