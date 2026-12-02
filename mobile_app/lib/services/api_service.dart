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

  String? get authToken => _authToken ?? currentUser?.token;

  Map<String, String> _headers() {
    final headers = {'Content-Type': 'application/json'};
    if (authToken != null && authToken!.isNotEmpty) {
      headers['Authorization'] = 'Bearer $authToken';
    }
    return headers;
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
      currentUser = user;
      _authToken = user.token;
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
      currentUser = user;
      _authToken = user.token;
      return user;
    } else {
      throw Exception(_extractMessage(data, 'Error en el registro'));
    }
  }

  // 3. Obtener Perfil y Saldo Actualizado
  Future<UsuarioModel?> obtenerPerfil() async {
    if (authToken == null) return null;
    final url = Uri.parse('$baseUrl/auth/me');
    try {
      final response = await http.get(url, headers: _headers()).timeout(_timeout);
      if (response.statusCode == 200) {
        final data = _decodeBody(response);
        final user = UsuarioModel.fromJson(data);
        currentUser = user;
        return user;
      }
    } catch (_) {}
    return null;
  }

  void logout() {
    currentUser = null;
    _authToken = null;
  }

  // 4. Catálogo de Productos
  Future<List<ProductoModel>> obtenerProductos() async {
    final url = Uri.parse('$baseUrl/productos');
    final response = await http.get(url, headers: _headers()).timeout(_timeout);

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
    final url = Uri.parse('$baseUrl/referencias/validar');
    final body = {
      'idProducto': idProducto,
      'idServicio': idServicio,
      'referencia': referencia.trim(),
      if (monto != null) 'monto': monto,
    };

    final response = await http
        .post(
          url,
          headers: _headers(),
          body: jsonEncode(body),
        )
        .timeout(_timeout);

    final data = _decodeBody(response);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      return ValidacionReferenciaModel.fromJson(data);
    } else {
      throw Exception(_extractMessage(data, 'Error al validar referencia'));
    }
  }

  // 6. Procesar Pago de Servicio con Idempotencia
  Future<TransaccionModel> procesarPago({
    required String numeroCuenta,
    required int clienteId,
    required String idServicio,
    required String idProducto,
    required double monto,
    required String referencia,
  }) async {
    final url = Uri.parse('$baseUrl/transacciones/pagar');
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

    final response = await http
        .post(
          url,
          headers: _headers(),
          body: jsonEncode(body),
        )
        .timeout(_timeout);

    final data = _decodeBody(response);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      final tx = TransaccionModel.fromJson(data);
      if (tx.saldoPosterior != null && currentUser != null) {
        currentUser = UsuarioModel(
          clienteId: currentUser!.clienteId,
          nombre: currentUser!.nombre,
          apellidoPaterno: currentUser!.apellidoPaterno,
          apellidoMaterno: currentUser!.apellidoMaterno,
          nombreCompleto: currentUser!.nombreCompleto,
          correoElectronico: currentUser!.correoElectronico,
          telefonoMovil: currentUser!.telefonoMovil,
          curp: currentUser!.curp,
          rfc: currentUser!.rfc,
          cuentaId: currentUser!.cuentaId,
          numeroCuenta: currentUser!.numeroCuenta,
          saldo: tx.saldoPosterior!,
          estatusCuenta: currentUser!.estatusCuenta,
          token: currentUser!.token,
        );
      }
      return tx;
    } else {
      throw Exception(_extractMessage(data, 'Error al procesar el pago'));
    }
  }

  // 7. Historial de Pagos
  Future<List<TransaccionModel>> obtenerHistorial(int clienteId) async {
    final url = Uri.parse('$baseUrl/transacciones/cliente/$clienteId');
    final response = await http.get(url, headers: _headers()).timeout(_timeout);

    final data = _decodeBody(response);
    if (response.statusCode == 200) {
      final List<dynamic> listJson = data is List ? data : [];
      return listJson.map((json) => TransaccionModel.fromJson(json)).toList();
    } else {
      throw Exception(_extractMessage(data, 'Error al obtener historial'));
    }
  }
}
