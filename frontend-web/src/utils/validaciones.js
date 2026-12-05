// ============================================================================
// Reglas oficiales de validación para la Plataforma Gesto Pago
// ============================================================================

export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
export const OTP_REGEX = /^[0-9]{6}$/;
export const NOMBRE_REGEX = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{2,62}$/;
export const CURP_REGEX = /^[A-Z]{4}[0-9]{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9][0-9]$/;
export const RFC_REGEX = /^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/;
export const TELEFONO_10_REGEX = /^[0-9]{10}$/;
export const SOLO_CEROS_REGEX = /^0+$/;
export const CLAVE_ENTIDAD_REGEX = /^[0-9]{2}$/;
export const CP_REGEX = /^[0-9]{5}$/;
export const MONTO_DECIMAL_REGEX = /^\d{1,10}(\.\d{1,2})?$/;
export const SEARCH_SAFE_REGEX = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .,&\-_/#()]*$/;
export const REFERENCIA_SERVICIO_REGEX = /^[A-Za-z0-9\-_]{4,60}$/;
export const SOLO_DIGITOS_REGEX = /^\d+$/;
export const TODOS_IGUALES_REGEX = /^(\d)\1+$/;

export const evaluarPasswordFuerte = (password = '') => ({
  longitud: password.length >= 12 && password.length <= 100,
  mayuscula: /[A-Z]/.test(password),
  minuscula: /[a-z]/.test(password),
  numero: /\d/.test(password),
  especial: /[@$!%*?&.#_-]/.test(password),
});

export const esPasswordFuerte = (password = '') => {
  const r = evaluarPasswordFuerte(password);
  return r.longitud && r.mayuscula && r.minuscula && r.numero && r.especial;
};

export const validarCorreo = (correo = '') => {
  const t = correo.trim();
  if (!t) return 'El correo electrónico es obligatorio.';
  if (t.length > 100 || !EMAIL_REGEX.test(t)) {
    return 'Ingresa un correo electrónico válido (máx. 100 caracteres).';
  }
  return null;
};

export const validarNombre = (valor = '', etiqueta = 'El campo', obligatorio = true) => {
  const t = valor.trim();
  if (!t) return obligatorio ? `${etiqueta} es obligatorio.` : null;
  if (!NOMBRE_REGEX.test(t)) {
    return `${etiqueta} debe tener entre 2 y 62 caracteres (solo letras, acentos, Ñ y espacios).`;
  }
  return null;
};

export const validarFechaRealISO = (fechaStr = '') => {
  if (!fechaStr || !/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) return false;
  const [y, m, d] = fechaStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
};

export const getRangoFechaNacimiento = () => {
  const hoy = new Date();
  const maxDate = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate());
  const minDate = new Date(hoy.getFullYear() - 120, hoy.getMonth(), hoy.getDate());
  const fmt = (dt) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  return { min: fmt(minDate), max: fmt(maxDate) };
};

export const validarFechaNacimiento = (fechaStr = '') => {
  if (!fechaStr) return 'La fecha de nacimiento es obligatoria.';
  if (!validarFechaRealISO(fechaStr)) return 'Ingresa una fecha real de calendario (AAAA-MM-DD).';
  const [y, m, d] = fechaStr.split('-').map(Number);
  const nac = new Date(y, m - 1, d);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  if (nac >= hoy) return 'La fecha de nacimiento debe estar en el pasado.';

  let edad = hoy.getFullYear() - nac.getFullYear();
  const mesDiff = hoy.getMonth() - nac.getMonth();
  if (mesDiff < 0 || (mesDiff === 0 && hoy.getDate() < nac.getDate())) {
    edad--;
  }
  if (edad < 18) return 'Debes ser mayor de 18 años para registrarte.';
  if (edad > 120) return 'La edad no puede ser mayor a 120 años.';
  return null;
};

export const validarTelefono10 = (tel = '', etiqueta = 'El teléfono', obligatorio = true) => {
  const t = tel.trim();
  if (!t) return obligatorio ? `${etiqueta} es obligatorio.` : null;
  if (!TELEFONO_10_REGEX.test(t) || SOLO_CEROS_REGEX.test(t)) {
    return `${etiqueta} debe tener exactamente 10 dígitos numéricos y no solo ceros.`;
  }
  return null;
};

export const validarMontoDecimal = (valorStr = '', etiqueta = 'El monto') => {
  const s = String(valorStr ?? '').trim();
  if (!s) return `${etiqueta} es obligatorio.`;
  if (!MONTO_DECIMAL_REGEX.test(s)) {
    return `${etiqueta} debe ser un decimal válido (máx. 1 punto y 2 decimales).`;
  }
  if (Number(s) < 0.01) {
    return `${etiqueta} debe ser mayor o igual a $0.01.`;
  }
  return null;
};

export const validarBusquedaSegura = (texto = '') => {
  if (!texto) return null;
  if (texto.length > 60) return 'La búsqueda no puede exceder 60 caracteres.';
  if (!SEARCH_SAFE_REGEX.test(texto)) {
    return 'Búsqueda bloqueada: contiene caracteres no permitidos (como <, >, ;).';
  }
  return null;
};

export const esRecargaProducto = (producto) => {
  if (!producto) return false;
  const cat = (producto.categoria || '').toUpperCase();
  const nom = (producto.nombre || '').toUpperCase();
  return (
    cat.includes('MÓVIL') ||
    cat.includes('MOVIL') ||
    cat.includes('TIEMPO AIRE') ||
    nom.includes('RECARGA') ||
    nom.includes('TELCEL') ||
    nom.includes('MOVISTAR') ||
    nom.includes('AT&T') ||
    nom.includes('ATT')
  );
};

export const validarReferenciaLocal = (valor = '', producto) => {
  const t = valor.trim();
  if (!t) return 'Este campo es obligatorio.';
  if (/\s/.test(t)) return 'No se permiten espacios en blanco.';
  if (SOLO_CEROS_REGEX.test(t)) return 'No puede consistir únicamente en ceros.';

  if (esRecargaProducto(producto)) {
    if (!TELEFONO_10_REGEX.test(t)) {
      return 'El número telefónico debe tener exactamente 10 dígitos numéricos.';
    }
    if (TODOS_IGUALES_REGEX.test(t)) {
      return 'El teléfono no puede tener todos los dígitos iguales.';
    }
    return null;
  }

  if (!REFERENCIA_SERVICIO_REGEX.test(t)) {
    return 'La referencia debe tener entre 4 y 60 caracteres (letras, números, - o _, sin espacios).';
  }

  if (producto?.regexReferencia) {
    try {
      const rx = new RegExp(producto.regexReferencia);
      if (!rx.test(t)) {
        return producto.ayudaReferencia || 'El formato no coincide con el solicitado por el proveedor.';
      }
    } catch {}
  }

  if (SOLO_DIGITOS_REGEX.test(t) && t.length >= 6) {
    if (TODOS_IGUALES_REGEX.test(t)) {
      return 'Referencia inválida: todos los dígitos son iguales.';
    }
    if (t.endsWith('99999')) {
      return 'Referencia inválida: no supera la regla de dígito verificador.';
    }
  }
  return null;
};

export const precalcularCurpSugerida = ({
  nombre = '',
  apellidoPaterno = '',
  apellidoMaterno = '',
  fechaNacimiento = '',
  sexo = 'H',
  codigoEntidadCurp = 'DF',
}) => {
  const limpiar = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z]/g, '');

  const ap = limpiar(apellidoPaterno);
  const am = limpiar(apellidoMaterno);
  const nom = limpiar(nombre);
  if (ap.length < 2 || nom.length < 1 || !validarFechaRealISO(fechaNacimiento)) return '';

  const primeraVocal = (ap.slice(1).match(/[AEIOU]/) || ['X'])[0];
  const primeraCons = (s) => (s.slice(1).match(/[BCDFGHJKLMNPQRSTVWXYZ]/) || ['X'])[0];

  const [yyyy, mm, dd] = fechaNacimiento.split('-');
  const yy = yyyy.slice(2);
  const gen = sexo === 'M' || sexo === 'Mujer' ? 'M' : 'H';
  const ent = (codigoEntidadCurp || 'DF').toUpperCase().slice(0, 2);

  return (
    ap[0] +
    primeraVocal +
    (am[0] || 'X') +
    nom[0] +
    yy +
    mm +
    dd +
    gen +
    ent +
    primeraCons(ap) +
    primeraCons(am || 'XX') +
    primeraCons(nom) +
    '01'
  );
};
