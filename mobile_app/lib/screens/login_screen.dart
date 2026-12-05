import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../services/api_service.dart';
import '../utils/validaciones.dart';
import 'home_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({Key? key}) : super(key: key);

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool _isLogin = true;
  bool _pasoOtp = false;
  final _formKey = GlobalKey<FormState>();

  // Login
  final _identificadorController = TextEditingController();
  final _passwordController = TextEditingController();

  // OTP 2FA
  final _otpController = TextEditingController();
  String? _otpCorreo;
  String? _otpCodigoDev;
  int _otpCooldown = 0;
  Timer? _cooldownTimer;

  // Registro / Onboarding
  final _nombreController = TextEditingController();
  final _segundoNombreController = TextEditingController();
  final _paternoController = TextEditingController();
  final _maternoController = TextEditingController();
  DateTime? _fechaNacimiento;
  String _sexo = 'H';
  String _nacionalidad = 'Mexicana';
  String _estadoCivil = 'Soltero(a)';
  String _entidadNacimiento = '09';
  final _curpController = TextEditingController();
  final _rfcController = TextEditingController();
  final _correoRegistroController = TextEditingController();
  final _telefonoController = TextEditingController();
  String? _claveEntidad;
  String _estadoNombre = '';
  String? _municipio;
  final _calleController = TextEditingController();
  final _numExtController = TextEditingController();
  final _numIntController = TextEditingController();
  final _coloniaController = TextEditingController();
  final _cpController = TextEditingController();
  String? _ocupacion;
  double? _montoOperacionMax;
  final _empresaController = TextEditingController();
  final _ingresoController = TextEditingController();
  final _nuevoPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  // Catálogos API
  List<Map<String, dynamic>> _entidades = [];
  List<Map<String, dynamic>> _municipios = [];
  List<Map<String, dynamic>> _profesiones = [];
  List<Map<String, dynamic>> _montosOp = [];

  bool _loading = false;
  String? _errorMessage;

  @override
  void dispose() {
    _cooldownTimer?.cancel();
    _identificadorController.dispose();
    _passwordController.dispose();
    _otpController.dispose();
    _nombreController.dispose();
    _segundoNombreController.dispose();
    _paternoController.dispose();
    _maternoController.dispose();
    _curpController.dispose();
    _rfcController.dispose();
    _correoRegistroController.dispose();
    _telefonoController.dispose();
    _calleController.dispose();
    _numExtController.dispose();
    _numIntController.dispose();
    _coloniaController.dispose();
    _cpController.dispose();
    _empresaController.dispose();
    _ingresoController.dispose();
    _nuevoPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  Future<void> _cargarCatalogos() async {
    if (_entidades.isNotEmpty) return;
    final results = await Future.wait([
      ApiService().obtenerCatalogo('entidades'),
      ApiService().obtenerCatalogo('profesiones'),
      ApiService().obtenerCatalogo('montos-operacion'),
    ]);
    if (!mounted) return;
    setState(() {
      _entidades = results[0];
      _profesiones = results[1];
      _montosOp = results[2];
    });
  }

  Future<void> _onCambioEntidad(String? clave) async {
    final ent = _entidades.firstWhere(
      (e) => e['clave'] == clave,
      orElse: () => {'nombre': ''},
    );
    // Al cambiar entidad se reinicia municipio sin error prematuro
    setState(() {
      _claveEntidad = clave;
      _estadoNombre = ent['nombre']?.toString() ?? '';
      _municipio = null;
      _municipios = [];
    });
    if (clave != null && clave.isNotEmpty && clave != 'NE') {
      final muns = await ApiService().obtenerCatalogo('municipios/$clave');
      if (mounted) {
        setState(() => _municipios = muns);
      }
    }
  }

  void _iniciarCooldownOtp() {
    _cooldownTimer?.cancel();
    setState(() => _otpCooldown = 15);
    _cooldownTimer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted || _otpCooldown <= 1) {
        t.cancel();
        if (mounted) setState(() => _otpCooldown = 0);
      } else {
        setState(() => _otpCooldown--);
      }
    });
  }

  Future<void> _seleccionarFechaNacimiento() async {
    final hoy = DateTime.now();
    final maxDate = DateTime(hoy.year - 18, hoy.month, hoy.day);
    final minDate = DateTime(hoy.year - 120, hoy.month, hoy.day);
    final picked = await showDatePicker(
      context: context,
      initialDate: _fechaNacimiento ?? DateTime(hoy.year - 22, 1, 1),
      firstDate: minDate,
      lastDate: maxDate,
    );
    if (picked != null) {
      setState(() => _fechaNacimiento = picked);
    }
  }

  String _formatDateIso(DateTime dt) {
    final y = dt.year.toString().padLeft(4, '0');
    final m = dt.month.toString().padLeft(2, '0');
    final d = dt.day.toString().padLeft(2, '0');
    return '$y-$m-$d';
  }

  Future<void> _submit() async {
    if (_pasoOtp) {
      await _verificarOtp();
      return;
    }
    if (!_formKey.currentState!.validate()) return;

    if (!_isLogin) {
      final errFecha = Validaciones.validarFechaNacimiento(_fechaNacimiento);
      if (errFecha != null) {
        setState(() => _errorMessage = errFecha);
        return;
      }
      if (_claveEntidad == null || _municipio == null) {
        setState(() => _errorMessage = 'Selecciona entidad federativa y municipio.');
        return;
      }
      if (_ocupacion == null || _montoOperacionMax == null) {
        setState(() => _errorMessage = 'Selecciona profesión y rango de monto de operación.');
        return;
      }
      if (!Validaciones.esPasswordFuerte(_nuevoPasswordController.text)) {
        setState(() => _errorMessage = 'La contraseña no cumple todos los requisitos de seguridad.');
        return;
      }
      if (_nuevoPasswordController.text != _confirmPasswordController.text) {
        setState(() => _errorMessage = 'Las contraseñas no coinciden.');
        return;
      }
    }

    setState(() {
      _loading = true;
      _errorMessage = null;
    });

    try {
      if (_isLogin) {
        final user = await ApiService().login(
          _identificadorController.text,
          _passwordController.text,
        );
        try {
          final otpResp = await ApiService().enviarOtp(user.correoElectronico, proposito: 'LOGIN_2FA');
          if (mounted) {
            setState(() {
              _pasoOtp = true;
              _otpCorreo = user.correoElectronico;
              _otpCodigoDev = otpResp['codigoVerificacion']?.toString();
              _otpController.clear();
            });
            _iniciarCooldownOtp();
          }
          return;
        } catch (_) {
          // Continuar si el endpoint OTP no está disponible
        }
      } else {
        await ApiService().registro({
          'nombre': _nombreController.text.trim(),
          'segundoNombre': _segundoNombreController.text.trim().isEmpty ? null : _segundoNombreController.text.trim(),
          'apellidoPaterno': _paternoController.text.trim(),
          'apellidoMaterno': _maternoController.text.trim().isEmpty ? null : _maternoController.text.trim(),
          'fechaNacimiento': _formatDateIso(_fechaNacimiento!),
          'sexo': _sexo,
          'nacionalidad': _nacionalidad,
          'estadoCivil': _estadoCivil,
          'entidadNacimiento': _entidadNacimiento,
          'curp': _curpController.text.trim().toUpperCase(),
          'rfc': _rfcController.text.trim().toUpperCase(),
          'correoElectronico': _correoRegistroController.text.trim().toLowerCase(),
          'telefonoMovil': _telefonoController.text.trim(),
          'claveEntidad': _claveEntidad,
          'estado': _estadoNombre,
          'municipio': _municipio,
          'calle': _calleController.text.trim(),
          'numeroExterior': _numExtController.text.trim(),
          'numeroInterior': _numIntController.text.trim().isEmpty ? null : _numIntController.text.trim(),
          'colonia': _coloniaController.text.trim(),
          'codigoPostal': _cpController.text.trim(),
          'ocupacion': _ocupacion,
          'empresa': _empresaController.text.trim(),
          'ingresoMensual': double.parse(_ingresoController.text.trim()),
          'montoOperacionMax': _montoOperacionMax,
          'password': _nuevoPasswordController.text,
          'confirmPassword': _confirmPasswordController.text,
        });
      }

      if (mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const HomeScreen()),
        );
      }
    } catch (e) {
      setState(() {
        _errorMessage = e.toString().replaceAll('Exception:', '').trim();
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _verificarOtp() async {
    final code = _otpController.text.trim();
    if (!Validaciones.otpRegex.hasMatch(code)) {
      setState(() => _errorMessage = 'Ingresa exactamente 6 dígitos numéricos.');
      return;
    }
    setState(() {
      _loading = true;
      _errorMessage = null;
    });
    try {
      await ApiService().verificarOtp(_otpCorreo!, code, proposito: 'LOGIN_2FA');
      if (mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const HomeScreen()),
        );
      }
    } catch (e) {
      setState(() => _errorMessage = e.toString().replaceAll('Exception:', '').trim());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _reenviarOtp() async {
    if (_otpCooldown > 0 || _otpCorreo == null) return;
    setState(() => _errorMessage = null);
    try {
      final resp = await ApiService().enviarOtp(_otpCorreo!, proposito: 'LOGIN_2FA');
      setState(() => _otpCodigoDev = resp['codigoVerificacion']?.toString());
      _iniciarCooldownOtp();
    } catch (e) {
      setState(() => _errorMessage = e.toString().replaceAll('Exception:', '').trim());
    }
  }

  InputDecoration _dec(String label, {IconData? icon, String? hint}) {
    return InputDecoration(
      labelText: label,
      hintText: hint,
      prefixIcon: icon != null ? Icon(icon, size: 19) : null,
      filled: true,
      fillColor: Colors.white,
      isDense: true,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pwdCheck = Validaciones.evaluarPassword(_nuevoPasswordController.text);

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 22.0, vertical: 16.0),
            child: Form(
              key: _formKey,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Container(
                      width: 60,
                      height: 60,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF0369A1), Color(0xFF0284C7)],
                        ),
                        borderRadius: BorderRadius.circular(18),
                      ),
                      child: const Icon(Icons.credit_card_rounded, color: Colors.white, size: 30),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    _pasoOtp
                        ? 'Verificación 2FA (OTP)'
                        : _isLogin
                            ? 'Bienvenido a Gesto Pago'
                            : 'Registro / Onboarding',
                    style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    _pasoOtp
                        ? 'Ingresa el código de 6 dígitos enviado a tu correo'
                        : _isLogin
                            ? 'Inicia sesión con tus credenciales web y móvil'
                            : 'Completa tus datos para recibir tu cuenta con \$1,000.00',
                    style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 20),

                  if (_errorMessage != null)
                    Container(
                      padding: const EdgeInsets.all(12),
                      margin: const EdgeInsets.only(bottom: 14),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFF1F2),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFFECDD3)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.error_outline_rounded, color: Color(0xFFE11D48), size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(_errorMessage!, style: const TextStyle(color: Color(0xFFBE123C), fontSize: 12)),
                          ),
                        ],
                      ),
                    ),

                  if (_pasoOtp) ...[
                    Container(
                      padding: const EdgeInsets.all(12),
                      margin: const EdgeInsets.only(bottom: 14),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF0F9FF),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFBAE6FD)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Enviado a $_otpCorreo (vigencia 5 min, máx. 5 intentos)', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF0369A1))),
                          if (_otpCodigoDev != null) ...[
                            const SizedBox(height: 4),
                            Text('Código (modo sin SMTP): $_otpCodigoDev', style: const TextStyle(fontSize: 12, fontFamily: 'monospace', fontWeight: FontWeight.w900)),
                          ],
                        ],
                      ),
                    ),
                    TextFormField(
                      controller: _otpController,
                      keyboardType: TextInputType.number,
                      maxLength: 6,
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 22, letterSpacing: 10, fontFamily: 'monospace', fontWeight: FontWeight.bold),
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                      decoration: _dec('Código OTP (6 dígitos)', hint: '000000'),
                    ),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        TextButton(
                          onPressed: _otpCooldown > 0 ? null : _reenviarOtp,
                          child: Text(_otpCooldown > 0 ? 'Reenviar en ${_otpCooldown}s' : 'Reenviar código'),
                        ),
                        TextButton(
                          onPressed: () => setState(() {
                            _pasoOtp = false;
                            _errorMessage = null;
                          }),
                          child: const Text('Volver'),
                        ),
                      ],
                    ),
                  ] else if (_isLogin) ...[
                    TextFormField(
                      controller: _identificadorController,
                      keyboardType: TextInputType.emailAddress,
                      maxLength: 100,
                      decoration: _dec('Correo Electrónico', icon: Icons.email_outlined, hint: 'tu.correo@ejemplo.com'),
                      validator: Validaciones.validarCorreo,
                    ),
                    const SizedBox(height: 10),
                    TextFormField(
                      controller: _passwordController,
                      obscureText: true,
                      maxLength: 100,
                      decoration: _dec('Contraseña', icon: Icons.lock_outline_rounded),
                      validator: (v) => (v == null || v.isEmpty) ? 'Ingresa tu contraseña' : null,
                    ),
                  ] else ...[
                    // Registro completo con validaciones obligatorias
                    TextFormField(
                      controller: _nombreController,
                      maxLength: 62,
                      decoration: _dec('Primer Nombre *', icon: Icons.person_outline),
                      validator: (v) => Validaciones.validarNombre(v, 'Primer nombre'),
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _segundoNombreController,
                      maxLength: 62,
                      decoration: _dec('Segundo Nombre (opcional)'),
                      validator: (v) => Validaciones.validarNombre(v, 'Segundo nombre', obligatorio: false),
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _paternoController,
                      maxLength: 62,
                      decoration: _dec('Apellido Paterno *'),
                      validator: (v) => Validaciones.validarNombre(v, 'Apellido paterno'),
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _maternoController,
                      maxLength: 62,
                      decoration: _dec('Apellido Materno (opcional)'),
                      validator: (v) => Validaciones.validarNombre(v, 'Apellido materno', obligatorio: false),
                    ),
                    const SizedBox(height: 8),
                    OutlinedButton.icon(
                      onPressed: _seleccionarFechaNacimiento,
                      icon: const Icon(Icons.calendar_today_rounded, size: 16),
                      label: Text(
                        _fechaNacimiento == null
                            ? 'Fecha de Nacimiento (Mayor de 18) *'
                            : 'Nacimiento: ${_formatDateIso(_fechaNacimiento!)}',
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            value: _sexo,
                            decoration: _dec('Género *'),
                            items: const [
                              DropdownMenuItem(value: 'H', child: Text('Hombre')),
                              DropdownMenuItem(value: 'M', child: Text('Mujer')),
                            ],
                            onChanged: (v) => setState(() => _sexo = v ?? 'H'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            value: _estadoCivil,
                            decoration: _dec('Estado Civil *'),
                            items: const [
                              DropdownMenuItem(value: 'Soltero(a)', child: Text('Soltero(a)')),
                              DropdownMenuItem(value: 'Casado(a)', child: Text('Casado(a)')),
                              DropdownMenuItem(value: 'Divorciado(a)', child: Text('Divorciado(a)')),
                              DropdownMenuItem(value: 'Viudo(a)', child: Text('Viudo(a)')),
                              DropdownMenuItem(value: 'Unión Libre', child: Text('Unión Libre')),
                            ],
                            onChanged: (v) => setState(() => _estadoCivil = v ?? 'Soltero(a)'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      value: _nacionalidad,
                      decoration: _dec('Nacionalidad *'),
                      items: const [
                        DropdownMenuItem(value: 'Mexicana', child: Text('Mexicana')),
                        DropdownMenuItem(value: 'Estadounidense', child: Text('Estadounidense')),
                        DropdownMenuItem(value: 'Colombiana', child: Text('Colombiana')),
                        DropdownMenuItem(value: 'Otra', child: Text('Otra')),
                      ],
                      onChanged: (v) => setState(() => _nacionalidad = v ?? 'Mexicana'),
                    ),
                    const SizedBox(height: 8),
                    if (_entidades.isNotEmpty)
                      DropdownButtonFormField<String>(
                        value: _entidadNacimiento,
                        decoration: _dec('Entidad de Nacimiento *'),
                        items: _entidades
                            .map((e) => DropdownMenuItem(
                                  value: e['clave'].toString(),
                                  child: Text('${e['clave']} - ${e['nombre']}'),
                                ))
                            .toList(),
                        onChanged: (v) => setState(() => _entidadNacimiento = v ?? '09'),
                      ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _curpController,
                      maxLength: 18,
                      autofillHints: const [],
                      textCapitalization: TextCapitalization.characters,
                      decoration: _dec('CURP (18 chars RENAPO) *'),
                      validator: (v) {
                        final up = (v ?? '').trim().toUpperCase();
                        if (!Validaciones.curpRegex.hasMatch(up)) {
                          return 'CURP inválida (18 caracteres mayúsculas RENAPO).';
                        }
                        return null;
                      },
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _rfcController,
                      maxLength: 13,
                      autofillHints: const [],
                      textCapitalization: TextCapitalization.characters,
                      decoration: _dec('RFC (12 o 13 chars SAT) *'),
                      validator: (v) {
                        final up = (v ?? '').trim().toUpperCase();
                        if (!Validaciones.rfcRegex.hasMatch(up)) {
                          return 'RFC inválido (12 o 13 caracteres SAT).';
                        }
                        return null;
                      },
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _correoRegistroController,
                      keyboardType: TextInputType.emailAddress,
                      maxLength: 100,
                      decoration: _dec('Correo Electrónico *', icon: Icons.email_outlined),
                      validator: Validaciones.validarCorreo,
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _telefonoController,
                      keyboardType: TextInputType.phone,
                      maxLength: 10,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                      decoration: _dec('Teléfono Celular (10 dígitos) *', icon: Icons.phone_outlined),
                      validator: (v) => Validaciones.validarTelefono10(v, 'Teléfono celular'),
                    ),
                    const SizedBox(height: 8),
                    if (_entidades.isNotEmpty)
                      DropdownButtonFormField<String>(
                        value: _claveEntidad,
                        decoration: _dec('Entidad Federativa (Domicilio) *'),
                        items: _entidades
                            .where((e) => e['clave'] != 'NE')
                            .map((e) => DropdownMenuItem(
                                  value: e['clave'].toString(),
                                  child: Text('${e['clave']} - ${e['nombre']}'),
                                ))
                            .toList(),
                        onChanged: _onCambioEntidad,
                      ),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      value: _municipio,
                      decoration: _dec('Municipio *'),
                      items: _municipios
                          .map((m) => DropdownMenuItem(
                                value: m['nombre'].toString(),
                                child: Text(m['nombre'].toString()),
                              ))
                          .toList(),
                      onChanged: _claveEntidad == null ? null : (v) => setState(() => _municipio = v),
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _calleController,
                      maxLength: 100,
                      decoration: _dec('Calle (3–100 chars) *'),
                      validator: (v) => (v == null || v.trim().length < 3) ? 'Mínimo 3 caracteres' : null,
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TextFormField(
                            controller: _numExtController,
                            maxLength: 10,
                            decoration: _dec('Núm. Ext *'),
                            validator: (v) => (v == null || v.trim().isEmpty) ? 'Requerido' : null,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextFormField(
                            controller: _numIntController,
                            maxLength: 10,
                            decoration: _dec('Núm. Int (opc.)'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          flex: 2,
                          child: TextFormField(
                            controller: _coloniaController,
                            maxLength: 80,
                            decoration: _dec('Colonia (2–80) *'),
                            validator: (v) => (v == null || v.trim().length < 2) ? 'Mínimo 2 chars' : null,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextFormField(
                            controller: _cpController,
                            maxLength: 5,
                            keyboardType: TextInputType.number,
                            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                            decoration: _dec('C.P. (5) *'),
                            validator: (v) => !Validaciones.cpRegex.hasMatch((v ?? '').trim()) ? '5 dígitos' : null,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    if (_profesiones.isNotEmpty)
                      DropdownButtonFormField<String>(
                        value: _ocupacion,
                        decoration: _dec('Profesión *'),
                        items: _profesiones
                            .map((p) => DropdownMenuItem(
                                  value: p['nombre'].toString(),
                                  child: Text(p['nombre'].toString()),
                                ))
                            .toList(),
                        onChanged: (v) => setState(() => _ocupacion = v),
                      ),
                    const SizedBox(height: 8),
                    if (_montosOp.isNotEmpty)
                      DropdownButtonFormField<double>(
                        value: _montoOperacionMax,
                        decoration: _dec('Monto de Operación (Límite) *'),
                        items: _montosOp
                            .map((m) => DropdownMenuItem(
                                  value: double.tryParse(m['maxAmount'].toString()) ?? 5000.0,
                                  child: Text(m['descripcion'].toString()),
                                ))
                            .toList(),
                        onChanged: (v) => setState(() => _montoOperacionMax = v),
                      ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _empresaController,
                      maxLength: 100,
                      decoration: _dec('Empresa (3–100 chars) *'),
                      validator: (v) => (v == null || v.trim().length < 3) ? 'Mínimo 3 caracteres' : null,
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _ingresoController,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      decoration: _dec('Ingreso Mensual (\$ MXN) *', hint: '15000.00'),
                      validator: (v) => Validaciones.validarMontoDecimal(v, 'Ingreso mensual'),
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _nuevoPasswordController,
                      obscureText: true,
                      maxLength: 100,
                      onChanged: (_) => setState(() {}),
                      decoration: _dec('Contraseña Fuerte (12–100 chars) *', icon: Icons.lock_outline),
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _confirmPasswordController,
                      obscureText: true,
                      maxLength: 100,
                      onChanged: (_) => setState(() {}),
                      decoration: _dec('Confirmar Contraseña *', icon: Icons.lock_outline),
                      validator: (v) => v != _nuevoPasswordController.text ? 'Las contraseñas no coinciden' : null,
                    ),
                    const SizedBox(height: 8),
                    // Checklist en vivo
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Wrap(
                        spacing: 10,
                        runSpacing: 4,
                        children: [
                          _checkPill(pwdCheck['longitud']!, '12-100 chars'),
                          _checkPill(pwdCheck['mayuscula']!, '1 Mayúscula'),
                          _checkPill(pwdCheck['minuscula']!, '1 Minúscula'),
                          _checkPill(pwdCheck['numero']!, '1 Número'),
                          _checkPill(pwdCheck['especial']!, '1 Especial'),
                          _checkPill(
                            _confirmPasswordController.text.isNotEmpty &&
                                _confirmPasswordController.text == _nuevoPasswordController.text,
                            'Coincide',
                          ),
                        ],
                      ),
                    ),
                  ],

                  const SizedBox(height: 20),

                  ElevatedButton(
                    onPressed: _loading ? null : _submit,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF0369A1),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 15),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    ),
                    child: _loading
                        ? const SizedBox(
                            width: 22,
                            height: 22,
                            child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.5),
                          )
                        : Text(
                            _pasoOtp
                                ? 'Verificar OTP'
                                : _isLogin
                                    ? 'Iniciar Sesión'
                                    : 'Registrar y Crear Cuenta',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                          ),
                  ),

                  const SizedBox(height: 12),

                  if (!_pasoOtp)
                    TextButton(
                      onPressed: () {
                        setState(() {
                          _isLogin = !_isLogin;
                          _errorMessage = null;
                        });
                        if (!_isLogin) _cargarCatalogos();
                      },
                      child: Text(
                        _isLogin ? '¿No tienes cuenta? Regístrate aquí' : '¿Ya tienes cuenta? Inicia sesión aquí',
                        style: const TextStyle(color: Color(0xFF0284C7), fontWeight: FontWeight.bold, fontSize: 13),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _checkPill(bool ok, String label) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(
          ok ? Icons.check_circle_rounded : Icons.radio_button_unchecked_rounded,
          size: 14,
          color: ok ? const Color(0xFF059669) : const Color(0xFF94A3B8),
        ),
        const SizedBox(width: 4),
        Text(
          label,
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w600,
            color: ok ? const Color(0xFF065F46) : const Color(0xFF94A3B8),
          ),
        ),
      ],
    );
  }
}
