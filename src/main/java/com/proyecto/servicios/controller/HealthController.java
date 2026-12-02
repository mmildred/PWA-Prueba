package com.proyecto.servicios.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@CrossOrigin(origins = "*")
@Tag(name = "Estado del Servicio", description = "Verificación de disponibilidad del API Gesto Pago")
public class HealthController {

    private static final ZoneId ZONA_HORARIA = ZoneId.of("America/Mexico_City");

    @GetMapping("/")
    @Operation(summary = "Verificar estado del servidor", description = "Devuelve información básica de disponibilidad del API REST")
    public ResponseEntity<Map<String, Object>> estado() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("servicio", "Plataforma de Pagos de Servicios - Gesto Pago API");
        body.put("estado", "ACTIVO");
        body.put("swagger", "/swagger-ui/index.html");
        body.put("timestamp", LocalDateTime.now(ZONA_HORARIA).toString());
        return ResponseEntity.ok(body);
    }
}
