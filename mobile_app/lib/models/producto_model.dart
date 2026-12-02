class ProductoModel {
  final String id;
  final String sku;
  final String nombre;
  final String? descripcion;
  final double? precio;
  final String categoria;
  final bool activo;
  final String logo;
  final String? regexReferencia;
  final String? ayudaReferencia;
  final int? longitudReferencia;
  final String tipoPago;

  ProductoModel({
    required this.id,
    required this.sku,
    required this.nombre,
    this.descripcion,
    this.precio,
    required this.categoria,
    required this.activo,
    required this.logo,
    this.regexReferencia,
    this.ayudaReferencia,
    this.longitudReferencia,
    required this.tipoPago,
  });

  factory ProductoModel.fromJson(Map<String, dynamic> json) {
    return ProductoModel(
      id: json['id']?.toString() ?? '',
      sku: json['sku']?.toString() ?? json['id']?.toString() ?? '',
      nombre: json['nombre']?.toString() ?? 'Servicio',
      descripcion: json['descripcion']?.toString(),
      precio: json['precio'] != null ? double.tryParse(json['precio'].toString()) : null,
      categoria: json['categoria']?.toString() ?? 'Servicios Generales',
      activo: json['activo'] == true || json['activo'] == null,
      logo: json['logo']?.toString() ?? 'servicio',
      regexReferencia: json['regexReferencia']?.toString(),
      ayudaReferencia: json['ayudaReferencia']?.toString(),
      longitudReferencia: json['longitudReferencia'] != null ? int.tryParse(json['longitudReferencia'].toString()) : null,
      tipoPago: json['tipoPago']?.toString() ?? (json['precio'] != null ? 'FIJO' : 'VARIABLE'),
    );
  }
}
