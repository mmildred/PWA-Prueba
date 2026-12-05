import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../models/producto_model.dart';
import '../widgets/provider_logo.dart';
import '../utils/validaciones.dart';

class CatalogoScreen extends StatefulWidget {
  final Function(String idProducto) onServiceSelected;

  const CatalogoScreen({Key? key, required this.onServiceSelected}) : super(key: key);

  @override
  State<CatalogoScreen> createState() => _CatalogoScreenState();
}

class _CatalogoScreenState extends State<CatalogoScreen> {
  List<ProductoModel> _productos = [];
  bool _loading = true;
  String? _error;
  String _busqueda = '';
  String? _errorBusqueda;
  String _categoriaSeleccionada = 'TODOS';

  @override
  void initState() {
    super.initState();
    _cargarCatalogo();
  }

  Future<void> _cargarCatalogo() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final prods = await ApiService().obtenerProductos();
      setState(() {
        _productos = prods;
      });
    } catch (e) {
      setState(() {
        _error = e.toString().replaceAll('Exception:', '').trim();
      });
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final categorias = ['TODOS', ..._productos.map((p) => p.categoria).toSet()];

    final filtrados = _productos.where((p) {
      final matchCat = _categoriaSeleccionada == 'TODOS' || p.categoria == _categoriaSeleccionada;
      final q = _busqueda.toLowerCase();
      final matchText = p.nombre.toLowerCase().contains(q) ||
          (p.descripcion ?? '').toLowerCase().contains(q) ||
          p.sku.toLowerCase().contains(q) ||
          p.categoria.toLowerCase().contains(q);
      return matchCat && matchText;
    }).toList();

    return RefreshIndicator(
      onRefresh: _cargarCatalogo,
      child: Column(
        children: [
          // Buscador y Categorías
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
                    hintText: 'Buscar servicio (CFE, Telcel, Telmex)...',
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
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: categorias.map((cat) {
                      final isSelected = _categoriaSeleccionada == cat;
                      return Padding(
                        padding: const EdgeInsets.only(right: 6.0),
                        child: ChoiceChip(
                          label: Text(cat, style: TextStyle(fontSize: 11, fontWeight: isSelected ? FontWeight.bold : FontWeight.normal)),
                          selected: isSelected,
                          onSelected: (_) => setState(() => _categoriaSeleccionada = cat),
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
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24.0),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Icon(Icons.error_outline_rounded, size: 40, color: Colors.red),
                              const SizedBox(height: 8),
                              Text(_error!, textAlign: TextAlign.center, style: const TextStyle(fontSize: 13)),
                              const SizedBox(height: 12),
                              ElevatedButton(
                                onPressed: _cargarCatalogo,
                                child: const Text('Reintentar'),
                              ),
                            ],
                          ),
                        ),
                      )
                    : filtrados.isEmpty
                        ? const Center(
                            child: Text(
                              'No se encontraron servicios',
                              style: TextStyle(color: Colors.grey, fontWeight: FontWeight.bold),
                            ),
                          )
                        : ListView.separated(
                            padding: const EdgeInsets.all(16.0),
                            itemCount: filtrados.length,
                            separatorBuilder: (_, __) => const SizedBox(height: 10),
                            itemBuilder: (context, index) {
                              final prod = filtrados[index];
                              return Card(
                                elevation: 0,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(16),
                                  side: const BorderSide(color: Color(0xFFE2E8F0)),
                                ),
                                child: Padding(
                                  padding: const EdgeInsets.all(14.0),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          ProviderLogoWidget(logo: prod.logo, size: 44),
                                          const SizedBox(width: 12),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Container(
                                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                  decoration: BoxDecoration(
                                                    color: const Color(0xFFF1F5F9),
                                                    borderRadius: BorderRadius.circular(6),
                                                  ),
                                                  child: Text(
                                                    prod.categoria,
                                                    style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: Color(0xFF475569)),
                                                  ),
                                                ),
                                                const SizedBox(height: 4),
                                                Text(
                                                  prod.nombre,
                                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ],
                                      ),
                                      if (prod.descripcion != null && prod.descripcion!.isNotEmpty) ...[
                                        const SizedBox(height: 8),
                                        Text(
                                          prod.descripcion!,
                                          style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ],
                                      const Divider(height: 18),
                                      Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        children: [
                                          Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                              Text(
                                                'ID: ${prod.sku}',
                                                style: const TextStyle(fontSize: 9, color: Color(0xFF94A3B8), fontFamily: 'monospace'),
                                              ),
                                              Text(
                                                prod.precio != null && prod.precio! > 0
                                                    ? '\$${prod.precio!.toStringAsFixed(2)} MXN'
                                                    : 'Monto de Recibo',
                                                style: TextStyle(
                                                  fontWeight: FontWeight.w900,
                                                  fontSize: 13,
                                                  color: prod.precio != null ? const Color(0xFF0F172A) : const Color(0xFF059669),
                                                ),
                                              ),
                                            ],
                                          ),
                                          ElevatedButton.icon(
                                            onPressed: () => widget.onServiceSelected(prod.id),
                                            style: ElevatedButton.styleFrom(
                                              backgroundColor: const Color(0xFF0369A1),
                                              foregroundColor: Colors.white,
                                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                                            ),
                                            icon: const Icon(Icons.arrow_forward_rounded, size: 14),
                                            label: const Text('Ingresar Referencia', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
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
