package com.proyecto.servicios.controller;

import com.proyecto.servicios.model.GenericResponse;
import com.proyecto.servicios.model.auth.LoginRequest;
import com.proyecto.servicios.model.auth.LoginResponse;
import com.proyecto.servicios.model.auth.RegistroAuthRequest;
import com.proyecto.servicios.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "Autenticación", description = "Endpoints de inicio de sesión, registro y gestión de sesiones para Web y Móvil")
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthService authService;

    @PostMapping(value = "/login", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Iniciar sesión", description = "Autentica al usuario con correo/usuario y contraseña para Web y Móvil")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping(value = "/registro", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Registrar nuevo usuario", description = "Crea un nuevo usuario con cuenta bancaria y saldo inicial de $1,000.00")
    public ResponseEntity<LoginResponse> registro(@Valid @RequestBody RegistroAuthRequest request) {
        return new ResponseEntity<>(authService.registro(request), HttpStatus.CREATED);
    }

    @GetMapping(value = "/me", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Obtener perfil y saldo de sesión activa", description = "Retorna los datos del usuario y saldo actualizado a partir del Bearer token")
    public ResponseEntity<LoginResponse> obtenerSesion(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        return ResponseEntity.ok(authService.obtenerSesion(authHeader));
    }

    @PostMapping(value = "/logout", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Cerrar sesión", description = "Finaliza la sesión del usuario")
    public ResponseEntity<GenericResponse> logout() {
        GenericResponse response = new GenericResponse();
        response.setCodigo(200);
        response.setMensaje("Sesión finalizada exitosamente.");
        return ResponseEntity.ok(response);
    }
}
