package com.agrimind.controller;

import com.agrimind.entity.Farmer;
import com.agrimind.entity.User;
import com.agrimind.repository.FarmerRepository;
import com.agrimind.repository.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin")
public class AdminController extends BaseController {

    private final UserRepository userRepository;
    private final FarmerRepository farmerRepository;

    public AdminController(UserRepository userRepository, FarmerRepository farmerRepository) {
        this.userRepository = userRepository;
        this.farmerRepository = farmerRepository;
    }

    /** Secured by SecurityConfig: /api/admin/** requires ROLE_ADMIN. */
    @GetMapping("/users")
    public Map<String, Object> users() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (User u : userRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", u.getId());
            row.put("name", u.getName());
            row.put("email", u.getEmail());
            row.put("role", u.getRole());
            row.put("phone", u.getPhone());
            row.put("createdAt", u.getCreatedAt());

            Optional<Farmer> f = farmerRepository.findByUserId(u.getId());
            row.put("village", f.map(Farmer::getVillage).orElse(null));
            row.put("district", f.map(Farmer::getDistrict).orElse(null));
            row.put("state", f.map(Farmer::getState).orElse(null));
            row.put("landArea", f.map(Farmer::getLandArea).orElse(null));
            out.add(row);
        }
        return Map.of("users", out);
    }
}
