package com.agrimind.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "crops", indexes = @Index(name = "idx_crops_farmer", columnList = "farmer_id"))
@Getter
@Setter
@NoArgsConstructor
public class Crop {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    private Farmer farmer;

    @Column(nullable = false)
    private String name;

    private String season;

    private String variety;

    @Column(name = "growth_duration")
    private Integer growthDuration;

    @Column(name = "expected_yield", precision = 10, scale = 2)
    private BigDecimal expectedYield;

    @Column(nullable = false)
    private String status = "GROWING";

    // NEW FIELD
    @Column(name = "lifecycle_stage", nullable = false)
    private String lifecycleStage = "PLANTED";

    @Column(name = "created_at", updatable = false)
    private Instant createdAt = Instant.now();
}