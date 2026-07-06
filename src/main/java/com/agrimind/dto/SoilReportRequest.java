package com.agrimind.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
public class SoilReportRequest {

    @NotNull(message = "pH is required")
    private BigDecimal ph;

    @NotNull(message = "Nitrogen is required")
    private BigDecimal nitrogen;

    @NotNull(message = "Potassium is required")
    private BigDecimal potassium;

    @NotNull(message = "Phosphorus is required")
    private BigDecimal phosphorus;

    @NotNull(message = "Moisture is required")
    private BigDecimal moisture;
}
