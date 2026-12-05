package com.proyecto.servicios.service.Impl;

import com.proyecto.servicios.exception.AccessDeniedException;
import com.proyecto.servicios.exception.BusinessException;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Gestiona tokens de confirmación fuerte (TTL 120 s, un solo uso) y autorizaciones remotas Web -> Móvil.
 */
@Service
public class ConfirmacionTokenService {

    private static final long TTL_MS = 120_000L; // 120 segundos

    private final Map<String, TokenEntry> tokens = new ConcurrentHashMap<>();
    private final Map<String, AutorizacionRemota> autorizaciones = new ConcurrentHashMap<>();

    private record TokenEntry(Long clienteId, long expiresAtMs) {}

    private static class AutorizacionRemota {
        final String id;
        final Long clienteId;
        final String descripcion;
        final long expiresAtMs;
        String estatus; // PENDIENTE | APROBADA | RECHAZADA | EXPIRADA
        String confirmationToken;

        AutorizacionRemota(String id, Long clienteId, String descripcion, long expiresAtMs) {
            this.id = id;
            this.clienteId = clienteId;
            this.descripcion = descripcion;
            this.expiresAtMs = expiresAtMs;
            this.estatus = "PENDIENTE";
        }
    }

    public Map<String, Object> emitirToken(Long clienteId) {
        String token = "cfm_" + UUID.randomUUID().toString().replace("-", "");
        tokens.put(token, new TokenEntry(clienteId, System.currentTimeMillis() + TTL_MS));
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("confirmationToken", token);
        resp.put("ttlSegundos", TTL_MS / 1000);
        resp.put("mensaje", "Token de confirmación generado (vigencia 120 segundos, un solo uso).");
        return resp;
    }

    public void consumirYValidarToken(String token, Long clienteId) {
        if (token == null || token.isBlank()) {
            throw new BusinessException("Se requiere X-Confirmation-Token válido para confirmar el pago.");
        }
        TokenEntry entry = tokens.remove(token.trim());
        if (entry == null) {
            throw new BusinessException("El token de confirmación es inválido o ya fue utilizado.");
        }
        if (System.currentTimeMillis() > entry.expiresAtMs()) {
            throw new BusinessException("El token de confirmación expiró (vigencia máxima 120 s). Confirma nuevamente.");
        }
        if (clienteId != null && !entry.clienteId().equals(clienteId)) {
            throw new AccessDeniedException("El token de confirmación no pertenece al usuario autenticado.");
        }
    }

    public Map<String, Object> crearAutorizacionRemota(Long clienteId, String descripcion) {
        String id = "auth_" + UUID.randomUUID().toString().substring(0, 12);
        AutorizacionRemota auth = new AutorizacionRemota(
                id, clienteId, descripcion != null ? descripcion : "Autorización de pago", System.currentTimeMillis() + TTL_MS);
        autorizaciones.put(id, auth);
        return serializarAutorizacion(auth);
    }

    public Map<String, Object> consultarAutorizacion(String id, Long clienteId) {
        AutorizacionRemota auth = autorizaciones.get(id);
        if (auth == null) {
            throw new BusinessException("Solicitud de autorización no encontrada.");
        }
        if (clienteId != null && !auth.clienteId.equals(clienteId)) {
            throw new AccessDeniedException("No tienes permiso para consultar esta autorización.");
        }
        if ("PENDIENTE".equals(auth.estatus) && System.currentTimeMillis() > auth.expiresAtMs) {
            auth.estatus = "EXPIRADA";
        }
        return serializarAutorizacion(auth);
    }

    public Map<String, Object> aprobarAutorizacion(String id, Long clienteId) {
        AutorizacionRemota auth = autorizaciones.get(id);
        if (auth == null) {
            throw new BusinessException("Solicitud de autorización no encontrada.");
        }
        if (clienteId != null && !auth.clienteId.equals(clienteId)) {
            throw new AccessDeniedException("No tienes permiso para aprobar esta autorización.");
        }
        if (System.currentTimeMillis() > auth.expiresAtMs) {
            auth.estatus = "EXPIRADA";
            throw new BusinessException("La autorización expiró (120 s). Solicita una nueva.");
        }
        Map<String, Object> tokenData = emitirToken(clienteId);
        auth.estatus = "APROBADA";
        auth.confirmationToken = (String) tokenData.get("confirmationToken");
        return serializarAutorizacion(auth);
    }

    private Map<String, Object> serializarAutorizacion(AutorizacionRemota auth) {
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("id", auth.id);
        resp.put("estatus", auth.estatus);
        resp.put("descripcion", auth.descripcion);
        resp.put("ttlSegundos", Math.max(0, (auth.expiresAtMs - System.currentTimeMillis()) / 1000));
        if (auth.confirmationToken != null) {
            resp.put("confirmationToken", auth.confirmationToken);
        }
        return resp;
    }
}
