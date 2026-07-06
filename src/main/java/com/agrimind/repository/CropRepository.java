package com.agrimind.repository;

import com.agrimind.entity.Crop;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CropRepository extends JpaRepository<Crop, Long> {
    List<Crop> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);
    List<Crop> findAllByOrderByCreatedAtDesc();
    List<Crop> findTop5ByOrderByCreatedAtDesc();
    List<Crop> findTop5ByFarmerIdOrderByCreatedAtDesc(Long farmerId);
    long countByFarmerId(Long farmerId);
}
