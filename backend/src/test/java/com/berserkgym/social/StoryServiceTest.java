package com.berserkgym.social;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

import com.berserkgym.common.ApiException;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class StoryServiceTest {

    @Test
    void onlyFollowersOrFriendsCanListSomeonesStories() {
        StoryRepository stories = mock(StoryRepository.class);
        UserRepository users = mock(UserRepository.class);
        FollowRepository follows = mock(FollowRepository.class);
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        User profile = new User();
        profile.setId(2L);
        when(users.findById(2L)).thenReturn(Optional.of(profile));
        when(follows.existsByFollowerIdAndFollowedId(1L, 2L)).thenReturn(false);
        when(friendships.between(1L, 2L)).thenReturn(Optional.empty());

        StoryService service = service(stories, users, friendships, follows);

        assertThatThrownBy(() -> service.list(1L, 2L))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("seguidores y amigos");
        verifyNoInteractions(stories);
    }

    @Test
    void rejectsUnsupportedFilesBeforeUploading() {
        StoryMediaStorage storage = mock(StoryMediaStorage.class);
        StoryService service = service(mock(StoryRepository.class), mock(UserRepository.class),
                mock(FriendshipRepository.class), mock(FollowRepository.class), storage);
        MockMultipartFile file = new MockMultipartFile("media", "story.gif", "image/gif", new byte[] {1, 2, 3});

        assertThatThrownBy(() -> service.create(7L, file, null))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("JPG, PNG o WebP");
        verifyNoInteractions(storage);
    }

    @Test
    void rejectsVideosBeforeUploading() {
        StoryMediaStorage storage = mock(StoryMediaStorage.class);
        StoryService service = service(mock(StoryRepository.class), mock(UserRepository.class),
                mock(FriendshipRepository.class), mock(FollowRepository.class), storage);
        MockMultipartFile file = new MockMultipartFile("media", "story.mp4", "video/mp4", new byte[] {1, 2, 3});

        assertThatThrownBy(() -> service.create(7L, file, null))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("foto JPG, PNG o WebP");
        verifyNoInteractions(storage);
    }

    private static StoryService service(StoryRepository stories, UserRepository users,
                                        FriendshipRepository friendships, FollowRepository follows) {
        return service(stories, users, friendships, follows, mock(StoryMediaStorage.class));
    }

    private static StoryService service(StoryRepository stories, UserRepository users,
                                        FriendshipRepository friendships, FollowRepository follows,
                                        StoryMediaStorage storage) {
        return new StoryService(stories, users, friendships, follows, storage,
                Clock.fixed(Instant.parse("2026-11-24T12:00:00Z"), ZoneOffset.UTC));
    }

}
