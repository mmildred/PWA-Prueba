class TransaccionModel {
  final String folio;
  final String? idempotencyKey;
  final String numeroCuenta;
  final int? clienteId;
  final String? idServicio;
  final String? idProducto;
  final String? nombreProducto;
  final double monto;
  final String referencia;
  final String estatus;
  final double? saldoAnterior;
  final double? saldoPosterior;
  final String? folioProveedor;
  final String? autorizacionProveedor;
  final String? mensaje;
  final String? motivoFalla;
  final String? fechaHora;

  TransaccionModel({
    required this.folio,
    this.idempotencyKey,
    required this.numeroCuenta,
    this.clienteId,
    this.idServicio,
    this.idProducto,
    this.nombreProducto,
    required this.monto,
    required this.referencia,
    required this.estatus,
    this.saldoAnterior,
    this.saldoPosterior,
    this.folioProveedor,
    this.autorizacionProveedor,
    this.mensaje,
    this.motivoFalla,
    this.fechaHora,
  });

  factory TransaccionModel.fromJson(Map<String, dynamic> json) {
    return TransaccionModel(
      folio: json['folio']?.toString() ?? '',
      idempotencyKey: json['idempotencyKey']?.toString(),
      numeroCuenta: json['numeroCuenta']?.toString() ?? '',
      clienteId: json['clienteId'] is int ? json['clienteId'] : (json['clienteId'] != null ? int.tryParse(json['clienteId'].toString()) : null),
      idServicio: json['idServicio']?.toString(),
      idProducto: json['idProducto']?.toString(),
      nombreProducto: json['nombreProducto']?.toString() ?? 'Pago de Servicio',
      monto: json['monto'] != null ? double.tryParse(json['monto'].toString()) ?? 0.0 : 0.0,
      referencia: json['referencia']?.toString() ?? '',
      estatus: json['estatus']?.toString() ?? 'COMPLETADA',
      saldoAnterior: json['saldoAnterior'] != null ? double.tryParse(json['saldoAnterior'].toString()) : null,
      saldoPosterior: json['saldoPosterior'] != null ? double.tryParse(json['saldoPosterior'].toString()) : null,
      folioProveedor: json['folioProveedor']?.toString(),
      autorizacionProveedor: json['autorizacionProveedor']?.toString(),
      mensaje: json['mensaje']?.toString(),
      motivoFalla: json['motivoFalla']?.toString(),
      fechaHora: json['fechaHora']?.toString(),
    );
  }
}
