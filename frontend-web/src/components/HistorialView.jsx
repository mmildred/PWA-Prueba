import React, { useState } from 'react';
import { History, Search, RefreshCw, Eye, AlertCircle, ArrowUpRight, Calendar } from 'lucide-react';
import { ProviderLogo } from '../utils/logos';
import { validarBusquedaSegura, validarFechaRealISO } from '../utils/validaciones';

export const HistorialView = ({ transacciones = [], loading, onRefresh, onVerDetalle, onIrCatalogo }) => {
  const [busqueda, setBusqueda] = useState('');
  const [errorBusqueda, setErrorBusqueda] = useState(null);
  const [filtroEstatus, setFiltroEstatus] = useState('TODOS');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [errorFechas, setErrorFechas] = useState(null);

  const handleBusqueda = (val) => {
    setErrorBusqueda(validarBusquedaSegura(val));
    if (val.length <= 60) setBusqueda(val);
  };

  const aplicarFiltroFechas = () => {
    setErrorFechas(null);
    if (desde && !validarFechaRealISO(desde)) {
      setErrorFechas('Fecha "Desde" inválida (usa una fecha real de calendario AAAA-MM-DD).');
      return;
    }
    if (hasta && !validarFechaRealISO(hasta)) {
      setErrorFechas('Fecha "Hasta" inválida (usa una fecha real de calendario AAAA-MM-DD).');
      return;
    }
    if (desde && hasta && hasta < desde) {
      setErrorFechas('La fecha "Hasta" debe ser mayor o igual a la fecha "Desde".');
      return;
    }
    onRefresh({ desde, hasta });
  };

  const limpiarFechas = () => {
    setDesde('');
    setHasta('');
    setErrorFechas(null);
    onRefresh({ desde: '', hasta: '' });
  };

  const transaccionesFiltradas = transacciones.filter((tx) => {
    const coincideEstatus = filtroEstatus === 'TODOS' || tx.estatus === filtroEstatus;
    const q = errorBusqueda ? '' : busqueda.toLowerCase();
    const coincideTexto =
      (tx.nombreProducto || '').toLowerCase().includes(q) ||
      (tx.referencia || '').toLowerCase().includes(q) ||
      (tx.folio || '').toLowerCase().includes(q) ||
      (tx.folioProveedor || '').toLowerCase().includes(q);
    return coincideEstatus && coincideTexto;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Historial de Pagos y Transacciones
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Registro exclusivo de tus operaciones autenticadas con folio único y filtro por fechas.
          </p>
        </div>

        <button
          onClick={() => onRefresh({ desde, hasta })}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:border-sky-300 rounded-xl shadow-sm transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar Historial
        </button>
      </div>

      {/* Buscador, Filtros de Fecha y Estatus */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              maxLength={60}
              value={busqueda}
              onChange={(e) => handleBusqueda(e.target.value)}
              placeholder="Buscar por servicio, folio o referencia..."
              className={`w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
                errorBusqueda
                  ? 'border-rose-400 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:ring-sky-500/20 focus:border-sky-500'
              }`}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {['TODOS', 'COMPLETADA', 'RECHAZADA', 'PENDIENTE_CONCILIACION'].map((est) => (
              <button
                key={est}
                onClick={() => setFiltroEstatus(est)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl whitespace-nowrap transition ${
                  filtroEstatus === est
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {est === 'PENDIENTE_CONCILIACION' ? 'POR CONFIRMAR' : est}
              </button>
            ))}
          </div>
        </div>

        {errorBusqueda && (
          <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            {errorBusqueda}
          </p>
        )}

        {/* Filtro por fechas Desde / Hasta */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-end gap-2.5 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Desde (AAAA-MM-DD)
            </label>
            <input
              type="date"
              value={desde}
              onChange={(e) => {
                setDesde(e.target.value);
                setErrorFechas(null);
              }}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Hasta (AAAA-MM-DD)
            </label>
            <input
              type="date"
              value={hasta}
              min={desde || undefined}
              onChange={(e) => {
                setHasta(e.target.value);
                setErrorFechas(null);
              }}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <button
            type="button"
            onClick={aplicarFiltroFechas}
            className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-lg transition"
          >
            Filtrar Fechas
          </button>
          {(desde || hasta) && (
            <button
              type="button"
              onClick={limpiarFechas}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold rounded-lg transition"
            >
              Limpiar
            </button>
          )}
        </div>

        {errorFechas && (
          <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            {errorFechas}
          </p>
        )}
      </div>

      {/* Listado de Transacciones */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 animate-pulse h-20" />
          ))}
        </div>
      ) : transaccionesFiltradas.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-200">
          <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No hay transacciones registradas</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            {busqueda || filtroEstatus !== 'TODOS' || desde || hasta
              ? 'No se encontraron resultados con los filtros actuales.'
              : 'Cuando realices pagos de luz, agua, telefonía o recargas, podrás consultar aquí tus comprobantes.'}
          </p>
          {onIrCatalogo && (
            <button
              onClick={onIrCatalogo}
              className="mt-4 inline-flex items-center gap-2 bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold py-2 px-4 rounded-xl shadow-sm transition"
            >
              Pagar un Servicio Ahora
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Servicio / Proveedor</th>
                  <th className="py-3.5 px-4">Referencia</th>
                  <th className="py-3.5 px-4">Fecha y Hora</th>
                  <th className="py-3.5 px-4">Importe</th>
                  <th className="py-3.5 px-4">Estatus</th>
                  <th className="py-3.5 px-4 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transaccionesFiltradas.map((tx) => (
                  <tr key={tx.folio} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <ProviderLogo logo={tx.idProducto || tx.nombreProducto} className="w-9 h-9 shrink-0" />
                        <div>
                          <p className="font-bold text-slate-900">{tx.nombreProducto || 'Pago de Servicio'}</p>
                          <span className="text-[10px] text-slate-400 font-mono">
                            Folio: {tx.folio?.substring(0, 13)}...
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-medium text-slate-700">{tx.referencia}</td>

                    <td className="py-3.5 px-4 text-slate-500">
                      {tx.fechaHora ? new Date(tx.fechaHora).toLocaleString('es-MX') : 'Reciente'}
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-slate-900">
                      ${Number(tx.monto).toFixed(2)} MXN
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          tx.estatus === 'COMPLETADA'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : tx.estatus === 'PENDIENTE_CONCILIACION'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {tx.estatus === 'COMPLETADA'
                          ? 'APLICADO'
                          : tx.estatus === 'PENDIENTE_CONCILIACION'
                          ? 'POR CONFIRMAR'
                          : tx.estatus}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => onVerDetalle(tx)}
                        className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition"
                        title="Ver comprobante completo"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
