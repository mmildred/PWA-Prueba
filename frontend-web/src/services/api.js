const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'https://pwa-prueba-m67y.onrender.com';

const getAuthHeaders = () => {
  const token = localStorage.getItem('gestopago_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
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

export const api = {
  // Autenticación
  login: async (identificador, password) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identificador, password }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || 'Error al iniciar sesión');
    }
    if (data.token) {
      localStorage.setItem('gestopago_token', data.token);
      localStorage.setItem('gestopago_user', JSON.stringify(data));
    }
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
      throw new Error(data.mensaje || 'Error al registrar usuario');
    }
    if (data.token) {
      localStorage.setItem('gestopago_token', data.token);
      localStorage.setItem('gestopago_user', JSON.stringify(data));
    }
    return data;
  },

  obtenerSesion: async () => {
    const token = localStorage.getItem('gestopago_token');
    if (!token) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        localStorage.removeItem('gestopago_token');
        localStorage.removeItem('gestopago_user');
        return null;
      }
      const data = await parseJsonSafe(res);
      localStorage.setItem('gestopago_user', JSON.stringify(data));
      return data;
    } catch {
      return null;
    }
  },

  logout: () => {
    localStorage.removeItem('gestopago_token');
    localStorage.removeItem('gestopago_user');
  },

  // Catálogo de Productos
  obtenerProductos: async () => {
    const res = await fetch(`${API_BASE_URL}/productos`, {
      headers: getAuthHeaders(),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || 'Error al consultar catálogo');
    }
    return data.productos || [];
  },

  // Validación de Referencias
  validarReferencia: async (idProducto, idServicio, referencia, monto) => {
    const res = await fetch(`${API_BASE_URL}/referencias/validar`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ idProducto, idServicio, referencia, monto }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || 'Error al validar referencia');
    }
    return data;
  },

  // Transacciones y Pagos
  procesarPago: async (payload) => {
    const idempotencyKey = `TX-WEB-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    const res = await fetch(`${API_BASE_URL}/transacciones/pagar`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        ...payload,
        idempotencyKey,
      }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || 'Error al procesar pago');
    }
    return data;
  },

  obtenerHistorial: async (clienteId) => {
    const res = await fetch(`${API_BASE_URL}/transacciones/cliente/${clienteId}`, {
      headers: getAuthHeaders(),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || 'Error al obtener historial');
    }
    return Array.isArray(data) ? data : [];
  },

  obtenerTransaccion: async (folio) => {
    const res = await fetch(`${API_BASE_URL}/transacciones/${folio}`, {
      headers: getAuthHeaders(),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.mensaje || 'Transacción no encontrada');
    }
    return data;
  },
};
