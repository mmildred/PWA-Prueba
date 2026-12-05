package com.proyecto.servicios.controller;

import com.proyecto.servicios.model.referencia.ValidarReferenciaRequest;
import com.proyecto.servicios.model.referencia.ValidarReferenciaResponse;
import com.proyecto.servicios.service.ReferenciaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/referencias", "/v1/referencias"})
@RequiredArgsConstructor
@Tag(name = "Referencias", description = "Endpoints para consulta, verificación y validación de referencias de pago")
@CrossOrigin(origins = "*")
public class ReferenciaController {

    private final ReferenciaService referenciaService;

    @PostMapping(value = "/validar", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Validar referencia de pago", description = "Verifica el formato y consulta la información del recibo con el proveedor")
    public ResponseEntity<ValidarReferenciaResponse> validarReferencia(
            @Valid @RequestBody ValidarReferenciaRequest request
    ) {
        return ResponseEntity.ok(referenciaService.validarReferencia(request));
    }
}
