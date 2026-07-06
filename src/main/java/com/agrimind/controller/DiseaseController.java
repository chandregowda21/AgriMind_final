package com.agrimind.controller;

import com.agrimind.entity.DiseasePrediction;
import com.agrimind.entity.Farmer;
import com.agrimind.entity.User;
import com.agrimind.repository.DiseasePredictionRepository;
import com.agrimind.repository.FarmerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/disease")
public class DiseaseController extends BaseController {

    /** Simulated AI model library — replace with a real ML endpoint when available. */
    private static final List<Map<String, Object>> DISEASE_LIBRARY = List.of(
            Map.of("diseaseName", "Leaf Blight", "confidence", 94.5, "severity", "Moderate",
                    "treatment", "Apply copper-based fungicide. Ensure proper spacing between plants for air circulation. Avoid overhead watering."),
            Map.of("diseaseName", "Powdery Mildew", "confidence", 91.2, "severity", "Mild",
                    "treatment", "Spray sulfur-based fungicide or neem oil. Remove affected leaves and improve sunlight exposure."),
            Map.of("diseaseName", "Bacterial Leaf Spot", "confidence", 88.7, "severity", "Severe",
                    "treatment", "Remove and destroy infected plants. Apply copper bactericide. Rotate crops next season."),
            Map.of("diseaseName", "Rust", "confidence", 92.9, "severity", "Moderate",
                    "treatment", "Apply Mancozeb or Propiconazole fungicide. Avoid wetting foliage during irrigation."));

    private final DiseasePredictionRepository diseaseRepository;
    private final FarmerRepository farmerRepository;

    public DiseaseController(DiseasePredictionRepository diseaseRepository, FarmerRepository farmerRepository) {
        this.diseaseRepository = diseaseRepository;
        this.farmerRepository = farmerRepository;
    }

    @GetMapping
    public Map<String, List<DiseasePrediction>> history() {
        User user = currentUser();
        List<DiseasePrediction> history;
        if ("FARMER".equals(user.getRole())) {
            Farmer farmer = currentFarmer(farmerRepository);
            history = diseaseRepository.findByFarmerIdOrderByDetectedAtDesc(farmer.getId());
        } else {
            history = diseaseRepository.findAllByOrderByDetectedAtDesc();
        }
        return Map.of("history", history);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> predict(@RequestBody(required = false) Map<String, Object> body) {
        Farmer farmer = currentFarmer(farmerRepository);

        String fileName = body == null ? "" : str(body.get("fileName"));
        Map<String, Object> pick = DISEASE_LIBRARY.get(Math.abs(fileName.length()) % DISEASE_LIBRARY.size());

        DiseasePrediction saved = new DiseasePrediction();
        saved.setFarmer(farmer);
        saved.setDiseaseName((String) pick.get("diseaseName"));
        saved.setConfidenceScore(BigDecimal.valueOf((Double) pick.get("confidence")));
        saved.setSuggestedTreatment((String) pick.get("treatment"));
        saved.setImageUrl(fileName.isEmpty() ? "uploaded-image.jpg" : fileName);
        diseaseRepository.save(saved);

        Map<String, Object> prediction = new LinkedHashMap<>(pick);
        prediction.put("id", saved.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("prediction", prediction));
    }
}
