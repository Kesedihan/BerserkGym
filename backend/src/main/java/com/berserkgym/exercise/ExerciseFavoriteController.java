package com.berserkgym.exercise;

import com.berserkgym.security.AuthUser;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/exercises/favorites")
public class ExerciseFavoriteController {

    private final ExerciseFavoriteService favorites;

    public ExerciseFavoriteController(ExerciseFavoriteService favorites) {
        this.favorites = favorites;
    }

    @GetMapping
    public List<Long> list(@AuthenticationPrincipal AuthUser me) {
        return favorites.list(me.id());
    }

    @PutMapping("/{exerciseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@AuthenticationPrincipal AuthUser me, @PathVariable Long exerciseId) {
        favorites.save(me.id(), exerciseId);
    }

    @DeleteMapping("/{exerciseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal AuthUser me, @PathVariable Long exerciseId) {
        favorites.remove(me.id(), exerciseId);
    }
}
