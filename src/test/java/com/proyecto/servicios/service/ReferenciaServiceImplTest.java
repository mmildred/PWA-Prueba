package com.proyecto.servicios.service;

import com.proyecto.servicios.model.producto.ProductoDTO;
import com.proyecto.servicios.model.producto.ProductoListResponse;
import com.proyecto.servicios.model.referencia.ValidarReferenciaRequest;
import com.proyecto.servicios.model.referencia.ValidarReferenciaResponse;
import com.proyecto.servicios.service.Impl.ReferenciaServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReferenciaServiceImplTest {

    @Mock
    private ProductoService productoService;

    private ReferenciaServiceImpl referenciaService;

    @BeforeEach
    void setUp() {
        referenciaService = new ReferenciaServiceImpl(productoService);

        ProductoDTO cfe = ProductoDTO.builder()
                .id("CFE-01")
                .nombre("CFE Suministrador de Servicios Básicos")
                .categoria("Electricidad")
                .logo("cfe")
                .regexReferencia("^[0-9]{12}([0-9]{18})?$")
                .ayudaReferencia("Ingresa los 12 dígitos del recibo")
                .tipoPago("VARIABLE")
                .build();

        ProductoDTO telcel = ProductoDTO.builder()
                .id("TELCEL-100")
                .nombre("Recarga Telcel 100")
                .categoria("Telefonía Móvil")
                .logo("telcel")
                .precio(new BigDecimal("100.00"))
                .regexReferencia("^[0-9]{10}$")
                .ayudaReferencia("Ingresa tu número a 10 dígitos")
                .tipoPago("FIJO")
                .build();

        lenient().when(productoService.obtenerListaProductos()).thenReturn(
                ProductoListResponse.builder().productos(List.of(cfe, telcel)).build()
        );
    }

    @Test
    @DisplayName("Referencia válida CFE de 12 dígitos")
    void validarReferencia_CfeValida_Exitoso() {
        ValidarReferenciaRequest req = ValidarReferenciaRequest.builder()
                .idProducto("CFE-01")
                .referencia("012345678901")
                .build();

        ValidarReferenciaResponse resp = referenciaService.validarReferencia(req);

        assertTrue(resp.isValida());
        assertEquals("CFE-01", resp.getIdProducto());
        assertNotNull(resp.getMontoSugerido());
        assertEquals("012345678901", resp.getReferencia());
    }

    @Test
    @DisplayName("Referencia inválida CFE con longitud incorrecta")
    void validarReferencia_CfeInvalida_Rechazo() {
        ValidarReferenciaRequest req = ValidarReferenciaRequest.builder()
                .idProducto("CFE-01")
                .referencia("12345") // Longitud incorrecta
                .build();

        ValidarReferenciaResponse resp = referenciaService.validarReferencia(req);

        assertFalse(resp.isValida());
        assertNotNull(resp.getMotivoRechazo());
    }

    @Test
    @DisplayName("Referencia válida Telcel a 10 dígitos")
    void validarReferencia_TelcelValida_Exitoso() {
        ValidarReferenciaRequest req = ValidarReferenciaRequest.builder()
                .idProducto("TELCEL-100")
                .referencia("5512345678")
                .build();

        ValidarReferenciaResponse resp = referenciaService.validarReferencia(req);

        assertTrue(resp.isValida());
        assertEquals(new BigDecimal("100.00"), resp.getMontoSugerido());
        assertEquals("FIJO", resp.getTipoPago());
    }

    @Test
    @DisplayName("Referencia vacía retorna valida = false")
    void validarReferencia_Vacia_Rechazo() {
        ValidarReferenciaRequest req = ValidarReferenciaRequest.builder()
                .idProducto("CFE-01")
                .referencia("")
                .build();

        ValidarReferenciaResponse resp = referenciaService.validarReferencia(req);

        assertFalse(resp.isValida());
    }
}
