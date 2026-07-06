package com.agrimind.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "soil_reports", indexes = @Index(name = "idx_soil_farmer", columnList = "farmer_id"))
@Getter
@Setter
@NoArgsConstructor
public class SoilReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    private Farmer farmer;

    @Column(precision = 4, scale = 2)
    private BigDecimal ph;

    @Column(precision = 8, scale = 2)
    private BigDecimal nitrogen;

    @Column(precision = 8, scale = 2)
    private BigDecimal potassium;

    @Column(precision = 8, scale = 2)
    private BigDecimal phosphorus;

    @Column(precision = 5, scale = 2)
    private BigDecimal moisture;

    @Column(columnDefinition = "TEXT")
    private String recommendations;

    @Column(name = "report_date", updatable = false)
    private Instant reportDate = Instant.now();
}
