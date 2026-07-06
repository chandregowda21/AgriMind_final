package com.agrimind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "farmers")
@Getter
@Setter
@NoArgsConstructor
public class Farmer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "land_area", precision = 10, scale = 2)
    private BigDecimal landArea;

    private String village;
    private String district;
    private String state;

    @Column(name = "irrigation_method")
    private String irrigationMethod;

    @Column(name = "soil_type")
    private String soilType;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt = Instant.now();
}
