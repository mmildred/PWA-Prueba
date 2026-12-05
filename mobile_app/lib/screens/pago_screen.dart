import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../models/producto_model.dart';
import '../models/referencia_model.dart';
import '../widgets/provider_logo.dart';
import '../utils/validaciones.dart';
import 'recibo_screen.dart';

class PagoScreen extends StatefulWidget {
  final String idProductoSeleccionado;

  const PagoScreen({Key? key, required this.idProductoSeleccionado}) : super(key: key);

  @override
  State<PagoScreen> createState() => _PagoScreenState();
}

class _PagoScreenState extends State<PagoScreen> {
  ProductoModel? _producto;
  bool _cargandoProducto = true;

  final _referenciaController = TextEditingController();
  final _montoController = TextEditingController();

  bool _validandoRef = false;
  ValidacionReferenciaModel? _resultadoValidacion;
  String? _errorValidacion;

  int _paso = 0; // 0 = Referencia, 1 = Resumen y Confirmación
  bool _procesandoPago = false;

  @override
  void initState() {
    super.initState();
    _buscarProducto();
  }

  @override
  void dispose() {
    _referenciaController.dispose();
    _montoController.dispose();
    super.dispose();
  }

  Future<void> _buscarProducto() async {
    setState(() => _cargandoProducto = true);
    try {
      final prods = await ApiService().obtenerProductos();
      final p = prods.firstWhere(
        (prod) => prod.id == widget.idProductoSeleccionado || prod.sku == widget.idProductoSeleccionado,
        orElse: () => ProductoModel(
          id: widget.idProductoSeleccionado,
          sku: widget.idProductoSeleccionado,
          nombre: 'Servicio ${widget.idProductoSeleccionado}',
          categoria: 'Servicios',
          activo: true,
          logo: 'servicio',
          tipoPago: 'VARIABLE',
        ),
      );
      setState(() {
        _producto = p;
        if (p.precio != null && p.precio! > 0) {
          _montoController.text = p.precio!.toStringAsFixed(2);
        }
      });
    } catch (_) {}
    if (mounted) setState(() => _cargandoProducto = false);
  }

  Future<void> _validarReferencia() async {
    final ref = _referenciaController.text.trim();
    final errLocal = Validaciones.validarReferenciaLocal(ref, _producto);
    if (errLocal != null) {
      setState(() => _errorValidacion = errLocal);
      return;
    }

    if (_producto?.tipoPago == 'VARIABLE' && _montoController.text.trim().isNotEmpty) {
      final errMonto = Validaciones.validarMontoDecimal(_montoController.text, 'El importe');
      if (errMonto != null) {
        setState(() => _errorValidacion = errMonto);
        return;
      }
    }

    setState(() {
      _validandoRef = true;
      _errorValidacion = null;
      _resultadoValidacion = null;
    });

    try {
      final montoNum = double.tryParse(_montoController.text);
      final resp = await ApiService().validarReferencia(
        idProducto: _producto!.id,
        idServicio: _producto!.categoria,
        referencia: ref,
        monto: montoNum,
      );

      setState(() {
        if (resp.valida) {
          _resultadoValidacion = resp;
          if (resp.montoSugerido != null && _montoController.text.trim().isEmpty) {
            _montoController.text = resp.montoSugerido!.toStringAsFixed(2);
          }
        } else {
          _errorValidacion = resp.mensaje ?? resp.motivoRechazo ?? 'La referencia no es válida para este servicio.';
        }
      });
    } catch (e) {
      setState(() {
        _errorValidacion = e.toString().replaceAll('Exception:', '').trim();
      });
    } finally {
      if (mounted) setState(() => _validandoRef = false);
    }
  }

  Future<void> _ejecutarPago() async {
    final user = ApiService().currentUser;
    if (user == null) return;

    final montoStr = _montoController.text.trim().isNotEmpty
        ? _montoController.text.trim()
        : (_resultadoValidacion?.montoSugerido?.toStringAsFixed(2) ?? '0');
    final errMonto = Validaciones.validarMontoDecimal(montoStr, 'El monto');
    if (errMonto != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(errMonto)));
      return;
    }

    final monto = double.parse(montoStr);
    if (user.montoOperacionMax != null && user.montoOperacionMax! > 0 && monto > user.montoOperacionMax!) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: Colors.red,
          content: Text(
            'El pago (\$${monto.toStringAsFixed(2)}) supera tu límite de operación (\$${user.montoOperacionMax!.toStringAsFixed(2)} MXN).',
          ),
        ),
      );
      return;
    }

    if (monto > user.saldo) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Saldo insuficiente en tu cuenta bancaria.')),
      );
      return;
    }

    setState(() => _procesandoPago = true);

    try {
      final confirmationToken = await ApiService().generarTokenConfirmacion();
      final tx = await ApiService().procesarPago(
        numeroCuenta: user.numeroCuenta ?? '',
        clienteId: user.clienteId ?? 0,
        idServicio: _producto!.categoria,
        idProducto: _producto!.id,
        monto: monto,
        referencia: _referenciaController.text.trim(),
        confirmationToken: confirmationToken,
      );

      if (mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (_) => ReciboScreen(transaccion: tx, producto: _producto!),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: Colors.red,
            content: Text(e.toString().replaceAll('Exception:', '').trim()),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _procesandoPago = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_cargandoProducto) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    final user = ApiService().currentUser;
    final monto = double.tryParse(_montoController.text) ?? _resultadoValidacion?.montoSugerido ?? 0.0;
    final saldoDisponible = user?.saldo ?? 0.0;
    final saldoPosterior = (saldoDisponible - monto).clamp(0.0, double.infinity);
    final saldoInsuficiente = monto > saldoDisponible;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Text(
          _paso == 0 ? 'Validar Referencia' : 'Confirmación de Pago',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
        ),
        elevation: 0,
        backgroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Cabecera del producto seleccionado
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Row(
                children: [
                  ProviderLogoWidget(logo: _producto!.logo, size: 48),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _producto!.categoria,
                          style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF0284C7)),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          _producto!.nombre,
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900),
                        ),
                        Text(
                          'ID: ${_producto!.sku}',
                          style: const TextStyle(fontSize: 10, color: Color(0xFF94A3B8), fontFamily: 'monospace'),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 18),

            // ==========================================
            // PASO 0: INGRESO Y VALIDACIÓN DE REFERENCIA
            // ==========================================
            if (_paso == 0) ...[
              // Ayuda del proveedor
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF0F9FF),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFBAE6FD)),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(Icons.info_outline_rounded, size: 18, color: Color(0xFF0284C7)),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _producto!.ayudaReferencia ?? 'Ingresa el número de referencia o contrato de tu recibo para validarlo ante el servicio.',
                        style: const TextStyle(fontSize: 11, color: Color(0xFF0369A1)),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 16),

              if (_errorValidacion != null)
                Container(
                  padding: const EdgeInsets.all(12),
                  margin: const EdgeInsets.only(bottom: 14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF1F2),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFFFECDD3)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.cancel_rounded, color: Colors.red, size: 18),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _errorValidacion!,
                          style: const TextStyle(color: Color(0xFFBE123C), fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                ),

              // Éxito de validación
              if (_resultadoValidacion != null && _resultadoValidacion!.valida)
                Container(
                  padding: const EdgeInsets.all(14),
                  margin: const EdgeInsets.only(bottom: 14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF0FDF4),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFBBF7D0)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.check_circle_rounded, color: Color(0xFF059669), size: 18),
                          SizedBox(width: 6),
                          Text(
                            'Referencia Validada con Éxito',
                            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Color(0xFF166534)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text('Titular: ${_resultadoValidacion!.titular ?? "Titular Registrado"}', style: const TextStyle(fontSize: 11)),
                      Text('Concepto: ${_resultadoValidacion!.concepto ?? "Servicio Doméstico"}', style: const TextStyle(fontSize: 11)),
                      if (_resultadoValidacion!.fechaVencimiento != null)
                        Text('Vencimiento: ${_resultadoValidacion!.fechaVencimiento}', style: const TextStyle(fontSize: 11)),
                      const Divider(height: 14),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Importe a Pagar:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                          Text(
                            '\$${_resultadoValidacion!.montoSugerido?.toStringAsFixed(2) ?? "0.00"} MXN',
                            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15, color: Color(0xFF166534)),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),

              // Campo de Referencia
              TextFormField(
                controller: _referenciaController,
                keyboardType: TextInputType.text,
                onChanged: (_) {
                  if (_resultadoValidacion != null || _errorValidacion != null) {
                    setState(() {
                      _resultadoValidacion = null;
                      _errorValidacion = null;
                    });
                  }
                },
                decoration: InputDecoration(
                  labelText: 'Referencia / Código del Recibo',
                  hintText: 'ej. ${_producto!.longitudReferencia == 10 ? '5512345678' : '012345678901'}',
                  prefixIcon: const Icon(Icons.qr_code_rounded),
                  suffixIcon: _resultadoValidacion?.valida == true
                      ? const Icon(Icons.check_circle, color: Color(0xFF059669))
                      : null,
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
                ),
              ),

              const SizedBox(height: 14),

              // Campo de Monto (si es libre o editable; cambiarlo invalida validación de servicio)
              if (_producto!.tipoPago == 'VARIABLE')
                TextFormField(
                  controller: _montoController,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  onChanged: (_) {
                    if (!Validaciones.esRecarga(_producto) && _resultadoValidacion != null) {
                      setState(() => _resultadoValidacion = null);
                    }
                  },
                  decoration: InputDecoration(
                    labelText: 'Importe a Pagar (\$ MXN)',
                    hintText: 'ej. 350.00',
                    prefixIcon: const Icon(Icons.attach_money_rounded),
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
                  ),
                ),

              const SizedBox(height: 24),

              if (_resultadoValidacion == null)
                ElevatedButton(
                  onPressed: _validandoRef ? null : _validarReferencia,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0369A1),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  ),
                  child: _validandoRef
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : const Text('Validar Referencia con Servicio', style: TextStyle(fontWeight: FontWeight.bold)),
                )
              else
                ElevatedButton(
                  onPressed: () => setState(() => _paso = 1),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF059669),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  ),
                  child: const Text('Continuar al Resumen de Pago', style: TextStyle(fontWeight: FontWeight.bold)),
                ),
            ]

            // ==========================================
            // PASO 1: RESUMEN Y CONFIRMACIÓN EXPLÍCITA
            // ==========================================
            else ...[
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    const Text('TOTAL A PAGAR', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF94A3B8))),
                    const SizedBox(height: 4),
                    Text(
                      '\$${monto.toStringAsFixed(2)} MXN',
                      style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
                    ),
                    const Divider(height: 24),
                    _buildRow('Proveedor:', _producto!.nombre),
                    const SizedBox(height: 8),
                    _buildRow('Referencia:', _referenciaController.text.trim()),
                    const SizedBox(height: 8),
                    _buildRow('Cuenta Origen:', user?.numeroCuenta ?? ''),
                    const SizedBox(height: 8),
                    _buildRow('Saldo Disponible:', '\$${saldoDisponible.toStringAsFixed(2)} MXN'),
                    const Divider(height: 20),
                    _buildRow(
                      'Saldo Posterior:',
                      '\$${saldoPosterior.toStringAsFixed(2)} MXN',
                      isBold: true,
                      color: saldoInsuficiente ? Colors.red : const Color(0xFF059669),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 16),

              if (saldoInsuficiente)
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFFBEB),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFFDE68A)),
                  ),
                  child: const Text(
                    'Tu saldo disponible no alcanza para cubrir el pago.',
                    style: TextStyle(color: Color(0xFFB45309), fontSize: 12),
                  ),
                ),

              const SizedBox(height: 20),

              Row(
                children: [
                  OutlinedButton(
                    onPressed: () => setState(() => _paso = 0),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    child: const Text('Modificar'),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: (_procesandoPago || saldoInsuficiente) ? null : _ejecutarPago,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0369A1),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: _procesandoPago
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                            )
                          : const Text('Confirmar y Pagar', style: TextStyle(fontWeight: FontWeight.bold)),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildRow(String label, String value, {bool isBold = false, Color? color}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(fontSize: 12, color: Color(0xFF64748B))),
        Text(
          value,
          style: TextStyle(
            fontSize: 12,
            fontWeight: isBold ? FontWeight.w900 : FontWeight.bold,
            color: color ?? const Color(0xFF1E293B),
            fontFamily: label.contains('Referencia') || label.contains('Cuenta') ? 'monospace' : null,
          ),
        ),
      ],
    );
  }
}
