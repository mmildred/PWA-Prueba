package com.proyecto.servicios.service;

import com.proyecto.servicios.config.JwtUtil;
import com.proyecto.servicios.entity.onboarding.Cliente;
import com.proyecto.servicios.entity.onboarding.Cuenta;
import com.proyecto.servicios.exception.BusinessException;
import com.proyecto.servicios.model.auth.LoginRequest;
import com.proyecto.servicios.model.auth.LoginResponse;
import com.proyecto.servicios.repositorys.onboarding.ClienteRepository;
import com.proyecto.servicios.repositorys.onboarding.CuentaRepository;
import com.proyecto.servicios.service.Impl.AuthServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private CuentaRepository cuentaRepository;

    @Mock
    private JwtUtil jwtUtil;

    private AuthServiceImpl authService;

    private Cliente clienteMock;
    private Cuenta cuentaMock;

    @BeforeEach
    void setUp() {
        authService = new AuthServiceImpl(clienteRepository, cuentaRepository, jwtUtil);

        clienteMock = Cliente.builder()
                .id(2L)
                .nombre("Mariana")
                .apellidoPaterno("Banda")
                .correoElectronico("mariana.banda@example.com")
                .password("Password123!")
                .activo(true)
                .build();

        cuentaMock = Cuenta.builder()
                .id(1L)
                .numeroCuenta("CTA-1344784640")
                .saldo(new BigDecimal("1000.00"))
                .estatus("ACTIVA")
                .cliente(clienteMock)
                .build();
    }

    @Test
    @DisplayName("Login exitoso con correo y contraseña correctos")
    void login_Exitoso() {
        when(clienteRepository.findByCorreoElectronico("mariana.banda@example.com")).thenReturn(Optional.of(clienteMock));
        when(cuentaRepository.findByClienteId(2L)).thenReturn(Optional.of(cuentaMock));
        when(jwtUtil.generarToken(any(), any(), any())).thenReturn("mock-jwt-token-xyz");

        LoginRequest req = LoginRequest.builder()
                .identificador("mariana.banda@example.com")
                .password("Password123!")
                .build();

        LoginResponse resp = authService.login(req);

        assertNotNull(resp);
        assertEquals("mock-jwt-token-xyz", resp.getToken());
        assertEquals(2L, resp.getClienteId());
        assertEquals("CTA-1344784640", resp.getNumeroCuenta());
        assertEquals(new BigDecimal("1000.00"), resp.getSaldo());
    }

    @Test
    @DisplayName("Login fallido por contraseña incorrecta")
    void login_PasswordIncorrecta_LanzaExcepcion() {
        when(clienteRepository.findByCorreoElectronico("mariana.banda@example.com")).thenReturn(Optional.of(clienteMock));

        LoginRequest req = LoginRequest.builder()
                .identificador("mariana.banda@example.com")
                .password("WrongPassword")
                .build();

        assertThrows(BusinessException.class, () -> authService.login(req));
    }

    @Test
    @DisplayName("Login fallido por usuario no encontrado")
    void login_UsuarioNoExiste_LanzaExcepcion() {
        when(clienteRepository.findByCorreoElectronico("noexiste@example.com")).thenReturn(Optional.empty());

        LoginRequest req = LoginRequest.builder()
                .identificador("noexiste@example.com")
                .password("Password123!")
                .build();

        assertThrows(BusinessException.class, () -> authService.login(req));
    }
}
