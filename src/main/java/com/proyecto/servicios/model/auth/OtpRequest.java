package com.proyecto.servicios.model.auth;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OtpRequest implements Serializable {

    private static final long serialVersionUID = 1L;

    @NotBlank(message = "El correo electrónico es obligatorio")
    private String correo;

    private String codigo;

    @Builder.Default
    private String proposito = "LOGIN_2FA"; // REGISTRO | LOGIN_2FA
}
