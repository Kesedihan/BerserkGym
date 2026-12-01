package com.berserkgym.social;

import com.berserkgym.access.AccessConfigurationService;
import com.berserkgym.common.ApiException;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.util.List;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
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
    private final StoryCollectionRepository collections;
    private final AccessConfigurationService configuration;
    private final StoryMediaStorage storage;
    private final Clock clock;

    public StoryService(StoryRepository stories, UserRepository users, FriendshipRepository friendships,
                        FollowRepository follows, StoryCollectionRepository collections,
                        AccessConfigurationService configuration, StoryMediaStorage storage, Clock clock) {
        this.stories = stories;
        this.users = users;
        this.friendships = friendships;
        this.follows = follows;
        this.collections = collections;
        this.configuration = configuration;
        this.storage = storage;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<StoryView> list(Long viewerId, Long profileId) {
        requireStoriesEnabled();
        requireCanView(viewerId, profileId);
        return stories.findByUserIdOrderByCreatedAtDesc(profileId).stream()
                .map(story -> view(story, storage.signedUrl(story.getStoragePath()))).toList();
    }

    @Transactional(readOnly = true)
    public List<StoryCollectionView> listCollections(Long viewerId, Long profileId) {
        requireStoriesEnabled();
        requireCanView(viewerId, profileId);
        return collections.findByUserIdOrderByCreatedAtDesc(profileId).stream()
                .map(this::collectionView).toList();
    }

    @Transactional
    public StoryCollectionView createCollection(Long userId, String name, List<Long> storyIds) {
        requireStoriesEnabled();
        User user = users.findById(userId).filter(User::isEnabled).filter(User::hasAthleteAccess)
                .orElseThrow(() -> ApiException.notFound("Usuario"));
        String normalizedName = normalizeCollectionName(name);
        StoryCollection collection = new StoryCollection();
        collection.setUser(user);
        collection.setName(normalizedName);
        collection.setCreatedAt(clock.instant());
        collection.setStories(ownedStories(userId, storyIds));
        return collectionView(collections.save(collection));
    }

    @Transactional
    public StoryCollectionView updateCollection(Long userId, Long collectionId, String name, List<Long> storyIds) {
        requireStoriesEnabled();
        StoryCollection collection = collections.findByIdAndUserId(collectionId, userId)
                .orElseThrow(() -> ApiException.notFound("Lista de historias"));
        collection.setName(normalizeCollectionName(name));
        collection.setStories(ownedStories(userId, storyIds));
        return collectionView(collection);
    }

    @Transactional
    public void deleteCollection(Long userId, Long collectionId) {
        requireStoriesEnabled();
        StoryCollection collection = collections.findByIdAndUserId(collectionId, userId)
                .orElseThrow(() -> ApiException.notFound("Lista de historias"));
        collections.delete(collection);
    }

    @Transactional
    public void replaceStoryCollections(Long userId, Long storyId, List<Long> collectionIds) {
        requireStoriesEnabled();
        Story story = stories.findById(storyId).orElseThrow(() -> ApiException.notFound("Historia"));
        if (!story.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("Solo puedes organizar tus propias historias");
        }
        if (collectionIds == null) throw invalidCollectionSelection();

        Set<Long> requestedIds = new LinkedHashSet<>(collectionIds);
        if (requestedIds.size() != collectionIds.size() || requestedIds.contains(null)) {
            throw invalidCollectionSelection();
        }
        List<StoryCollection> userCollections = collections.findByUserIdOrderByCreatedAtDesc(userId);
        Set<Long> ownedIds = userCollections.stream().map(StoryCollection::getId)
                .collect(java.util.stream.Collectors.toSet());
        if (!ownedIds.containsAll(requestedIds)) {
            throw invalidCollectionSelection();
        }

        for (StoryCollection collection : userCollections) {
            if (requestedIds.contains(collection.getId())) {
                collection.getStories().add(story);
            } else {
                collection.getStories().remove(story);
            }
        }
    }

    @Transactional
    public StoryView create(Long userId, MultipartFile media, String caption) {
        requireStoriesEnabled();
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
        requireStoriesEnabled();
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

    private StoryCollectionView collectionView(StoryCollection collection) {
        return new StoryCollectionView(collection.getId(), collection.getUser().getId(), collection.getName(),
                collection.getStories().stream()
                        .map(story -> view(story, storage.signedUrl(story.getStoragePath())))
                        .toList());
    }

    private void requireCanView(Long viewerId, Long profileId) {
        users.findById(profileId).filter(User::isEnabled).filter(User::hasAthleteAccess)
                .orElseThrow(() -> ApiException.notFound("Perfil"));
        if (!viewerId.equals(profileId) && !follows.existsByFollowerIdAndFollowedId(viewerId, profileId)
                && friendships.between(viewerId, profileId)
                        .filter(friend -> friend.getStatus() == Friendship.Status.ACCEPTED).isEmpty()) {
            throw ApiException.forbidden("Las historias solo son visibles para seguidores y amigos");
        }
    }

    private void requireStoriesEnabled() {
        if (!configuration.storiesEnabled()) {
            throw ApiException.notFound("Historias");
        }
    }

    private Set<Story> ownedStories(Long userId, List<Long> storyIds) {
        if (storyIds == null || storyIds.isEmpty()) return new LinkedHashSet<>();
        if (storyIds.stream().anyMatch(Objects::isNull)) throw invalidCollectionSelection();
        Set<Long> requestedIds = new LinkedHashSet<>(storyIds);
        if (requestedIds.size() != storyIds.size()) throw invalidCollectionSelection();
        List<Story> selected = stories.findAllById(requestedIds);
        if (selected.size() != requestedIds.size()
                || selected.stream().anyMatch(story -> !story.getUser().getId().equals(userId))) {
            throw invalidCollectionSelection();
        }
        return new LinkedHashSet<>(selected);
    }

    private static String normalizeCollectionName(String name) {
        if (name == null || name.isBlank() || name.trim().length() > 60) {
            throw ApiException.badRequest("INVALID_STORY_COLLECTION", "El nombre debe tener entre 1 y 60 caracteres");
        }
        return name.trim();
    }

    private static ApiException invalidCollectionSelection() {
        return ApiException.badRequest("INVALID_STORY_COLLECTION", "La lista contiene historias o colecciones inválidas");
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

    public record StoryCollectionView(Long id, Long userId, String name, List<StoryView> stories) {}
}
