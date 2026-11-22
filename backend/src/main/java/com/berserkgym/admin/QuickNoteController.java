package com.berserkgym.admin;

import com.berserkgym.common.ApiException;
import com.berserkgym.security.AuthUser;
import com.berserkgym.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/notes")
public class QuickNoteController {

    private final QuickNoteRepository notes;
    private final UserRepository users;
    private final Clock clock;

    public QuickNoteController(QuickNoteRepository notes, UserRepository users, Clock clock) {
        this.notes = notes;
        this.users = users;
        this.clock = clock;
    }

    public record NoteRequest(@NotBlank @Size(max = 80) String title, @Size(max = 500) String body,
                              @NotBlank @Size(max = 30) String category, QuickNote.Color color, Boolean pinned, Boolean done) {}

    public record NoteDto(Long id, String title, String body, String category, QuickNote.Color color, boolean pinned,
                          boolean done, String author, Instant createdAt, Instant updatedAt) {
        static NoteDto of(QuickNote n) {
            return new NoteDto(n.getId(), n.getTitle(), n.getBody(), n.getCategory(), n.getColor(), n.isPinned(), n.isDone(),
                    n.getAuthor().getFullName(), n.getCreatedAt(), n.getUpdatedAt());
        }
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<NoteDto> list() {
        return notes.findAllOrdered().stream().map(NoteDto::of).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public NoteDto create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody NoteRequest req) {
        QuickNote n = new QuickNote();
        n.setAuthor(users.findById(me.id()).orElseThrow());
        n.setCreatedAt(clock.instant());
        apply(n, req);
        return NoteDto.of(notes.save(n));
    }

    @PutMapping("/{id}")
    @Transactional
    public NoteDto update(@PathVariable Long id, @Valid @RequestBody NoteRequest req) {
        QuickNote n = notes.findById(id).orElseThrow(() -> ApiException.notFound("Nota"));
        apply(n, req);
        return NoteDto.of(n);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id) {
        notes.deleteById(id);
    }

    private void apply(QuickNote n, NoteRequest req) {
        n.setTitle(req.title().trim());
        n.setBody(req.body());
        n.setCategory(req.category().trim().toUpperCase());
        n.setColor(req.color() == null ? QuickNote.Color.YELLOW : req.color());
        n.setPinned(Boolean.TRUE.equals(req.pinned()));
        n.setDone(Boolean.TRUE.equals(req.done()));
        n.setUpdatedAt(clock.instant());
    }
}
