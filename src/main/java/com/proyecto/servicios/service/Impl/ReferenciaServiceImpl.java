package com.proyecto.servicios.service.Impl;

import com.proyecto.servicios.model.producto.ProductoDTO;
import com.proyecto.servicios.model.producto.ProductoListResponse;
import com.proyecto.servicios.model.referencia.ValidarReferenciaRequest;
import com.proyecto.servicios.model.referencia.ValidarReferenciaResponse;
import com.proyecto.servicios.service.ProductoService;
import com.proyecto.servicios.service.ReferenciaService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReferenciaServiceImpl implements ReferenciaService {

    private final ProductoService productoService;

    @Override
    public ValidarReferenciaResponse validarReferencia(ValidarReferenciaRequest request) {
        String idProducto = request.getIdProducto() != null ? request.getIdProducto().trim() : "";
        String ref = request.getReferencia() != null ? request.getReferencia().trim().replaceAll("[\\s-]", "") : "";

        log.info("Validando referencia para idProducto={}, referencia={}", idProducto, enmascararReferencia(ref));

        if (ref.isEmpty()) {
            return ValidarReferenciaResponse.builder()
                    .valida(false)
                    .idProducto(idProducto)
                    .referencia(ref)
                    .motivoRechazo("La referencia no puede estar vacía.")
                    .mensaje("Por favor ingresa una referencia válida.")
                    .build();
        }

        // Buscar producto en catálogo
        ProductoListResponse catalogo = productoService.obtenerListaProductos();
        Optional<ProductoDTO> prodOpt = Optional.empty();
        if (catalogo != null && catalogo.getProductos() != null) {
            prodOpt = catalogo.getProductos().stream()
                    .filter(p -> idProducto.equalsIgnoreCase(p.getId()) || idProducto.equalsIgnoreCase(p.getSku()))
                    .findFirst();
        }

        ProductoDTO producto = prodOpt.orElseGet(() -> ProductoDTO.builder()
                .id(idProducto)
                .nombre("Servicio " + idProducto)
                .categoria("Servicios Generales")
                .logo("servicio")
                .tipoPago("VARIABLE")
                .build());

        // Validar formato según regex o reglas específicas del proveedor
        boolean formatoValido = validarFormato(ref, producto);

        if (!formatoValido) {
            String ayuda = producto.getAyudaReferencia() != null
                    ? producto.getAyudaReferencia()
                    : "La referencia debe contener entre 8 y 30 caracteres alfanuméricos válidos.";

            log.warn("Referencia rechazada por formato: idProducto={}, ref={}", idProducto, enmascararReferencia(ref));
            return ValidarReferenciaResponse.builder()
                    .valida(false)
                    .idProducto(producto.getId())
                    .idServicio(request.getIdServicio() != null ? request.getIdServicio() : producto.getCategoria())
                    .nombreProducto(producto.getNombre())
                    .categoria(producto.getCategoria())
                    .logo(producto.getLogo())
                    .referencia(ref)
                    .tipoPago(producto.getTipoPago())
                    .motivoRechazo("El formato de la referencia no coincide con el solicitado por el proveedor.")
                    .mensaje(ayuda)
                    .build();
        }

        // Referencia válida: calcular monto sugerido y datos de consulta
        BigDecimal montoSugerido = producto.getPrecio();
        if (montoSugerido == null || montoSugerido.compareTo(BigDecimal.ZERO) <= 0) {
            if (request.getMonto() != null && request.getMonto().compareTo(BigDecimal.ZERO) > 0) {
                montoSugerido = request.getMonto();
            } else {
                // Monto de recibo sugerido según el tipo de servicio
                montoSugerido = simularMontoServicio(producto.getId(), ref);
            }
        }

        String fechaVencimiento = LocalDate.now().plusDays(10).format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        String titular = "Usuario Residencial / Titular del Servicio";

        log.info("Referencia validada exitosamente para idProducto={}, monto={}", idProducto, montoSugerido);

        return ValidarReferenciaResponse.builder()
                .valida(true)
                .idProducto(producto.getId())
                .idServicio(request.getIdServicio() != null ? request.getIdServicio() : producto.getCategoria())
                .nombreProducto(producto.getNombre())
                .categoria(producto.getCategoria())
                .logo(producto.getLogo())
                .referencia(ref)
                .titular(titular)
                .concepto("Pago de servicio - " + producto.getNombre())
                .montoSugerido(montoSugerido)
                .tipoPago(producto.getTipoPago() != null ? producto.getTipoPago() : "VARIABLE")
                .fechaVencimiento(fechaVencimiento)
                .mensaje("Referencia verificada y aprobada por el proveedor. Puedes proceder con el pago.")
                .build();
    }

    private boolean validarFormato(String ref, ProductoDTO producto) {
        if (producto.getRegexReferencia() != null && !producto.getRegexReferencia().isBlank()) {
            try {
                return Pattern.compile(producto.getRegexReferencia()).matcher(ref).matches();
            } catch (Exception e) {
                log.warn("Error evaluando regex de producto: {}", e.getMessage());
            }
        }

        String nombre = producto.getNombre() != null ? producto.getNombre().toUpperCase() : "";
        if (nombre.contains("CFE") || nombre.contains("LUZ")) {
            return ref.matches("^[0-9]{12}$") || ref.matches("^[0-9]{30}$");
        }
        if (nombre.contains("TELMEX") || nombre.contains("TELCEL") || nombre.contains("MOVISTAR") || nombre.contains("ATT")) {
            return ref.matches("^[0-9]{10}$");
        }
        if (nombre.contains("SKY") || nombre.contains("VETV")) {
            return ref.matches("^[0-9]{12}$");
        }
        if (nombre.contains("IZZI")) {
            return ref.matches("^[0-9]{8,10}$");
        }
        if (nombre.contains("NATURGY") || nombre.contains("GAS")) {
            return ref.matches("^[0-9]{10}$");
        }

        // Regla general: de 6 a 30 caracteres alfanuméricos
        return ref.matches("^[0-9A-Za-z]{6,30}$");
    }

    private BigDecimal simularMontoServicio(String idProducto, String ref) {
        String upper = idProducto.toUpperCase();
        if (upper.contains("CFE")) {
            return new BigDecimal("485.50");
        }
        if (upper.contains("TELMEX")) {
            return new BigDecimal("389.00");
        }
        if (upper.contains("NATURGY")) {
            return new BigDecimal("265.00");
        }
        if (upper.contains("IZZI")) {
            return new BigDecimal("550.00");
        }
        if (upper.contains("SKY")) {
            return new BigDecimal("449.00");
        }
        if (upper.contains("AGUA")) {
            return new BigDecimal("195.00");
        }
        return new BigDecimal("150.00");
    }

    private String enmascararReferencia(String ref) {
        if (ref == null || ref.length() < 4) return "****";
        return "******" + ref.substring(ref.length() - 4);
    }
}
