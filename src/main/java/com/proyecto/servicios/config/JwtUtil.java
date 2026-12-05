package com.proyecto.servicios.config;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.security.MessageDigest;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;

@Component
public class JwtUtil {

    private static final long DEFAULT_ACCESS_EXPIRATION_MS = 300_000L; // 300 s (5 minutos)
    private static final long DEFAULT_REFRESH_EXPIRATION_MS = 86_400_000L; // 24 horas

    private final Key key;
    private final long accessExpirationMs;
    private final long refreshExpirationMs;

    // Almacén de refresh tokens activos para rotación segura (single-use)
    private final Map<String, RefreshTokenEntry> refreshTokens = new ConcurrentHashMap<>();

    public record RefreshTokenEntry(Long clienteId, String correo, String nombre, long expiresAtMs) {}

    public JwtUtil(
            @Value("${jwt.secret:}") String configuredSecret,
            @Value("${jwt.access-expiration-ms:300000}") long accessExpirationMs,
            @Value("${jwt.refresh-expiration-ms:86400000}") long refreshExpirationMs
    ) {
        this.accessExpirationMs = accessExpirationMs > 0 ? accessExpirationMs : DEFAULT_ACCESS_EXPIRATION_MS;
        this.refreshExpirationMs = refreshExpirationMs > 0 ? refreshExpirationMs : DEFAULT_REFRESH_EXPIRATION_MS;
        this.key = buildSigningKey(configuredSecret);
    }

    public JwtUtil() {
        this("", DEFAULT_ACCESS_EXPIRATION_MS, DEFAULT_REFRESH_EXPIRATION_MS);
    }

    private Key buildSigningKey(String configuredSecret) {
        if (configuredSecret != null && !configuredSecret.isBlank()) {
            try {
                byte[] keyBytes = MessageDigest.getInstance("SHA-256")
                        .digest(configuredSecret.getBytes(StandardCharsets.UTF_8));
                return Keys.hmacShaKeyFor(keyBytes);
            } catch (Exception ignored) {
                // Fallback seguro
            }
        }
        return Keys.secretKeyFor(SignatureAlgorithm.HS256);
    }

    public String generarToken(Long clienteId, String correo, String nombre) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("clienteId", clienteId);
        claims.put("correo", correo);
        claims.put("nombre", nombre);
        claims.put("type", "access");

        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + accessExpirationMs);

        return Jwts.builder()
                .setClaims(claims)
                .setSubject(correo)
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    public String generarRefreshToken(Long clienteId, String correo, String nombre) {
        String token = "rt_" + UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        refreshTokens.put(token, new RefreshTokenEntry(
                clienteId, correo, nombre, System.currentTimeMillis() + refreshExpirationMs));
        return token;
    }

    /**
     * Consume (invalida) un refresh token de un solo uso y devuelve su información si es válido.
     */
    public RefreshTokenEntry consumirRefreshToken(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return null;
        }
        RefreshTokenEntry entry = refreshTokens.remove(refreshToken.trim());
        if (entry == null || System.currentTimeMillis() > entry.expiresAtMs()) {
            return null;
        }
        return entry;
    }

    public void revocarRefreshToken(String refreshToken) {
        if (refreshToken != null) {
            refreshTokens.remove(refreshToken.trim());
        }
    }

    public long getAccessExpirationSeconds() {
        return accessExpirationMs / 1000L;
    }

    public boolean validarToken(String token) {
        try {
            Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public String obtenerCorreo(String token) {
        return obtenerClaim(token, Claims::getSubject);
    }

    public Long obtenerClienteId(String token) {
        Claims claims = obtenerTodosLosClaims(token);
        Object idObj = claims.get("clienteId");
        if (idObj instanceof Number) {
            return ((Number) idObj).longValue();
        }
        return null;
    }

    public Long extraerClienteIdDesdeHeader(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            return null;
        }
        String token = authorizationHeader.substring(7).trim();
        if (!validarToken(token)) {
            return null;
        }
        return obtenerClienteId(token);
    }

    public <T> T obtenerClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = obtenerTodosLosClaims(token);
        return claimsResolver.apply(claims);
    }

    private Claims obtenerTodosLosClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(key)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }
}
