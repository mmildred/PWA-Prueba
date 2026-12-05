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
public class ActualizarPerfilRequest implements Serializable {

    private static final long serialVersionUID = 1L;

    private Long clienteId;
    private String curp;
    private String rfc;

    private String nombre;
    private String segundoNombre;
    private String apellidoPaterno;
    private String apellidoMaterno;

    private String sexo;
    private String nacionalidad;
    private String estadoCivil;

    private String correoElectronico;
    private String telefonoMovil;
    private String telefonoAlternativo;

    private String claveEntidad;
    private String estado;
    private String municipio;
    private String calle;
    private String numeroExterior;
    private String numeroInterior;
    private String colonia;
    private String codigoPostal;

    private String ocupacion;
    private String empresa;
    private BigDecimal ingresoMensual;
    private BigDecimal montoOperacionMax;
}
