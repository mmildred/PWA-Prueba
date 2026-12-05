import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/usuario_model.dart';
import '../models/producto_model.dart';
import '../models/referencia_model.dart';
import '../models/transaccion_model.dart';

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  ApiService._internal();

  static const Duration _timeout = Duration(seconds: 75);

  // URL fija de producción en Render (sin configuración manual de IP)
  final String baseUrl = const String.fromEnvironment(
    'API_URL',
    defaultValue: 'https://pwa-prueba-m67y.onrender.com',
  );

  UsuarioModel? currentUser;
  String? _authToken;
  String? _refreshToken;
  int _tokenExpMs = 0;
  Future<bool>? _refreshInFlight; // Single-flight refresh ante 401

  String? get authToken => _authToken ?? currentUser?.token;
  int get tokenExpMs => _tokenExpMs;

  Map<String, String> _headers([Map<String, String>? extra]) {
    final headers = <String, String>{'Content-Type': 'application/json'};
    if (authToken != null && authToken!.isNotEmpty) {
      headers['Authorization'] = 'Bearer $authToken';
    }
    if (extra != null) headers.addAll(extra);
    return headers;
  }

  void _guardarTokens(UsuarioModel user) {
    currentUser = user;
    if (user.token != null && user.token!.isNotEmpty) {
      _authToken = user.token;
      _tokenExpMs = DateTime.now().millisecondsSinceEpoch + (user.expiresIn * 1000);
    }
    if (user.refreshToken != null && user.refreshToken!.isNotEmpty) {
      _refreshToken = user.refreshToken;
    }
  }

  dynamic _decodeBody(http.Response response) {
    final text = utf8.decode(response.bodyBytes);
    if (text.trim().isEmpty) return <String, dynamic>{};
    try {
      return jsonDecode(text);
    } catch (_) {
      throw Exception(
        response.statusCode >= 500
            ? 'El servidor se está iniciando. Intenta nuevamente en unos segundos.'
            : 'Respuesta inesperada del servidor (${response.statusCode}).',
      );
    }
  }

  String _extractMessage(dynamic data, String fallback) {
    if (data is Map<String, dynamic>) {
      return (data['mensaje'] ?? data['message'] ?? data['error'] ?? fallback).toString();
    }
    return fallback;
  }

  // Single-flight refresh rotatorio ante 401
  Future<bool> refrescarSesion() async {
    if (_refreshInFlight != null) return _refreshInFlight!;
    if (_refreshToken == null || _refreshToken!.isEmpty) return false;

    final completer = Completer<bool>();
    _refreshInFlight = completer.future;

    try {
      final url = Uri.parse('$baseUrl/auth/refresh');
      final response = await http
          .post(
            url,
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'refreshToken': _refreshToken}),
          )
          .timeout(_timeout);

      if (response.statusCode == 200) {
        final data = _decodeBody(response);
        _guardarTokens(UsuarioModel.fromJson(data));
        completer.complete(true);
        return true;
      }
      completer.complete(false);
      return false;
    } catch (_) {
      completer.complete(false);
      return false;
    } finally {
      _refreshInFlight = null;
    }
  }

  Future<http.Response> _requestConRefresh(Future<http.Response> Function() fn) async {
    var resp = await fn();
    if (resp.statusCode == 401 && _refreshToken != null) {
      final ok = await refrescarSesion();
      if (ok) {
        resp = await fn();
      }
    }
    return resp;
  }

  // 1. Iniciar Sesión
  Future<UsuarioModel> login(String identificador, String password) async {
    final url = Uri.parse('$baseUrl/auth/login');
    final response = await http
        .post(
          url,
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({
            'identificador': identificador.trim(),
            'password': password,
          }),
        )
        .timeout(_timeout);

    final data = _decodeBody(response);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      final user = UsuarioModel.fromJson(data);
      _guardarTokens(user);
      return user;
    } else {
      throw Exception(_extractMessage(data, 'Error al iniciar sesión'));
    }
  }

  // 2. Registro de Usuario
  Future<UsuarioModel> registro(Map<String, dynamic> datos) async {
    final url = Uri.parse('$baseUrl/auth/registro');
    final response = await http
        .post(
          url,
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode(datos),
        )
        .timeout(_timeout);

    final data = _decodeBody(response);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      final user = UsuarioModel.fromJson(data);
      _guardarTokens(user);
      return user;
    } else {
      throw Exception(_extractMessage(data, 'Error en el registro'));
    }
  }

  // OTP 2FA / Verificación
  Future<Map<String, dynamic>> enviarOtp(String correo, {String proposito = 'LOGIN_2FA'}) async {
    final url = Uri.parse('$baseUrl/auth/otp/enviar');
    final response = await http
        .post(
          url,
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({'correo': correo.trim(), 'proposito': proposito}),
        )
        .timeout(_timeout);

    final data = _decodeBody(response);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      return Map<String, dynamic>.from(data);
    }
    throw Exception(_extractMessage(data, 'Error al enviar código OTP'));
  }

  Future<void> verificarOtp(String correo, String codigo, {String proposito = 'LOGIN_2FA'}) async {
    final url = Uri.parse('$baseUrl/auth/otp/verificar');
    final response = await http
        .post(
          url,
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({'correo': correo.trim(), 'codigo': codigo.trim(), 'proposito': proposito}),
        )
        .timeout(_timeout);

    final data = _decodeBody(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(_extractMessage(data, 'Código OTP incorrecto'));
    }
  }

  // Catálogos de Onboarding y Perfil
  Future<List<Map<String, dynamic>>> obtenerCatalogo(String nombre) async {
    try {
      final url = Uri.parse('$baseUrl/catalogos/$nombre');
      final response = await http.get(url).timeout(_timeout);
      if (response.statusCode == 200) {
        final List<dynamic> list = _decodeBody(response);
        return list.map((e) => Map<String, dynamic>.from(e)).toList();
      }
    } catch (_) {}
    return [];
  }

  // 3. Obtener Perfil y Saldo Actualizado
  Future<UsuarioModel?> obtenerPerfil() async {
    if (authToken == null) return null;
    try {
      final response = await _requestConRefresh(
        () => http.get(Uri.parse('$baseUrl/auth/me'), headers: _headers()).timeout(_timeout),
      );
      if (response.statusCode == 200) {
        final data = _decodeBody(response);
        final user = UsuarioModel.fromJson(data);
        currentUser = user.copyWith(token: _authToken, refreshToken: _refreshToken);
        return currentUser;
      }
    } catch (_) {}
    return null;
  }

  // Editar Perfil (PATCH /auth/perfil)
  Future<UsuarioModel> actualizarPerfil(Map<String, dynamic> datos) async {
    final response = await _requestConRefresh(
      () => http
          .patch(Uri.parse('$baseUrl/auth/perfil'), headers: _headers(), body: jsonEncode(datos))
          .timeout(_timeout),
    );
    final data = _decodeBody(response);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      final user = UsuarioModel.fromJson(data);
      currentUser = user.copyWith(token: _authToken, refreshToken: _refreshToken);
      return currentUser!;
    }
    throw Exception(_extractMessage(data, 'Error al actualizar el perfil'));
  }

  void logout() {
    if (_refreshToken != null) {
      http
          .post(
            Uri.parse('$baseUrl/auth/logout'),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'refreshToken': _refreshToken}),
          )
          .catchError((_) => http.Response('', 200));
    }
    currentUser = null;
    _authToken = null;
    _refreshToken = null;
    _tokenExpMs = 0;
  }

  // 4. Catálogo de Productos
  Future<List<ProductoModel>> obtenerProductos({String search = ''}) async {
    final qs = search.isNotEmpty ? '?search=${Uri.encodeQueryComponent(search)}' : '';
    final response = await _requestConRefresh(
      () => http.get(Uri.parse('$baseUrl/productos$qs'), headers: _headers()).timeout(_timeout),
    );

    final data = _decodeBody(response);
    if (response.statusCode == 200) {
      final List<dynamic> prodsJson = data['productos'] ?? [];
      return prodsJson.map((json) => ProductoModel.fromJson(json)).toList();
    } else {
      throw Exception(_extractMessage(data, 'Error al cargar catálogo de productos'));
    }
  }

  // 5. Validar Referencia de Pago
  Future<ValidacionReferenciaModel> validarReferencia({
    required String idProducto,
    String? idServicio,
    required String referencia,
    double? monto,
  }) async {
    final body = {
      'idProducto': idProducto,
      'idServicio': idServicio,
      'referencia': referencia.trim(),
      if (monto != null) 'monto': monto,
    };

    final response = await _requestConRefresh(
      () => http
          .post(Uri.parse('$baseUrl/referencias/validar'), headers: _headers(), body: jsonEncode(body))
          .timeout(_timeout),
    );

    final data = _decodeBody(response);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      return ValidacionReferenciaModel.fromJson(data);
    } else {
      throw Exception(_extractMessage(data, 'Error al validar referencia'));
    }
  }

  // Token de confirmación fuerte (TTL 120s, un solo uso)
  Future<String> generarTokenConfirmacion() async {
    final response = await _requestConRefresh(
      () => http
          .post(Uri.parse('$baseUrl/transacciones/confirmacion-token'), headers: _headers())
          .timeout(_timeout),
    );
    final data = _decodeBody(response);
    if (response.statusCode >= 200 && response.statusCode < 300 && data['confirmationToken'] != null) {
      return data['confirmationToken'].toString();
    }
    throw Exception(_extractMessage(data, 'No se pudo generar el token de confirmación'));
  }

  // 6. Procesar Pago de Servicio con Idempotencia + X-Confirmation-Token
  Future<TransaccionModel> procesarPago({
    required String numeroCuenta,
    required int clienteId,
    required String idServicio,
    required String idProducto,
    required double monto,
    required String referencia,
    String? confirmationToken,
  }) async {
    final idempotencyKey =
        'TX-MOB-${DateTime.now().millisecondsSinceEpoch}-${(DateTime.now().microsecond % 10000)}';

    final body = {
      'numeroCuenta': numeroCuenta,
      'clienteId': clienteId,
      'idServicio': idServicio,
      'idProducto': idProducto,
      'monto': monto,
      'referencia': referencia.trim(),
      'idempotencyKey': idempotencyKey,
    };

    final response = await _requestConRefresh(
      () => http
          .post(
            Uri.parse('$baseUrl/transacciones/pagar'),
            headers: _headers(
              confirmationToken != null ? {'X-Confirmation-Token': confirmationToken} : null,
            ),
            body: jsonEncode(body),
          )
          .timeout(_timeout),
    );

    final data = _decodeBody(response);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      final tx = TransaccionModel.fromJson(data);
      if (tx.saldoPosterior != null && currentUser != null) {
        currentUser = currentUser!.copyWith(saldo: tx.saldoPosterior!);
      }
      return tx;
    } else {
      throw Exception(_extractMessage(data, 'Error al procesar el pago'));
    }
  }

  // 7. Historial de Pagos con filtros de fecha opcionales (AAAA-MM-DD)
  Future<List<TransaccionModel>> obtenerHistorial(int clienteId, {String? desde, String? hasta}) async {
    final params = <String, String>{};
    if (desde != null && desde.isNotEmpty) params['desde'] = desde;
    if (hasta != null && hasta.isNotEmpty) params['hasta'] = hasta;
    final uri = Uri.parse('$baseUrl/transacciones/cliente/$clienteId')
        .replace(queryParameters: params.isEmpty ? null : params);

    final response = await _requestConRefresh(
      () => http.get(uri, headers: _headers()).timeout(_timeout),
    );

    final data = _decodeBody(response);
    if (response.statusCode == 200) {
      final List<dynamic> listJson = data is List ? data : [];
      return listJson.map((json) => TransaccionModel.fromJson(json)).toList();
    } else {
      throw Exception(_extractMessage(data, 'Error al obtener historial'));
    }
  }

  // Consultar detalle / actualizar estado de transacción por folio
  Future<TransaccionModel> obtenerTransaccion(String folio) async {
    final response = await _requestConRefresh(
      () => http.get(Uri.parse('$baseUrl/transacciones/$folio'), headers: _headers()).timeout(_timeout),
    );
    final data = _decodeBody(response);
    if (response.statusCode == 200) {
      return TransaccionModel.fromJson(data);
    }
    throw Exception(_extractMessage(data, 'Transacción no encontrada'));
  }
}
