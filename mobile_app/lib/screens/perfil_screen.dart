import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../services/api_service.dart';
import '../utils/validaciones.dart';

class PerfilScreen extends StatefulWidget {
  const PerfilScreen({Key? key}) : super(key: key);

  @override
  State<PerfilScreen> createState() => _PerfilScreenState();
}

class _PerfilScreenState extends State<PerfilScreen> {
  final _formKey = GlobalKey<FormState>();

  late final TextEditingController _nombreCtrl;
  late final TextEditingController _segundoNombreCtrl;
  late final TextEditingController _paternoCtrl;
  late final TextEditingController _maternoCtrl;
  late final TextEditingController _correoCtrl;
  late final TextEditingController _telMovilCtrl;
  late final TextEditingController _telAltCtrl;
  late final TextEditingController _calleCtrl;
  late final TextEditingController _numExtCtrl;
  late final TextEditingController _numIntCtrl;
  late final TextEditingController _coloniaCtrl;
  late final TextEditingController _cpCtrl;
  late final TextEditingController _empresaCtrl;
  late final TextEditingController _ingresoCtrl;

  String? _claveEntidad;
  String _estadoNombre = '';
  String? _municipio;
  String? _ocupacion;
  double? _montoOperacionMax;

  List<Map<String, dynamic>> _entidades = [];
  List<Map<String, dynamic>> _municipios = [];
  List<Map<String, dynamic>> _profesiones = [];
  List<Map<String, dynamic>> _montosOp = [];

  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final u = ApiService().currentUser;
    _nombreCtrl = TextEditingController(text: u?.nombre ?? '');
    _segundoNombreCtrl = TextEditingController(text: u?.segundoNombre ?? '');
    _paternoCtrl = TextEditingController(text: u?.apellidoPaterno ?? '');
    _maternoCtrl = TextEditingController(text: u?.apellidoMaterno ?? '');
    _correoCtrl = TextEditingController(text: u?.correoElectronico ?? '');
    _telMovilCtrl = TextEditingController(text: u?.telefonoMovil ?? '');
    _telAltCtrl = TextEditingController(text: u?.telefonoAlternativo ?? '');
    _calleCtrl = TextEditingController(text: u?.calle ?? '');
    _numExtCtrl = TextEditingController(text: u?.numeroExterior ?? '');
    _numIntCtrl = TextEditingController(text: u?.numeroInterior ?? '');
    _coloniaCtrl = TextEditingController(text: u?.colonia ?? '');
    _cpCtrl = TextEditingController(text: u?.codigoPostal ?? '');
    _empresaCtrl = TextEditingController(text: u?.empresa ?? '');
    _ingresoCtrl = TextEditingController(
      text: u?.ingresoMensual != null ? u!.ingresoMensual!.toStringAsFixed(2) : '',
    );
    _claveEntidad = u?.claveEntidad;
    _estadoNombre = u?.estado ?? '';
    _municipio = u?.municipio;
    _ocupacion = u?.ocupacion;
    _montoOperacionMax = u?.montoOperacionMax;

    _cargarCatalogos();
  }

  Future<void> _cargarCatalogos() async {
    final res = await Future.wait([
      ApiService().obtenerCatalogo('entidades'),
      ApiService().obtenerCatalogo('profesiones'),
      ApiService().obtenerCatalogo('montos-operacion'),
    ]);
    List<Map<String, dynamic>> muns = [];
    if (_claveEntidad != null && _claveEntidad!.isNotEmpty) {
      muns = await ApiService().obtenerCatalogo('municipios/$_claveEntidad');
    }
    if (!mounted) return;
    setState(() {
      _entidades = res[0];
      _profesiones = res[1];
      _montosOp = res[2];
      _municipios = muns;
    });
  }

  Future<void> _cambiarEntidad(String? clave) async {
    final ent = _entidades.firstWhere((e) => e['clave'] == clave, orElse: () => {'nombre': ''});
    setState(() {
      _claveEntidad = clave;
      _estadoNombre = ent['nombre']?.toString() ?? '';
      _municipio = null;
      _municipios = [];
    });
    if (clave != null && clave.isNotEmpty) {
      final muns = await ApiService().obtenerCatalogo('municipios/$clave');
      if (mounted) setState(() => _municipios = muns);
    }
  }

  Future<void> _guardar() async {
    if (!_formKey.currentState!.validate()) return;
    if (_claveEntidad != null && _claveEntidad!.isNotEmpty && (_municipio == null || _municipio!.isEmpty)) {
      setState(() => _error = 'Al elegir entidad debes seleccionar un municipio.');
      return;
    }

    final u = ApiService().currentUser;
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      await ApiService().actualizarPerfil({
        'curp': u?.curp,
        'rfc': u?.rfc,
        'nombre': _nombreCtrl.text.trim(),
        'segundoNombre': _segundoNombreCtrl.text.trim().isEmpty ? null : _segundoNombreCtrl.text.trim(),
        'apellidoPaterno': _paternoCtrl.text.trim(),
        'apellidoMaterno': _maternoCtrl.text.trim().isEmpty ? null : _maternoCtrl.text.trim(),
        'correoElectronico': _correoCtrl.text.trim().toLowerCase(),
        'telefonoMovil': _telMovilCtrl.text.trim(),
        'telefonoAlternativo': _telAltCtrl.text.trim().isEmpty ? null : _telAltCtrl.text.trim(),
        if (_claveEntidad != null && _claveEntidad!.isNotEmpty) 'claveEntidad': _claveEntidad,
        if (_estadoNombre.isNotEmpty) 'estado': _estadoNombre,
        if (_municipio != null && _municipio!.isNotEmpty) 'municipio': _municipio,
        'calle': _calleCtrl.text.trim(),
        'numeroExterior': _numExtCtrl.text.trim(),
        'numeroInterior': _numIntCtrl.text.trim().isEmpty ? null : _numIntCtrl.text.trim(),
        'colonia': _coloniaCtrl.text.trim(),
        'codigoPostal': _cpCtrl.text.trim(),
        if (_ocupacion != null) 'ocupacion': _ocupacion,
        'empresa': _empresaCtrl.text.trim(),
        'ingresoMensual': double.parse(_ingresoCtrl.text.trim()),
        if (_montoOperacionMax != null) 'montoOperacionMax': _montoOperacionMax,
      });

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Perfil actualizado correctamente'), backgroundColor: Color(0xFF059669)),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      setState(() => _error = e.toString().replaceAll('Exception:', '').trim());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  InputDecoration _dec(String label) => InputDecoration(
        labelText: label,
        filled: true,
        fillColor: Colors.white,
        isDense: true,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
      );

  @override
  Widget build(BuildContext context) {
    final u = ApiService().currentUser;
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(title: const Text('Editar Perfil', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 17))),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          autovalidateMode: AutovalidateMode.onUserInteraction,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_error != null)
                Container(
                  padding: const EdgeInsets.all(12),
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF1F2),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFFECDD3)),
                  ),
                  child: Text(_error!, style: const TextStyle(color: Color(0xFFBE123C), fontSize: 12)),
                ),
              Container(
                padding: const EdgeInsets.all(12),
                margin: const EdgeInsets.only(bottom: 14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('CURP: ${u?.curp ?? "N/A"}', style: const TextStyle(fontFamily: 'monospace', fontSize: 11, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 2),
                    Text('RFC: ${u?.rfc ?? "N/A"}', style: const TextStyle(fontFamily: 'monospace', fontSize: 11, fontWeight: FontWeight.bold)),
                  ],
                ),
              ),
              TextFormField(controller: _nombreCtrl, maxLength: 62, decoration: _dec('Primer Nombre *'), validator: (v) => Validaciones.validarNombre(v, 'Primer nombre')),
              const SizedBox(height: 8),
              TextFormField(controller: _segundoNombreCtrl, maxLength: 62, decoration: _dec('Segundo Nombre'), validator: (v) => Validaciones.validarNombre(v, 'Segundo nombre', obligatorio: false)),
              const SizedBox(height: 8),
              TextFormField(controller: _paternoCtrl, maxLength: 62, decoration: _dec('Apellido Paterno *'), validator: (v) => Validaciones.validarNombre(v, 'Apellido paterno')),
              const SizedBox(height: 8),
              TextFormField(controller: _maternoCtrl, maxLength: 62, decoration: _dec('Apellido Materno'), validator: (v) => Validaciones.validarNombre(v, 'Apellido materno', obligatorio: false)),
              const SizedBox(height: 8),
              TextFormField(controller: _correoCtrl, maxLength: 100, decoration: _dec('Correo Electrónico *'), validator: Validaciones.validarCorreo),
              const SizedBox(height: 8),
              TextFormField(controller: _telMovilCtrl, maxLength: 10, keyboardType: TextInputType.phone, inputFormatters: [FilteringTextInputFormatter.digitsOnly], decoration: _dec('Teléfono Móvil *'), validator: (v) => Validaciones.validarTelefono10(v, 'Teléfono móvil')),
              const SizedBox(height: 8),
              TextFormField(controller: _telAltCtrl, maxLength: 10, keyboardType: TextInputType.phone, inputFormatters: [FilteringTextInputFormatter.digitsOnly], decoration: _dec('Teléfono Alternativo (opc.)'), validator: (v) => Validaciones.validarTelefono10(v, 'Teléfono alternativo', obligatorio: false)),
              const SizedBox(height: 8),
              if (_entidades.isNotEmpty)
                DropdownButtonFormField<String>(
                  value: _entidades.any((e) => e['clave'] == _claveEntidad) ? _claveEntidad : null,
                  decoration: _dec('Entidad Federativa'),
                  items: _entidades.where((e) => e['clave'] != 'NE').map((e) => DropdownMenuItem(value: e['clave'].toString(), child: Text('${e['clave']} - ${e['nombre']}'))).toList(),
                  onChanged: _cambiarEntidad,
                ),
              const SizedBox(height: 8),
              DropdownButtonFormField<String>(
                value: _municipios.any((m) => m['nombre'] == _municipio) ? _municipio : null,
                decoration: _dec('Municipio'),
                items: _municipios.map((m) => DropdownMenuItem(value: m['nombre'].toString(), child: Text(m['nombre'].toString()))).toList(),
                onChanged: _claveEntidad == null ? null : (v) => setState(() => _municipio = v),
              ),
              const SizedBox(height: 8),
              TextFormField(controller: _calleCtrl, maxLength: 100, decoration: _dec('Calle *'), validator: (v) => (v == null || v.trim().length < 3) ? 'Mínimo 3 caracteres' : null),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(child: TextFormField(controller: _numExtCtrl, maxLength: 10, decoration: _dec('Núm. Ext *'), validator: (v) => (v == null || v.trim().isEmpty) ? 'Requerido' : null)),
                  const SizedBox(width: 8),
                  Expanded(child: TextFormField(controller: _numIntCtrl, maxLength: 10, decoration: _dec('Núm. Int'))),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(flex: 2, child: TextFormField(controller: _coloniaCtrl, maxLength: 80, decoration: _dec('Colonia *'), validator: (v) => (v == null || v.trim().length < 2) ? 'Mínimo 2 chars' : null)),
                  const SizedBox(width: 8),
                  Expanded(child: TextFormField(controller: _cpCtrl, maxLength: 5, keyboardType: TextInputType.number, inputFormatters: [FilteringTextInputFormatter.digitsOnly], decoration: _dec('C.P. *'), validator: (v) => !Validaciones.cpRegex.hasMatch((v ?? '').trim()) ? '5 dígitos' : null)),
                ],
              ),
              const SizedBox(height: 8),
              if (_profesiones.isNotEmpty)
                DropdownButtonFormField<String>(
                  value: _profesiones.any((p) => p['nombre'] == _ocupacion) ? _ocupacion : null,
                  decoration: _dec('Profesión'),
                  items: _profesiones.map((p) => DropdownMenuItem(value: p['nombre'].toString(), child: Text(p['nombre'].toString()))).toList(),
                  onChanged: (v) => setState(() => _ocupacion = v),
                ),
              const SizedBox(height: 8),
              if (_montosOp.isNotEmpty)
                DropdownButtonFormField<double>(
                  value: _montosOp.any((m) => (double.tryParse(m['maxAmount'].toString()) ?? 0) == _montoOperacionMax) ? _montoOperacionMax : null,
                  decoration: _dec('Límite de Monto de Operación'),
                  items: _montosOp.map((m) => DropdownMenuItem(value: double.tryParse(m['maxAmount'].toString()) ?? 5000.0, child: Text(m['descripcion'].toString()))).toList(),
                  onChanged: (v) => setState(() => _montoOperacionMax = v),
                ),
              const SizedBox(height: 8),
              TextFormField(controller: _empresaCtrl, maxLength: 100, decoration: _dec('Empresa *'), validator: (v) => (v == null || v.trim().length < 3) ? 'Mínimo 3 caracteres' : null),
              const SizedBox(height: 8),
              TextFormField(controller: _ingresoCtrl, keyboardType: const TextInputType.numberWithOptions(decimal: true), decoration: _dec('Ingreso Mensual (\$ MXN) *'), validator: (v) => Validaciones.validarMontoDecimal(v, 'Ingreso mensual')),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: _loading ? null : _guardar,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF0369A1),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 15),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                ),
                child: _loading
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : const Text('Guardar Cambios', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
