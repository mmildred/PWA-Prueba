package com.proyecto.servicios.service.Impl;

import com.proyecto.servicios.config.JwtUtil;
import com.proyecto.servicios.controller.CatalogosController;
import com.proyecto.servicios.entity.onboarding.Cliente;
import com.proyecto.servicios.entity.onboarding.Cuenta;
import com.proyecto.servicios.entity.onboarding.Domicilio;
import com.proyecto.servicios.exception.AccessDeniedException;
import com.proyecto.servicios.exception.AccountLockedException;
import com.proyecto.servicios.exception.BusinessException;
import com.proyecto.servicios.exception.DuplicateResourceException;
import com.proyecto.servicios.model.auth.ActualizarPerfilRequest;
import com.proyecto.servicios.model.auth.LoginRequest;
import com.proyecto.servicios.model.auth.LoginResponse;
import com.proyecto.servicios.model.auth.RefreshTokenRequest;
import com.proyecto.servicios.model.auth.RegistroAuthRequest;
import com.proyecto.servicios.repositorys.onboarding.ClienteRepository;
import com.proyecto.servicios.repositorys.onboarding.CuentaRepository;
import com.proyecto.servicios.service.AuthService;
import com.proyecto.servicios.util.ValidationUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthServiceImpl implements AuthService {

    private static final int MAX_INTENTOS_LOGIN = 5;

    private final ClienteRepository clienteRepository;
    private final CuentaRepository cuentaRepository;
    private final JwtUtil jwtUtil;
    private final SecureRandom secureRandom = new SecureRandom();

    @Override
    @Transactional(noRollbackFor = {BusinessException.class, AccountLockedException.class})
    public LoginResponse login(LoginRequest request) {
        String id = request.getIdentificador() != null ? request.getIdentificador().trim() : "";
        if (id.isEmpty() || id.length() > 100) {
            throw new BusinessException("El correo electrónico es obligatorio y debe tener máximo 100 caracteres.");
        }
        if (id.contains("@")) {
            id = ValidationUtils.validarCorreo(id);
        }

        if (request.getPassword() == null || request.getPassword().isEmpty()) {
            throw new BusinessException("La contraseña es obligatoria.");
        }

        log.info("Intento de inicio de sesión para identificador: {}", id);

        Cliente cliente = buscarClientePorIdentificador(id)
                .orElseThrow(() -> new BusinessException("Credenciales inválidas. Verifique su correo y contraseña."));

        if (!Boolean.TRUE.equals(cliente.getActivo())) {
            throw new BusinessException("La cuenta del usuario se encuentra inactiva. Contacte al administrador.");
        }

        int intentosActuales = cliente.getIntentosFallidos() != null ? cliente.getIntentosFallidos() : 0;
        if (Boolean.TRUE.equals(cliente.getCuentaBloqueada()) || intentosActuales >= MAX_INTENTOS_LOGIN) {
            throw new AccountLockedException("Tu cuenta ha sido bloqueada tras 5 intentos fallidos. Contacta a soporte para desbloquearla.");
        }

        // Validación de contraseña
        String passwordEsperada = cliente.getPassword();
        if (passwordEsperada == null || !passwordEsperada.equals(request.getPassword())) {
            int nuevosIntentos = intentosActuales + 1;
            cliente.setIntentosFallidos(nuevosIntentos);
            if (nuevosIntentos >= MAX_INTENTOS_LOGIN) {
                cliente.setCuentaBloqueada(true);
                clienteRepository.save(cliente);
                log.warn("Cuenta bloqueada (423 ACCOUNT_LOCKED) tras 5 fallos para clienteId={}", cliente.getId());
                throw new AccountLockedException("Cuenta bloqueada por alcanzar 5 intentos fallidos consecutivos.");
            }
            clienteRepository.save(cliente);
            int restantes = MAX_INTENTOS_LOGIN - nuevosIntentos;
            log.warn("Contraseña incorrecta para usuario: {} (intento {}/{})", id, nuevosIntentos, MAX_INTENTOS_LOGIN);
            throw new BusinessException("Credenciales inválidas. Te quedan " + restantes + " intento(s) antes del bloqueo.");
        }

        // Reiniciar contador de fallos al iniciar sesión con éxito
        if (intentosActuales > 0 || Boolean.TRUE.equals(cliente.getCuentaBloqueada())) {
            cliente.setIntentosFallidos(0);
            cliente.setCuentaBloqueada(false);
            clienteRepository.save(cliente);
        }

        Cuenta cuenta = cuentaRepository.findByClienteId(cliente.getId()).orElse(null);

        String accessToken = jwtUtil.generarToken(cliente.getId(), cliente.getCorreoElectronico(), cliente.getNombre());
        String refreshToken = jwtUtil.generarRefreshToken(cliente.getId(), cliente.getCorreoElectronico(), cliente.getNombre());
        log.info("Inicio de sesión exitoso para clienteId={}, correo={}", cliente.getId(), cliente.getCorreoElectronico());

        return construirRespuestaLogin(cliente, cuenta, accessToken, refreshToken, "Inicio de sesión exitoso");
    }

    @Override
    @Transactional
    public LoginResponse registro(RegistroAuthRequest request) {
        // 1. Nombres
        String nombre = ValidationUtils.validarNombreObligatorio(request.getNombre(), "El primer nombre");
        String segundoNombre = ValidationUtils.validarNombreOpcional(request.getSegundoNombre(), "El segundo nombre");
        String apellidoPaterno = ValidationUtils.validarNombreObligatorio(request.getApellidoPaterno(), "El apellido paterno");
        String apellidoMaterno = ValidationUtils.validarNombreOpcional(request.getApellidoMaterno(), "El apellido materno");

        // 2. Fecha de nacimiento (obligatoria, 18 a 120 años, en el pasado)
        ValidationUtils.validarFechaNacimiento(request.getFechaNacimiento());

        // 3. Catálogos personales
        String sexo = validarTextoObligatorio(request.getSexo(), "El género", 1, 20);
        String nacionalidad = validarTextoObligatorio(request.getNacionalidad(), "La nacionalidad", 2, 50);
        String estadoCivil = validarTextoObligatorio(request.getEstadoCivil(), "El estado civil", 2, 30);
        String entidadNacimiento = validarTextoObligatorio(request.getEntidadNacimiento(), "La entidad de nacimiento", 2, 5).toUpperCase();

        // 4. CURP y RFC (formato estricto y unicidad 409)
        String curp = ValidationUtils.validarCurp(request.getCurp());
        String rfc = ValidationUtils.validarRfc(request.getRfc());

        if (clienteRepository.existsByCurp(curp)) {
            throw new DuplicateResourceException("Ya existe una cuenta registrada con la CURP proporcionada.");
        }
        if (clienteRepository.existsByRfc(rfc)) {
            throw new DuplicateResourceException("Ya existe una cuenta registrada con el RFC proporcionado.");
        }

        // 5. Correo y Teléfono (formato estricto y unicidad 409)
        String correo = ValidationUtils.validarCorreo(request.getCorreoElectronico());
        if (clienteRepository.existsByCorreoElectronico(correo)) {
            throw new DuplicateResourceException("Ya existe una cuenta registrada con el correo: " + correo);
        }

        String telefonoMovil = ValidationUtils.validarTelefono10(request.getTelefonoMovil(), "El teléfono celular", true);
        if (clienteRepository.existsByTelefonoMovil(telefonoMovil)) {
            throw new DuplicateResourceException("Ya existe una cuenta registrada con el teléfono celular proporcionado.");
        }
        String telefonoAlternativo = ValidationUtils.validarTelefono10(request.getTelefonoAlternativo(), "El teléfono alternativo", false);

        // 6. Contraseña fuerte + confirmación
        ValidationUtils.validarPasswordFuerte(request.getPassword());
        if (request.getConfirmPassword() != null && !request.getPassword().equals(request.getConfirmPassword())) {
            throw new BusinessException("La confirmación de contraseña no coincide con la contraseña ingresada.");
        }

        // 7. Domicilio completo
        String claveEntidad = validarClaveEntidad(request.getClaveEntidad());
        String estado = validarTextoObligatorio(request.getEstado(), "La entidad federativa", 2, 100);
        String municipio = validarTextoObligatorio(request.getMunicipio(), "El municipio", 2, 100);
        if (!CatalogosController.esMunicipioValidoParaEntidad(claveEntidad, municipio)) {
            throw new BusinessException("El municipio seleccionado no pertenece a la entidad federativa elegida.");
        }
        String calle = validarTextoObligatorio(request.getCalle(), "La calle", 3, 100);
        String numeroExterior = validarTextoObligatorio(request.getNumeroExterior(), "El número exterior", 1, 10);
        String numeroInterior = validarTextoOpcional(request.getNumeroInterior(), "El número interior", 10);
        String colonia = validarTextoObligatorio(request.getColonia(), "La colonia", 2, 80);
        String codigoPostal = validarCodigoPostal(request.getCodigoPostal());

        // 8. Datos laborales y monto de operación
        String ocupacion = validarTextoObligatorio(request.getOcupacion(), "La profesión", 2, 100);
        String empresa = validarTextoObligatorio(request.getEmpresa(), "La empresa", 3, 100);
        ValidationUtils.validarMontoDecimal(request.getIngresoMensual(), "El ingreso mensual");

        BigDecimal montoOperacionMax = request.getMontoOperacionMax();
        if (montoOperacionMax == null || montoOperacionMax.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Debes seleccionar un rango válido de monto de operación.");
        }

        Domicilio domicilio = Domicilio.builder()
                .calle(calle)
                .numeroExterior(numeroExterior)
                .numeroInterior(numeroInterior)
                .colonia(colonia)
                .municipio(municipio)
                .estado(estado)
                .claveEntidad(claveEntidad)
                .codigoPostal(codigoPostal)
                .pais("México")
                .build();

        String baseUsername = correo.split("@")[0];
        if (baseUsername.length() > 42) {
            baseUsername = baseUsername.substring(0, 42);
        }
        String usernameFinal = clienteRepository.existsByUsername(baseUsername)
                ? baseUsername + (1000 + secureRandom.nextInt(9000))
                : baseUsername;

        Cliente cliente = Cliente.builder()
                .nombre(nombre)
                .segundoNombre(segundoNombre)
                .apellidoPaterno(apellidoPaterno)
                .apellidoMaterno(apellidoMaterno)
                .fechaNacimiento(request.getFechaNacimiento())
                .curp(curp)
                .rfc(rfc)
                .sexo(sexo)
                .nacionalidad(nacionalidad)
                .estadoCivil(estadoCivil)
                .entidadNacimiento(entidadNacimiento)
                .correoElectronico(correo)
                .telefonoMovil(telefonoMovil)
                .telefonoAlternativo(telefonoAlternativo)
                .ocupacion(ocupacion)
                .empresa(empresa)
                .ingresoMensual(request.getIngresoMensual())
                .montoOperacionMax(montoOperacionMax)
                .password(request.getPassword())
                .username(usernameFinal)
                .activo(true)
                .intentosFallidos(0)
                .cuentaBloqueada(false)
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

        String accessToken = jwtUtil.generarToken(clienteGuardado.getId(), clienteGuardado.getCorreoElectronico(), clienteGuardado.getNombre());
        String refreshToken = jwtUtil.generarRefreshToken(clienteGuardado.getId(), clienteGuardado.getCorreoElectronico(), clienteGuardado.getNombre());
        log.info("Cliente registrado exitosamente con cuenta {}", cuentaGuardada.getNumeroCuenta());

        return construirRespuestaLogin(clienteGuardado, cuentaGuardada, accessToken, refreshToken, "Registro exitoso");
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse obtenerSesion(String authorizationHeader) {
        Cliente cliente = obtenerClienteDesdeJwt(authorizationHeader);
        String token = authorizationHeader.substring(7).trim();
        Cuenta cuenta = cuentaRepository.findByClienteId(cliente.getId()).orElse(null);

        return construirRespuestaLogin(cliente, cuenta, token, null, "Sesión activa");
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse refrescarSesion(RefreshTokenRequest request) {
        JwtUtil.RefreshTokenEntry entry = jwtUtil.consumirRefreshToken(request.getRefreshToken());
        if (entry == null) {
            throw new BusinessException("Refresh token inválido o expirado. Inicia sesión nuevamente.");
        }

        Cliente cliente = clienteRepository.findById(entry.clienteId())
                .orElseThrow(() -> new BusinessException("Usuario no encontrado en la base de datos."));

        if (!Boolean.TRUE.equals(cliente.getActivo()) || Boolean.TRUE.equals(cliente.getCuentaBloqueada())) {
            throw new AccountLockedException("La cuenta se encuentra inactiva o bloqueada.");
        }

        Cuenta cuenta = cuentaRepository.findByClienteId(cliente.getId()).orElse(null);
        String nuevoAccess = jwtUtil.generarToken(cliente.getId(), cliente.getCorreoElectronico(), cliente.getNombre());
        String nuevoRefresh = jwtUtil.generarRefreshToken(cliente.getId(), cliente.getCorreoElectronico(), cliente.getNombre());

        return construirRespuestaLogin(cliente, cuenta, nuevoAccess, nuevoRefresh, "Sesión renovada");
    }

    @Override
    @Transactional
    public LoginResponse actualizarPerfil(String authorizationHeader, ActualizarPerfilRequest request) {
        Cliente cliente = obtenerClienteDesdeJwt(authorizationHeader);
        String token = authorizationHeader.substring(7).trim();

        // Protección anti-IDOR (403 ACCESS_DENIED): validar pertenencia de clienteId / CURP / RFC
        if (request.getClienteId() != null && !request.getClienteId().equals(cliente.getId())) {
            throw new AccessDeniedException("No tienes permiso para modificar el perfil de otro usuario.");
        }
        if (request.getCurp() != null && !request.getCurp().isBlank()
                && !request.getCurp().trim().equalsIgnoreCase(cliente.getCurp())) {
            throw new AccessDeniedException("La CURP proporcionada no coincide con el titular autenticado.");
        }
        if (request.getRfc() != null && !request.getRfc().isBlank()
                && !request.getRfc().trim().equalsIgnoreCase(cliente.getRfc())) {
            throw new AccessDeniedException("El RFC proporcionado no coincide con el titular autenticado.");
        }

        // Nombres
        if (request.getNombre() != null) {
            cliente.setNombre(ValidationUtils.validarNombreObligatorio(request.getNombre(), "El primer nombre"));
        }
        if (request.getSegundoNombre() != null) {
            cliente.setSegundoNombre(ValidationUtils.validarNombreOpcional(request.getSegundoNombre(), "El segundo nombre"));
        }
        if (request.getApellidoPaterno() != null) {
            cliente.setApellidoPaterno(ValidationUtils.validarNombreObligatorio(request.getApellidoPaterno(), "El apellido paterno"));
        }
        if (request.getApellidoMaterno() != null) {
            cliente.setApellidoMaterno(ValidationUtils.validarNombreOpcional(request.getApellidoMaterno(), "El apellido materno"));
        }

        // Catálogos personales
        if (request.getSexo() != null) {
            cliente.setSexo(validarTextoObligatorio(request.getSexo(), "El género", 1, 20));
        }
        if (request.getNacionalidad() != null) {
            cliente.setNacionalidad(validarTextoObligatorio(request.getNacionalidad(), "La nacionalidad", 2, 50));
        }
        if (request.getEstadoCivil() != null) {
            cliente.setEstadoCivil(validarTextoObligatorio(request.getEstadoCivil(), "El estado civil", 2, 30));
        }

        // Correo (único 409)
        if (request.getCorreoElectronico() != null) {
            String nuevoCorreo = ValidationUtils.validarCorreo(request.getCorreoElectronico());
            if (!nuevoCorreo.equalsIgnoreCase(cliente.getCorreoElectronico())
                    && clienteRepository.existsByCorreoElectronico(nuevoCorreo)) {
                throw new DuplicateResourceException("El correo electrónico ya está registrado por otro usuario.");
            }
            cliente.setCorreoElectronico(nuevoCorreo);
        }

        // Teléfonos
        if (request.getTelefonoMovil() != null) {
            String nuevoTel = ValidationUtils.validarTelefono10(request.getTelefonoMovil(), "El teléfono móvil", true);
            if (!nuevoTel.equals(cliente.getTelefonoMovil())
                    && clienteRepository.existsByTelefonoMovil(nuevoTel)) {
                throw new DuplicateResourceException("El teléfono móvil ya está registrado por otro usuario.");
            }
            cliente.setTelefonoMovil(nuevoTel);
        }
        if (request.getTelefonoAlternativo() != null) {
            cliente.setTelefonoAlternativo(
                    ValidationUtils.validarTelefono10(request.getTelefonoAlternativo(), "El teléfono alternativo", false));
        }

        // Datos laborales y monto de operación
        if (request.getOcupacion() != null) {
            cliente.setOcupacion(validarTextoObligatorio(request.getOcupacion(), "La profesión", 2, 100));
        }
        if (request.getEmpresa() != null) {
            cliente.setEmpresa(validarTextoObligatorio(request.getEmpresa(), "La empresa", 3, 100));
        }
        if (request.getIngresoMensual() != null) {
            ValidationUtils.validarMontoDecimal(request.getIngresoMensual(), "El ingreso mensual");
            cliente.setIngresoMensual(request.getIngresoMensual());
        }
        if (request.getMontoOperacionMax() != null) {
            if (request.getMontoOperacionMax().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessException("El monto de operación debe ser un rango positivo.");
            }
            cliente.setMontoOperacionMax(request.getMontoOperacionMax());
        }

        // Domicilio
        Domicilio dom = cliente.getDomicilio();
        if (dom == null) {
            dom = Domicilio.builder().pais("México").build();
            cliente.setDomicilio(dom);
        }
        if (request.getClaveEntidad() != null && !request.getClaveEntidad().isBlank()) {
            String claveEnt = validarClaveEntidad(request.getClaveEntidad());
            if (request.getMunicipio() == null || request.getMunicipio().isBlank()) {
                throw new BusinessException("Al seleccionar una entidad federativa debes seleccionar un municipio perteneciente a ella.");
            }
            if (!CatalogosController.esMunicipioValidoParaEntidad(claveEnt, request.getMunicipio().trim())) {
                throw new BusinessException("El municipio seleccionado no pertenece a la entidad federativa elegida.");
            }
            dom.setClaveEntidad(claveEnt);
            dom.setMunicipio(request.getMunicipio().trim());
            if (request.getEstado() != null && !request.getEstado().isBlank()) {
                dom.setEstado(request.getEstado().trim());
            }
        } else if (request.getMunicipio() != null && !request.getMunicipio().isBlank()) {
            dom.setMunicipio(validarTextoObligatorio(request.getMunicipio(), "El municipio", 2, 100));
        }

        if (request.getCalle() != null) {
            dom.setCalle(validarTextoObligatorio(request.getCalle(), "La calle", 3, 100));
        }
        if (request.getNumeroExterior() != null) {
            dom.setNumeroExterior(validarTextoObligatorio(request.getNumeroExterior(), "El número exterior", 1, 10));
        }
        if (request.getNumeroInterior() != null) {
            dom.setNumeroInterior(validarTextoOpcional(request.getNumeroInterior(), "El número interior", 10));
        }
        if (request.getColonia() != null) {
            dom.setColonia(validarTextoObligatorio(request.getColonia(), "La colonia", 2, 80));
        }
        if (request.getCodigoPostal() != null) {
            dom.setCodigoPostal(validarCodigoPostal(request.getCodigoPostal()));
        }

        Cliente guardado = clienteRepository.save(cliente);
        Cuenta cuenta = cuentaRepository.findByClienteId(guardado.getId()).orElse(null);

        return construirRespuestaLogin(guardado, cuenta, token, null, "Perfil actualizado correctamente");
    }

    private Cliente obtenerClienteDesdeJwt(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            throw new BusinessException("Token de sesión no proporcionado o inválido.");
        }
        String token = authorizationHeader.substring(7).trim();
        if (!jwtUtil.validarToken(token)) {
            throw new BusinessException("La sesión ha expirado o el token es inválido. Inicie sesión nuevamente.");
        }
        Long clienteId = jwtUtil.obtenerClienteId(token);
        String correo = jwtUtil.obtenerCorreo(token);

        return (clienteId != null ? clienteRepository.findById(clienteId) : clienteRepository.findByCorreoElectronico(correo))
                .orElseThrow(() -> new BusinessException("Usuario no encontrado en la base de datos."));
    }

    private Optional<Cliente> buscarClientePorIdentificador(String id) {
        Optional<Cliente> porCorreo = clienteRepository.findByCorreoElectronico(id);
        if (porCorreo.isPresent()) return porCorreo;

        Optional<Cliente> porUsername = clienteRepository.findByUsername(id);
        if (porUsername.isPresent()) return porUsername;

        Optional<Cliente> porCurp = clienteRepository.findByCurp(id.toUpperCase());
        if (porCurp.isPresent()) return porCurp;

        return clienteRepository.findByRfc(id.toUpperCase());
    }

    private String validarTextoObligatorio(String val, String etiqueta, int min, int max) {
        if (val == null || val.trim().isEmpty()) {
            throw new BusinessException(etiqueta + " es obligatorio.");
        }
        String t = val.trim();
        if (t.length() < min || t.length() > max) {
            throw new BusinessException(etiqueta + " debe tener entre " + min + " y " + max + " caracteres.");
        }
        return t;
    }

    private String validarTextoOpcional(String val, String etiqueta, int max) {
        if (val == null || val.trim().isEmpty()) return null;
        String t = val.trim();
        if (t.length() > max) {
            throw new BusinessException(etiqueta + " no puede exceder " + max + " caracteres.");
        }
        return t;
    }

    private String validarClaveEntidad(String clave) {
        if (clave == null || !ValidationUtils.CLAVE_ENTIDAD_PATTERN.matcher(clave.trim()).matches()) {
            throw new BusinessException("La clave de entidad debe ser una clave INEGI de 2 dígitos.");
        }
        return clave.trim();
    }

    private String validarCodigoPostal(String cp) {
        if (cp == null || !ValidationUtils.CODIGO_POSTAL_PATTERN.matcher(cp.trim()).matches()) {
            throw new BusinessException("El código postal debe contener exactamente 5 dígitos numéricos.");
        }
        return cp.trim();
    }

    private LoginResponse construirRespuestaLogin(
            Cliente cliente, Cuenta cuenta, String token, String refreshToken, String mensaje
    ) {
        String nombreCompleto = String.format("%s %s %s %s",
                cliente.getNombre() != null ? cliente.getNombre() : "",
                cliente.getSegundoNombre() != null ? cliente.getSegundoNombre() : "",
                cliente.getApellidoPaterno() != null ? cliente.getApellidoPaterno() : "",
                cliente.getApellidoMaterno() != null ? cliente.getApellidoMaterno() : "")
                .replaceAll("\\s+", " ").trim();

        Domicilio d = cliente.getDomicilio();

        return LoginResponse.builder()
                .token(token)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtUtil.getAccessExpirationSeconds() > 0 ? jwtUtil.getAccessExpirationSeconds() : 300L)
                .clienteId(cliente.getId())
                .nombre(cliente.getNombre())
                .segundoNombre(cliente.getSegundoNombre())
                .apellidoPaterno(cliente.getApellidoPaterno())
                .apellidoMaterno(cliente.getApellidoMaterno())
                .nombreCompleto(nombreCompleto)
                .fechaNacimiento(cliente.getFechaNacimiento())
                .sexo(cliente.getSexo())
                .nacionalidad(cliente.getNacionalidad())
                .estadoCivil(cliente.getEstadoCivil())
                .entidadNacimiento(cliente.getEntidadNacimiento())
                .correoElectronico(cliente.getCorreoElectronico())
                .telefonoMovil(cliente.getTelefonoMovil())
                .telefonoAlternativo(cliente.getTelefonoAlternativo())
                .curp(cliente.getCurp())
                .rfc(cliente.getRfc())
                .ocupacion(cliente.getOcupacion())
                .empresa(cliente.getEmpresa())
                .ingresoMensual(cliente.getIngresoMensual())
                .montoOperacionMax(cliente.getMontoOperacionMax())
                .calle(d != null ? d.getCalle() : null)
                .numeroExterior(d != null ? d.getNumeroExterior() : null)
                .numeroInterior(d != null ? d.getNumeroInterior() : null)
                .colonia(d != null ? d.getColonia() : null)
                .municipio(d != null ? d.getMunicipio() : null)
                .estado(d != null ? d.getEstado() : null)
                .claveEntidad(d != null ? d.getClaveEntidad() : null)
                .codigoPostal(d != null ? d.getCodigoPostal() : null)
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
}
