package com.agrimind.controller;

import com.agrimind.dto.UserDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class MeController extends BaseController {

    @GetMapping("/api/me")
    public Map<String, UserDto> me() {
        return Map.of("user", UserDto.from(currentUser()));
    }

    @GetMapping("/api/health")
    public Map<String, Boolean> health() {
        return Map.of("ok", true);
    }
}
