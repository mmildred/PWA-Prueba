package com.proyecto.servicios.util;

import com.proyecto.servicios.exception.BusinessException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class ValidationUtilsTest {

    @Test
    @DisplayName("Correo válido e inválido")
    void validarCorreo() {
        assertEquals("usuario.test@dominio.mx", ValidationUtils.validarCorreo("  Usuario.Test@Dominio.MX "));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarCorreo("sin-arroba"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarCorreo(""));
    }

    @Test
    @DisplayName("Contraseña fuerte 12 a 100 chars con mayúscula, minúscula, número y especial")
    void validarPasswordFuerte() {
        assertDoesNotThrow(() -> ValidationUtils.validarPasswordFuerte("Password123!"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarPasswordFuerte("Short1!"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarPasswordFuerte("sinmayusculas1!"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarPasswordFuerte("SINNUMEROSS!"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarPasswordFuerte("SinEspecial123"));
    }

    @Test
    @DisplayName("OTP exactamente 6 dígitos")
    void validarOtp() {
        assertDoesNotThrow(() -> ValidationUtils.validarOtp("048291"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarOtp("12345"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarOtp("12345a"));
    }

    @Test
    @DisplayName("CURP RENAPO y RFC SAT estrictos")
    void validarCurpYRfc() {
        assertEquals("BALM980515HDFRPR01", ValidationUtils.validarCurp("balm980515hdfrpr01"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarCurp("CURP_INVALIDA"));
        assertEquals("BALM9805151A2", ValidationUtils.validarRfc("balm9805151a2"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarRfc("12345"));
    }

    @Test
    @DisplayName("Teléfono 10 dígitos y rechazo de solo ceros")
    void validarTelefono() {
        assertEquals("5512345678", ValidationUtils.validarTelefono10("5512345678", "Teléfono", true));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarTelefono10("0000000000", "Teléfono", true));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarTelefono10("12345", "Teléfono", true));
    }

    @Test
    @DisplayName("Fecha de calendario estricta rechaza 2026-02-29")
    void validarFechaCalendario() {
        assertEquals(LocalDate.of(2026, 2, 28), ValidationUtils.parseFechaCalendarioEstricta("2026-02-28", "desde"));
        assertThrows(BusinessException.class, () -> ValidationUtils.parseFechaCalendarioEstricta("2026-02-29", "desde"));
    }

    @Test
    @DisplayName("Búsqueda segura bloquea <script> y >60 chars")
    void validarBusquedaSegura() {
        assertDoesNotThrow(() -> ValidationUtils.validarBusquedaSegura("CFE Luz - 123 (MX)"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarBusquedaSegura("<script>alert(1)</script>"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarBusquedaSegura("a".repeat(61)));
    }

    @Test
    @DisplayName("Monto decimal válido >= 0.01 y máx 2 decimales")
    void validarMontoDecimal() {
        assertDoesNotThrow(() -> ValidationUtils.validarMontoDecimal(new BigDecimal("150.50"), "Monto"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarMontoDecimal(BigDecimal.ZERO, "Monto"));
        assertThrows(BusinessException.class, () -> ValidationUtils.validarMontoDecimal(new BigDecimal("10.123"), "Monto"));
    }
}
