package com.berserkgym.routine;

import com.berserkgym.routine.RoutineDtos.*;
import com.berserkgym.routine.RoutineService.TemplateSource;
import com.berserkgym.security.AuthUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class RoutineController {

    private final RoutineService service;

    public RoutineController(RoutineService service) {
        this.service = service;
    }

    // --- Atleta: pestañas Mis Rutinas / Plantillas / Entrenador ---

    @GetMapping("/api/routines/mine")
    public List<RoutineSummary> mine(@AuthenticationPrincipal AuthUser me) {
        return service.mine(me.id());
    }

    @GetMapping("/api/routines/templates")
    public List<RoutineSummary> templates(@AuthenticationPrincipal AuthUser me,
                                          @RequestParam(defaultValue = "ALL") TemplateSource source) {
        return service.templates(me == null ? null : me.id(), source);
    }

    @GetMapping("/api/routines/featured")
    public List<RoutineSummary> featured() {
        return service.featured();
    }

    @GetMapping("/api/routines/{id}")
    public RoutineDetail get(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.get(me, id);
    }

    @PostMapping("/api/routines")
    @ResponseStatus(HttpStatus.CREATED)
    public RoutineDetail create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody RoutineRequest req) {
        return service.createPersonal(me.id(), req);
    }

    @PutMapping("/api/routines/{id}")
    public RoutineDetail update(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody RoutineRequest req) {
        return service.updatePersonal(me, id, req);
    }

    @PatchMapping("/api/routines/{id}/schedule")
    public RoutineDetail updateSchedule(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                        @Valid @RequestBody RoutineScheduleRequest req) {
        return service.updatePersonalSchedule(me.id(), id, req.scheduleDays());
    }

    @DeleteMapping("/api/routines/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        service.delete(me, id);
    }

    @PostMapping("/api/routines/{id}/save")
    @ResponseStatus(HttpStatus.CREATED)
    public RoutineDetail save(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.saveToMine(me, id);
    }

    @GetMapping("/api/coach")
    public CoachView coach(@AuthenticationPrincipal AuthUser me) {
        return service.coachView(me.id());
    }

    // --- Administración (RF-19) ---

    @GetMapping("/api/admin/routines")
    public List<RoutineSummary> adminList(@RequestParam(required = false) RoutineKind kind,
                                          @RequestParam(required = false) Long assignedToId) {
        return service.adminList(kind, assignedToId);
    }

    @PostMapping("/api/admin/routines")
    @ResponseStatus(HttpStatus.CREATED)
    public RoutineDetail adminCreate(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody RoutineRequest req) {
        return service.adminCreate(me.id(), req);
    }

    @PostMapping("/api/admin/routines/{id}/assign")
    @ResponseStatus(HttpStatus.CREATED)
    public RoutineDetail assignExisting(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                        @Valid @RequestBody RoutineAssignmentRequest req) {
        return service.assignExisting(me.id(), id, req);
    }

    @PutMapping("/api/admin/routines/{id}")
    public RoutineDetail adminUpdate(@PathVariable Long id, @Valid @RequestBody RoutineRequest req) {
        return service.adminUpdate(id, req);
    }

    @GetMapping("/api/admin/plans")
    public List<PlanDto> plans(@RequestParam Long athleteId) {
        return service.plansOf(athleteId);
    }

    @PostMapping("/api/admin/plans")
    @ResponseStatus(HttpStatus.CREATED)
    public PlanDto createPlan(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody PlanRequest req) {
        return service.createPlan(me.id(), req);
    }
}
