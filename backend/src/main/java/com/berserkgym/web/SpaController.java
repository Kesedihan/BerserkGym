package com.berserkgym.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping({
            "/", "/welcome", "/login", "/register", "/forgot-password", "/reset-password",
            "/pass", "/train", "/train/routines/new", "/train/routines/{id}",
            "/train/routines/{id}/edit", "/train/session", "/ranks", "/community",
            "/community/challenges/{id}", "/profile", "/users/{id}", "/admin", "/admin/**"
    })
    public String app() {
        return "forward:/index.html";
    }
}
