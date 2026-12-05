package com.proyecto.servicios.controller;

import com.proyecto.servicios.model.ErrorResponse;
import com.proyecto.servicios.model.producto.ProductoDTO;
import com.proyecto.servicios.model.producto.ProductoListResponse;
import com.proyecto.servicios.service.ProductoService;
import com.proyecto.servicios.util.ValidationUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/productos", "/v1/productos"})
@Tag(name = "Productos", description = "Operaciones de consulta sobre el catálogo de productos externos")
@CrossOrigin(origins = "*")
@Slf4j
public class ProductoController {

    private final ProductoService productoService;

    public ProductoController(ProductoService productoService) {
        this.productoService = productoService;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Obtener lista de productos", description = "Consulta el listado de productos con búsqueda segura (máx. 60 chars)")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Productos obtenidos exitosamente",
                    content = @Content(schema = @Schema(implementation = ProductoListResponse.class))),
            @ApiResponse(responseCode = "400", description = "Parámetro de búsqueda inválido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "401", description = "No autorizado / Error de token",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "502", description = "Respuesta no exitosa del servicio externo",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "503", description = "Servicio externo no disponible / Error de comunicación",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "504", description = "Tiempo de espera agotado al consultar el servicio",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<ProductoListResponse> obtenerProductos(
            @RequestParam(value = "search", required = false) String search
    ) {
        log.info("Endpoint [GET /productos] invocado");
        ValidationUtils.validarBusquedaSegura(search);
        ProductoListResponse response = productoService.obtenerListaProductos();

        if (search != null && !search.trim().isEmpty() && response != null && response.getProductos() != null) {
            String q = search.trim().toLowerCase();
            List<ProductoDTO> filtrados = response.getProductos().stream()
                    .filter(p -> (p.getNombre() != null && p.getNombre().toLowerCase().contains(q))
                            || (p.getDescripcion() != null && p.getDescripcion().toLowerCase().contains(q))
                            || (p.getCategoria() != null && p.getCategoria().toLowerCase().contains(q))
                            || (p.getId() != null && p.getId().toLowerCase().contains(q)))
                    .toList();
            return ResponseEntity.ok(ProductoListResponse.builder()
                    .status(response.getStatus())
                    .message(response.getMessage())
                    .productos(filtrados)
                    .build());
        }

        return ResponseEntity.ok(response);
    }
}
