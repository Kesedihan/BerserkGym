package com.berserkgym.equipment;

import com.berserkgym.equipment.EquipmentDtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class EquipmentController {

    private final EquipmentService service;

    public EquipmentController(EquipmentService service) {
        this.service = service;
    }

    @GetMapping("/equipment")
    public EquipmentOverview overview() {
        return service.overview();
    }

    @GetMapping("/equipment/impact")
    public ImpactView impact() {
        return service.impact();
    }

    @GetMapping("/equipment/{id}")
    public EquipmentDto get(@PathVariable Long id) {
        return service.get(id);
    }

    @GetMapping("/equipment/{id}/maintenance")
    public List<MaintenanceDto> history(@PathVariable Long id) {
        return service.history(id);
    }

    @PostMapping("/equipment")
    @ResponseStatus(HttpStatus.CREATED)
    public EquipmentDto create(@Valid @RequestBody EquipmentRequest req) {
        return service.create(req);
    }

    @PutMapping("/equipment/{id}")
    public EquipmentDto update(@PathVariable Long id, @Valid @RequestBody EquipmentRequest req) {
        return service.update(id, req);
    }

    @PatchMapping("/equipment/{id}/status")
    public EquipmentDto changeStatus(@PathVariable Long id, @Valid @RequestBody StatusChangeRequest req) {
        return service.changeStatus(id, req);
    }

    @PutMapping("/maintenance/{id}")
    public MaintenanceDto updateMaintenance(@PathVariable Long id, @Valid @RequestBody MaintenanceRequest req) {
        return service.updateMaintenance(id, req);
    }
}
