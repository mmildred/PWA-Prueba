const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'https://pwa-prueba-m67y.onrender.com';

let refreshPromise = null; // Single-flight refresh ante 401

const getAuthHeaders = (extra = {}) => {
  const token = localStorage.getItem('gestopago_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
};

const guardarSesion = (data) => {
  if (data.token) {
    localStorage.setItem('gestopago_token', data.token);
    const expiresInSec = Number(data.expiresIn || 300);
    localStorage.setItem('gestopago_token_exp', String(Date.now() + expiresInSec * 1000));
  }
  if (data.refreshToken) {
    localStorage.setItem('gestopago_refresh_token', data.refreshToken);
  }
  localStorage.setItem('gestopago_user', JSON.stringify(data));
};

const limpiarSesion = () => {
  localStorage.removeItem('gestopago_token');
  localStorage.removeItem('gestopago_refresh_token');
  localStorage.removeItem('gestopago_token_exp');
  localStorage.removeItem('gestopago_user');
};

const parseJsonSafe = async (res) => {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {
      mensaje:
        res.status >= 500
          ? 'El servidor se está iniciando en Render. Intenta de nuevo en unos segundos.'
          : 'Respuesta inesperada del servidor.',
    };
  }
};

// Single-flight refresh token rotatorio ante 401
const ejecutarRefreshSingleFlight = async () => {
  if (refreshPromise) return refreshPromise;
  const rt = localStorage.getItem('gestopago_refresh_token');
  if (!rt) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      });
      if (!res.ok) {
        limpiarSesion();
        return null;
      }
      const data = await parseJsonSafe(res);
      guardarSesion(data);
      return data;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

const fetchConAuth = async (url, options = {}) => {
  const extraHeaders = options.headers || {};
  let res = await fetch(url, {
    ...options,
    headers: getAuthHeaders(extraHeaders),
  });

  // Nunca reintentar automáticamente una solicitud con X-Confirmation-Token (un solo uso)
  const tieneTokenUnSoloUso = Boolean(extraHeaders['X-Confirmation-Token']);
  if (res.status === 401 && !tieneTokenUnSoloUso && localStorage.getItem('gestopago_refresh_token')) {
    const renovado = await ejecutarRefreshSingleFlight();
    if (renovado?.token) {
      res = await fetch(url, {
        ...options,
        headers: getAuthHeaders(extraHeaders),
      });
    }
  }
  return res;
};

export const api = {
  // Autenticación
  login: async (identificador, password) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identificador: identificador.trim(), password }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      const err = new Error(data.mensaje || data.message || 'Error al iniciar sesión');
      err.status = res.status;
      err.code = data.code;
      throw err;
    }
    guardarSesion(data);
    return data;
  },

  registro: async (datos) => {
    const res = await fetch(`${API_BASE_URL}/auth/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      const err = new Error(data.mensaje || data.message || 'Error al registrar usuario');
      err.status = res.status;
      err.code = data.code;
      throw err;
    }
    guardarSesion(data);
    return data;
  },

  refrescarSesion: async () => {
    const data = await ejecutarRefreshSingleFlight();
    if (!data) throw new Error('No se pudo renovar la sesión. Inicia sesión nuevamente.');
    return data;
  },

  obtenerExpiracionMs: () => Number(localStorage.getItem('gestopago_token_exp') || 0),

  // OTP 2FA / Verificación de correo
  enviarOtp: async (correo, proposito = 'LOGIN_2FA') => {
    const res = await fetch(`${API_BASE_URL}/auth/otp/enviar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: correo.trim(), proposito }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.mensaje || data.message || 'Error al enviar código OTP');
    return data;
  },

  verificarOtp: async (correo, codigo, proposito = 'LOGIN_2FA') => {
    const res = await fetch(`${API_BASE_URL}/auth/otp/verificar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: correo.trim(), codigo: codigo.trim(), proposito }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.mensaje || data.message || 'Código OTP inválido');
    return data;
  },

  obtenerSesion: async () => {
    const token = localStorage.getItem('gestopago_token');
    if (!token) return null;
    try {
      const res = await fetchConAuth(`${API_BASE_URL}/auth/me`);
      if (!res.ok) {
        limpiarSesion();
        return null;
      }
      const data = await parseJsonSafe(res);
      localStorage.setItem('gestopago_user', JSON.stringify(data));
      return data;
    } catch {
      return null;
    }
  },

  actualizarPerfil: async (datos) => {
    const res = await fetchConAuth(`${API_BASE_URL}/auth/perfil`, {
      method: 'PATCH',
      body: JSON.stringify(datos),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || data.message || 'Error al actualizar el perfil');
    }
    localStorage.setItem('gestopago_user', JSON.stringify(data));
    return data;
  },

  logout: () => {
    const rt = localStorage.getItem('gestopago_refresh_token');
    if (rt) {
      fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      }).catch(() => {});
    }
    limpiarSesion();
  },

  // Catálogos de Onboarding y Perfil
  obtenerCatalogo: async (nombre) => {
    const res = await fetch(`${API_BASE_URL}/catalogos/${nombre}`);
    if (!res.ok) return [];
    return res.json();
  },

  // Catálogo de Productos
  obtenerProductos: async (search = '') => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    const res = await fetchConAuth(`${API_BASE_URL}/productos${qs}`);
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || data.message || 'Error al consultar catálogo');
    }
    return data.productos || [];
  },

  // Validación de Referencias
  validarReferencia: async (idProducto, idServicio, referencia, monto) => {
    const body = { idProducto, idServicio, referencia };
    if (monto !== undefined && monto !== null && monto !== '') {
      body.monto = Number(monto);
    }
    const res = await fetchConAuth(`${API_BASE_URL}/referencias/validar`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || data.message || 'Error al validar referencia');
    }
    return data;
  },

  // Token de confirmación fuerte (TTL 120s, un solo uso)
  generarTokenConfirmacion: async () => {
    const res = await fetchConAuth(`${API_BASE_URL}/transacciones/confirmacion-token`, {
      method: 'POST',
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || data.message || 'No se pudo generar el token de confirmación');
    }
    return data.confirmationToken;
  },

  // Transacciones y Pagos
  procesarPago: async (payload, confirmationToken) => {
    const idempotencyKey = `TX-WEB-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    const res = await fetchConAuth(`${API_BASE_URL}/transacciones/pagar`, {
      method: 'POST',
      headers: confirmationToken ? { 'X-Confirmation-Token': confirmationToken } : {},
      body: JSON.stringify({
        ...payload,
        monto: Number(payload.monto),
        idempotencyKey,
      }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      const err = new Error(data.mensaje || data.message || 'Error al procesar pago');
      err.status = res.status;
      err.code = data.code;
      throw err;
    }
    return data;
  },

  obtenerHistorial: async (clienteId, { desde = '', hasta = '' } = {}) => {
    const params = new URLSearchParams();
    if (desde) params.set('desde', desde);
    if (hasta) params.set('hasta', hasta);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetchConAuth(`${API_BASE_URL}/transacciones/cliente/${clienteId}${qs}`);
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || data.message || 'Error al obtener historial');
    }
    return Array.isArray(data) ? data : [];
  },

  obtenerTransaccion: async (folio) => {
    const res = await fetchConAuth(`${API_BASE_URL}/transacciones/${folio}`);
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || data.message || 'Transacción no encontrada');
    }
    return data;
  },
};
