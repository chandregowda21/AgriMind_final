package com.agrimind.controller;

import com.agrimind.dto.SoilReportRequest;
import com.agrimind.entity.Farmer;
import com.agrimind.entity.SoilReport;
import com.agrimind.entity.User;
import com.agrimind.repository.FarmerRepository;
import com.agrimind.repository.SoilReportRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/soil")
public class SoilController extends BaseController {

    private final SoilReportRepository soilRepository;
    private final FarmerRepository farmerRepository;

    public SoilController(SoilReportRepository soilRepository, FarmerRepository farmerRepository) {
        this.soilRepository = soilRepository;
        this.farmerRepository = farmerRepository;
    }

    @GetMapping
    public Map<String, List<SoilReport>> list() {
        User user = currentUser();
        List<SoilReport> reports;
        if ("FARMER".equals(user.getRole())) {
            Farmer farmer = currentFarmer(farmerRepository);
            reports = soilRepository.findByFarmerIdOrderByReportDateDesc(farmer.getId());
        } else {
            reports = soilRepository.findAllByOrderByReportDateDesc();
        }
        return Map.of("reports", reports);
    }

    @PostMapping
    public ResponseEntity<Map<String, SoilReport>> create(@Valid @RequestBody SoilReportRequest req) {
        Farmer farmer = currentFarmer(farmerRepository);

        SoilReport report = new SoilReport();
        report.setFarmer(farmer);
        report.setPh(req.getPh());
        report.setNitrogen(req.getNitrogen());
        report.setPotassium(req.getPotassium());
        report.setPhosphorus(req.getPhosphorus());
        report.setMoisture(req.getMoisture());
        report.setRecommendations(buildRecommendation(
                req.getPh().doubleValue(), req.getNitrogen().doubleValue(),
                req.getPhosphorus().doubleValue(), req.getPotassium().doubleValue(),
                req.getMoisture().doubleValue()));
        soilRepository.save(report);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("report", report));
    }

    /* ---------- rule-based recommendation engine ---------- */
    private static String buildRecommendation(double ph, double n, double p, double k, double moisture) {
        List<String> tips = new ArrayList<>();
        if (ph < 6) tips.add("Soil is acidic — apply agricultural lime to raise pH.");
        else if (ph > 7.5) tips.add("Soil is alkaline — add gypsum or organic compost to lower pH.");
        else tips.add("pH is in the optimal range for most crops.");
        if (n < 80) tips.add("Nitrogen is low — apply urea or grow legume cover crops.");
        if (p < 30) tips.add("Phosphorus is low — apply DAP or rock phosphate.");
        if (k < 40) tips.add("Potassium is low — apply MOP (muriate of potash).");
        if (moisture < 20) tips.add("Moisture is low — increase irrigation frequency.");
        else if (moisture > 60) tips.add("Moisture is high — improve drainage to avoid root rot.");
        if (tips.size() == 1) tips.add("Nutrient levels look balanced. Maintain with NPK 10-26-26 as needed.");
        return String.join(" ", tips);
    }
}
