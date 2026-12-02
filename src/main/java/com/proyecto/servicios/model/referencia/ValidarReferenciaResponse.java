package com.proyecto.servicios.model.referencia;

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
public class ValidarReferenciaResponse implements Serializable {

    private static final long serialVersionUID = 1L;

    private boolean valida;
    private String idProducto;
    private String idServicio;
    private String nombreProducto;
    private String categoria;
    private String logo;
    private String referencia;
    private String titular;
    private String concepto;
    private BigDecimal montoSugerido;
    private String tipoPago; // FIJO o VARIABLE
    private String fechaVencimiento;
    private String mensaje;
    private String motivoRechazo;
}
