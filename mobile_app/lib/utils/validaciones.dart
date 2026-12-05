import '../models/producto_model.dart';

class Validaciones {
  static final RegExp emailRegex = RegExp(r'^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');
  static final RegExp otpRegex = RegExp(r'^[0-9]{6}$');
  static final RegExp nombreRegex = RegExp(r'^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{2,62}$');
  static final RegExp curpRegex =
      RegExp(r'^[A-Z]{4}[0-9]{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9][0-9]$');
  static final RegExp rfcRegex = RegExp(r'^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$');
  static final RegExp telefono10Regex = RegExp(r'^[0-9]{10}$');
  static final RegExp soloCerosRegex = RegExp(r'^0+$');
  static final RegExp cpRegex = RegExp(r'^[0-9]{5}$');
  static final RegExp montoDecimalRegex = RegExp(r'^\d{1,10}(\.\d{1,2})?$');
  static final RegExp searchSafeRegex = RegExp(r'^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .,&\-_/#()]*$');
  static final RegExp referenciaServicioRegex = RegExp(r'^[A-Za-z0-9\-_]{4,60}$');
  static final RegExp soloDigitosRegex = RegExp(r'^\d+$');
  static final RegExp todosIgualesRegex = RegExp(r'^(\d)\1+$');

  static Map<String, bool> evaluarPassword(String password) {
    return {
      'longitud': password.length >= 12 && password.length <= 100,
      'mayuscula': RegExp(r'[A-Z]').hasMatch(password),
      'minuscula': RegExp(r'[a-z]').hasMatch(password),
      'numero': RegExp(r'\d').hasMatch(password),
      'especial': RegExp(r'[@$!%*?&.#_-]').hasMatch(password),
    };
  }

  static bool esPasswordFuerte(String password) {
    final m = evaluarPassword(password);
    return m.values.every((v) => v);
  }

  static String? validarCorreo(String? valor) {
    final t = (valor ?? '').trim();
    if (t.isEmpty) return 'El correo electrónico es obligatorio.';
    if (t.length > 100 || !emailRegex.hasMatch(t)) {
      return 'Correo electrónico inválido (máx. 100 caracteres).';
    }
    return null;
  }

  static String? validarNombre(String? valor, String etiqueta, {bool obligatorio = true}) {
    final t = (valor ?? '').trim();
    if (t.isEmpty) return obligatorio ? '$etiqueta es obligatorio.' : null;
    if (!nombreRegex.hasMatch(t)) {
      return '$etiqueta debe tener 2 a 62 letras y espacios.';
    }
    return null;
  }

  static String? validarTelefono10(String? valor, String etiqueta, {bool obligatorio = true}) {
    final t = (valor ?? '').trim();
    if (t.isEmpty) return obligatorio ? '$etiqueta es obligatorio.' : null;
    if (!telefono10Regex.hasMatch(t) || soloCerosRegex.hasMatch(t)) {
      return '$etiqueta debe tener 10 dígitos numéricos (no solo ceros).';
    }
    return null;
  }

  static String? validarMontoDecimal(String? valor, String etiqueta) {
    final t = (valor ?? '').trim();
    if (t.isEmpty) return '$etiqueta es obligatorio.';
    if (!montoDecimalRegex.hasMatch(t)) {
      return '$etiqueta debe ser decimal válido (máx. 2 decimales).';
    }
    final numVal = double.tryParse(t) ?? 0;
    if (numVal < 0.01) return '$etiqueta debe ser mayor o igual a \$0.01.';
    return null;
  }

  static String? validarBusquedaSegura(String texto) {
    if (texto.isEmpty) return null;
    if (texto.length > 60) return 'La búsqueda no puede exceder 60 caracteres.';
    if (!searchSafeRegex.hasMatch(texto)) {
      return 'Búsqueda bloqueada: contiene caracteres no permitidos.';
    }
    return null;
  }

  static bool esFechaRealIso(String fechaStr) {
    if (!RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(fechaStr)) return false;
    final parts = fechaStr.split('-');
    final y = int.parse(parts[0]);
    final m = int.parse(parts[1]);
    final d = int.parse(parts[2]);
    final dt = DateTime(y, m, d);
    return dt.year == y && dt.month == m && dt.day == d;
  }

  static String? validarFechaNacimiento(DateTime? fecha) {
    if (fecha == null) return 'La fecha de nacimiento es obligatoria.';
    final hoy = DateTime.now();
    if (!fecha.isBefore(DateTime(hoy.year, hoy.month, hoy.day))) {
      return 'La fecha debe estar en el pasado.';
    }
    int edad = hoy.year - fecha.year;
    if (hoy.month < fecha.month || (hoy.month == fecha.month && hoy.day < fecha.day)) {
      edad--;
    }
    if (edad < 18) return 'Debes ser mayor de 18 años.';
    if (edad > 120) return 'La edad no puede superar los 120 años.';
    return null;
  }

  static bool esRecarga(ProductoModel? p) {
    if (p == null) return false;
    final cat = p.categoria.toUpperCase();
    final nom = p.nombre.toUpperCase();
    return cat.contains('MÓVIL') ||
        cat.contains('MOVIL') ||
        cat.contains('TIEMPO AIRE') ||
        nom.contains('RECARGA') ||
        nom.contains('TELCEL') ||
        nom.contains('MOVISTAR') ||
        nom.contains('AT&T') ||
        nom.contains('ATT');
  }

  static String? validarReferenciaLocal(String valor, ProductoModel? p) {
    final t = valor.trim();
    if (t.isEmpty) return 'Este campo es obligatorio.';
    if (t.contains(' ')) return 'No se permiten espacios en blanco.';
    if (soloCerosRegex.hasMatch(t)) return 'No puede consistir únicamente en ceros.';

    if (esRecarga(p)) {
      if (!telefono10Regex.hasMatch(t)) {
        return 'Para recargas ingresa exactamente 10 dígitos numéricos.';
      }
      if (todosIgualesRegex.hasMatch(t)) {
        return 'El número telefónico no puede tener todos los dígitos iguales.';
      }
      return null;
    }

    if (!referenciaServicioRegex.hasMatch(t)) {
      return 'La referencia debe tener entre 4 y 60 caracteres (letras, números, - o _, sin espacios).';
    }
    if (p?.regexReferencia != null && p!.regexReferencia!.isNotEmpty) {
      try {
        if (!RegExp(p.regexReferencia!).hasMatch(t)) {
          return p.ayudaReferencia ?? 'El formato no coincide con el requerido por el proveedor.';
        }
      } catch (_) {}
    }
    if (soloDigitosRegex.hasMatch(t) && t.length >= 6) {
      if (todosIgualesRegex.hasMatch(t)) {
        return 'Referencia inválida: no se permiten todos los dígitos iguales.';
      }
      if (t.endsWith('99999')) {
        return 'Referencia inválida: no superó la validación del dígito verificador.';
      }
    }
    return null;
  }
}
