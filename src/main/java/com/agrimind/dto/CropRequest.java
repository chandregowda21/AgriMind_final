package com.agrimind.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class CropRequest {

    @NotBlank(message = "Crop name is required")
    @Size(max = 255)
    private String name;

    @Size(max = 100)
    private String season;

    @Size(max = 255)
    private String variety;

    private String growthDuration;
    private String expectedYield;
}
