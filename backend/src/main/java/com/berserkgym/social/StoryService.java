package com.berserkgym.social;

import com.berserkgym.common.ApiException;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class StoryService {

    public static final long MAX_IMAGE_BYTES = 30L * 1024 * 1024;
    private static final List<String> IMAGE_TYPES = List.of("image/jpeg", "image/png", "image/webp");

    private final StoryRepository stories;
    private final UserRepository users;
    private final FriendshipRepository friendships;
    private final FollowRepository follows;
    private final StoryMediaStorage storage;
    private final Clock clock;

    public StoryService(StoryRepository stories, UserRepository users, FriendshipRepository friendships,
                        FollowRepository follows, StoryMediaStorage storage, Clock clock) {
        this.stories = stories;
        this.users = users;
        this.friendships = friendships;
        this.follows = follows;
        this.storage = storage;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<StoryView> list(Long viewerId, Long profileId) {
        User profile = users.findById(profileId).filter(User::isEnabled).filter(User::hasAthleteAccess)
                .orElseThrow(() -> ApiException.notFound("Perfil"));
        if (!viewerId.equals(profileId) && !follows.existsByFollowerIdAndFollowedId(viewerId, profileId)
                && friendships.between(viewerId, profileId)
                        .filter(friend -> friend.getStatus() == Friendship.Status.ACCEPTED).isEmpty()) {
            throw ApiException.forbidden("Las historias solo son visibles para seguidores y amigos");
        }
        return stories.findByUserIdOrderByCreatedAtDesc(profileId).stream()
                .map(story -> view(story, storage.signedUrl(story.getStoragePath()))).toList();
    }

    @Transactional
    public StoryView create(Long userId, MultipartFile media, String caption) {
        if (media == null || media.isEmpty()) {
            throw ApiException.badRequest("STORY_MEDIA_REQUIRED", "Selecciona una foto");
        }
        if (media.getSize() > MAX_IMAGE_BYTES) {
            throw ApiException.badRequest("STORY_IMAGE_TOO_LARGE", "La foto de la historia no puede superar 30 MB");
        }
        if (caption != null && caption.length() > 300) {
            throw ApiException.badRequest("STORY_CAPTION_TOO_LONG", "El texto de la historia no puede superar 300 caracteres");
        }
        String contentType = media.getContentType() == null ? "" : media.getContentType().toLowerCase(Locale.ROOT);
        if (!IMAGE_TYPES.contains(contentType)) {
            throw ApiException.badRequest("INVALID_STORY_IMAGE", "Usa una foto JPG, PNG o WebP");
        }
        String extension = switch (contentType) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            default -> "webp";
        };
        byte[] content;
        try {
            content = media.getBytes();
        } catch (java.io.IOException e) {
            throw ApiException.badRequest("STORY_UPLOAD_FAILED", "No se pudo leer el archivo de la historia");
        }
        if (!validImage(contentType, content)) {
            throw ApiException.badRequest("INVALID_STORY_IMAGE", "El archivo no coincide con el formato de imagen seleccionado");
        }
        String path = userId + "/" + UUID.randomUUID() + "." + extension;
        storage.upload(path, content, contentType);
        User user = users.findById(userId).filter(User::isEnabled).filter(User::hasAthleteAccess)
                .orElseThrow(() -> ApiException.notFound("Usuario"));
        Story story = new Story();
        story.setUser(user);
        story.setStoragePath(path);
        story.setMediaType(Story.MediaType.IMAGE);
        story.setCaption(caption == null || caption.isBlank() ? null : caption.trim());
        story.setCreatedAt(clock.instant());
        stories.save(story);
        return view(story, storage.signedUrl(path));
    }

    @Transactional
    public void delete(Long userId, Long storyId) {
        Story story = stories.findById(storyId).orElseThrow(() -> ApiException.notFound("Historia"));
        if (!story.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("Solo puedes borrar tus propias historias");
        }
        storage.delete(story.getStoragePath());
        stories.delete(story);
    }

    private static StoryView view(Story story, String url) {
        return new StoryView(story.getId(), story.getUser().getId(), story.getMediaType(), url,
                story.getCaption(), story.getCreatedAt());
    }

    private static boolean validImage(String contentType, byte[] content) {
        if ("image/jpeg".equals(contentType)) {
            return content.length >= 3 && (content[0] & 0xff) == 0xff
                    && (content[1] & 0xff) == 0xd8 && (content[2] & 0xff) == 0xff;
        }
        if ("image/png".equals(contentType)) {
            byte[] signature = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10};
            return content.length >= signature.length
                    && java.util.Arrays.equals(signature, java.util.Arrays.copyOf(content, signature.length));
        }
        if ("image/webp".equals(contentType)) {
            return content.length >= 12 && content[0] == 'R' && content[1] == 'I'
                    && content[2] == 'F' && content[3] == 'F'
                    && content[8] == 'W' && content[9] == 'E' && content[10] == 'B' && content[11] == 'P';
        }
        return false;
    }

    public record StoryView(Long id, Long userId, Story.MediaType mediaType, String mediaUrl,
                            String caption, java.time.Instant createdAt) {}
}
