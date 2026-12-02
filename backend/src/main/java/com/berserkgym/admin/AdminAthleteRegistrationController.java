package com.berserkgym.admin;

import com.berserkgym.auth.AuthDtos.RegisterRequest;
import com.berserkgym.auth.AuthService;
import com.berserkgym.user.UserSummary;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
public class AdminAthleteRegistrationController {

    private final AuthService auth;

    public AdminAthleteRegistrationController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserSummary register(@Valid @RequestBody RegisterRequest request) {
        return auth.registerForAdmin(request);
    }
}
