class UsuarioModel {
  final int? clienteId;
  final String nombre;
  final String? apellidoPaterno;
  final String? apellidoMaterno;
  final String? nombreCompleto;
  final String correoElectronico;
  final String? telefonoMovil;
  final String? curp;
  final String? rfc;
  final int? cuentaId;
  final String? numeroCuenta;
  final double saldo;
  final String? estatusCuenta;
  final String? token;

  UsuarioModel({
    this.clienteId,
    required this.nombre,
    this.apellidoPaterno,
    this.apellidoMaterno,
    this.nombreCompleto,
    required this.correoElectronico,
    this.telefonoMovil,
    this.curp,
    this.rfc,
    this.cuentaId,
    this.numeroCuenta,
    required this.saldo,
    this.estatusCuenta,
    this.token,
  });

  factory UsuarioModel.fromJson(Map<String, dynamic> json) {
    return UsuarioModel(
      clienteId: json['clienteId'] is int ? json['clienteId'] : (json['clienteId'] != null ? int.tryParse(json['clienteId'].toString()) : null),
      nombre: json['nombre']?.toString() ?? 'Usuario',
      apellidoPaterno: json['apellidoPaterno']?.toString(),
      apellidoMaterno: json['apellidoMaterno']?.toString(),
      nombreCompleto: json['nombreCompleto']?.toString() ?? json['nombre']?.toString() ?? 'Usuario',
      correoElectronico: json['correoElectronico']?.toString() ?? '',
      telefonoMovil: json['telefonoMovil']?.toString(),
      curp: json['curp']?.toString(),
      rfc: json['rfc']?.toString(),
      cuentaId: json['cuentaId'] is int ? json['cuentaId'] : (json['cuentaId'] != null ? int.tryParse(json['cuentaId'].toString()) : null),
      numeroCuenta: json['numeroCuenta']?.toString() ?? 'CTA-0000000000',
      saldo: (json['saldo'] != null) ? double.tryParse(json['saldo'].toString()) ?? 0.0 : 0.0,
      estatusCuenta: json['estatusCuenta']?.toString() ?? 'ACTIVA',
      token: json['token']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'clienteId': clienteId,
      'nombre': nombre,
      'apellidoPaterno': apellidoPaterno,
      'apellidoMaterno': apellidoMaterno,
      'nombreCompleto': nombreCompleto,
      'correoElectronico': correoElectronico,
      'telefonoMovil': telefonoMovil,
      'curp': curp,
      'rfc': rfc,
      'cuentaId': cuentaId,
      'numeroCuenta': numeroCuenta,
      'saldo': saldo,
      'estatusCuenta': estatusCuenta,
      'token': token,
    };
  }
}
