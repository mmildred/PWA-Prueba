package com.proyecto.servicios.util;

import com.proyecto.servicios.exception.BusinessException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.regex.Pattern;

public final class ValidationUtils {

    private ValidationUtils() {}

    public static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    public static final Pattern PASSWORD_STRONG_PATTERN =
            Pattern.compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&.#_-]).{12,100}$");

    public static final Pattern OTP_PATTERN =
            Pattern.compile("^[0-9]{6}$");

    public static final Pattern NOMBRE_PATTERN =
            Pattern.compile("^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{2,62}$");

    public static final Pattern CURP_PATTERN =
            Pattern.compile("^[A-Z]{4}[0-9]{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9][0-9]$");

    public static final Pattern RFC_PATTERN =
            Pattern.compile("^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$");

    public static final Pattern TELEFONO_10_PATTERN =
            Pattern.compile("^[0-9]{10}$");

    public static final Pattern SOLO_CEROS_PATTERN =
            Pattern.compile("^0+$");

    public static final Pattern CLAVE_ENTIDAD_PATTERN =
            Pattern.compile("^[0-9]{2}$");

    public static final Pattern CODIGO_POSTAL_PATTERN =
            Pattern.compile("^[0-9]{5}$");

    public static final Pattern MONTO_DECIMAL_PATTERN =
            Pattern.compile("^\\d{1,10}(\\.\\d{1,2})?$");

    public static final Pattern SEARCH_SAFE_PATTERN =
            Pattern.compile("^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .,&\\-_/#()]*$");

    public static final Pattern REFERENCIA_SERVICIO_PATTERN =
            Pattern.compile("^[A-Za-z0-9\\-_]{4,60}$");

    public static final Pattern SOLO_DIGITOS_PATTERN =
            Pattern.compile("^\\d+$");

    public static final Pattern TODOS_IGUALES_PATTERN =
            Pattern.compile("^(\\d)\\1+$");

    private static final DateTimeFormatter STRICT_ISO_DATE =
            DateTimeFormatter.ofPattern("uuuu-MM-dd").withResolverStyle(ResolverStyle.STRICT);

    public static String validarCorreo(String correo) {
        if (correo == null || correo.trim().isEmpty()) {
            throw new BusinessException("El correo electrónico es obligatorio.");
        }
        String trimmed = correo.trim();
        if (trimmed.length() > 100 || !EMAIL_PATTERN.matcher(trimmed).matches()) {
            throw new BusinessException("Formato de correo electrónico inválido (máx. 100 caracteres).");
        }
        return trimmed.toLowerCase();
    }

    public static void validarPasswordFuerte(String password) {
        if (password == null || password.isEmpty()) {
            throw new BusinessException("La contraseña es obligatoria.");
        }
        if (password.length() < 12 || password.length() > 100 || !PASSWORD_STRONG_PATTERN.matcher(password).matches()) {
            throw new BusinessException(
                    "La contraseña debe tener entre 12 y 100 caracteres e incluir al menos 1 mayúscula, 1 minúscula, 1 número y 1 carácter especial (@$!%*?&.#_-).");
        }
    }

    public static void validarOtp(String codigo) {
        if (codigo == null || !OTP_PATTERN.matcher(codigo.trim()).matches()) {
            throw new BusinessException("El código OTP debe contener exactamente 6 dígitos numéricos.");
        }
    }

    public static String validarNombreObligatorio(String valor, String etiqueta) {
        if (valor == null || valor.trim().isEmpty()) {
            throw new BusinessException(etiqueta + " es obligatorio.");
        }
        String trimmed = valor.trim();
        if (!NOMBRE_PATTERN.matcher(trimmed).matches()) {
            throw new BusinessException(etiqueta + " debe tener entre 2 y 62 caracteres y contener solo letras y espacios.");
        }
        return trimmed;
    }

    public static String validarNombreOpcional(String valor, String etiqueta) {
        if (valor == null || valor.trim().isEmpty()) {
            return null;
        }
        String trimmed = valor.trim();
        if (!NOMBRE_PATTERN.matcher(trimmed).matches()) {
            throw new BusinessException(etiqueta + " debe tener entre 2 y 62 caracteres y contener solo letras y espacios.");
        }
        return trimmed;
    }

    public static void validarFechaNacimiento(LocalDate fecha) {
        if (fecha == null) {
            throw new BusinessException("La fecha de nacimiento es obligatoria.");
        }
        LocalDate hoy = LocalDate.now();
        if (!fecha.isBefore(hoy)) {
            throw new BusinessException("La fecha de nacimiento debe ser anterior a la fecha actual.");
        }
        int edad = Period.between(fecha, hoy).getYears();
        if (edad < 18) {
            throw new BusinessException("El usuario debe ser mayor de 18 años.");
        }
        if (edad > 120) {
            throw new BusinessException("La edad no puede exceder los 120 años.");
        }
    }

    public static String validarCurp(String curp) {
        if (curp == null || curp.trim().isEmpty()) {
            throw new BusinessException("La CURP es obligatoria.");
        }
        String upper = curp.trim().toUpperCase();
        if (upper.length() != 18 || !CURP_PATTERN.matcher(upper).matches()) {
            throw new BusinessException("La CURP debe tener exactamente 18 caracteres en mayúsculas con formato válido RENAPO.");
        }
        return upper;
    }

    public static String validarRfc(String rfc) {
        if (rfc == null || rfc.trim().isEmpty()) {
            throw new BusinessException("El RFC es obligatorio.");
        }
        String upper = rfc.trim().toUpperCase();
        if ((upper.length() != 12 && upper.length() != 13) || !RFC_PATTERN.matcher(upper).matches()) {
            throw new BusinessException("El RFC debe tener 12 o 13 caracteres en mayúsculas con formato válido SAT.");
        }
        return upper;
    }

    public static String validarTelefono10(String telefono, String etiqueta, boolean obligatorio) {
        if (telefono == null || telefono.trim().isEmpty()) {
            if (obligatorio) {
                throw new BusinessException(etiqueta + " es obligatorio.");
            }
            return null;
        }
        String trimmed = telefono.trim();
        if (!TELEFONO_10_PATTERN.matcher(trimmed).matches() || SOLO_CEROS_PATTERN.matcher(trimmed).matches()) {
            throw new BusinessException(etiqueta + " debe contener exactamente 10 dígitos numéricos y no puede ser solo ceros.");
        }
        return trimmed;
    }

    public static void validarMontoDecimal(BigDecimal monto, String etiqueta) {
        if (monto == null || monto.compareTo(new BigDecimal("0.01")) < 0) {
            throw new BusinessException(etiqueta + " debe ser mayor o igual a $0.01.");
        }
        String plain = monto.stripTrailingZeros().toPlainString();
        if (!MONTO_DECIMAL_PATTERN.matcher(plain).matches()) {
            throw new BusinessException(etiqueta + " debe ser un monto decimal válido con máximo 2 decimales.");
        }
    }

    public static void validarBusquedaSegura(String search) {
        if (search == null || search.isEmpty()) return;
        if (search.length() > 60) {
            throw new BusinessException("La búsqueda no puede exceder 60 caracteres.");
        }
        if (!SEARCH_SAFE_PATTERN.matcher(search).matches()) {
            throw new BusinessException("La búsqueda contiene caracteres no permitidos.");
        }
    }

    public static LocalDate parseFechaCalendarioEstricta(String fechaStr, String campo) {
        if (fechaStr == null || fechaStr.trim().isEmpty()) return null;
        try {
            return LocalDate.parse(fechaStr.trim(), STRICT_ISO_DATE);
        } catch (DateTimeParseException ex) {
            throw new BusinessException("Fecha inválida en parámetro '" + campo + "'. Usa formato real AAAA-MM-DD (ej. 2026-02-28).");
        }
    }
}
