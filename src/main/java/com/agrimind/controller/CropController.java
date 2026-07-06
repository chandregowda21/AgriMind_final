package com.agrimind.controller;

import com.agrimind.dto.CropRequest;
import com.agrimind.entity.Crop;
import com.agrimind.entity.Farmer;
import com.agrimind.entity.User;
import com.agrimind.exception.ApiException;
import com.agrimind.repository.CropRepository;
import com.agrimind.repository.FarmerRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/crops")
public class CropController extends BaseController {

    private final CropRepository cropRepository;
    private final FarmerRepository farmerRepository;

    public CropController(CropRepository cropRepository,
                          FarmerRepository farmerRepository) {
        this.cropRepository = cropRepository;
        this.farmerRepository = farmerRepository;
    }

    @GetMapping
    public Map<String, List<Crop>> list() {

        User user = currentUser();

        List<Crop> crops;

        if ("FARMER".equals(user.getRole())) {

            Farmer farmer = currentFarmer(farmerRepository);

            crops = cropRepository.findByFarmerIdOrderByCreatedAtDesc(farmer.getId());

        } else {

            crops = cropRepository.findAllByOrderByCreatedAtDesc();

        }

        return Map.of("crops", crops);
    }

    @PostMapping
    public ResponseEntity<Map<String, Crop>> create(
            @Valid @RequestBody CropRequest req) {

        Farmer farmer = currentFarmer(farmerRepository);

        Crop crop = new Crop();

        crop.setFarmer(farmer);
        crop.setName(req.getName().trim());
        crop.setSeason(blankToNull(req.getSeason()));
        crop.setVariety(blankToNull(req.getVariety()));
        crop.setGrowthDuration(parseIntOrNull(req.getGrowthDuration()));
        crop.setExpectedYield(parseDecimalOrNull(req.getExpectedYield()));

        // Default values
        crop.setStatus("GROWING");
        crop.setLifecycleStage("PLANTED");

        cropRepository.save(crop);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of("crop", crop));
    }

    @DeleteMapping("/{id}")
    public Map<String, String> delete(@PathVariable Long id) {

        User user = currentUser();

        Crop crop = cropRepository.findById(id)
                .orElseThrow(() ->
                        new ApiException(HttpStatus.NOT_FOUND,
                                "Crop not found"));

        if ("FARMER".equals(user.getRole())) {

            Farmer farmer = currentFarmer(farmerRepository);

            if (!crop.getFarmer().getId().equals(farmer.getId())) {

                throw new ApiException(HttpStatus.FORBIDDEN,
                        "Forbidden");
            }
        }

        cropRepository.delete(crop);

        return Map.of("message", "Crop deleted");
    }

    // ---------------- Helper Methods ----------------

    private static String blankToNull(String s) {

        if (s == null)
            return null;

        String t = s.trim();

        return t.isEmpty() ? null : t;
    }

    private static Integer parseIntOrNull(String s) {

        try {
            return Integer.parseInt(s.trim());
        } catch (Exception e) {
            return null;
        }
    }

    private static BigDecimal parseDecimalOrNull(String s) {

        try {
            return new BigDecimal(s.trim());
        } catch (Exception e) {
            return null;
        }
    }
}