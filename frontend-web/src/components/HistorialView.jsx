import React, { useState } from 'react';
import { History, Search, RefreshCw, Eye, AlertCircle, ArrowUpRight } from 'lucide-react';
import { ProviderLogo } from '../utils/logos';

export const HistorialView = ({ transacciones = [], loading, onRefresh, onVerDetalle, onIrCatalogo }) => {
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstatus, setFiltroEstatus] = useState('TODOS');

  const transaccionesFiltradas = transacciones.filter((tx) => {
    const coincideEstatus = filtroEstatus === 'TODOS' || tx.estatus === filtroEstatus;
    const q = busqueda.toLowerCase();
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
            Registro de todas tus operaciones financieras con folio único y estado ante el proveedor.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:border-sky-300 rounded-xl shadow-sm transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar Historial
        </button>
      </div>

      {/* Buscador y Filtros de Estatus */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por servicio, folio o referencia..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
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
              {est === 'PENDIENTE_CONCILIACION' ? 'PENDIENTES' : est}
            </button>
          ))}
        </div>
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
            {busqueda || filtroEstatus !== 'TODOS'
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
                          <span className="text-[10px] text-slate-400 font-mono">Folio: {tx.folio?.substring(0, 13)}...</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-medium text-slate-700">
                      {tx.referencia}
                    </td>

                    <td className="py-3.5 px-4 text-slate-500">
                      {tx.fechaHora ? new Date(tx.fechaHora).toLocaleString('es-MX') : 'Reciente'}
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-slate-900">
                      ${Number(tx.monto).toFixed(2)} MXN
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        tx.estatus === 'COMPLETADA'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : tx.estatus === 'PENDIENTE_CONCILIACION'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {tx.estatus}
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
