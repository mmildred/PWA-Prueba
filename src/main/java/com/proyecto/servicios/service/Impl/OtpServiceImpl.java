package com.proyecto.servicios.service.Impl;

import com.proyecto.servicios.exception.BusinessException;
import com.proyecto.servicios.util.ValidationUtils;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
public class OtpServiceImpl {

    private static final long COOLDOWN_REENVIO_MS = 15_000L; // 15 segundos
    private static final long TTL_REGISTRO_MS = 600_000L;    // 10 minutos
    private static final long TTL_LOGIN_2FA_MS = 300_000L;   // 5 minutos
    private static final int MAX_INTENTOS = 5;

    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, OtpChallenge> retos = new ConcurrentHashMap<>();

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailFrom;

    private static class OtpChallenge {
        final String codigo;
        final long creadoMs;
        final long expiraMs;
        int intentos;
        boolean verificado;

        OtpChallenge(String codigo, long creadoMs, long expiraMs) {
            this.codigo = codigo;
            this.creadoMs = creadoMs;
            this.expiraMs = expiraMs;
            this.intentos = 0;
            this.verificado = false;
        }
    }

    public Map<String, Object> enviarOtp(String correoRaw, String propositoRaw) {
        String correo = ValidationUtils.validarCorreo(correoRaw);
        String proposito = normalizarProposito(propositoRaw);
        String key = proposito + ":" + correo;

        long ahora = System.currentTimeMillis();
        OtpChallenge previo = retos.get(key);
        if (previo != null && (ahora - previo.creadoMs) < COOLDOWN_REENVIO_MS) {
            long faltan = Math.max(1, (COOLDOWN_REENVIO_MS - (ahora - previo.creadoMs) + 999) / 1000);
            throw new BusinessException("Espera " + faltan + " segundos antes de reenviar el código OTP.");
        }

        String codigo = String.format("%06d", secureRandom.nextInt(1_000_000));
        long ttlMs = "REGISTRO".equals(proposito) ? TTL_REGISTRO_MS : TTL_LOGIN_2FA_MS;
        retos.put(key, new OtpChallenge(codigo, ahora, ahora + ttlMs));

        boolean enviadoPorCorreo = intentarEnviarCorreo(correo, codigo, proposito, ttlMs / 60_000);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("enviado", true);
        respuesta.put("correo", correo);
        respuesta.put("proposito", proposito);
        respuesta.put("ttlSegundos", ttlMs / 1000);
        respuesta.put("cooldownReenvioSegundos", COOLDOWN_REENVIO_MS / 1000);
        respuesta.put("maxIntentos", MAX_INTENTOS);
        respuesta.put("enviadoPorCorreo", enviadoPorCorreo);
        if (!enviadoPorCorreo) {
            respuesta.put("mensaje", "Código OTP generado (SMTP no configurado en servidor; usa el código de verificación mostrado).");
            respuesta.put("codigoVerificacion", codigo);
        } else {
            respuesta.put("mensaje", "Código OTP de 6 dígitos enviado a " + correo);
        }
        return respuesta;
    }

    public Map<String, Object> verificarOtp(String correoRaw, String codigoRaw, String propositoRaw) {
        String correo = ValidationUtils.validarCorreo(correoRaw);
        ValidationUtils.validarOtp(codigoRaw);
        String proposito = normalizarProposito(propositoRaw);
        String key = proposito + ":" + correo;

        OtpChallenge reto = retos.get(key);
        if (reto == null) {
            throw new BusinessException("No existe un código OTP activo. Solicita uno nuevo.");
        }
        if (System.currentTimeMillis() > reto.expiraMs) {
            retos.remove(key);
            throw new BusinessException("El código OTP ha expirado. Solicita uno nuevo.");
        }
        if (reto.intentos >= MAX_INTENTOS) {
            retos.remove(key);
            throw new BusinessException("Se superó el máximo de 5 intentos para este código OTP. Solicita uno nuevo.");
        }

        reto.intentos++;
        if (!reto.codigo.equals(codigoRaw.trim())) {
            int restantes = MAX_INTENTOS - reto.intentos;
            if (restantes <= 0) {
                retos.remove(key);
                throw new BusinessException("Código OTP incorrecto. Se agotaron los 5 intentos; solicita un nuevo código.");
            }
            throw new BusinessException("Código OTP incorrecto. Te quedan " + restantes + " intento(s).");
        }

        reto.verificado = true;
        retos.remove(key);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("verificado", true);
        respuesta.put("correo", correo);
        respuesta.put("proposito", proposito);
        respuesta.put("mensaje", "Código OTP verificado correctamente.");
        return respuesta;
    }

    private String normalizarProposito(String proposito) {
        if (proposito != null && "REGISTRO".equalsIgnoreCase(proposito.trim())) {
            return "REGISTRO";
        }
        return "LOGIN_2FA";
    }

    private boolean intentarEnviarCorreo(String destino, String codigo, String proposito, long minutos) {
        if (mailSender == null || mailHost == null || mailHost.isBlank()) {
            log.info("OTP generado en modo local/sin SMTP para {} [{}]", destino, proposito);
            return false;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            if (mailFrom != null && !mailFrom.isBlank()) {
                msg.setFrom(mailFrom);
            }
            msg.setTo(destino);
            msg.setSubject("Gesto Pago - Código de verificación (" + proposito + ")");
            msg.setText("Tu código de verificación de 6 dígitos es: " + codigo
                    + "\n\nVálido por " + minutos + " minutos. No compartas este código con nadie.");
            mailSender.send(msg);
            return true;
        } catch (Exception e) {
            log.warn("No fue posible enviar correo OTP vía SMTP: {}", e.getMessage());
            return false;
        }
    }
}
