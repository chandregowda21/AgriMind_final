package com.agrimind.dto;

import com.agrimind.entity.User;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.Instant;

/** Safe user representation — never exposes the password hash. */
@Getter
@AllArgsConstructor
public class UserDto {

    private Long id;
    private String name;
    private String email;
    private String role;
    private String phone;
    private Instant createdAt;

    public static UserDto from(User user) {
        return new UserDto(user.getId(), user.getName(), user.getEmail(),
                user.getRole(), user.getPhone(), user.getCreatedAt());
    }
}
