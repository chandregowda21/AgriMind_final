package com.agrimind.repository;

import com.agrimind.entity.DiseasePrediction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DiseasePredictionRepository extends JpaRepository<DiseasePrediction, Long> {
    List<DiseasePrediction> findByFarmerIdOrderByDetectedAtDesc(Long farmerId);
    List<DiseasePrediction> findAllByOrderByDetectedAtDesc();
    long countByFarmerId(Long farmerId);
}
