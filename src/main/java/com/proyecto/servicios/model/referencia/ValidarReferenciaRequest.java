package com.proyecto.servicios.model.referencia;

import jakarta.validation.constraints.NotBlank;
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
public class ValidarReferenciaRequest implements Serializable {

    private static final long serialVersionUID = 1L;

    @NotBlank(message = "El identificador del servicio o producto es obligatorio")
    private String idProducto;

    private String idServicio;

    @NotBlank(message = "La referencia es obligatoria")
    private String referencia;

    private BigDecimal monto;
}
