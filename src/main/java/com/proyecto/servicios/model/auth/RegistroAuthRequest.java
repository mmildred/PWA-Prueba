package com.proyecto.servicios.model.auth;

import jakarta.validation.constraints.NotBlank;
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
public class RegistroAuthRequest implements Serializable {

    private static final long serialVersionUID = 1L;

    @NotBlank(message = "El primer nombre es obligatorio")
    private String nombre;

    private String segundoNombre;

    @NotBlank(message = "El apellido paterno es obligatorio")
    private String apellidoPaterno;

    private String apellidoMaterno;

    private LocalDate fechaNacimiento;

    private String sexo;
    private String nacionalidad;
    private String estadoCivil;
    private String entidadNacimiento;

    private String curp;
    private String rfc;

    @NotBlank(message = "El correo electrónico es obligatorio")
    private String correoElectronico;

    @NotBlank(message = "La contraseña es obligatoria")
    private String password;

    private String confirmPassword;

    private String telefonoMovil;
    private String telefonoAlternativo;

    // Domicilio
    private String claveEntidad;
    private String estado;
    private String municipio;
    private String calle;
    private String numeroExterior;
    private String numeroInterior;
    private String colonia;
    private String codigoPostal;

    // Datos laborales y operación
    private String ocupacion;
    private String empresa;
    private BigDecimal ingresoMensual;
    private BigDecimal montoOperacionMax;
}
