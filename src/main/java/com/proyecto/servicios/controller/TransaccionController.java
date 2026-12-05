package com.proyecto.servicios.controller;

import com.proyecto.servicios.config.JwtUtil;
import com.proyecto.servicios.exception.AccessDeniedException;
import com.proyecto.servicios.exception.BusinessException;
import com.proyecto.servicios.model.ErrorResponse;
import com.proyecto.servicios.model.transaccion.ConciliarTransaccionRequest;
import com.proyecto.servicios.model.transaccion.PagarServicioRequest;
import com.proyecto.servicios.model.transaccion.TransaccionResponse;
import com.proyecto.servicios.service.Impl.ConfirmacionTokenService;
import com.proyecto.servicios.service.TransaccionService;
import com.proyecto.servicios.util.ValidationUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/transacciones", "/v1/pagos"})
@Tag(name = "Transacciones Financieras", description = "Operaciones de pago de servicios, recargas, confirmación fuerte y conciliación")
@CrossOrigin(origins = "*")
@Slf4j
public class TransaccionController {

    private final TransaccionService transaccionService;

    @Autowired(required = false)
    private JwtUtil jwtUtil;

    @Autowired(required = false)
    private ConfirmacionTokenService confirmacionTokenService;

    public TransaccionController(TransaccionService transaccionService) {
        this.transaccionService = transaccionService;
    }

    @PostMapping(
            value = "/confirmacion-token",
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    @Operation(summary = "Generar token de confirmación fuerte (TTL 120s, un solo uso)")
    public ResponseEntity<Map<String, Object>> generarTokenConfirmacion(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        Long clienteId = extraerClienteIdAutenticadoObligatorio(authHeader);
        return ResponseEntity.ok(confirmacionTokenService.emitirToken(clienteId));
    }

    @PostMapping(value = "/autorizaciones", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Crear solicitud de autorización remota (TTL 120s)")
    public ResponseEntity<Map<String, Object>> crearAutorizacionRemota(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody(required = false) Map<String, String> body
    ) {
        Long clienteId = extraerClienteIdAutenticadoObligatorio(authHeader);
        String desc = body != null ? body.get("descripcion") : "Autorización de pago";
        return ResponseEntity.ok(confirmacionTokenService.crearAutorizacionRemota(clienteId, desc));
    }

    @GetMapping(value = "/autorizaciones/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Consultar estado de autorización remota")
    public ResponseEntity<Map<String, Object>> consultarAutorizacion(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        Long clienteId = extraerClienteIdAutenticadoObligatorio(authHeader);
        return ResponseEntity.ok(confirmacionTokenService.consultarAutorizacion(id, clienteId));
    }

    @PostMapping(value = "/autorizaciones/{id}/aprobar", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Aprobar autorización remota (desde móvil con huella/confirmación)")
    public ResponseEntity<Map<String, Object>> aprobarAutorizacion(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        Long clienteId = extraerClienteIdAutenticadoObligatorio(authHeader);
        return ResponseEntity.ok(confirmacionTokenService.aprobarAutorizacion(id, clienteId));
    }

    @PostMapping(
            value = "/pagar",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    @Operation(
            summary = "Procesar pago de servicio o recarga",
            description = "Valida propiedad anti-IDOR, límite de monto de operación, confirmación fuerte y ejecuta débito preventivo con idempotencia."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Transacción procesada",
                    content = @Content(schema = @Schema(implementation = TransaccionResponse.class))),
            @ApiResponse(responseCode = "400", description = "Parámetros inválidos",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "403", description = "Acceso denegado (anti-IDOR)",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "Transacción duplicada / idempotencia",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "422", description = "Saldo insuficiente o límite de operación excedido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<TransaccionResponse> pagarServicio(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Confirmation-Token", required = false) String confirmationToken,
            @Valid @RequestBody PagarServicioRequest request
    ) {
        Long jwtClienteId = extraerClienteIdSiHayHeader(authHeader);
        if (jwtClienteId != null) {
            if (request.getClienteId() != null && !jwtClienteId.equals(request.getClienteId())) {
                throw new AccessDeniedException("No tienes permiso para realizar pagos con la cuenta de otro cliente.");
            }
            if (confirmationToken != null && !confirmationToken.isBlank() && confirmacionTokenService != null) {
                confirmacionTokenService.consumirYValidarToken(confirmationToken, jwtClienteId);
            }
        }

        log.info("REST: Solicitud de pago de servicio recibida: cuenta={}, producto={}, monto={}",
                request.getNumeroCuenta(), request.getIdProducto(), request.getMonto());
        TransaccionResponse response = transaccionService.procesarPagoServicio(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping(value = "/{folio}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Consultar transacción por folio", description = "Verifica pertenencia del cliente dueño del JWT (anti-IDOR 403)")
    public ResponseEntity<TransaccionResponse> consultarPorFolio(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Parameter(description = "Folio único de la transacción")
            @PathVariable String folio
    ) {
        TransaccionResponse resp = transaccionService.consultarPorFolio(folio);
        Long jwtClienteId = extraerClienteIdSiHayHeader(authHeader);
        if (jwtClienteId != null && resp.getClienteId() != null && !jwtClienteId.equals(resp.getClienteId())) {
            throw new AccessDeniedException("No tienes permiso para consultar el detalle de esta transacción.");
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping(value = "/cuenta/{numeroCuenta}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Consultar transacciones por cuenta")
    public ResponseEntity<List<TransaccionResponse>> consultarPorCuenta(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String numeroCuenta
    ) {
        List<TransaccionResponse> lista = transaccionService.consultarPorCuenta(numeroCuenta);
        Long jwtClienteId = extraerClienteIdSiHayHeader(authHeader);
        if (jwtClienteId != null) {
            boolean ajena = lista.stream().anyMatch(tx -> tx.getClienteId() != null && !jwtClienteId.equals(tx.getClienteId()));
            if (ajena) {
                throw new AccessDeniedException("No tienes permiso para consultar movimientos de esta cuenta.");
            }
        }
        return ResponseEntity.ok(lista);
    }

    @GetMapping(value = "/cliente/{clienteId}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Consultar historial por cliente con filtros de fecha estrictos (desde / hasta AAAA-MM-DD)")
    public ResponseEntity<List<TransaccionResponse>> consultarPorCliente(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long clienteId,
            @RequestParam(value = "desde", required = false) String desdeStr,
            @RequestParam(value = "hasta", required = false) String hastaStr
    ) {
        Long jwtClienteId = extraerClienteIdSiHayHeader(authHeader);
        if (jwtClienteId != null && !jwtClienteId.equals(clienteId)) {
            throw new AccessDeniedException("No tienes permiso para consultar el historial de otro cliente.");
        }

        LocalDate desde = ValidationUtils.parseFechaCalendarioEstricta(desdeStr, "desde");
        LocalDate hasta = ValidationUtils.parseFechaCalendarioEstricta(hastaStr, "hasta");
        if (desde != null && hasta != null && hasta.isBefore(desde)) {
            throw new BusinessException("La fecha 'hasta' no puede ser anterior a la fecha 'desde'.");
        }

        List<TransaccionResponse> lista = transaccionService.consultarPorCliente(clienteId);
        if (desde == null && hasta == null) {
            return ResponseEntity.ok(lista);
        }

        List<TransaccionResponse> filtradas = lista.stream().filter(tx -> {
            if (tx.getFechaHora() == null) return true;
            LocalDate fechaTx = tx.getFechaHora().toLocalDate();
            if (desde != null && fechaTx.isBefore(desde)) return false;
            if (hasta != null && fechaTx.isAfter(hasta)) return false;
            return true;
        }).toList();

        return ResponseEntity.ok(filtradas);
    }

    @PostMapping(
            value = "/{folio}/conciliar",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    @Operation(summary = "Conciliar transacción pendiente")
    public ResponseEntity<TransaccionResponse> conciliar(
            @PathVariable String folio,
            @Valid @RequestBody ConciliarTransaccionRequest request
    ) {
        log.info("REST: Solicitud de conciliación recibida: folio={}, accion={}", folio, request.getAccion());
        TransaccionResponse response = transaccionService.conciliarTransaccion(folio, request);
        return ResponseEntity.ok(response);
    }

    private Long extraerClienteIdSiHayHeader(String authHeader) {
        if (authHeader == null || authHeader.isBlank() || jwtUtil == null) {
            return null;
        }
        Long id = jwtUtil.extraerClienteIdDesdeHeader(authHeader);
        if (id == null) {
            throw new BusinessException("Token de sesión inválido o expirado.");
        }
        return id;
    }

    private Long extraerClienteIdAutenticadoObligatorio(String authHeader) {
        if (authHeader == null || authHeader.isBlank() || jwtUtil == null) {
            throw new BusinessException("Token de sesión requerido.");
        }
        Long id = jwtUtil.extraerClienteIdDesdeHeader(authHeader);
        if (id == null) {
            throw new BusinessException("Token de sesión inválido o expirado.");
        }
        return id;
    }
}
