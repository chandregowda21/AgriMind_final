package com.agrimind.controller;

import com.agrimind.dto.ProductRequest;
import com.agrimind.entity.Farmer;
import com.agrimind.entity.MarketplaceProduct;
import com.agrimind.repository.FarmerRepository;
import com.agrimind.repository.MarketplaceProductRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/marketplace")
public class MarketplaceController extends BaseController {

    private final MarketplaceProductRepository productRepository;
    private final FarmerRepository farmerRepository;

    public MarketplaceController(MarketplaceProductRepository productRepository,
                                 FarmerRepository farmerRepository) {
        this.productRepository = productRepository;
        this.farmerRepository = farmerRepository;
    }

    @GetMapping
    public Map<String, List<MarketplaceProduct>> list() {
        currentUser(); // any authenticated user may browse
        return Map.of("products", productRepository.findAllByOrderByCreatedAtDesc());
    }

    @PostMapping
    public ResponseEntity<Map<String, MarketplaceProduct>> create(@Valid @RequestBody ProductRequest req) {
        Farmer farmer = currentFarmer(farmerRepository);

        MarketplaceProduct product = new MarketplaceProduct();
        product.setFarmer(farmer);
        product.setProductName(req.getProductName().trim());
        product.setPrice(req.getPrice());
        product.setQuantity(req.getQuantity());
        product.setUnit(req.getUnit() == null || req.getUnit().trim().isEmpty() ? "kg" : req.getUnit().trim());
        product.setContactDetails(req.getContactDetails() == null ? "" : req.getContactDetails().trim());
        productRepository.save(product);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("product", product));
    }
}
