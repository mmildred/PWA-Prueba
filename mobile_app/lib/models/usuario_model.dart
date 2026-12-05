class UsuarioModel {
  final int? clienteId;
  final String nombre;
  final String? segundoNombre;
  final String? apellidoPaterno;
  final String? apellidoMaterno;
  final String? nombreCompleto;
  final String? fechaNacimiento;
  final String? sexo;
  final String? nacionalidad;
  final String? estadoCivil;
  final String? entidadNacimiento;
  final String correoElectronico;
  final String? telefonoMovil;
  final String? telefonoAlternativo;
  final String? curp;
  final String? rfc;
  final String? ocupacion;
  final String? empresa;
  final double? ingresoMensual;
  final double? montoOperacionMax;
  final String? calle;
  final String? numeroExterior;
  final String? numeroInterior;
  final String? colonia;
  final String? municipio;
  final String? estado;
  final String? claveEntidad;
  final String? codigoPostal;
  final int? cuentaId;
  final String? numeroCuenta;
  final double saldo;
  final String? estatusCuenta;
  final String? token;
  final String? refreshToken;
  final int expiresIn;

  UsuarioModel({
    this.clienteId,
    required this.nombre,
    this.segundoNombre,
    this.apellidoPaterno,
    this.apellidoMaterno,
    this.nombreCompleto,
    this.fechaNacimiento,
    this.sexo,
    this.nacionalidad,
    this.estadoCivil,
    this.entidadNacimiento,
    required this.correoElectronico,
    this.telefonoMovil,
    this.telefonoAlternativo,
    this.curp,
    this.rfc,
    this.ocupacion,
    this.empresa,
    this.ingresoMensual,
    this.montoOperacionMax,
    this.calle,
    this.numeroExterior,
    this.numeroInterior,
    this.colonia,
    this.municipio,
    this.estado,
    this.claveEntidad,
    this.codigoPostal,
    this.cuentaId,
    this.numeroCuenta,
    required this.saldo,
    this.estatusCuenta,
    this.token,
    this.refreshToken,
    this.expiresIn = 300,
  });

  factory UsuarioModel.fromJson(Map<String, dynamic> json) {
    return UsuarioModel(
      clienteId: json['clienteId'] is int
          ? json['clienteId']
          : (json['clienteId'] != null ? int.tryParse(json['clienteId'].toString()) : null),
      nombre: json['nombre']?.toString() ?? 'Usuario',
      segundoNombre: json['segundoNombre']?.toString(),
      apellidoPaterno: json['apellidoPaterno']?.toString(),
      apellidoMaterno: json['apellidoMaterno']?.toString(),
      nombreCompleto: json['nombreCompleto']?.toString() ?? json['nombre']?.toString() ?? 'Usuario',
      fechaNacimiento: json['fechaNacimiento']?.toString(),
      sexo: json['sexo']?.toString(),
      nacionalidad: json['nacionalidad']?.toString(),
      estadoCivil: json['estadoCivil']?.toString(),
      entidadNacimiento: json['entidadNacimiento']?.toString(),
      correoElectronico: json['correoElectronico']?.toString() ?? '',
      telefonoMovil: json['telefonoMovil']?.toString(),
      telefonoAlternativo: json['telefonoAlternativo']?.toString(),
      curp: json['curp']?.toString(),
      rfc: json['rfc']?.toString(),
      ocupacion: json['ocupacion']?.toString(),
      empresa: json['empresa']?.toString(),
      ingresoMensual: json['ingresoMensual'] != null ? double.tryParse(json['ingresoMensual'].toString()) : null,
      montoOperacionMax: json['montoOperacionMax'] != null ? double.tryParse(json['montoOperacionMax'].toString()) : null,
      calle: json['calle']?.toString(),
      numeroExterior: json['numeroExterior']?.toString(),
      numeroInterior: json['numeroInterior']?.toString(),
      colonia: json['colonia']?.toString(),
      municipio: json['municipio']?.toString(),
      estado: json['estado']?.toString(),
      claveEntidad: json['claveEntidad']?.toString(),
      codigoPostal: json['codigoPostal']?.toString(),
      cuentaId: json['cuentaId'] is int
          ? json['cuentaId']
          : (json['cuentaId'] != null ? int.tryParse(json['cuentaId'].toString()) : null),
      numeroCuenta: json['numeroCuenta']?.toString() ?? 'CTA-0000000000',
      saldo: (json['saldo'] != null) ? double.tryParse(json['saldo'].toString()) ?? 0.0 : 0.0,
      estatusCuenta: json['estatusCuenta']?.toString() ?? 'ACTIVA',
      token: json['token']?.toString(),
      refreshToken: json['refreshToken']?.toString(),
      expiresIn: json['expiresIn'] is int
          ? json['expiresIn']
          : (json['expiresIn'] != null ? int.tryParse(json['expiresIn'].toString()) ?? 300 : 300),
    );
  }

  UsuarioModel copyWith({double? saldo, String? token, String? refreshToken}) {
    return UsuarioModel(
      clienteId: clienteId,
      nombre: nombre,
      segundoNombre: segundoNombre,
      apellidoPaterno: apellidoPaterno,
      apellidoMaterno: apellidoMaterno,
      nombreCompleto: nombreCompleto,
      fechaNacimiento: fechaNacimiento,
      sexo: sexo,
      nacionalidad: nacionalidad,
      estadoCivil: estadoCivil,
      entidadNacimiento: entidadNacimiento,
      correoElectronico: correoElectronico,
      telefonoMovil: telefonoMovil,
      telefonoAlternativo: telefonoAlternativo,
      curp: curp,
      rfc: rfc,
      ocupacion: ocupacion,
      empresa: empresa,
      ingresoMensual: ingresoMensual,
      montoOperacionMax: montoOperacionMax,
      calle: calle,
      numeroExterior: numeroExterior,
      numeroInterior: numeroInterior,
      colonia: colonia,
      municipio: municipio,
      estado: estado,
      claveEntidad: claveEntidad,
      codigoPostal: codigoPostal,
      cuentaId: cuentaId,
      numeroCuenta: numeroCuenta,
      saldo: saldo ?? this.saldo,
      estatusCuenta: estatusCuenta,
      token: token ?? this.token,
      refreshToken: refreshToken ?? this.refreshToken,
      expiresIn: expiresIn,
    );
  }
}
