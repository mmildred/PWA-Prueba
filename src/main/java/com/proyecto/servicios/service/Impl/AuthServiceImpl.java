package com.proyecto.servicios.service.Impl;

import com.proyecto.servicios.config.JwtUtil;
import com.proyecto.servicios.entity.onboarding.Cliente;
import com.proyecto.servicios.entity.onboarding.Cuenta;
import com.proyecto.servicios.entity.onboarding.Domicilio;
import com.proyecto.servicios.exception.BusinessException;
import com.proyecto.servicios.model.auth.LoginRequest;
import com.proyecto.servicios.model.auth.LoginResponse;
import com.proyecto.servicios.model.auth.RegistroAuthRequest;
import com.proyecto.servicios.repositorys.onboarding.ClienteRepository;
import com.proyecto.servicios.repositorys.onboarding.CuentaRepository;
import com.proyecto.servicios.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.Period;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthServiceImpl implements AuthService {

    private final ClienteRepository clienteRepository;
    private final CuentaRepository cuentaRepository;
    private final JwtUtil jwtUtil;
    private final SecureRandom secureRandom = new SecureRandom();

    @Override
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String id = request.getIdentificador() != null ? request.getIdentificador().trim() : "";
        log.info("Intento de inicio de sesión para identificador: {}", id);

        Cliente cliente = buscarClientePorIdentificador(id)
                .orElseThrow(() -> new BusinessException("Credenciales inválidas. Verifique su usuario y contraseña."));

        if (!Boolean.TRUE.equals(cliente.getActivo())) {
            throw new BusinessException("La cuenta del usuario se encuentra inactiva. Contacte al administrador.");
        }

        // Validación de contraseña
        String passwordEsperada = cliente.getPassword();
        if (passwordEsperada == null || !passwordEsperada.equals(request.getPassword())) {
            log.warn("Contraseña incorrecta para el usuario: {}", id);
            throw new BusinessException("Credenciales inválidas. Verifique su usuario y contraseña.");
        }

        // Obtener cuenta bancaria y saldo del cliente
        Cuenta cuenta = cuentaRepository.findByClienteId(cliente.getId())
                .orElse(null);

        String token = jwtUtil.generarToken(cliente.getId(), cliente.getCorreoElectronico(), cliente.getNombre());
        log.info("Inicio de sesión exitoso para clienteId={}, correo={}", cliente.getId(), cliente.getCorreoElectronico());

        return construirRespuestaLogin(cliente, cuenta, token, "Inicio de sesión exitoso");
    }

    @Override
    @Transactional
    public LoginResponse registro(RegistroAuthRequest request) {
        String correo = request.getCorreoElectronico().trim().toLowerCase();
        log.info("Registrando nuevo cliente desde módulo de autenticación: correo={}", correo);

        if (clienteRepository.existsByCorreoElectronico(correo)) {
            throw new BusinessException("Ya existe una cuenta registrada con el correo: " + correo);
        }

        LocalDate fechaNac = request.getFechaNacimiento() != null
                ? request.getFechaNacimiento()
                : LocalDate.of(2000, 1, 1);

        if (Period.between(fechaNac, LocalDate.now()).getYears() < 18) {
            throw new BusinessException("El usuario debe ser mayor de edad (18 años o más).");
        }

        String curp = request.getCurp() != null && !request.getCurp().isBlank()
                ? request.getCurp().toUpperCase()
                : generarCurpProvisional(request.getNombre(), request.getApellidoPaterno(), fechaNac);

        String rfc = request.getRfc() != null && !request.getRfc().isBlank()
                ? request.getRfc().toUpperCase()
                : generarRfcProvisional(request.getNombre(), request.getApellidoPaterno(), fechaNac);

        if (clienteRepository.existsByCurp(curp)) {
            curp = curp.substring(0, 14) + (1000 + secureRandom.nextInt(9000));
        }

        Domicilio domicilio = Domicilio.builder()
                .calle(request.getCalle() != null && !request.getCalle().isBlank() ? request.getCalle() : "Av. Principal")
                .numeroExterior(request.getNumeroExterior() != null && !request.getNumeroExterior().isBlank() ? request.getNumeroExterior() : "100")
                .colonia(request.getColonia() != null && !request.getColonia().isBlank() ? request.getColonia() : "Centro")
                .municipio(request.getMunicipio() != null && !request.getMunicipio().isBlank() ? request.getMunicipio() : "Ciudad de México")
                .estado(request.getEstado() != null && !request.getEstado().isBlank() ? request.getEstado() : "CDMX")
                .codigoPostal(request.getCodigoPostal() != null && !request.getCodigoPostal().isBlank() ? request.getCodigoPostal() : "01000")
                .pais("México")
                .build();

        Cliente cliente = Cliente.builder()
                .nombre(request.getNombre().trim())
                .segundoNombre(request.getSegundoNombre() != null ? request.getSegundoNombre().trim() : null)
                .apellidoPaterno(request.getApellidoPaterno().trim())
                .apellidoMaterno(request.getApellidoMaterno().trim())
                .fechaNacimiento(fechaNac)
                .curp(curp)
                .rfc(rfc)
                .sexo("H")
                .nacionalidad("Mexicana")
                .estadoCivil("Soltero(a)")
                .correoElectronico(correo)
                .telefonoMovil(request.getTelefonoMovil() != null && !request.getTelefonoMovil().isBlank() ? request.getTelefonoMovil() : "55" + (10000000 + secureRandom.nextInt(90000000)))
                .ocupacion("Profesionista")
                .empresa("Independiente")
                .ingresoMensual(new BigDecimal("15000.00"))
                .password(request.getPassword())
                .username(correo.split("@")[0])
                .activo(true)
                .domicilio(domicilio)
                .build();

        Cliente clienteGuardado = clienteRepository.save(cliente);

        // Crear automáticamente cuenta bancaria con saldo inicial de $1,000.00
        Cuenta cuenta = Cuenta.builder()
                .numeroCuenta(generarNumeroCuenta())
                .saldo(new BigDecimal("1000.00"))
                .estatus("ACTIVA")
                .cliente(clienteGuardado)
                .build();

        Cuenta cuentaGuardada = cuentaRepository.save(cuenta);

        String token = jwtUtil.generarToken(clienteGuardado.getId(), clienteGuardado.getCorreoElectronico(), clienteGuardado.getNombre());
        log.info("Cliente registrado exitosamente con cuenta {}", cuentaGuardada.getNumeroCuenta());

        return construirRespuestaLogin(clienteGuardado, cuentaGuardada, token, "Registro exitoso");
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse obtenerSesion(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            throw new BusinessException("Token de sesión no proporcionado o inválido.");
        }

        String token = authorizationHeader.substring(7).trim();
        if (!jwtUtil.validarToken(token)) {
            throw new BusinessException("La sesión ha expirado o el token es inválido. Inicie sesión nuevamente.");
        }

        Long clienteId = jwtUtil.obtenerClienteId(token);
        String correo = jwtUtil.obtenerCorreo(token);

        Cliente cliente = (clienteId != null ? clienteRepository.findById(clienteId) : clienteRepository.findByCorreoElectronico(correo))
                .orElseThrow(() -> new BusinessException("Usuario no encontrado en la base de datos."));

        Cuenta cuenta = cuentaRepository.findByClienteId(cliente.getId()).orElse(null);

        return construirRespuestaLogin(cliente, cuenta, token, "Sesión activa");
    }

    private Optional<Cliente> buscarClientePorIdentificador(String id) {
        // Intenta por correo
        Optional<Cliente> porCorreo = clienteRepository.findByCorreoElectronico(id);
        if (porCorreo.isPresent()) return porCorreo;

        // Intenta por username
        Optional<Cliente> porUsername = clienteRepository.findByUsername(id);
        if (porUsername.isPresent()) return porUsername;

        // Intenta por CURP
        Optional<Cliente> porCurp = clienteRepository.findByCurp(id.toUpperCase());
        if (porCurp.isPresent()) return porCurp;

        // Intenta por RFC
        return clienteRepository.findByRfc(id.toUpperCase());
    }

    private LoginResponse construirRespuestaLogin(Cliente cliente, Cuenta cuenta, String token, String mensaje) {
        String nombreCompleto = String.format("%s %s %s",
                cliente.getNombre(),
                cliente.getApellidoPaterno(),
                cliente.getApellidoMaterno() != null ? cliente.getApellidoMaterno() : "").trim();

        return LoginResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .clienteId(cliente.getId())
                .nombre(cliente.getNombre())
                .apellidoPaterno(cliente.getApellidoPaterno())
                .apellidoMaterno(cliente.getApellidoMaterno())
                .nombreCompleto(nombreCompleto)
                .correoElectronico(cliente.getCorreoElectronico())
                .telefonoMovil(cliente.getTelefonoMovil())
                .curp(cliente.getCurp())
                .rfc(cliente.getRfc())
                .cuentaId(cuenta != null ? cuenta.getId() : null)
                .numeroCuenta(cuenta != null ? cuenta.getNumeroCuenta() : null)
                .saldo(cuenta != null ? cuenta.getSaldo() : BigDecimal.ZERO)
                .estatusCuenta(cuenta != null ? cuenta.getEstatus() : "INACTIVA")
                .mensaje(mensaje)
                .build();
    }

    private String generarNumeroCuenta() {
        long numAleatorio = 1000000000L + (long) (secureRandom.nextDouble() * 8999999999L);
        return "CTA-" + numAleatorio;
    }

    private String generarCurpProvisional(String nombre, String apPaterno, LocalDate fNac) {
        String ape = apPaterno.length() >= 2 ? apPaterno.substring(0, 2).toUpperCase() : "XX";
        String nom = nombre.length() >= 1 ? nombre.substring(0, 1).toUpperCase() : "X";
        String anio = String.format("%02d%02d%02d", fNac.getYear() % 100, fNac.getMonthValue(), fNac.getDayOfMonth());
        return ape + "X" + nom + anio + "HDFRPR01";
    }

    private String generarRfcProvisional(String nombre, String apPaterno, LocalDate fNac) {
        String ape = apPaterno.length() >= 2 ? apPaterno.substring(0, 2).toUpperCase() : "XX";
        String nom = nombre.length() >= 1 ? nombre.substring(0, 1).toUpperCase() : "X";
        String anio = String.format("%02d%02d%02d", fNac.getYear() % 100, fNac.getMonthValue(), fNac.getDayOfMonth());
        return ape + "X" + nom + anio + "1A2";
    }
}
