import 'dart:async';
import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../models/transaccion_model.dart';
import '../widgets/balance_card.dart';
import '../widgets/provider_logo.dart';
import 'catalogo_screen.dart';
import 'historial_screen.dart';
import 'pago_screen.dart';
import 'perfil_screen.dart';
import 'login_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({Key? key}) : super(key: key);

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _currentIndex = 0;
  List<TransaccionModel> _historial = [];
  bool _loading = false;
  int? _segundosRestantes;
  Timer? _sessionTimer;

  @override
  void initState() {
    super.initState();
    _cargarDatos();
    _iniciarMonitorSesion();
  }

  @override
  void dispose() {
    _sessionTimer?.cancel();
    super.dispose();
  }

  void _iniciarMonitorSesion() {
    _sessionTimer = Timer.periodic(const Duration(seconds: 1), (_) async {
      final expMs = ApiService().tokenExpMs;
      if (expMs <= 0 || !mounted) return;
      final diffSec = ((expMs - DateTime.now().millisecondsSinceEpoch) / 1000).floor();
      if (diffSec <= 60 && diffSec > 0) {
        setState(() => _segundosRestantes = diffSec);
      } else if (diffSec <= 0) {
        final ok = await ApiService().refrescarSesion();
        if (mounted) {
          if (ok) {
            setState(() => _segundosRestantes = null);
          } else {
            ApiService().logout();
            Navigator.of(context).pushAndRemoveUntil(
              MaterialPageRoute(builder: (_) => const LoginScreen()),
              (route) => false,
            );
          }
        }
      } else if (_segundosRestantes != null) {
        setState(() => _segundosRestantes = null);
      }
    });
  }

  Future<void> _abrirPerfil() async {
    final res = await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => const PerfilScreen()),
    );
    if (res == true) {
      _cargarDatos();
    }
  }

  Future<void> _cargarDatos() async {
    setState(() => _loading = true);
    try {
      await ApiService().obtenerPerfil();
      final user = ApiService().currentUser;
      if (user?.clienteId != null) {
        final txs = await ApiService().obtenerHistorial(user!.clienteId!);
        setState(() {
          _historial = txs;
        });
      }
    } catch (_) {}
    if (mounted) {
      setState(() => _loading = false);
    }
  }

  void _irAPagar(String idProducto) async {
    // Abrir pantalla de pago directamente
    final result = await Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => PagoScreen(idProductoSeleccionado: idProducto),
      ),
    );
    if (result == true) {
      _cargarDatos();
    }
  }

  void _cerrarSesion() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Cerrar Sesión'),
        content: const Text('¿Estás seguro de que deseas cerrar tu sesión?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancelar'),
          ),
          ElevatedButton(
            onPressed: () {
              ApiService().logout();
              Navigator.pop(ctx);
              Navigator.of(context).pushReplacement(
                MaterialPageRoute(builder: (_) => const LoginScreen()),
              );
            },
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            child: const Text('Cerrar Sesión', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  Widget _buildDashboard() {
    final user = ApiService().currentUser;
    if (user == null) {
      return const Center(child: CircularProgressIndicator());
    }

    final ultimasTxs = _historial.take(4).toList();

    return RefreshIndicator(
      onRefresh: _cargarDatos,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Saludo y usuario
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Hola, ${user.nombre}',
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        color: Color(0xFF0F172A),
                      ),
                    ),
                    const SizedBox(height: 2),
                    const Text(
                      'Plataforma de Pagos - Gesto Pago',
                      style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                    ),
                  ],
                ),
                IconButton(
                  onPressed: _loading ? null : _cargarDatos,
                  icon: _loading
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                      : const Icon(Icons.refresh_rounded, color: Color(0xFF0284C7)),
                  tooltip: 'Actualizar saldo',
                ),
              ],
            ),

            const SizedBox(height: 20),

            // Tarjeta de Balance Digital
            BalanceCardWidget(
              user: user,
              onPagarPressed: () => setState(() => _currentIndex = 1),
            ),

            const SizedBox(height: 24),

            // Accesos Rápidos
            const Text(
              'Servicios Frecuentes',
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: Color(0xFF0F172A),
              ),
            ),
            const SizedBox(height: 12),

            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                _buildQuickAction('CFE-01', 'cfe', 'CFE Luz'),
                _buildQuickAction('TELCEL-50', 'telcel', 'Telcel \$50'),
                _buildQuickAction('TELMEX-01', 'telmex', 'Telmex'),
                _buildQuickAction('NATURGY-01', 'naturgy', 'Naturgy'),
              ],
            ),

            const SizedBox(height: 28),

            // Actividad Reciente
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Actividad Reciente',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF0F172A),
                  ),
                ),
                TextButton(
                  onPressed: () => setState(() => _currentIndex = 2),
                  child: const Text('Ver todas', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                ),
              ],
            ),
            const SizedBox(height: 6),

            if (ultimasTxs.isEmpty)
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    const Icon(Icons.receipt_long_outlined, size: 36, color: Color(0xFF94A3B8)),
                    const SizedBox(height: 8),
                    const Text(
                      'Sin pagos recientes',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF334155)),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Paga tu primer recibo de luz, agua o recarga en el catálogo.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                    ),
                    const SizedBox(height: 12),
                    ElevatedButton(
                      onPressed: () => setState(() => _currentIndex = 1),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0369A1),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                      ),
                      child: const Text('Ir al Catálogo', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              )
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: ultimasTxs.length,
                separatorBuilder: (_, __) => const SizedBox(height: 8),
                itemBuilder: (context, index) {
                  final tx = ultimasTxs[index];
                  final esExito = tx.estatus == 'COMPLETADA';
                  return Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Row(
                      children: [
                        ProviderLogoWidget(logo: tx.idProducto ?? tx.nombreProducto ?? '', size: 38),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                tx.nombreProducto ?? 'Pago de Servicio',
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                              ),
                              Text(
                                'Ref: ${tx.referencia}',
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
                                color: esExito ? const Color(0xFF059669).withOpacity(0.1) : Colors.red.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(8),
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
                  );
                },
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildQuickAction(String idProducto, String logo, String title) {
    return InkWell(
      onTap: () => _irAPagar(idProducto),
      borderRadius: BorderRadius.circular(16),
      child: Container(
        width: 72,
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          children: [
            ProviderLogoWidget(logo: logo, size: 36),
            const SizedBox(height: 6),
            Text(
              title,
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF1E293B)),
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: const Color(0xFF0284C7),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.credit_card_rounded, color: Colors.white, size: 18),
            ),
            const SizedBox(width: 8),
            const Text(
              'GestoPago',
              style: TextStyle(fontWeight: FontWeight.w900, color: Color(0xFF0F172A), fontSize: 18),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.person_outline_rounded, color: Color(0xFF0284C7)),
            onPressed: _abrirPerfil,
            tooltip: 'Editar perfil',
          ),
          IconButton(
            icon: const Icon(Icons.logout_rounded, color: Color(0xFF64748B)),
            onPressed: _cerrarSesion,
            tooltip: 'Cerrar sesión',
          ),
        ],
      ),
      body: Column(
        children: [
          if (_segundosRestantes != null)
            Container(
              width: double.infinity,
              color: const Color(0xFFFFFBEB),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              child: Row(
                children: [
                  const Icon(Icons.timer_outlined, size: 16, color: Color(0xFFD97706)),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      'Tu sesión expirará en ${_segundosRestantes}s.',
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF92400E)),
                    ),
                  ),
                  TextButton(
                    onPressed: () async {
                      final ok = await ApiService().refrescarSesion();
                      if (ok && mounted) setState(() => _segundosRestantes = null);
                    },
                    child: const Text('Extender', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
            ),
          Expanded(
            child: _currentIndex == 0
                ? _buildDashboard()
                : _currentIndex == 1
                    ? CatalogoScreen(onServiceSelected: _irAPagar)
                    : HistorialScreen(onPagarPressed: () => setState(() => _currentIndex = 1)),
          ),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (i) {
          setState(() => _currentIndex = i);
          if (i == 0 || i == 2) {
            _cargarDatos();
          }
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home_rounded),
            label: 'Inicio',
          ),
          NavigationDestination(
            icon: Icon(Icons.grid_view_outlined),
            selectedIcon: Icon(Icons.grid_view_rounded),
            label: 'Servicios',
          ),
          NavigationDestination(
            icon: Icon(Icons.history_outlined),
            selectedIcon: Icon(Icons.history_rounded),
            label: 'Historial',
          ),
        ],
      ),
    );
  }
}
