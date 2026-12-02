package com.proyecto.servicios.service.Impl;

import com.proyecto.servicios.client.GestoPagoAuthClient;
import com.proyecto.servicios.entity.gestopago.GestoPagoToken;
import com.proyecto.servicios.mapper.GestoPagoTokenMapper;
import com.proyecto.servicios.model.gestopago.GestoPagoAuthResponse;
import com.proyecto.servicios.repositorys.gestopago.GestoPagoTokenRepository;
import com.proyecto.servicios.service.GestoPagoTokenService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@Slf4j
public class GestoPagoTokenServiceImpl implements GestoPagoTokenService {

    private final GestoPagoAuthClient gestoPagoAuthClient;
    private final GestoPagoTokenRepository tokenRepository;
    private final GestoPagoTokenMapper tokenMapper;

    @Value("${gestopago.auth.id-distribuidor}")
    private Integer idDistribuidor;

    @Value("${gestopago.auth.codigo-dispositivo}")
    private String codigoDispositivo;

    @Value("${gestopago.auth.password}")
    private String password;

    private static final long COOLDOWN_RENOVACION_MS = 300_000; // 5 minutos mínimo entre llamadas de autenticación
    private long ultimaRenovacionMs = 0;

    public GestoPagoTokenServiceImpl(GestoPagoAuthClient gestoPagoAuthClient,
                                     GestoPagoTokenRepository tokenRepository,
                                     GestoPagoTokenMapper tokenMapper) {
        this.gestoPagoAuthClient = gestoPagoAuthClient;
        this.tokenRepository = tokenRepository;
        this.tokenMapper = tokenMapper;
    }

    @Override
    @Scheduled(fixedRateString = "${gestopago.auth.refresh-rate-ms:86400000}", initialDelayString = "${gestopago.auth.initial-delay-ms:86400000}")
    public void renovarToken() {
        // Protección contra sobre-solicitud y bloqueo de IP:
        // Si ya existe un token activo en base de datos, lo reutilizamos.
        Optional<GestoPagoToken> tokenExistente = tokenRepository
                .findByIdDistribuidorAndCodigoDispositivo(idDistribuidor, codigoDispositivo);

        if (tokenExistente.isPresent() && Boolean.TRUE.equals(tokenExistente.get().getActivo())
                && tokenExistente.get().getToken() != null && !tokenExistente.get().getToken().isBlank()) {
            log.info("Token GestoPago existente y activo en base de datos para distribuidor={}. Omitiendo autenticación para proteger IP.", idDistribuidor);
            return;
        }

        solicitarNuevoToken();
    }

    private synchronized void solicitarNuevoToken() {
        long ahora = System.currentTimeMillis();
        if (ahora - ultimaRenovacionMs < COOLDOWN_RENOVACION_MS) {
            log.warn("Solicitud de token GestoPago omitida por cooldown de seguridad anti-bloqueo (esperar 5 min).");
            return;
        }
        ultimaRenovacionMs = ahora;

        log.info("Solicitando nuevo token GestoPago para distribuidor={}, dispositivo={}", idDistribuidor, codigoDispositivo);
        try {
            GestoPagoAuthResponse response = gestoPagoAuthClient.authenticate(
                    idDistribuidor, codigoDispositivo, password);

            if (response == null || response.getToken() == null) {
                log.error("La respuesta de GestoPago no contiene token");
                return;
            }

            GestoPagoToken tokenEntity = tokenRepository
                    .findByIdDistribuidorAndCodigoDispositivo(idDistribuidor, codigoDispositivo)
                    .map(existing -> {
                        tokenMapper.updateEntity(response, existing);
                        existing.setActivo(true);
                        return existing;
                    })
                    .orElseGet(() -> {
                        GestoPagoToken nuevo = tokenMapper.toEntity(response);
                        nuevo.setIdDistribuidor(idDistribuidor);
                        nuevo.setCodigoDispositivo(codigoDispositivo);
                        nuevo.setActivo(true);
                        return nuevo;
                    });

            tokenRepository.save(tokenEntity);
            log.info("Token GestoPago guardado correctamente en base de datos");

        } catch (Exception e) {
            log.error("Error al autenticar con GestoPago: {}. Se mantendrá token existente.", e.getMessage());
        }
    }

    @Override
    public Optional<GestoPagoToken> obtenerTokenActivo(Integer idDistribuidor, String codigoDispositivo) {
        return tokenRepository.findByIdDistribuidorAndCodigoDispositivo(idDistribuidor, codigoDispositivo);
    }
}
