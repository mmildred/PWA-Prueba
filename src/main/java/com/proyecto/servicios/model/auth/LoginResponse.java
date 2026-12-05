package com.proyecto.servicios.model.auth;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse implements Serializable {

    private static final long serialVersionUID = 1L;

    private String token;
    private String refreshToken;
    @Builder.Default
    private String tokenType = "Bearer";
    @Builder.Default
    private Long expiresIn = 300L;

    private Long clienteId;
    private String nombre;
    private String segundoNombre;
    private String apellidoPaterno;
    private String apellidoMaterno;
    private String nombreCompleto;
    private LocalDate fechaNacimiento;
    private String sexo;
    private String nacionalidad;
    private String estadoCivil;
    private String entidadNacimiento;
    private String correoElectronico;
    private String telefonoMovil;
    private String telefonoAlternativo;
    private String curp;
    private String rfc;
    private String ocupacion;
    private String empresa;
    private BigDecimal ingresoMensual;
    private BigDecimal montoOperacionMax;

    // Domicilio
    private String calle;
    private String numeroExterior;
    private String numeroInterior;
    private String colonia;
    private String municipio;
    private String estado;
    private String claveEntidad;
    private String codigoPostal;

    // Información bancaria para pagos
    private Long cuentaId;
    private String numeroCuenta;
    private BigDecimal saldo;
    private String estatusCuenta;

    private String mensaje;
}
