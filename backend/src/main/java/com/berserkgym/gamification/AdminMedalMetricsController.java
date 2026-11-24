package com.berserkgym.gamification;

import com.berserkgym.common.ApiException;
import com.berserkgym.security.AuthUser;
import com.berserkgym.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/medal-metrics")
public class AdminMedalMetricsController {

    private final MedalMetricDefinitionRepository metrics;
    private final UserRepository users;

    public AdminMedalMetricsController(MedalMetricDefinitionRepository metrics, UserRepository users) {
        this.metrics = metrics;
        this.users = users;
    }

    public record MetricRequest(@NotBlank @Size(max = 60) String name,
                               @NotBlank @Size(max = 300) String description,
                               @NotNull MedalMetric sourceMetric,
                               Boolean active) {}

    public record MetricDto(Long id, String name, String description, MedalMetric sourceMetric,
                            String sourceLabel, boolean active) {
        static MetricDto of(MedalMetricDefinition metric) {
            return new MetricDto(metric.getId(), metric.getName(), metric.getDescription(), metric.getSourceMetric(),
                    metric.getSourceMetric().label(), metric.isActive());
        }
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<MetricDto> list() {
        return metrics.findAllByOrderByNameAsc().stream().map(MetricDto::of).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public MetricDto create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody MetricRequest request) {
        String name = request.name().trim();
        if (metrics.existsByNameIgnoreCase(name)) {
            throw ApiException.conflict("METRIC_NAME_TAKEN", "Ya existe una métrica con ese nombre");
        }
        MedalMetricDefinition metric = new MedalMetricDefinition();
        metric.setCreatedBy(users.findById(me.id()).orElseThrow(() -> ApiException.notFound("Usuario")));
        apply(metric, request);
        return MetricDto.of(metrics.save(metric));
    }

    private void apply(MedalMetricDefinition metric, MetricRequest request) {
        metric.setName(request.name().trim());
        metric.setDescription(request.description().trim());
        metric.setSourceMetric(request.sourceMetric());
        metric.setActive(request.active() == null || request.active());
    }
}
