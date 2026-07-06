package com.agrimind.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "disease_predictions", indexes = @Index(name = "idx_disease_farmer", columnList = "farmer_id"))
@Getter
@Setter
@NoArgsConstructor
public class DiseasePrediction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    private Farmer farmer;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(name = "disease_name")
    private String diseaseName;

    @Column(name = "confidence_score", precision = 5, scale = 2)
    private BigDecimal confidenceScore;

    @Column(name = "suggested_treatment", columnDefinition = "TEXT")
    private String suggestedTreatment;

    @Column(name = "detected_at", updatable = false)
    private Instant detectedAt = Instant.now();
}
