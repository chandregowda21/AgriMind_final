package com.agrimind.repository;

import com.agrimind.entity.SoilReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SoilReportRepository extends JpaRepository<SoilReport, Long> {
    List<SoilReport> findByFarmerIdOrderByReportDateDesc(Long farmerId);
    List<SoilReport> findAllByOrderByReportDateDesc();
    long countByFarmerId(Long farmerId);
}
