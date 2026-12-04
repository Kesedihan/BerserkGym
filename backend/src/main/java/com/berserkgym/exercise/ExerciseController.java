package com.berserkgym.exercise;

import com.berserkgym.common.ApiException;
import com.berserkgym.common.FuzzyTextSearch;
import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.equipment.EquipmentRepository;
import com.berserkgym.security.AuthUser;
import com.berserkgym.social.StoryMediaStorage;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.io.IOException;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** RF-07 pestaña "Ejercicios" / HU-04: catálogo filtrable por músculo, máquina y disponibilidad. */
@RestController
public class ExerciseController {

    static final long MAX_VIDEO_BYTES = 30L * 1024 * 1024;
    private static final List<String> VIDEO_TYPES = List.of("video/mp4", "video/webm", "video/quicktime");

    private final ExerciseRepository exercises;
    private final EquipmentRepository equipment;
    private final StoryMediaStorage mediaStorage;
    private final ExerciseVideoTranscoder videoTranscoder;

    public ExerciseController(ExerciseRepository exercises, EquipmentRepository equipment, StoryMediaStorage mediaStorage,
                              ExerciseVideoTranscoder videoTranscoder) {
        this.exercises = exercises;
        this.equipment = equipment;
        this.mediaStorage = mediaStorage;
        this.videoTranscoder = videoTranscoder;
    }

    public enum Availability { ALL, AVAILABLE, UNAVAILABLE }

    public record ExerciseFilters(List<MuscleGroup> muscleGroups, List<String> equipmentTypes) {}

    public record ExerciseRequest(@NotBlank @jakarta.validation.constraints.Size(max = 150) String name,
                                  @NotNull MuscleGroup muscleGroup, @NotNull Mechanic mechanic,
                                  @NotBlank String equipmentType, Long equipmentId, Long alternativeId,
                                  Exercise.LiftKey liftKey, String description, @Size(max = 6000) String instructionsEs,
                                  @Size(max = ImageDataUrls.MAX_WORKOUT_DATA_URL_CHARS) String imageUrl,
                                  @Size(max = 3) List<@NotNull @Size(max = ImageDataUrls.MAX_WORKOUT_DATA_URL_CHARS) String> imageUrls,
                                  @Size(max = 2048) String videoUrl,
                                  Boolean rankable) {}

    public record BulkDeactivateRequest(@NotEmpty @Size(max = 5000) List<@NotNull @Positive Long> exerciseIds) {}

    @GetMapping("/api/exercises")
    @Transactional(readOnly = true)
    public List<ExerciseDto> list(@RequestParam(required = false) MuscleGroup muscle,
                                  @RequestParam(required = false) String equipmentType,
                                  @RequestParam(defaultValue = "ALL") Availability status,
                                  @RequestParam(required = false) String q) {
        return exercises.findAllActiveWithEquipment().stream()
                .filter(e -> muscle == null || e.getMuscleGroup() == muscle)
                .filter(e -> equipmentType == null || equipmentType.isBlank() || e.getEquipmentType().equalsIgnoreCase(equipmentType))
                .filter(e -> status == Availability.ALL || (status == Availability.AVAILABLE) == e.isAvailable())
                .filter(e -> FuzzyTextSearch.matches(q, e.getName(), e.getEquipmentType(), e.getTarget(),
                        e.getEquipment() == null ? null : e.getEquipment().getCode()))
                .map(ExerciseDto::summary)
                .toList();
    }

    @GetMapping("/api/exercises/filters")
    @Transactional(readOnly = true)
    public ExerciseFilters filters() {
        var all = exercises.findAllActiveWithEquipment();
        return new ExerciseFilters(List.of(MuscleGroup.values()),
                all.stream().map(Exercise::getEquipmentType).distinct().sorted().toList());
    }

    @GetMapping("/api/exercises/{id}")
    @Transactional(readOnly = true)
    public ExerciseDto get(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return exercises.findById(id)
                .filter(Exercise::isActive)
                .map(ExerciseDto::of)
                .orElseThrow(() -> ApiException.notFound("Ejercicio"));
    }

    @GetMapping("/api/exercises/{id}/video")
    public ResponseEntity<Void> video(@PathVariable Long id) {
        Exercise exercise = exercises.findById(id).orElseThrow(() -> ApiException.notFound("Ejercicio"));
        if (exercise.getVideoPath() == null || exercise.getVideoPath().isBlank()) {
            throw ApiException.notFound("Video del ejercicio");
        }
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(mediaStorage.signedUrl(exercise.getVideoPath())))
                .build();
    }

    @PostMapping("/api/admin/exercises")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ExerciseDto create(@Valid @RequestBody ExerciseRequest req) {
        Exercise e = new Exercise();
        apply(e, req);
        return ExerciseDto.of(exercises.save(e));
    }

    @PutMapping("/api/admin/exercises/{id}")
    @Transactional
    public ExerciseDto update(@PathVariable Long id, @Valid @RequestBody ExerciseRequest req) {
        Exercise e = exercises.findById(id).orElseThrow(() -> ApiException.notFound("Ejercicio"));
        apply(e, req);
        return ExerciseDto.of(e);
    }

    @DeleteMapping("/api/admin/exercises/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deactivate(@PathVariable Long id) {
        exercises.findById(id).orElseThrow(() -> ApiException.notFound("Ejercicio")).setActive(false);
    }

    @DeleteMapping("/api/admin/exercises")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deactivateMany(@Valid @RequestBody BulkDeactivateRequest req) {
        List<Long> ids = req.exerciseIds().stream().distinct().toList();
        List<Exercise> selected = exercises.findAllById(ids);
        if (selected.size() != ids.size()) {
            throw ApiException.badRequest("EXERCISES_NOT_FOUND", "Uno o varios ejercicios seleccionados ya no existen");
        }
        selected.forEach(exercise -> exercise.setActive(false));
    }

    @PostMapping(path = "/api/admin/exercises/{id}/video", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ExerciseDto uploadVideo(@PathVariable Long id, @RequestPart("video") MultipartFile video) {
        Exercise exercise = exercises.findById(id).orElseThrow(() -> ApiException.notFound("Ejercicio"));
        if (video == null || video.isEmpty()) {
            throw ApiException.badRequest("EXERCISE_VIDEO_REQUIRED", "Selecciona un video");
        }
        if (video.getSize() > MAX_VIDEO_BYTES) {
            throw ApiException.badRequest("EXERCISE_VIDEO_TOO_LARGE", "El video no puede superar 30 MB");
        }
        String contentType = video.getContentType() == null ? "" : video.getContentType().toLowerCase(Locale.ROOT);
        if (!VIDEO_TYPES.contains(contentType)) {
            throw ApiException.badRequest("INVALID_EXERCISE_VIDEO", "Usa un video MP4, WebM o QuickTime");
        }

        byte[] content;
        try {
            content = video.getBytes();
        } catch (IOException e) {
            throw ApiException.badRequest("EXERCISE_VIDEO_UPLOAD_FAILED", "No se pudo leer el video");
        }
        if (!validVideo(contentType, content)) {
            throw ApiException.badRequest("INVALID_EXERCISE_VIDEO", "El archivo no coincide con el formato de video seleccionado");
        }

        ExerciseVideoTranscoder.TranscodedVideo optimized = videoTranscoder.compress(content, contentType);
        String path = "exercise-videos/" + UUID.randomUUID() + "." + optimized.extension();
        mediaStorage.upload(path, optimized.content(), optimized.contentType());
        String previousPath = exercise.getVideoPath();
        exercise.setVideoPath(path);
        exercise.setVideoUrl(null);
        if (previousPath != null && !previousPath.equals(path)) {
            mediaStorage.delete(previousPath);
        }
        return ExerciseDto.of(exercise);
    }

    @DeleteMapping("/api/admin/exercises/{id}/video")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteVideo(@PathVariable Long id) {
        Exercise exercise = exercises.findById(id).orElseThrow(() -> ApiException.notFound("Ejercicio"));
        if (exercise.getVideoPath() != null) {
            mediaStorage.delete(exercise.getVideoPath());
            exercise.setVideoPath(null);
        }
    }

    private void apply(Exercise e, ExerciseRequest req) {
        if (req.muscleGroup() != MuscleGroup.CARDIO
                && !MuscleGroup.rankableGroups().contains(req.muscleGroup())) {
            throw ApiException.badRequest("INVALID_MUSCLE_GROUP", "Selecciona un músculo específico para este ejercicio");
        }
        if (req.muscleGroup() == MuscleGroup.CARDIO && Boolean.TRUE.equals(req.rankable())) {
            throw ApiException.badRequest("INVALID_RANKING", "Los ejercicios de cardio no suman rangos musculares");
        }
        ImageDataUrls.validateReference(req.imageUrl(), ImageDataUrls.MAX_WORKOUT_UPLOAD_BYTES);
        List<String> imageUrls = req.imageUrls() == null ? new ArrayList<>()
                : req.imageUrls().stream().filter(url -> url != null && !url.isBlank())
                        .collect(java.util.stream.Collectors.toCollection(ArrayList::new));
        if (imageUrls.isEmpty() && req.imageUrl() != null && !req.imageUrl().isBlank()) {
            imageUrls.add(req.imageUrl());
        }
        imageUrls.forEach(url -> ImageDataUrls.validateReference(url, ImageDataUrls.MAX_WORKOUT_UPLOAD_BYTES));
        String videoUrl = validatedVideoUrl(req.videoUrl());
        e.setName(req.name().trim());
        e.setMuscleGroup(req.muscleGroup());
        e.setMechanic(req.mechanic());
        e.setEquipmentType(req.equipmentType().trim());
        e.setEquipment(req.equipmentId() == null ? null
                : equipment.findById(req.equipmentId()).orElseThrow(() -> ApiException.notFound("Equipo")));
        e.setAlternative(req.alternativeId() == null ? null
                : exercises.findById(req.alternativeId()).orElseThrow(() -> ApiException.notFound("Ejercicio alternativo")));
        e.setLiftKey(req.liftKey());
        e.setDescription(req.description());
        if (req.instructionsEs() != null) {
            e.setInstructionsEs(req.instructionsEs().isBlank() ? null : req.instructionsEs().trim());
        }
        e.setImageUrls(imageUrls.isEmpty() ? null : String.join("|", imageUrls));
        e.setImageUrl(imageUrls.isEmpty() ? null : imageUrls.get(0));
        if (videoUrl != null && e.getVideoPath() != null) {
            mediaStorage.delete(e.getVideoPath());
            e.setVideoPath(null);
        }
        e.setVideoUrl(videoUrl);
        e.setRankable(req.muscleGroup() != MuscleGroup.CARDIO && (req.rankable() == null || req.rankable()));
    }

    static boolean validVideo(String contentType, byte[] content) {
        if (contentType.equals("video/webm")) {
            return content.length >= 4
                    && (content[0] & 0xff) == 0x1a && (content[1] & 0xff) == 0x45
                    && (content[2] & 0xff) == 0xdf && (content[3] & 0xff) == 0xa3;
        }
        return content.length >= 8 && content[4] == 'f' && content[5] == 't'
                && content[6] == 'y' && content[7] == 'p';
    }

    static String validatedVideoUrl(String value) {
        if (value == null || value.isBlank()) return null;
        String normalized = value.trim();
        try {
            URI uri = URI.create(normalized);
            String scheme = uri.getScheme();
            if (uri.getHost() == null || !("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("INVALID_EXERCISE_VIDEO_URL",
                    "Ingresa un enlace de video válido que comience con http:// o https://");
        }
        return normalized;
    }
}
