import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../services/api_service.dart';
import '../models/transaccion_model.dart';
import '../widgets/provider_logo.dart';
import '../utils/recibo_downloader.dart';
import '../utils/validaciones.dart';

class HistorialScreen extends StatefulWidget {
  final VoidCallback onPagarPressed;

  const HistorialScreen({Key? key, required this.onPagarPressed}) : super(key: key);

  @override
  State<HistorialScreen> createState() => _HistorialScreenState();
}

class _HistorialScreenState extends State<HistorialScreen> {
  List<TransaccionModel> _transacciones = [];
  bool _loading = true;
  String? _error;
  String _busqueda = '';
  String? _errorBusqueda;
  String _filtroEstatus = 'TODOS';
  String? _desde;
  String? _hasta;

  @override
  void initState() {
    super.initState();
    _cargarHistorial();
  }

  Future<void> _cargarHistorial() async {
    final user = ApiService().currentUser;
    if (user?.clienteId == null) return;

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final lista = await ApiService().obtenerHistorial(
        user!.clienteId!,
        desde: _desde,
        hasta: _hasta,
      );
      setState(() {
        _transacciones = lista;
      });
    } catch (e) {
      setState(() {
        _error = e.toString().replaceAll('Exception:', '').trim();
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _seleccionarFecha(bool esDesde) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime.now(),
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 1)),
    );
    if (picked == null) return;
    final iso =
        '${picked.year.toString().padLeft(4, '0')}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}';

    final nuevoDesde = esDesde ? iso : _desde;
    final nuevoHasta = esDesde ? _hasta : iso;
    if (nuevoDesde != null && nuevoHasta != null && nuevoHasta.compareTo(nuevoDesde) < 0) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: Colors.red,
            content: Text('La fecha "Hasta" debe ser mayor o igual a "Desde".'),
          ),
        );
      }
      return;
    }

    setState(() {
      _desde = nuevoDesde;
      _hasta = nuevoHasta;
    });
    _cargarHistorial();
  }

  void _verDetalle(TransaccionModel tx) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: const EdgeInsets.all(24),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey.shade300,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                ProviderLogoWidget(logo: tx.idProducto ?? tx.nombreProducto ?? '', size: 44),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        tx.nombreProducto ?? 'Pago de Servicio',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                      ),
                      Text(
                        'Ref: ${tx.referencia}',
                        style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: tx.estatus == 'COMPLETADA'
                        ? const Color(0xFFDCFCE7)
                        : tx.estatus == 'PENDIENTE_CONCILIACION'
                            ? const Color(0xFFFEF3C7)
                            : const Color(0xFFFEE2E2),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    tx.estatus,
                    style: TextStyle(
                      color: tx.estatus == 'COMPLETADA'
                          ? const Color(0xFF16A34A)
                          : tx.estatus == 'PENDIENTE_CONCILIACION'
                              ? const Color(0xFFD97706)
                              : const Color(0xFFDC2626),
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
            const Divider(height: 24),
            _buildInfoRow('Folio Sistema', tx.folio, copyable: true),
            if (tx.folioProveedor != null) ...[
              const SizedBox(height: 8),
              _buildInfoRow('Folio Proveedor', tx.folioProveedor!),
            ],
            if (tx.autorizacionProveedor != null) ...[
              const SizedBox(height: 8),
              _buildInfoRow('Autorización', tx.autorizacionProveedor!),
            ],
            const SizedBox(height: 8),
            _buildInfoRow('Importe Pagado', '\$${tx.monto.toStringAsFixed(2)} MXN'),
            const SizedBox(height: 8),
            _buildInfoRow('Cuenta Débito', tx.numeroCuenta),
            const SizedBox(height: 8),
            _buildInfoRow('Fecha', tx.fechaHora ?? 'Reciente'),
            if (tx.motivoFalla != null) ...[
              const SizedBox(height: 8),
              _buildInfoRow('Detalle', tx.motivoFalla!),
            ],
            const SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () {
                      Navigator.pop(ctx);
                      ReciboDownloader.descargar(context, tx);
                    },
                    icon: const Icon(Icons.download_rounded, size: 17),
                    label: const Text('Descargar', style: TextStyle(fontWeight: FontWeight.bold)),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFF0F172A),
                      side: const BorderSide(color: Color(0xFFCBD5E1)),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: ElevatedButton(
                    onPressed: () => Navigator.pop(ctx),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF0F172A),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    child: const Text('Cerrar', style: TextStyle(fontWeight: FontWeight.bold)),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value, {bool copyable = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
        Row(
          children: [
            Text(
              value,
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF1E293B)),
            ),
            if (copyable) ...[
              const SizedBox(width: 4),
              InkWell(
                onTap: () {
                  Clipboard.setData(ClipboardData(text: value));
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Copiado')),
                  );
                },
                child: const Icon(Icons.copy_rounded, size: 13, color: Color(0xFF0284C7)),
              ),
            ],
          ],
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtradas = _transacciones.where((tx) {
      final matchEstatus = _filtroEstatus == 'TODOS' || tx.estatus == _filtroEstatus;
      final q = _busqueda.toLowerCase();
      final matchText = (tx.nombreProducto ?? '').toLowerCase().contains(q) ||
          tx.referencia.toLowerCase().contains(q) ||
          tx.folio.toLowerCase().contains(q);
      return matchEstatus && matchText;
    }).toList();

    return RefreshIndicator(
      onRefresh: _cargarHistorial,
      child: Column(
        children: [
          // Filtros
          Container(
            color: Colors.white,
            padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 10.0),
            child: Column(
              children: [
                TextField(
                  maxLength: 60,
                  onChanged: (v) {
                    setState(() {
                      _errorBusqueda = Validaciones.validarBusquedaSegura(v);
                      _busqueda = _errorBusqueda == null ? v : '';
                    });
                  },
                  decoration: InputDecoration(
                    hintText: 'Buscar por servicio, folio o ref...',
                    errorText: _errorBusqueda,
                    counterText: '',
                    prefixIcon: const Icon(Icons.search_rounded, size: 20),
                    filled: true,
                    fillColor: const Color(0xFFF1F5F9),
                    contentPadding: const EdgeInsets.symmetric(vertical: 10),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _seleccionarFecha(true),
                        icon: const Icon(Icons.calendar_today_rounded, size: 13),
                        label: Text(_desde ?? 'Desde', style: const TextStyle(fontSize: 11)),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _seleccionarFecha(false),
                        icon: const Icon(Icons.calendar_today_rounded, size: 13),
                        label: Text(_hasta ?? 'Hasta', style: const TextStyle(fontSize: 11)),
                      ),
                    ),
                    if (_desde != null || _hasta != null)
                      IconButton(
                        icon: const Icon(Icons.clear_rounded, size: 18),
                        onPressed: () {
                          setState(() {
                            _desde = null;
                            _hasta = null;
                          });
                          _cargarHistorial();
                        },
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: ['TODOS', 'COMPLETADA', 'RECHAZADA', 'PENDIENTE_CONCILIACION'].map((est) {
                      final isSelected = _filtroEstatus == est;
                      final label = est == 'PENDIENTE_CONCILIACION' ? 'PENDIENTE' : est;
                      return Padding(
                        padding: const EdgeInsets.only(right: 6.0),
                        child: ChoiceChip(
                          label: Text(label, style: TextStyle(fontSize: 11, fontWeight: isSelected ? FontWeight.bold : FontWeight.normal)),
                          selected: isSelected,
                          onSelected: (_) => setState(() => _filtroEstatus = est),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ),
          ),

          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(child: Text(_error!))
                    : filtradas.isEmpty
                        ? Center(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Icon(Icons.receipt_long_outlined, size: 48, color: Colors.grey),
                                const SizedBox(height: 10),
                                const Text('No hay pagos registrados', style: TextStyle(fontWeight: FontWeight.bold)),
                                const SizedBox(height: 12),
                                ElevatedButton(
                                  onPressed: widget.onPagarPressed,
                                  child: const Text('Pagar un Servicio Ahora'),
                                ),
                              ],
                            ),
                          )
                        : ListView.separated(
                            padding: const EdgeInsets.all(16.0),
                            itemCount: filtradas.length,
                            separatorBuilder: (_, __) => const SizedBox(height: 8),
                            itemBuilder: (context, index) {
                              final tx = filtradas[index];
                              final esExito = tx.estatus == 'COMPLETADA';

                              return InkWell(
                                onTap: () => _verDetalle(tx),
                                borderRadius: BorderRadius.circular(16),
                                child: Container(
                                  padding: const EdgeInsets.all(12),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(16),
                                    border: Border.all(color: const Color(0xFFE2E8F0)),
                                  ),
                                  child: Row(
                                    children: [
                                      ProviderLogoWidget(logo: tx.idProducto ?? tx.nombreProducto ?? '', size: 40),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              tx.nombreProducto ?? 'Pago de Servicio',
                                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                                            ),
                                            Text(
                                              'Ref: ${tx.referencia} • ${tx.fechaHora ?? ""}',
                                              style: const TextStyle(fontSize: 10, color: Color(0xFF64748B)),
                                            ),
                                          ],
                                        ),
                                      ),
                                      Column(
                                        crossAxisAlignment: CrossAxisAlignment.end,
                                        children: [
                                          Text(
                                            '-\$${tx.monto.toStringAsFixed(2)}',
                                            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13),
                                          ),
                                          Container(
                                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                            decoration: BoxDecoration(
                                              color: esExito ? const Color(0xFF10B981).withOpacity(0.1) : Colors.red.withOpacity(0.1),
                                              borderRadius: BorderRadius.circular(6),
                                            ),
                                            child: Text(
                                              tx.estatus,
                                              style: TextStyle(
                                                color: esExito ? const Color(0xFF059669) : Colors.red,
                                                fontSize: 9,
                                                fontWeight: FontWeight.bold,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
          ),
        ],
      ),
    );
  }
}
