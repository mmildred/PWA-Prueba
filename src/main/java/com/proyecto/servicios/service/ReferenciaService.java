package com.proyecto.servicios.service;

import com.proyecto.servicios.model.referencia.ValidarReferenciaRequest;
import com.proyecto.servicios.model.referencia.ValidarReferenciaResponse;

public interface ReferenciaService {

    ValidarReferenciaResponse validarReferencia(ValidarReferenciaRequest request);
}
