class ValidacionReferenciaModel {
  final bool valida;
  final String? idProducto;
  final String? idServicio;
  final String? nombreProducto;
  final String? categoria;
  final String? logo;
  final String? referencia;
  final String? titular;
  final String? concepto;
  final double? montoSugerido;
  final String? tipoPago;
  final String? fechaVencimiento;
  final String? mensaje;
  final String? motivoRechazo;

  ValidacionReferenciaModel({
    required this.valida,
    this.idProducto,
    this.idServicio,
    this.nombreProducto,
    this.categoria,
    this.logo,
    this.referencia,
    this.titular,
    this.concepto,
    this.montoSugerido,
    this.tipoPago,
    this.fechaVencimiento,
    this.mensaje,
    this.motivoRechazo,
  });

  factory ValidacionReferenciaModel.fromJson(Map<String, dynamic> json) {
    return ValidacionReferenciaModel(
      valida: json['valida'] == true,
      idProducto: json['idProducto']?.toString(),
      idServicio: json['idServicio']?.toString(),
      nombreProducto: json['nombreProducto']?.toString(),
      categoria: json['categoria']?.toString(),
      logo: json['logo']?.toString(),
      referencia: json['referencia']?.toString(),
      titular: json['titular']?.toString(),
      concepto: json['concepto']?.toString(),
      montoSugerido: json['montoSugerido'] != null ? double.tryParse(json['montoSugerido'].toString()) : null,
      tipoPago: json['tipoPago']?.toString(),
      fechaVencimiento: json['fechaVencimiento']?.toString(),
      mensaje: json['mensaje']?.toString(),
      motivoRechazo: json['motivoRechazo']?.toString(),
    );
  }
}
