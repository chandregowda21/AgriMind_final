package com.agrimind.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
public class ProductRequest {

    @NotBlank(message = "Product name is required")
    @Size(max = 255)
    private String productName;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.01", message = "Price must be a positive number")
    private BigDecimal price;

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.01", message = "Quantity must be a positive number")
    private BigDecimal quantity;

    @Size(max = 50)
    private String unit;

    @Size(max = 255)
    private String contactDetails;
}
