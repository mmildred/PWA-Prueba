package com.proyecto.servicios.controller;

import com.proyecto.servicios.config.JwtUtil;
import com.proyecto.servicios.model.GenericResponse;
import com.proyecto.servicios.model.auth.ActualizarPerfilRequest;
import com.proyecto.servicios.model.auth.LoginRequest;
import com.proyecto.servicios.model.auth.LoginResponse;
import com.proyecto.servicios.model.auth.OtpRequest;
import com.proyecto.servicios.model.auth.RefreshTokenRequest;
import com.proyecto.servicios.model.auth.RegistroAuthRequest;
import com.proyecto.servicios.service.AuthService;
import com.proyecto.servicios.service.Impl.OtpServiceImpl;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping({"/auth", "/v1/auth"})
@RequiredArgsConstructor
@Tag(name = "Autenticación", description = "Endpoints de inicio de sesión, registro, OTP, refresh rotatorio y gestión de perfil")
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthService authService;
    private final OtpServiceImpl otpService;
    private final JwtUtil jwtUtil;

    @PostMapping(value = "/login", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Iniciar sesión", description = "Autentica al usuario con correo y contraseña, bloqueo tras 5 fallos (423) y JWT de 300s + Refresh rotatorio")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping(value = "/registro", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Registrar nuevo usuario (Onboarding)", description = "Valida todos los campos de identidad, domicilio, ocupación y crea cuenta con $1,000.00")
    public ResponseEntity<LoginResponse> registro(@Valid @RequestBody RegistroAuthRequest request) {
        return new ResponseEntity<>(authService.registro(request), HttpStatus.CREATED);
    }

    @PostMapping(value = "/refresh", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Renovar Access Token", description = "Consume un Refresh Token rotatorio de un solo uso y emite un nuevo JWT de 300 s")
    public ResponseEntity<LoginResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return ResponseEntity.ok(authService.refrescarSesion(request));
    }

    @GetMapping(value = "/me", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Obtener perfil y saldo de sesión activa", description = "Retorna los datos del usuario y saldo actualizado a partir del Bearer token")
    public ResponseEntity<LoginResponse> obtenerSesion(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        return ResponseEntity.ok(authService.obtenerSesion(authHeader));
    }

    @PatchMapping(value = "/perfil", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Editar perfil del usuario autenticado", description = "Valida campos y aplica protección anti-IDOR (403 ACCESS_DENIED)")
    public ResponseEntity<LoginResponse> actualizarPerfil(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody ActualizarPerfilRequest request
    ) {
        return ResponseEntity.ok(authService.actualizarPerfil(authHeader, request));
    }

    @PostMapping(value = "/otp/enviar", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Enviar código OTP por correo", description = "Genera código de 6 dígitos con cooldown de 15s, máx. 5 intentos y TTL de 10 min (registro) / 5 min (login)")
    public ResponseEntity<Map<String, Object>> enviarOtp(@Valid @RequestBody OtpRequest request) {
        return ResponseEntity.ok(otpService.enviarOtp(request.getCorreo(), request.getProposito()));
    }

    @PostMapping(value = "/otp/verificar", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Verificar código OTP", description = "Valida el código de 6 dígitos (máx. 5 intentos por reto)")
    public ResponseEntity<Map<String, Object>> verificarOtp(@Valid @RequestBody OtpRequest request) {
        return ResponseEntity.ok(otpService.verificarOtp(request.getCorreo(), request.getCodigo(), request.getProposito()));
    }

    @PostMapping(value = "/logout", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Cerrar sesión", description = "Revoca refresh token si se proporciona y finaliza la sesión")
    public ResponseEntity<GenericResponse> logout(@RequestBody(required = false) Map<String, String> body) {
        if (body != null && body.get("refreshToken") != null) {
            jwtUtil.revocarRefreshToken(body.get("refreshToken"));
        }
        GenericResponse response = new GenericResponse();
        response.setCodigo(200);
        response.setMensaje("Sesión finalizada exitosamente.");
        return ResponseEntity.ok(response);
    }
}
