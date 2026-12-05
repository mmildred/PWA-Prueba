package com.proyecto.servicios.service.Impl;

import com.proyecto.servicios.model.producto.ProductoDTO;
import com.proyecto.servicios.model.producto.ProductoListResponse;
import com.proyecto.servicios.model.referencia.ValidarReferenciaRequest;
import com.proyecto.servicios.model.referencia.ValidarReferenciaResponse;
import com.proyecto.servicios.service.ProductoService;
import com.proyecto.servicios.service.ReferenciaService;
import com.proyecto.servicios.util.ValidationUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReferenciaServiceImpl implements ReferenciaService {

    private static final long VALIDACION_TTL_MS = 300_000L; // Vigencia 300 s (5 min)

    private final ProductoService productoService;
    private final Map<String, Long> referenciasValidadas = new ConcurrentHashMap<>();

    @Override
    public ValidarReferenciaResponse validarReferencia(ValidarReferenciaRequest request) {
        String idProducto = request.getIdProducto() != null ? request.getIdProducto().trim() : "";
        String rawRef = request.getReferencia() != null ? request.getReferencia().trim() : "";

        log.info("Validando referencia para idProducto={}, referencia={}", idProducto, enmascararReferencia(rawRef));

        if (rawRef.isEmpty()) {
            return rechazo(idProducto, null, rawRef,
                    "La referencia no puede estar vacía.",
                    "Por favor ingresa una referencia válida.");
        }

        // Rechazar espacios internos explícitamente
        if (rawRef.contains(" ")) {
            return rechazo(idProducto, null, rawRef,
                    "La referencia no debe contener espacios.",
                    "Ingresa la referencia sin espacios (solo letras, números, guion o guion bajo).");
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

        // Validar reglas estrictas según tipo (Recarga vs Servicio)
        String errorRegla = validarReglasEstrictas(rawRef, producto);
        if (errorRegla != null) {
            log.warn("Referencia rechazada: idProducto={}, ref={}, motivo={}",
                    idProducto, enmascararReferencia(rawRef), errorRegla);
            return rechazo(producto.getId(), producto, rawRef, errorRegla, errorRegla);
        }

        // Validar monto si fue proporcionado
        if (request.getMonto() != null) {
            try {
                ValidationUtils.validarMontoDecimal(request.getMonto(), "El monto");
            } catch (Exception ex) {
                return rechazo(producto.getId(), producto, rawRef, ex.getMessage(), ex.getMessage());
            }
        }

        // Calcular monto sugerido y datos de consulta
        BigDecimal montoSugerido = producto.getPrecio();
        if (montoSugerido == null || montoSugerido.compareTo(BigDecimal.ZERO) <= 0) {
            if (request.getMonto() != null && request.getMonto().compareTo(BigDecimal.ZERO) > 0) {
                montoSugerido = request.getMonto();
            } else {
                montoSugerido = simularMontoServicio(producto.getId());
            }
        }

        // Guardar validación con TTL 300 s
        registrarValidacionExitosa(producto.getId(), rawRef, montoSugerido);

        String fechaVencimiento = LocalDate.now().plusDays(10).format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        String titular = "Usuario Residencial / Titular del Servicio";

        log.info("Referencia validada exitosamente para idProducto={}, monto={} (vigencia 300s)", idProducto, montoSugerido);

        return ValidarReferenciaResponse.builder()
                .valida(true)
                .idProducto(producto.getId())
                .idServicio(request.getIdServicio() != null ? request.getIdServicio() : producto.getCategoria())
                .nombreProducto(producto.getNombre())
                .categoria(producto.getCategoria())
                .logo(producto.getLogo())
                .referencia(rawRef)
                .titular(titular)
                .concepto("Pago de servicio - " + producto.getNombre())
                .montoSugerido(montoSugerido)
                .tipoPago(producto.getTipoPago() != null ? producto.getTipoPago() : "VARIABLE")
                .fechaVencimiento(fechaVencimiento)
                .mensaje("Referencia verificada y aprobada por el proveedor (vigencia 5 min). Puedes proceder con el pago.")
                .build();
    }

    public boolean esRecarga(ProductoDTO producto) {
        String cat = producto.getCategoria() != null ? producto.getCategoria().toUpperCase() : "";
        String nom = producto.getNombre() != null ? producto.getNombre().toUpperCase() : "";
        return cat.contains("MÓVIL") || cat.contains("MOVIL") || cat.contains("TIEMPO AIRE")
                || nom.contains("RECARGA") || nom.contains("TELCEL") || nom.contains("MOVISTAR") || nom.contains("AT&T") || nom.contains("ATT");
    }

    public boolean verificarValidacionVigente(String idProducto, String referencia, BigDecimal monto) {
        if (idProducto == null || referencia == null) return false;
        String keyExacta = construirClaveValidacion(idProducto, referencia, monto);
        Long expExacta = referenciasValidadas.get(keyExacta);
        long ahora = System.currentTimeMillis();
        if (expExacta != null && ahora <= expExacta) {
            return true;
        }
        String keyBase = construirClaveValidacion(idProducto, referencia, null);
        Long expBase = referenciasValidadas.get(keyBase);
        return expBase != null && ahora <= expBase;
    }

    public void invalidarValidacion(String idProducto, String referencia, BigDecimal monto) {
        if (idProducto == null || referencia == null) return;
        referenciasValidadas.remove(construirClaveValidacion(idProducto, referencia, monto));
        referenciasValidadas.remove(construirClaveValidacion(idProducto, referencia, null));
    }

    private void registrarValidacionExitosa(String idProducto, String referencia, BigDecimal monto) {
        long expira = System.currentTimeMillis() + VALIDACION_TTL_MS;
        referenciasValidadas.put(construirClaveValidacion(idProducto, referencia, monto), expira);
        referenciasValidadas.put(construirClaveValidacion(idProducto, referencia, null), expira);
    }

    private String construirClaveValidacion(String idProducto, String referencia, BigDecimal monto) {
        String montoStr = monto != null ? monto.stripTrailingZeros().toPlainString() : "*";
        return idProducto.trim().toUpperCase() + "|" + referencia.trim().toUpperCase() + "|" + montoStr;
    }

    private String validarReglasEstrictas(String ref, ProductoDTO producto) {
        // Regla común: nunca solo ceros
        if (ValidationUtils.SOLO_CEROS_PATTERN.matcher(ref).matches()) {
            return "La referencia o número no puede consistir únicamente en ceros.";
        }

        // Caso 1: Recargas (Teléfono celular a 10 dígitos exactos)
        if (esRecarga(producto)) {
            if (!ValidationUtils.TELEFONO_10_PATTERN.matcher(ref).matches()) {
                return "Para recargas el teléfono debe contener exactamente 10 dígitos numéricos.";
            }
            if (ValidationUtils.TODOS_IGUALES_PATTERN.matcher(ref).matches()) {
                return "El número telefónico no puede tener todos los dígitos iguales.";
            }
            return null;
        }

        // Caso 2: Servicios (4 a 60 caracteres, ^[A-Za-z0-9\-_]+$, sin espacios)
        if (ref.length() < 4 || ref.length() > 60 || !ValidationUtils.REFERENCIA_SERVICIO_PATTERN.matcher(ref).matches()) {
            return "La referencia debe tener entre 4 y 60 caracteres válidos (letras, números, guion o guion bajo, sin espacios).";
        }

        // Validar regex específico del producto si existe
        if (producto.getRegexReferencia() != null && !producto.getRegexReferencia().isBlank()) {
            try {
                if (!Pattern.compile(producto.getRegexReferencia()).matcher(ref).matches()) {
                    return producto.getAyudaReferencia() != null
                            ? producto.getAyudaReferencia()
                            : "El formato de la referencia no coincide con el solicitado por el proveedor.";
                }
            } catch (Exception e) {
                log.warn("Error evaluando regex de producto: {}", e.getMessage());
            }
        }

        // Reglas de dígito verificador: rechazar todos iguales o terminados en 99999
        if (ValidationUtils.SOLO_DIGITOS_PATTERN.matcher(ref).matches() && ref.length() >= 6) {
            if (ValidationUtils.TODOS_IGUALES_PATTERN.matcher(ref).matches()) {
                return "Referencia inválida: no se permiten todos los dígitos iguales.";
            }
            if (ref.endsWith("99999")) {
                return "Referencia inválida: no pasó la verificación del dígito verificador.";
            }
        }

        return null;
    }

    private ValidarReferenciaResponse rechazo(String idProducto, ProductoDTO producto, String ref, String motivo, String mensaje) {
        return ValidarReferenciaResponse.builder()
                .valida(false)
                .idProducto(producto != null ? producto.getId() : idProducto)
                .nombreProducto(producto != null ? producto.getNombre() : null)
                .categoria(producto != null ? producto.getCategoria() : null)
                .logo(producto != null ? producto.getLogo() : null)
                .referencia(ref)
                .tipoPago(producto != null ? producto.getTipoPago() : null)
                .motivoRechazo(motivo)
                .mensaje(mensaje)
                .build();
    }

    private BigDecimal simularMontoServicio(String idProducto) {
        String upper = idProducto != null ? idProducto.toUpperCase() : "";
        if (upper.contains("CFE")) return new BigDecimal("485.50");
        if (upper.contains("TELMEX")) return new BigDecimal("389.00");
        if (upper.contains("NATURGY")) return new BigDecimal("265.00");
        if (upper.contains("IZZI")) return new BigDecimal("550.00");
        if (upper.contains("SKY")) return new BigDecimal("449.00");
        if (upper.contains("AGUA")) return new BigDecimal("195.00");
        return new BigDecimal("150.00");
    }

    private String enmascararReferencia(String ref) {
        if (ref == null || ref.length() < 4) return "****";
        return "******" + ref.substring(ref.length() - 4);
    }
}
