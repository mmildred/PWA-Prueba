import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../models/transaccion_model.dart';
import '../models/producto_model.dart';
import '../services/api_service.dart';
import '../utils/recibo_downloader.dart';

class ReciboScreen extends StatefulWidget {
  final TransaccionModel transaccion;
  final ProductoModel producto;

  const ReciboScreen({
    Key? key,
    required this.transaccion,
    required this.producto,
  }) : super(key: key);

  @override
  State<ReciboScreen> createState() => _ReciboScreenState();
}

class _ReciboScreenState extends State<ReciboScreen> {
  late TransaccionModel _tx;
  bool _actualizando = false;

  @override
  void initState() {
    super.initState();
    _tx = widget.transaccion;
  }

  Future<void> _actualizarEstado() async {
    setState(() => _actualizando = true);
    try {
      final actualizada = await ApiService().obtenerTransaccion(_tx.folio);
      if (mounted) setState(() => _tx = actualizada);
    } catch (_) {}
    if (mounted) setState(() => _actualizando = false);
  }

  @override
  Widget build(BuildContext context) {
    final esExito = _tx.estatus == 'COMPLETADA';
    final esPendiente = _tx.estatus == 'PENDIENTE_CONCILIACION';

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
                    ? 'APLICADO — ¡Pago Exitoso!'
                    : esPendiente
                        ? 'POR CONFIRMAR / PENDIENTE'
                        : 'RECHAZADO — Saldo Reintegrado',
                style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 6),
              Text(
                esExito
                    ? 'Conserva este comprobante oficial. Para aclaraciones presenta tu folio de operación en soporte.'
                    : esPendiente
                        ? 'La pasarela no confirmó de inmediato. Tu saldo está retenido de forma segura.'
                        : (_tx.motivoFalla ?? 'El proveedor rechazó la operación. Tu saldo fue reintegrado íntegramente.'),
                style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                textAlign: TextAlign.center,
              ),
              if (esPendiente) ...[
                const SizedBox(height: 12),
                Center(
                  child: OutlinedButton.icon(
                    onPressed: _actualizando ? null : _actualizarEstado,
                    icon: const Icon(Icons.refresh_rounded, size: 16),
                    label: Text(_actualizando ? 'Consultando...' : 'Actualizar estado'),
                  ),
                ),
              ],
              const SizedBox(height: 20),
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    const Text('IMPORTE PAGADO', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF94A3B8))),
                    const SizedBox(height: 4),
                    Text(
                      '\$${_tx.monto.toStringAsFixed(2)} MXN',
                      style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
                    ),
                    const Divider(height: 26),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Folio Sistema:', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                        Row(
                          children: [
                            Text(
                              _tx.folio.length > 13 ? '${_tx.folio.substring(0, 13)}...' : _tx.folio,
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, fontFamily: 'monospace'),
                            ),
                            IconButton(
                              icon: const Icon(Icons.copy_rounded, size: 14, color: Color(0xFF0284C7)),
                              onPressed: () {
                                Clipboard.setData(ClipboardData(text: _tx.folio));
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
                    if (_tx.folioProveedor != null) ...[
                      const SizedBox(height: 8),
                      _buildDetailRow('Folio Proveedor:', _tx.folioProveedor!),
                    ],
                    if (_tx.autorizacionProveedor != null) ...[
                      const SizedBox(height: 8),
                      _buildDetailRow('Autorización:', _tx.autorizacionProveedor!, isHighlight: true),
                    ],
                    const SizedBox(height: 8),
                    _buildDetailRow('Servicio:', _tx.nombreProducto ?? widget.producto.nombre),
                    const SizedBox(height: 8),
                    _buildDetailRow('Referencia:', _tx.referencia),
                    const SizedBox(height: 8),
                    _buildDetailRow('Cuenta Débito:', _tx.numeroCuenta),
                    if (_tx.saldoPosterior != null) ...[
                      const Divider(height: 20),
                      _buildDetailRow('Nuevo Saldo:', '\$${_tx.saldoPosterior!.toStringAsFixed(2)} MXN', isBold: true),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 22),
              OutlinedButton.icon(
                onPressed: () {
                  ReciboDownloader.descargar(
                    context,
                    _tx,
                    nombreProducto: _tx.nombreProducto ?? widget.producto.nombre,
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
                onPressed: () => Navigator.of(context).pop(true),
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
