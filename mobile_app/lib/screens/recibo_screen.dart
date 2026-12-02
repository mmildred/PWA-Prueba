import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../models/transaccion_model.dart';
import '../models/producto_model.dart';
import '../utils/recibo_downloader.dart';

class ReciboScreen extends StatelessWidget {
  final TransaccionModel transaccion;
  final ProductoModel producto;

  const ReciboScreen({
    Key? key,
    required this.transaccion,
    required this.producto,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final esExito = transaccion.estatus == 'COMPLETADA';
    final esPendiente = transaccion.estatus == 'PENDIENTE_CONCILIACION';

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: const Text('Comprobante de Operación', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        automaticallyImplyLeading: false,
        backgroundColor: Colors.white,
        elevation: 0,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Icono de estado
              Container(
                width: 72,
                height: 72,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: esExito
                      ? const Color(0xFFDCFCE7)
                      : esPendiente
                          ? const Color(0xFFFEF3C7)
                          : const Color(0xFFFEE2E2),
                ),
                child: Icon(
                  esExito
                      ? Icons.check_circle_rounded
                      : esPendiente
                          ? Icons.access_time_filled_rounded
                          : Icons.cancel_rounded,
                  color: esExito
                      ? const Color(0xFF16A34A)
                      : esPendiente
                          ? const Color(0xFFD97706)
                          : const Color(0xFFDC2626),
                  size: 44,
                ),
              ),

              const SizedBox(height: 16),

              Text(
                esExito
                    ? '¡Pago Aplicado con Éxito!'
                    : esPendiente
                        ? 'Transacción en Conciliación'
                        : 'Pago Rechazado por Proveedor',
                style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
                textAlign: TextAlign.center,
              ),

              const SizedBox(height: 6),

              Text(
                esExito
                    ? 'El proveedor ha confirmado la transacción satisfactoriamente.'
                    : esPendiente
                        ? 'La pasarela no respondió de inmediato. Tu saldo está retenido de forma segura.'
                        : (transaccion.motivoFalla ?? 'El proveedor no autorizó la operación. Tu saldo fue restaurado.'),
                style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                textAlign: TextAlign.center,
              ),

              const SizedBox(height: 24),

              // Tarjeta de Comprobante
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.03),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    const Text('IMPORTE PAGADO', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF94A3B8))),
                    const SizedBox(height: 4),
                    Text(
                      '\$${transaccion.monto.toStringAsFixed(2)} MXN',
                      style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
                    ),
                    const Divider(height: 26),

                    // Folio con botón de copiar
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Folio Sistema:', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                        Row(
                          children: [
                            Text(
                              '${transaccion.folio.substring(0, 13)}...',
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, fontFamily: 'monospace'),
                            ),
                            IconButton(
                              icon: const Icon(Icons.copy_rounded, size: 14, color: Color(0xFF0284C7)),
                              onPressed: () {
                                Clipboard.setData(ClipboardData(text: transaccion.folio));
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Folio copiado al portapapeles')),
                                );
                              },
                              constraints: const BoxConstraints(),
                              padding: const EdgeInsets.only(left: 4),
                            ),
                          ],
                        ),
                      ],
                    ),

                    if (transaccion.folioProveedor != null) ...[
                      const SizedBox(height: 8),
                      _buildDetailRow('Folio Proveedor:', transaccion.folioProveedor!),
                    ],

                    if (transaccion.autorizacionProveedor != null) ...[
                      const SizedBox(height: 8),
                      _buildDetailRow('Autorización:', transaccion.autorizacionProveedor!, isHighlight: true),
                    ],

                    const SizedBox(height: 8),
                    _buildDetailRow('Servicio:', transaccion.nombreProducto ?? producto.nombre),
                    const SizedBox(height: 8),
                    _buildDetailRow('Referencia:', transaccion.referencia),
                    const SizedBox(height: 8),
                    _buildDetailRow('Cuenta Débito:', transaccion.numeroCuenta),

                    if (transaccion.saldoPosterior != null) ...[
                      const Divider(height: 20),
                      _buildDetailRow('Nuevo Saldo:', '\$${transaccion.saldoPosterior!.toStringAsFixed(2)} MXN', isBold: true),
                    ],
                  ],
                ),
              ),

              const SizedBox(height: 24),

              OutlinedButton.icon(
                onPressed: () {
                  ReciboDownloader.descargar(
                    context,
                    transaccion,
                    nombreProducto: transaccion.nombreProducto ?? producto.nombre,
                  );
                },
                icon: const Icon(Icons.download_rounded, size: 18),
                label: const Text('Descargar Recibo', style: TextStyle(fontWeight: FontWeight.bold)),
                style: OutlinedButton.styleFrom(
                  foregroundColor: const Color(0xFF0F172A),
                  side: const BorderSide(color: Color(0xFFCBD5E1)),
                  padding: const EdgeInsets.symmetric(vertical: 15),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                ),
              ),

              const SizedBox(height: 12),

              ElevatedButton(
                onPressed: () {
                  Navigator.of(context).pop(true);
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF0F172A),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                ),
                child: const Text('Volver al Inicio', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildDetailRow(String label, String value, {bool isBold = false, bool isHighlight = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
        Text(
          value,
          style: TextStyle(
            fontSize: 11,
            fontWeight: isBold ? FontWeight.w900 : FontWeight.bold,
            color: isHighlight ? const Color(0xFF059669) : const Color(0xFF1E293B),
            fontFamily: label.contains('Folio') || label.contains('Referencia') || label.contains('Cuenta') ? 'monospace' : null,
          ),
        ),
      ],
    );
  }
}
