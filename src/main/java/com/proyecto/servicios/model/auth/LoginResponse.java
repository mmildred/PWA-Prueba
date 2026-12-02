package com.proyecto.servicios.model.auth;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse implements Serializable {

    private static final long serialVersionUID = 1L;

    private String token;
    @Builder.Default
    private String tokenType = "Bearer";

    private Long clienteId;
    private String nombre;
    private String apellidoPaterno;
    private String apellidoMaterno;
    private String nombreCompleto;
    private String correoElectronico;
    private String telefonoMovil;
    private String curp;
    private String rfc;

    // Información bancaria para pagos
    private Long cuentaId;
    private String numeroCuenta;
    private BigDecimal saldo;
    private String estatusCuenta;

    private String mensaje;
}
