package com.berserkgym.gamification;

import com.berserkgym.common.ApiException;
import com.berserkgym.security.AuthUser;
import com.berserkgym.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/medals")
public class AdminMedalsController {

    private final MedalDefinitionRepository definitions;
    private final UserRepository users;

    public AdminMedalsController(MedalDefinitionRepository definitions, UserRepository users) {
        this.definitions = definitions;
        this.users = users;
    }

    public record MedalRequest(@NotBlank @Size(max = 60) String name,
                               @NotBlank @Size(max = 300) String description,
                               @NotBlank @Pattern(regexp = "dumbbell|flame|shield|calendar|crown|weight|mountain|star|scale|users|swords")
                               String icon,
                               @NotNull MedalMetric metric,
                               @NotNull @DecimalMin("1") Double target,
                               Boolean active) {}

    public record MedalDefinitionDto(Long id, String code, String name, String description, String icon, MedalMetric metric,
                                     String metricLabel, double target, boolean active,
                                     boolean editable) {
        static MedalDefinitionDto of(MedalDefinition medal) {
            return new MedalDefinitionDto(medal.getId(), "CUSTOM_" + medal.getId(), medal.getName(),
                    medal.getDescription(), medal.getIcon(), medal.getMetric(), medal.getMetric().label(),
                    medal.getTarget(), medal.isActive(), true);
        }

        static MedalDefinitionDto of(MedalService.SystemMedalDefinition medal) {
            return new MedalDefinitionDto(null, medal.code(), medal.name(), medal.description(), medal.icon(),
                    medal.metric(), medal.metric().label(), medal.target(), true, false);
        }
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<MedalDefinitionDto> list() {
        List<MedalDefinitionDto> result = new ArrayList<>(MedalService.systemMedalDefinitions().stream()
                .map(MedalDefinitionDto::of).toList());
        result.addAll(definitions.findAllByOrderByIdDesc().stream().map(MedalDefinitionDto::of).toList());
        return List.copyOf(result);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public MedalDefinitionDto create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody MedalRequest request) {
        MedalDefinition medal = new MedalDefinition();
        medal.setCreatedBy(users.findById(me.id()).orElseThrow(() -> ApiException.notFound("Usuario")));
        apply(medal, request);
        return MedalDefinitionDto.of(definitions.save(medal));
    }

    @PutMapping("/{id}")
    @Transactional
    public MedalDefinitionDto update(@PathVariable Long id, @Valid @RequestBody MedalRequest request) {
        MedalDefinition medal = definitions.findById(id)
                .orElseThrow(() -> ApiException.notFound("Medalla"));
        apply(medal, request);
        return MedalDefinitionDto.of(medal);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id) {
        MedalDefinition medal = definitions.findById(id)
                .orElseThrow(() -> ApiException.notFound("Medalla"));
        definitions.delete(medal);
    }

    private void apply(MedalDefinition medal, MedalRequest request) {
        medal.setName(request.name().trim());
        medal.setDescription(request.description().trim());
        medal.setIcon(request.icon());
        medal.setMetric(request.metric());
        medal.setTarget(request.target());
        medal.setActive(request.active() == null || request.active());
    }
}
