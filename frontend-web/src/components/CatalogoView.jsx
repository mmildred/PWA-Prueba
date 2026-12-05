import React, { useState, useEffect } from 'react';
import { Search, Filter, RefreshCw, AlertCircle, ArrowRight, Zap, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { ProviderLogo } from '../utils/logos';
import { validarBusquedaSegura } from '../utils/validaciones';

export const CatalogoView = ({ onSelectService }) => {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [errorBusqueda, setErrorBusqueda] = useState(null);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('TODOS');

  const handleBusquedaChange = (val) => {
    const err = validarBusquedaSegura(val);
    setErrorBusqueda(err);
    if (val.length <= 60) {
      setBusqueda(val);
    }
  };

  const cargarProductos = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.obtenerProductos();
      setProductos(data);
    } catch (err) {
      setError(err.message || 'Error al obtener el catálogo de productos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  // Extraer categorías únicas
  const categorias = ['TODOS', ...new Set(productos.map((p) => p.categoria).filter(Boolean))];

  // Filtrado reactivo
  const productosFiltrados = productos.filter((p) => {
    const coincideCategoria =
      categoriaSeleccionada === 'TODOS' || p.categoria === categoriaSeleccionada;
    const coincideTexto =
      (p.nombre || '').toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.descripcion || '').toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.categoria || '').toLowerCase().includes(busqueda.toLowerCase());
    return coincideCategoria && coincideTexto;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Catálogo de Servicios y Pagos
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Consulta servicios y recargas disponibles integrados con las APIs de Gesto Pago.
          </p>
        </div>

        <button
          onClick={cargarProductos}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:border-sky-300 rounded-xl shadow-sm transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar Catálogo
        </button>
      </div>

      {/* Buscador y Filtros */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            maxLength={60}
            value={busqueda}
            onChange={(e) => handleBusquedaChange(e.target.value)}
            placeholder="Buscar por servicio (ej. CFE, Telcel, Telmex, Naturgy, Izzi)..."
            className={`w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
              errorBusqueda
                ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
                : 'border-slate-200 focus:ring-sky-500/20 focus:border-sky-500'
            }`}
          />
        </div>
        {errorBusqueda && (
          <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            {errorBusqueda}
          </p>
        )}

        {/* Pills de categorías */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categorias.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoriaSeleccionada(cat)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl whitespace-nowrap transition ${
                categoriaSeleccionada === cat
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Estado de Error */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
          <div className="flex-1">
            <p className="font-bold">Error al sincronizar con Gesto Pago</p>
            <p className="text-xs text-rose-600 mt-0.5">{error}</p>
          </div>
          <button
            onClick={cargarProductos}
            className="px-3 py-1 bg-white border border-rose-300 rounded-lg text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 animate-pulse space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-slate-200 rounded-xl" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
              </div>
              <div className="h-10 bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* Cuadrícula de Servicios */}
      {!loading && !error && (
        <>
          {productosFiltrados.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-slate-200">
              <p className="text-sm font-bold text-slate-700">No se encontraron servicios</p>
              <p className="text-xs text-slate-500 mt-1">
                Intenta ajustando los términos de búsqueda o seleccionando otra categoría.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {productosFiltrados.map((prod) => (
                <div
                  key={prod.id || prod.sku}
                  className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-sky-300 hover:shadow-md transition-all duration-200 flex flex-col justify-between group"
                >
                  <div>
                    {/* Fila superior: Logo y Categoría */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <ProviderLogo logo={prod.logo || prod.nombre} className="w-12 h-12 shrink-0 group-hover:scale-105 transition-transform" />
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        {prod.categoria || 'Servicio'}
                      </span>
                    </div>

                    {/* Nombre y Descripción */}
                    <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-sky-700 transition leading-snug">
                      {prod.nombre}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {prod.descripcion || 'Servicio de pago en línea integrado con Gesto Pago'}
                    </p>

                    {/* Información de Identificador y Precio */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-mono">ID: {prod.sku || prod.id}</span>
                        {prod.precio && Number(prod.precio) > 0 ? (
                          <span className="font-extrabold text-slate-900 text-sm">
                            ${Number(prod.precio).toFixed(2)} <span className="text-[10px] font-semibold text-slate-500">MXN</span>
                          </span>
                        ) : (
                          <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">
                            Monto de Recibo
                          </span>
                        )}
                      </div>

                      <span className="text-[10px] font-semibold text-slate-400">
                        {prod.tipoPago === 'FIJO' ? 'Monto Fijo' : 'Saldo Variable'}
                      </span>
                    </div>
                  </div>

                  {/* Botón de Selección */}
                  <button
                    onClick={() => onSelectService(prod.id || prod.sku)}
                    className="w-full mt-4 py-2 px-3 bg-brand-700 hover:bg-brand-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm shadow-brand-700/20"
                  >
                    Ingresar Referencia
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

    </div>
  );
};
