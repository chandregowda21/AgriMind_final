package com.agrimind.controller;

import com.agrimind.entity.Farmer;
import com.agrimind.entity.User;
import com.agrimind.exception.ApiException;
import com.agrimind.repository.FarmerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** Shared helpers for authenticated controllers. */
public abstract class BaseController {

    protected User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof User user)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        return user;
    }

    protected Farmer currentFarmer(FarmerRepository farmerRepository) {
        User user = currentUser();
        if (!"FARMER".equals(user.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only farmers can perform this action");
        }
        return farmerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Farmer profile not found"));
    }

    protected static String str(Object o) { return o == null ? "" : String.valueOf(o); }
}
