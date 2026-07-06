package com.agrimind.config;

import com.agrimind.entity.*;
import com.agrimind.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/** Seeds demo data on first run (skips if users already exist). */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final FarmerRepository farmerRepository;
    private final CropRepository cropRepository;
    private final MarketplaceProductRepository productRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository, FarmerRepository farmerRepository,
                      CropRepository cropRepository, MarketplaceProductRepository productRepository,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.farmerRepository = farmerRepository;
        this.cropRepository = cropRepository;
        this.productRepository = productRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Database already seeded — skipping.");
            return;
        }

        // ---- Admin ----
        User admin = new User();
        admin.setName("Agri Admin");
        admin.setEmail("admin@agrimind.com");
        admin.setPasswordHash(passwordEncoder.encode("AgriAdmin#2026"));
        admin.setRole("ADMIN");
        userRepository.save(admin);

        // ---- Demo farmer ----
        User farmerUser = new User();
        farmerUser.setName("Ramesh Kumar");
        farmerUser.setEmail("ramesh@example.com");
        farmerUser.setPasswordHash(passwordEncoder.encode("AgriFarm#2026"));
        farmerUser.setRole("FARMER");
        farmerUser.setPhone("+91 9876543210");
        userRepository.save(farmerUser);

        Farmer farmer = new Farmer();
        farmer.setUser(farmerUser);
        farmer.setLandArea(new BigDecimal("5.5"));
        farmer.setVillage("Village XYZ");
        farmer.setDistrict("District ABC");
        farmer.setState("Maharashtra");
        farmer.setIrrigationMethod("Drip Irrigation");
        farmer.setSoilType("Black Soil");
        farmerRepository.save(farmer);

        // ---- Demo crops ----
        Crop wheat = new Crop();
        wheat.setFarmer(farmer);
        wheat.setName("Wheat");
        wheat.setSeason("Rabi");
        wheat.setVariety("Sharbati");
        wheat.setGrowthDuration(120);
        wheat.setExpectedYield(new BigDecimal("20.5"));
        cropRepository.save(wheat);

        Crop cotton = new Crop();
        cotton.setFarmer(farmer);
        cotton.setName("Cotton");
        cotton.setSeason("Kharif");
        cotton.setVariety("Bt Cotton");
        cotton.setGrowthDuration(150);
        cotton.setExpectedYield(new BigDecimal("15.0"));
        cotton.setStatus("HARVESTED");
        cropRepository.save(cotton);

        // ---- Demo product ----
        MarketplaceProduct product = new MarketplaceProduct();
        product.setFarmer(farmer);
        product.setProductName("Organic Wheat");
        product.setPrice(new BigDecimal("2500"));
        product.setQuantity(new BigDecimal("10"));
        product.setUnit("Quintal");
        product.setContactDetails("+91 9876543210");
        productRepository.save(product);

        log.info("Seed complete: admin@agrimind.com / AgriAdmin#2026, ramesh@example.com / AgriFarm#2026");
    }
}
