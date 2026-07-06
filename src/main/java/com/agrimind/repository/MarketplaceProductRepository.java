package com.agrimind.repository;

import com.agrimind.entity.MarketplaceProduct;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MarketplaceProductRepository extends JpaRepository<MarketplaceProduct, Long> {
    List<MarketplaceProduct> findAllByOrderByCreatedAtDesc();
    long countByFarmerId(Long farmerId);
}
