import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle, Download, Copy, Check, ShieldCheck } from 'lucide-react';
import { ProviderLogo } from '../utils/logos';
import { descargarComprobante } from '../utils/recibo';

export const DetalleTransaccionModal = ({ isOpen, onClose, transaccion }) => {
  const [copiado, setCopiado] = useState(false);

  if (!isOpen || !transaccion) return null;

  const copiarTexto = (t) => {
    navigator.clipboard.writeText(t);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const descargar = () => {
    descargarComprobante(transaccion);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
        
        {/* Cabecera */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <ProviderLogo logo={transaccion.idProducto || transaccion.nombreProducto} className="w-9 h-9" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Detalle de Transacción
              </h3>
              <p className="text-[10px] text-slate-500 font-mono">Folio: {transaccion.folio}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 space-y-4">
          
          <div className="text-center py-2">
            <span className={`inline-block text-[11px] font-bold px-3 py-1 rounded-full border ${
              transaccion.estatus === 'COMPLETADA'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : transaccion.estatus === 'PENDIENTE_CONCILIACION'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}>
              {transaccion.estatus}
            </span>
            <p className="text-2xl font-black text-slate-900 mt-2">
              ${Number(transaccion.monto).toFixed(2)} MXN
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{transaccion.nombreProducto || 'Pago de Servicio'}</p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Folio Transaccional:</span>
              <div className="flex items-center gap-1 font-mono font-bold text-slate-900">
                <span>{transaccion.folio}</span>
                <button 
                  onClick={() => copiarTexto(transaccion.folio)}
                  className="p-1 hover:bg-slate-200 rounded"
                >
                  {copiado ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-slate-400" />}
                </button>
              </div>
            </div>

            {transaccion.folioProveedor && (
              <div className="flex justify-between">
                <span className="text-slate-500">Folio Proveedor:</span>
                <span className="font-mono font-bold text-slate-800">{transaccion.folioProveedor}</span>
              </div>
            )}

            {transaccion.autorizacionProveedor && (
              <div className="flex justify-between">
                <span className="text-slate-500">Autorización:</span>
                <span className="font-mono font-bold text-emerald-700">{transaccion.autorizacionProveedor}</span>
              </div>
            )}

            <div className="flex justify-between">
              <span className="text-slate-500">Referencia:</span>
              <span className="font-mono font-semibold text-slate-800">{transaccion.referencia}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Cuenta de Débito:</span>
              <span className="font-mono text-slate-700">{transaccion.numeroCuenta}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Fecha y Hora:</span>
              <span className="text-slate-700">
                {transaccion.fechaHora ? new Date(transaccion.fechaHora).toLocaleString('es-MX') : 'Fecha no registrada'}
              </span>
            </div>

            {transaccion.saldoAnterior != null && (
              <div className="flex justify-between pt-2 border-t border-slate-200 text-slate-600">
                <span>Saldo Anterior:</span>
                <span>${Number(transaccion.saldoAnterior).toFixed(2)} MXN</span>
              </div>
            )}

            {transaccion.saldoPosterior != null && (
              <div className="flex justify-between font-bold text-slate-800">
                <span>Saldo Posterior:</span>
                <span className="text-emerald-700">${Number(transaccion.saldoPosterior).toFixed(2)} MXN</span>
              </div>
            )}

            {transaccion.motivoFalla && (
              <div className="pt-2 border-t border-slate-200 text-rose-700 font-medium">
                <span>Detalle: </span>
                <span>{transaccion.motivoFalla}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              onClick={descargar}
              className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Descargar Recibo
            </button>
            <button
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition text-center"
            >
              Cerrar
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
