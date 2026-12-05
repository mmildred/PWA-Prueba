package com.proyecto.servicios.service;

import com.proyecto.servicios.model.auth.ActualizarPerfilRequest;
import com.proyecto.servicios.model.auth.LoginRequest;
import com.proyecto.servicios.model.auth.LoginResponse;
import com.proyecto.servicios.model.auth.RefreshTokenRequest;
import com.proyecto.servicios.model.auth.RegistroAuthRequest;

public interface AuthService {

    LoginResponse login(LoginRequest request);

    LoginResponse registro(RegistroAuthRequest request);

    LoginResponse obtenerSesion(String authorizationHeader);

    LoginResponse refrescarSesion(RefreshTokenRequest request);

    LoginResponse actualizarPerfil(String authorizationHeader, ActualizarPerfilRequest request);
}
