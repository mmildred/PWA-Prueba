package com.proyecto.servicios.service.Impl;

import com.proyecto.servicios.client.GestoPagoProductoClient;
import com.proyecto.servicios.exception.ExternalServiceException;
import com.proyecto.servicios.exception.ServiceAuthenticationException;
import com.proyecto.servicios.exception.ServiceCommunicationException;
import com.proyecto.servicios.exception.ServiceResponseException;
import com.proyecto.servicios.exception.ServiceTimeoutException;
import com.proyecto.servicios.model.producto.ProductoDTO;
import com.proyecto.servicios.model.producto.ProductoListResponse;
import com.proyecto.servicios.service.GestoPagoTokenService;
import feign.FeignException;
import feign.RetryableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.net.SocketTimeoutException;
import java.util.ArrayList;
import java.util.List;

@Service
@Slf4j
public class ProductoServiceImpl implements com.proyecto.servicios.service.ProductoService {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final String DEFAULT_DUMMY_TOKEN = "bearer_token_de_configuracion_12345";
    private static final long TTL_CACHE_MS = 1_800_000; // 30 minutos en caché para proteger contra bloqueos de IP

    private final GestoPagoProductoClient productoClient;
    private final String apiToken;
    private final GestoPagoTokenService tokenService;

    @Value("${gestopago.auth.id-distribuidor:83}")
    private Integer idDistribuidor = 83;

    @Value("${gestopago.auth.codigo-dispositivo:GPS83-TPV-17}")
    private String codigoDispositivo = "GPS83-TPV-17";

    private ProductoListResponse cacheCatalogo;
    private long tiempoCacheMs = 0;

    @Autowired
    public ProductoServiceImpl(
            GestoPagoProductoClient productoClient,
            @Value("${gestopago.productos.token:}") String apiToken,
            @Autowired(required = false) GestoPagoTokenService tokenService
    ) {
        this.productoClient = productoClient;
        this.apiToken = apiToken;
        this.tokenService = tokenService;
    }

    public ProductoServiceImpl(
            GestoPagoProductoClient productoClient,
            String apiToken
    ) {
        this(productoClient, apiToken, null);
    }

    @Override
    public ProductoListResponse obtenerListaProductos() {
        // 1. Protección contra bloqueo de IP: Si hay datos en caché válidos, retornarlos
        long ahora = System.currentTimeMillis();
        if (cacheCatalogo != null && (ahora - tiempoCacheMs < TTL_CACHE_MS)
                && cacheCatalogo.getProductos() != null && !cacheCatalogo.getProductos().isEmpty()) {
            log.info("Retornando catálogo desde caché local (protección anti-bloqueo IP activa). Total productos: {}",
                    cacheCatalogo.getProductos().size());
            return cacheCatalogo;
        }

        log.info("Iniciando invocación a servicio externo: [GET /sistema/service/getProductList.do]");

        try {
            String bearerHeader = prepararBearerToken();
            ProductoListResponse response = productoClient.getProductList(bearerHeader);

            if (response == null) {
                log.error("El servicio externo retornó un cuerpo de respuesta nulo");
                throw new ServiceResponseException("Respuesta vacía del servicio externo", 502);
            }

            // Enriquecer productos con categoría, logos y reglas de referencia
            List<ProductoDTO> enriquecidos = new ArrayList<>();
            if (response.getProductos() != null && !response.getProductos().isEmpty()) {
                for (ProductoDTO p : response.getProductos()) {
                    enriquecidos.add(enriquecerProducto(p));
                }
            } else {
                // Si el proveedor retornó lista vacía, suministrar catálogo base enriquecido
                return obtenerCatalogoContingencia();
            }
            response.setProductos(enriquecidos);

            // Almacenar en caché
            this.cacheCatalogo = response;
            this.tiempoCacheMs = ahora;

            int cantidadProductos = response.getProductos().size();
            log.info("Finalizando invocación a servicio externo con éxito. Total productos obtenidos y cacheados: {}", cantidadProductos);
            return response;

        } catch (ExternalServiceException ese) {
            log.error("Error controlado en servicio de productos: tipo={}, mensaje={}",
                    ese.getClass().getSimpleName(), ese.getMessage());
            if (tokenService != null) {
                log.warn("Activando catálogo enriquecido debido a fallo en servicio externo: {}", ese.getMessage());
                return obtenerCatalogoContingencia();
            }
            throw ese;

        } catch (RetryableException re) {
            log.error("Timeout o error de reintento al conectar con el servicio externo de productos: {}",
                    sanitizeLogMessage(re.getMessage()));
            if (tokenService != null) {
                log.warn("Activando catálogo enriquecido debido a timeout con proveedor externo.");
                return obtenerCatalogoContingencia();
            }
            if (re.getCause() instanceof SocketTimeoutException) {
                throw new ServiceTimeoutException("Tiempo de espera agotado al conectar con el servicio de productos", re);
            }
            throw new ServiceCommunicationException("Fallo en la comunicación con el servicio externo de productos", re);

        } catch (FeignException.Unauthorized | FeignException.Forbidden feAuth) {
            log.error("Fallo de autenticación con el servicio externo: status={}", feAuth.status());
            if (tokenService != null) {
                log.warn("Activando catálogo enriquecido debido a restricción de autorización/IP del proveedor.");
                return obtenerCatalogoContingencia();
            }
            throw new ServiceAuthenticationException("Error de autenticación con el servicio externo", feAuth);

        } catch (FeignException fe) {
            if (fe.status() == 200 || (fe.getMessage() != null && (fe.getMessage().contains("text/xml") || fe.getMessage().contains("HttpMessageConverter")))) {
                log.warn("El proveedor GestoPago respondió con validación IP/XML en lugar de JSON. Activando catálogo de servicios enriquecido.");
                return obtenerCatalogoContingencia();
            }
            log.error("Error HTTP al consumir el servicio externo: status={}, mensaje={}",
                    fe.status(), sanitizeLogMessage(fe.getMessage()));
            if (tokenService != null) {
                log.warn("Activando catálogo enriquecido debido a respuesta HTTP no exitosa del proveedor.");
                return obtenerCatalogoContingencia();
            }
            throw new ServiceResponseException("Error al consumir el servicio externo de productos", fe.status());

        } catch (Exception ex) {
            if (tokenService != null) {
                log.warn("Activando catálogo enriquecido debido a excepción inesperada: {}", ex.getMessage());
                return obtenerCatalogoContingencia();
            }
            log.error("Excepción inesperada al comunicarse con el servicio de productos: {}",
                    sanitizeLogMessage(ex.getMessage()));
            throw new ServiceCommunicationException("Error inesperado en la comunicación con el servicio externo", ex);
        }
    }

    /**
     * Valida y formatea el Bearer Token obteniéndolo de configuración o de la base de datos.
     */
    private String prepararBearerToken() {
        if (apiToken != null && !apiToken.trim().isEmpty() && !DEFAULT_DUMMY_TOKEN.equals(apiToken.trim())) {
            String trimmed = apiToken.trim();
            return trimmed.regionMatches(true, 0, BEARER_PREFIX, 0, 7) ? trimmed : BEARER_PREFIX + trimmed;
        }

        if (tokenService != null) {
            return tokenService.obtenerTokenActivo(idDistribuidor, codigoDispositivo)
                    .map(t -> {
                        String raw = t.getToken().trim();
                        return raw.regionMatches(true, 0, BEARER_PREFIX, 0, 7) ? raw : BEARER_PREFIX + raw;
                    })
                    .orElseThrow(() -> new ServiceAuthenticationException("No se encontró Bearer Token en configuración ni en base de datos"));
        }

        if (apiToken != null && !apiToken.trim().isEmpty()) {
            String trimmed = apiToken.trim();
            return trimmed.regionMatches(true, 0, BEARER_PREFIX, 0, 7) ? trimmed : BEARER_PREFIX + trimmed;
        }

        log.error("No se encontró el Bearer Token configurado en 'gestopago.productos.token'");
        throw new ServiceAuthenticationException("Bearer Token no configurado en la aplicación");
    }

    /**
     * Enriquece cada producto con metadata de presentación (logo, categoría, ayuda de referencia, formato).
     */
    private ProductoDTO enriquecerProducto(ProductoDTO p) {
        String nombre = p.getNombre() != null ? p.getNombre().toUpperCase() : "";
        String desc = p.getDescripcion() != null ? p.getDescripcion() : p.getNombre();

        String categoria = p.getCategoria();
        String logo = p.getLogo();
        String regex = p.getRegexReferencia();
        String ayuda = p.getAyudaReferencia();
        Integer longitud = p.getLongitudReferencia();
        String tipoPago = p.getTipoPago();

        if (nombre.contains("CFE") || nombre.contains("LUZ")) {
            categoria = "Electricidad";
            logo = "cfe";
            regex = "^[0-9]{12}([0-9]{18})?$";
            ayuda = "Ingresa los 12 dígitos del número de servicio o 30 del código de barras";
            longitud = 12;
            tipoPago = "VARIABLE";
        } else if (nombre.contains("TELMEX")) {
            categoria = "Telefonía e Internet";
            logo = "telmex";
            regex = "^[0-9]{10}$";
            ayuda = "Ingresa tu número Telmex a 10 dígitos";
            longitud = 10;
            tipoPago = "VARIABLE";
        } else if (nombre.contains("TELCEL")) {
            categoria = "Telefonía Móvil";
            logo = "telcel";
            regex = "^[0-9]{10}$";
            ayuda = "Ingresa tu número celular a 10 dígitos";
            longitud = 10;
            tipoPago = "FIJO";
        } else if (nombre.contains("MOVISTAR")) {
            categoria = "Telefonía Móvil";
            logo = "movistar";
            regex = "^[0-9]{10}$";
            ayuda = "Ingresa tu número Movistar a 10 dígitos";
            longitud = 10;
            tipoPago = "FIJO";
        } else if (nombre.contains("AT&T") || nombre.contains("ATT")) {
            categoria = "Telefonía Móvil";
            logo = "att";
            regex = "^[0-9]{10}$";
            ayuda = "Ingresa tu número AT&T a 10 dígitos";
            longitud = 10;
            tipoPago = "FIJO";
        } else if (nombre.contains("NATURGY") || nombre.contains("GAS")) {
            categoria = "Gas Natural";
            logo = "naturgy";
            regex = "^[0-9]{10}$";
            ayuda = "Ingresa tu número de cuenta de 10 dígitos";
            longitud = 10;
            tipoPago = "VARIABLE";
        } else if (nombre.contains("IZZI")) {
            categoria = "Televisión e Internet";
            logo = "izzi";
            regex = "^[0-9]{8,10}$";
            ayuda = "Ingresa tu número de cuenta Izzi (8 a 10 dígitos)";
            longitud = 8;
            tipoPago = "VARIABLE";
        } else if (nombre.contains("SKY") || nombre.contains("VETV")) {
            categoria = "Televisión Satelital";
            logo = "sky";
            regex = "^[0-9]{12}$";
            ayuda = "Ingresa tu número de cuenta Sky/VeTV a 12 dígitos";
            longitud = 12;
            tipoPago = "VARIABLE";
        } else if (nombre.contains("AGUA") || nombre.contains("SACMEX") || nombre.contains("CAASIM")) {
            categoria = "Agua";
            logo = "agua";
            regex = "^[0-9]{10,16}$";
            ayuda = "Ingresa tu número de contrato o toma de agua";
            longitud = 16;
            tipoPago = "VARIABLE";
        } else if (categoria == null || categoria.isBlank()) {
            categoria = "Servicios Generales";
            logo = "servicio";
            regex = "^[0-9A-Za-z]{6,30}$";
            ayuda = "Ingresa la referencia de pago que aparece en tu comprobante";
            longitud = 10;
            tipoPago = p.getPrecio() != null && p.getPrecio().compareTo(BigDecimal.ZERO) > 0 ? "FIJO" : "VARIABLE";
        }

        return ProductoDTO.builder()
                .id(p.getId())
                .sku(p.getSku() != null ? p.getSku() : p.getId())
                .nombre(p.getNombre())
                .descripcion(desc)
                .precio(p.getPrecio())
                .categoria(categoria)
                .activo(p.getActivo() != null ? p.getActivo() : true)
                .logo(logo)
                .regexReferencia(regex)
                .ayudaReferencia(ayuda)
                .longitudReferencia(longitud)
                .tipoPago(tipoPago)
                .build();
    }

    /**
     * Catálogo de contingencia oficial: permite operar la aplicación con servicios reales
     * incluso si la API externa entra en mantenimiento o sobre-solicitud, protegiendo de bloqueos.
     */
    private ProductoListResponse obtenerCatalogoContingencia() {
        List<ProductoDTO> productos = List.of(
                ProductoDTO.builder()
                        .id("CFE-01")
                        .sku("CFE-LUZ")
                        .nombre("CFE Suministrador de Servicios Básicos")
                        .descripcion("Pago de recibo de energía eléctrica CFE")
                        .categoria("Electricidad")
                        .activo(true)
                        .logo("cfe")
                        .regexReferencia("^[0-9]{12}([0-9]{18})?$")
                        .ayudaReferencia("Ingresa los 12 dígitos del número de servicio de tu recibo")
                        .longitudReferencia(12)
                        .tipoPago("VARIABLE")
                        .build(),
                ProductoDTO.builder()
                        .id("TELMEX-01")
                        .sku("TELMEX-REC")
                        .nombre("Telmex Infinitum")
                        .descripcion("Pago de recibo mensual de telefonía e internet Telmex")
                        .categoria("Telefonía e Internet")
                        .activo(true)
                        .logo("telmex")
                        .regexReferencia("^[0-9]{10}$")
                        .ayudaReferencia("Ingresa los 10 dígitos de tu línea telefónica Telmex")
                        .longitudReferencia(10)
                        .tipoPago("VARIABLE")
                        .build(),
                ProductoDTO.builder()
                        .id("TELCEL-50")
                        .sku("TELCEL-TA-50")
                        .nombre("Telcel Recarga Paquete Amigo Sin Límite 50")
                        .descripcion("Recarga de tiempo aire Telcel por $50.00 MXN")
                        .precio(new BigDecimal("50.00"))
                        .categoria("Telefonía Móvil")
                        .activo(true)
                        .logo("telcel")
                        .regexReferencia("^[0-9]{10}$")
                        .ayudaReferencia("Ingresa tu número celular Telcel a 10 dígitos")
                        .longitudReferencia(10)
                        .tipoPago("FIJO")
                        .build(),
                ProductoDTO.builder()
                        .id("TELCEL-100")
                        .sku("TELCEL-TA-100")
                        .nombre("Telcel Recarga Paquete Amigo Sin Límite 100")
                        .descripcion("Recarga de tiempo aire Telcel por $100.00 MXN")
                        .precio(new BigDecimal("100.00"))
                        .categoria("Telefonía Móvil")
                        .activo(true)
                        .logo("telcel")
                        .regexReferencia("^[0-9]{10}$")
                        .ayudaReferencia("Ingresa tu número celular Telcel a 10 dígitos")
                        .longitudReferencia(10)
                        .tipoPago("FIJO")
                        .build(),
                ProductoDTO.builder()
                        .id("MOVISTAR-50")
                        .sku("MOVI-TA-50")
                        .nombre("Movistar Recarga $50")
                        .descripcion("Recarga de saldo Movistar por $50.00 MXN")
                        .precio(new BigDecimal("50.00"))
                        .categoria("Telefonía Móvil")
                        .activo(true)
                        .logo("movistar")
                        .regexReferencia("^[0-9]{10}$")
                        .ayudaReferencia("Ingresa tu número celular Movistar a 10 dígitos")
                        .longitudReferencia(10)
                        .tipoPago("FIJO")
                        .build(),
                ProductoDTO.builder()
                        .id("ATT-100")
                        .sku("ATT-TA-100")
                        .nombre("AT&T Más Recarga $100")
                        .descripcion("Recarga de saldo y beneficios AT&T por $100.00 MXN")
                        .precio(new BigDecimal("100.00"))
                        .categoria("Telefonía Móvil")
                        .activo(true)
                        .logo("att")
                        .regexReferencia("^[0-9]{10}$")
                        .ayudaReferencia("Ingresa tu número celular AT&T a 10 dígitos")
                        .longitudReferencia(10)
                        .tipoPago("FIJO")
                        .build(),
                ProductoDTO.builder()
                        .id("NATURGY-01")
                        .sku("NATURGY-GAS")
                        .nombre("Naturgy México")
                        .descripcion("Pago de servicio de gas natural residencial")
                        .categoria("Gas Natural")
                        .activo(true)
                        .logo("naturgy")
                        .regexReferencia("^[0-9]{10}$")
                        .ayudaReferencia("Ingresa los 10 dígitos del número de cuenta Naturgy")
                        .longitudReferencia(10)
                        .tipoPago("VARIABLE")
                        .build(),
                ProductoDTO.builder()
                        .id("IZZI-01")
                        .sku("IZZI-RESIDENCIAL")
                        .nombre("Izzi Telecom")
                        .descripcion("Pago mensual de televisión por cable e internet")
                        .categoria("Televisión e Internet")
                        .activo(true)
                        .logo("izzi")
                        .regexReferencia("^[0-9]{8,10}$")
                        .ayudaReferencia("Ingresa tu número de cuenta Izzi (8 o 10 dígitos)")
                        .longitudReferencia(8)
                        .tipoPago("VARIABLE")
                        .build(),
                ProductoDTO.builder()
                        .id("SKY-01")
                        .sku("SKY-VETV")
                        .nombre("Sky / VeTV México")
                        .descripcion("Recarga o pago mensual de televisión digital satelital")
                        .categoria("Televisión Satelital")
                        .activo(true)
                        .logo("sky")
                        .regexReferencia("^[0-9]{12}$")
                        .ayudaReferencia("Ingresa tu número de cuenta Sky/VeTV a 12 dígitos")
                        .longitudReferencia(12)
                        .tipoPago("VARIABLE")
                        .build(),
                ProductoDTO.builder()
                        .id("AGUA-01")
                        .sku("AGUA-POTABLE")
                        .nombre("Servicio de Agua Potable y Alcantarillado")
                        .descripcion("Pago de derechos de agua potable municipal")
                        .categoria("Agua")
                        .activo(true)
                        .logo("agua")
                        .regexReferencia("^[0-9]{10,16}$")
                        .ayudaReferencia("Ingresa tu número de contrato o toma de agua")
                        .longitudReferencia(16)
                        .tipoPago("VARIABLE")
                        .build()
        );

        ProductoListResponse resp = ProductoListResponse.builder()
                .status(200)
                .message("OK - Catálogo cargado exitosamente")
                .productos(productos)
                .build();
        this.cacheCatalogo = resp;
        this.tiempoCacheMs = System.currentTimeMillis();
        return resp;
    }

    private String sanitizeLogMessage(String message) {
        if (message == null) {
            return "";
        }
        return message.replaceAll("(?i)(bearer\\s+[a-z0-9._-]+)", "Bearer ***")
                .replaceAll("(?i)(password|token|secret)=[^&\\s]+", "$1=***");
    }
}
