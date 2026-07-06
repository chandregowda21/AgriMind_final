package com.agrimind.controller;

import com.agrimind.entity.Crop;
import com.agrimind.entity.Farmer;
import com.agrimind.entity.User;
import com.agrimind.repository.*;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController extends BaseController {

    private final CropRepository cropRepository;
    private final SoilReportRepository soilRepository;
    private final MarketplaceProductRepository productRepository;
    private final DiseasePredictionRepository diseaseRepository;
    private final UserRepository userRepository;
    private final FarmerRepository farmerRepository;

    public DashboardController(CropRepository cropRepository, SoilReportRepository soilRepository,
                               MarketplaceProductRepository productRepository,
                               DiseasePredictionRepository diseaseRepository,
                               UserRepository userRepository, FarmerRepository farmerRepository) {
        this.cropRepository = cropRepository;
        this.soilRepository = soilRepository;
        this.productRepository = productRepository;
        this.diseaseRepository = diseaseRepository;
        this.userRepository = userRepository;
        this.farmerRepository = farmerRepository;
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        User user = currentUser();
        Map<String, Object> res = new LinkedHashMap<>();

        if ("FARMER".equals(user.getRole())) {
            Farmer farmer = currentFarmer(farmerRepository);
            res.put("totalCrops", cropRepository.countByFarmerId(farmer.getId()));
            res.put("totalSoilReports", soilRepository.countByFarmerId(farmer.getId()));
            res.put("activeProducts", productRepository.countByFarmerId(farmer.getId()));
            res.put("totalPredictions", diseaseRepository.countByFarmerId(farmer.getId()));
            res.put("totalUsers", 0);
            List<Crop> recent = cropRepository.findTop5ByFarmerIdOrderByCreatedAtDesc(farmer.getId());
            res.put("recentCrops", recent);
        } else {
            res.put("totalCrops", cropRepository.count());
            res.put("totalSoilReports", soilRepository.count());
            res.put("activeProducts", productRepository.count());
            res.put("totalPredictions", diseaseRepository.count());
            res.put("totalUsers", userRepository.count());
            res.put("recentCrops", cropRepository.findTop5ByOrderByCreatedAtDesc());
        }
        return res;
    }
}
