package com.berserkgym.exercise;

import com.berserkgym.common.ApiException;
import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.equipment.EquipmentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** RF-07 pestaña "Ejercicios" / HU-04: catálogo filtrable por músculo, máquina y disponibilidad. */
@RestController
public class ExerciseController {

    private final ExerciseRepository exercises;
    private final EquipmentRepository equipment;

    public ExerciseController(ExerciseRepository exercises, EquipmentRepository equipment) {
        this.exercises = exercises;
        this.equipment = equipment;
    }

    public enum Availability { ALL, AVAILABLE, UNAVAILABLE }

    public record ExerciseFilters(List<MuscleGroup> muscleGroups, List<String> equipmentTypes) {}

    public record ExerciseRequest(@NotBlank @jakarta.validation.constraints.Size(max = 150) String name,
                                  @NotNull MuscleGroup muscleGroup, @NotNull Mechanic mechanic,
                                  @NotBlank String equipmentType, Long equipmentId, Long alternativeId,
                                  Exercise.LiftKey liftKey, String description, @Size(max = 6000) String instructionsEs,
                                  @jakarta.validation.constraints.Size(max = ImageDataUrls.MAX_DATA_URL_CHARS) String imageUrl,
                                  @Size(max = 2048) String videoUrl,
                                  Boolean rankable) {}

    @GetMapping("/api/exercises")
    @Transactional(readOnly = true)
    public List<ExerciseDto> list(@RequestParam(required = false) MuscleGroup muscle,
                                  @RequestParam(required = false) String equipmentType,
                                  @RequestParam(defaultValue = "ALL") Availability status,
                                  @RequestParam(required = false) String q) {
        String query = q == null ? null : q.toLowerCase(Locale.ROOT).trim();
        return exercises.findAllActiveWithEquipment().stream()
                .filter(e -> muscle == null || e.getMuscleGroup() == muscle)
                .filter(e -> equipmentType == null || equipmentType.isBlank() || e.getEquipmentType().equalsIgnoreCase(equipmentType))
                .filter(e -> status == Availability.ALL || (status == Availability.AVAILABLE) == e.isAvailable())
                .filter(e -> query == null || query.isEmpty()
                        || e.getName().toLowerCase(Locale.ROOT).contains(query)
                        || e.getEquipmentType().toLowerCase(Locale.ROOT).contains(query)
                        || (e.getTarget() != null && e.getTarget().toLowerCase(Locale.ROOT).contains(query))
                        || (e.getEquipment() != null && e.getEquipment().getCode().toLowerCase(Locale.ROOT).contains(query)))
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
    public ExerciseDto get(@PathVariable Long id) {
        return exercises.findById(id).map(ExerciseDto::of).orElseThrow(() -> ApiException.notFound("Ejercicio"));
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

    private void apply(Exercise e, ExerciseRequest req) {
        if (req.muscleGroup() != MuscleGroup.CARDIO
                && !MuscleGroup.rankableGroups().contains(req.muscleGroup())) {
            throw ApiException.badRequest("INVALID_MUSCLE_GROUP", "Selecciona un músculo específico para este ejercicio");
        }
        if (req.muscleGroup() == MuscleGroup.CARDIO && Boolean.TRUE.equals(req.rankable())) {
            throw ApiException.badRequest("INVALID_RANKING", "Los ejercicios de cardio no suman rangos musculares");
        }
        ImageDataUrls.validateReference(req.imageUrl());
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
        e.setImageUrl(req.imageUrl());
        e.setVideoUrl(videoUrl);
        e.setRankable(req.muscleGroup() != MuscleGroup.CARDIO && (req.rankable() == null || req.rankable()));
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
