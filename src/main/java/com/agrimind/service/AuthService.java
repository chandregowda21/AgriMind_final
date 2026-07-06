package com.agrimind.service;

import com.agrimind.dto.AuthResponse;
import com.agrimind.dto.LoginRequest;
import com.agrimind.dto.RegisterRequest;
import com.agrimind.dto.UserDto;
import com.agrimind.entity.Farmer;
import com.agrimind.entity.User;
import com.agrimind.exception.ApiException;
import com.agrimind.repository.FarmerRepository;
import com.agrimind.repository.UserRepository;
import com.agrimind.security.JwtUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final FarmerRepository farmerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository, FarmerRepository farmerRepository,
                       PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.farmerRepository = farmerRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @Transactional
    public void register(RegisterRequest req) {
        String email = req.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email already in use");
        }

        // SECURITY: public registration is ALWAYS a farmer
        User user = new User();
        user.setName(req.getName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        user.setRole("FARMER");
        userRepository.save(user);

        Farmer farmer = new Farmer();
        farmer.setUser(user);
        farmer.setLandArea(parseDecimal(req.getLandArea()));
        farmer.setVillage(blankToNull(req.getVillage()));
        farmer.setDistrict(blankToNull(req.getDistrict()));
        farmer.setState(blankToNull(req.getState()));
        farmerRepository.save(farmer);

        log.info("New farmer registered: {}", email);
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));

        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            log.warn("Failed login attempt for {}", email);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }

        String token = jwtUtil.generateToken(user.getId(), user.getRole());
        log.info("Login success: {} ({})", email, user.getRole());

        return new AuthResponse("Logged in successfully", token, UserDto.from(user));
    }

    /* ---------- helpers ---------- */
    private static String blankToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private static BigDecimal parseDecimal(String s) {
        try { return new BigDecimal(s.trim()); } catch (Exception e) { return null; }
    }
}
