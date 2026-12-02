import React, { useState, useEffect } from 'react';
import { 
  X, CheckCircle2, AlertTriangle, ArrowRight, ArrowLeft, ShieldCheck, 
  Wallet, Download, Copy, Check, ExternalLink, Loader2, RefreshCw 
} from 'lucide-react';
import { api } from '../services/api';
import { ProviderLogo } from '../utils/logos';
import { descargarComprobante } from '../utils/recibo';

export const PagoModal = ({ isOpen, onClose, producto, user, onPagoExitoso }) => {
  const [paso, setPaso] = useState('REFERENCIA'); // 'REFERENCIA' | 'CONFIRMACION' | 'PROCESANDO' | 'RESULTADO'
  const [referencia, setReferencia] = useState('');
  const [montoPersonalizado, setMontoPersonalizado] = useState('');
  
  // Estado de validación de referencia
  const [validandoRef, setValidandoRef] = useState(false);
  const [resultadoValidacion, setResultadoValidacion] = useState(null);
  const [errorValidacion, setErrorValidacion] = useState(null);

  // Estado del pago
  const [procesandoPago, setProcesandoPago] = useState(false);
  const [resultadoTx, setResultadoTx] = useState(null);
  const [errorPago, setErrorPago] = useState(null);

  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (producto) {
      setPaso('REFERENCIA');
      setReferencia('');
      setResultadoValidacion(null);
      setErrorValidacion(null);
      setResultadoTx(null);
      setErrorPago(null);
      setMontoPersonalizado(producto.precio && Number(producto.precio) > 0 ? String(producto.precio) : '');
    }
  }, [producto]);

  if (!isOpen || !producto || !user) return null;

  const montoFinal = Number(
    resultadoValidacion?.montoSugerido || 
    (producto.precio && Number(producto.precio) > 0 ? producto.precio : montoPersonalizado) || 
    0
  );

  const saldoDisponible = Number(user.saldo || 0);
  const saldoInsuficiente = montoFinal > saldoDisponible;
  const saldoPosterior = Math.max(0, saldoDisponible - montoFinal);

  // 1. Validar Referencia contra la API
  const handleValidarReferencia = async (e) => {
    if (e) e.preventDefault();
    if (!referencia.trim()) {
      setErrorValidacion('Por favor ingresa una referencia.');
      return;
    }

    setValidandoRef(true);
    setErrorValidacion(null);
    setResultadoValidacion(null);

    try {
      const resp = await api.validarReferencia(
        producto.id || producto.sku,
        producto.categoria,
        referencia.trim(),
        montoPersonalizado ? Number(montoPersonalizado) : undefined
      );

      if (resp.valida) {
        setResultadoValidacion(resp);
        if (resp.montoSugerido) {
          setMontoPersonalizado(String(resp.montoSugerido));
        }
      } else {
        setErrorValidacion(resp.mensaje || resp.motivoRechazo || 'La referencia no es válida.');
      }
    } catch (err) {
      setErrorValidacion(err.message || 'Error al conectar con el servicio de validación.');
    } finally {
      setValidandoRef(false);
    }
  };

  // 2. Ejecutar Pago
  const handleProcesarPago = async () => {
    if (saldoInsuficiente) {
      setErrorPago('Saldo insuficiente en la cuenta para realizar este pago.');
      return;
    }

    setPaso('PROCESANDO');
    setProcesandoPago(true);
    setErrorPago(null);

    try {
      const tx = await api.procesarPago({
        numeroCuenta: user.numeroCuenta,
        clienteId: user.clienteId,
        idServicio: producto.categoria || 'SERVICIOS',
        idProducto: producto.id || producto.sku,
        monto: montoFinal,
        referencia: referencia.trim()
      });

      setResultadoTx(tx);
      setPaso('RESULTADO');
      if (onPagoExitoso) {
        onPagoExitoso(tx);
      }
    } catch (err) {
      setErrorPago(err.message || 'Error al procesar la transacción.');
      setPaso('CONFIRMACION');
    } finally {
      setProcesandoPago(false);
    }
  };

  const copiarFolio = (texto) => {
    navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const descargarRecibo = () => {
    descargarComprobante(resultadoTx, {
      nombreProducto: resultadoTx?.nombreProducto || producto?.nombre,
      referencia,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden my-8">
        
        {/* Cabecera */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center gap-3">
            <ProviderLogo logo={producto.logo || producto.nombre} className="w-10 h-10 shrink-0" />
            <div>
              <span className="text-[10px] font-bold text-sky-600 uppercase tracking-widest block">
                {producto.categoria || 'Servicio'}
              </span>
              <h3 className="text-base font-extrabold text-slate-900 leading-tight">
                {producto.nombre}
              </h3>
            </div>
          </div>

          {paso !== 'PROCESANDO' && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Indicador de pasos */}
        <div className="px-6 pt-4 pb-2 bg-white">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
            <span className={paso === 'REFERENCIA' ? 'text-sky-600 font-extrabold' : resultadoValidacion ? 'text-emerald-600' : ''}>
              1. Referencia
            </span>
            <span className="h-0.5 w-8 bg-slate-200" />
            <span className={paso === 'CONFIRMACION' ? 'text-sky-600 font-extrabold' : ''}>
              2. Resumen
            </span>
            <span className="h-0.5 w-8 bg-slate-200" />
            <span className={paso === 'RESULTADO' ? 'text-sky-600 font-extrabold' : ''}>
              3. Comprobante
            </span>
          </div>
        </div>

        {/* ========================================================
            PASO 1: INGRESO Y VALIDACIÓN DE REFERENCIA
           ======================================================== */}
        {paso === 'REFERENCIA' && (
          <div className="p-6 space-y-4">
            
            {/* Ayuda de referencia según el proveedor */}
            <div className="bg-sky-50 border border-sky-100 p-3 rounded-2xl flex items-start gap-2.5 text-xs text-sky-800">
              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Información requerida</p>
                <p className="text-[11px] text-sky-700 mt-0.5">
                  {producto.ayudaReferencia || 'Ingresa el número de referencia o contrato que viene en tu recibo para validarlo ante el servicio.'}
                </p>
              </div>
            </div>

            {/* Error de validación */}
            {errorValidacion && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-800 animate-shake">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Referencia Inválida</p>
                  <p className="text-[11px] text-rose-600 mt-0.5">{errorValidacion}</p>
                </div>
              </div>
            )}

            {/* Éxito de validación */}
            {resultadoValidacion && resultadoValidacion.valida && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Referencia Verificada con Éxito</span>
                </div>
                <div className="text-[11px] text-emerald-900 bg-white/60 p-2.5 rounded-xl space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Titular:</span>
                    <span className="font-semibold">{resultadoValidacion.titular}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Concepto:</span>
                    <span className="font-semibold">{resultadoValidacion.concepto}</span>
                  </div>
                  {resultadoValidacion.fechaVencimiento && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Vencimiento:</span>
                      <span className="font-semibold">{resultadoValidacion.fechaVencimiento}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-emerald-100">
                    <span className="text-slate-700 font-bold">Importe a Pagar:</span>
                    <span className="font-extrabold text-emerald-700 text-sm">
                      ${Number(resultadoValidacion.montoSugerido || 0).toFixed(2)} MXN
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Formulario de Referencia */}
            <form onSubmit={handleValidarReferencia} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Referencia / Número de Servicio / Contrato
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={referencia}
                    onChange={(e) => {
                      setReferencia(e.target.value);
                      setResultadoValidacion(null);
                      setErrorValidacion(null);
                    }}
                    placeholder={`ej. ${producto.longitudReferencia === 10 ? '5512345678' : '012345678901'}`}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                  {resultadoValidacion && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Longitud esperada: {producto.longitudReferencia || 'Variable'} caracteres
                </span>
              </div>

              {/* Si es servicio variable y no se ha validado monto, permitir editar monto */}
              {producto.tipoPago === 'VARIABLE' && !resultadoValidacion && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Importe a Pagar ($ MXN)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1.00"
                    max="50000.00"
                    value={montoPersonalizado}
                    onChange={(e) => setMontoPersonalizado(e.target.value)}
                    placeholder="ej. 350.00"
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>
              )}

              {/* Botón de Validar o Continuar */}
              {!resultadoValidacion ? (
                <button
                  type="submit"
                  disabled={validandoRef || !referencia.trim()}
                  className="w-full py-2.5 bg-brand-700 hover:bg-brand-800 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 shadow-sm"
                >
                  {validandoRef ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Consultando con el servicio...
                    </>
                  ) : (
                    <>
                      Validar Referencia
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPaso('CONFIRMACION')}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20"
                >
                  Continuar al Resumen de Pago
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </form>

          </div>
        )}

        {/* ========================================================
            PASO 2: RESUMEN Y CONFIRMACIÓN EXPLÍCITA
           ======================================================== */}
        {paso === 'CONFIRMACION' && (
          <div className="p-6 space-y-4">
            
            {errorPago && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-800">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Error en la transacción</p>
                  <p className="text-[11px] text-rose-600 mt-0.5">{errorPago}</p>
                </div>
              </div>
            )}

            {/* Recibo Resumen */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="text-center pb-3 border-b border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total a debitar</span>
                <p className="text-3xl font-black text-slate-900 mt-0.5">
                  ${montoFinal.toFixed(2)} <span className="text-xs font-semibold text-slate-500">MXN</span>
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Proveedor:</span>
                  <span className="font-bold text-slate-800">{producto.nombre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Referencia:</span>
                  <span className="font-mono font-bold text-slate-800">{referencia}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cuenta de Origen:</span>
                  <span className="font-mono font-semibold text-slate-700">{user.numeroCuenta}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Saldo Disponible:</span>
                  <span className="font-semibold text-slate-700">${saldoDisponible.toFixed(2)} MXN</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold">
                  <span className="text-slate-700">Saldo Final Estimado:</span>
                  <span className={saldoInsuficiente ? 'text-rose-600' : 'text-emerald-700'}>
                    ${saldoPosterior.toFixed(2)} MXN
                  </span>
                </div>
              </div>
            </div>

            {saldoInsuficiente && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Tu saldo actual no es suficiente para cubrir este importe.</span>
              </div>
            )}

            {/* Botones de acción */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPaso('REFERENCIA')}
                className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                Modificar
              </button>

              <button
                type="button"
                disabled={saldoInsuficiente || procesandoPago}
                onClick={handleProcesarPago}
                className="flex-1 py-2.5 bg-brand-700 hover:bg-brand-800 disabled:opacity-50 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-700/20 transition flex items-center justify-center gap-2"
              >
                Confirmar y Pagar
                <Check className="w-4 h-4" />
              </button>
            </div>

          </div>
        )}

        {/* ========================================================
            PASO 3: PROCESANDO PAGO CON GESTO PAGO
           ======================================================== */}
        {paso === 'PROCESANDO' && (
          <div className="p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-sky-50 border-4 border-sky-100 border-t-sky-600 animate-spin mx-auto" />
            <h4 className="text-base font-bold text-slate-900">Procesando pago con Gesto Pago</h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Estamos debitando preventivamente el saldo y comunicando de forma segura con la pasarela externa. Por favor no cierres esta ventana.
            </p>
          </div>
        )}

        {/* ========================================================
            PASO 4: RESULTADO Y COMPROBANTE DIGITAL
           ======================================================== */}
        {paso === 'RESULTADO' && resultadoTx && (
          <div className="p-6 space-y-5" id="recibo-impresion">
            
            {resultadoTx.estatus === 'COMPLETADA' ? (
              <div className="text-center">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  TRANSACCIÓN EXITOSA
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">
                  ¡Pago Aplicado Correctamente!
                </h3>
                <p className="text-xs text-slate-500">
                  El proveedor ha recibido y confirmado tu pago de servicio.
                </p>
              </div>
            ) : resultadoTx.estatus === 'PENDIENTE_CONCILIACION' ? (
              <div className="text-center">
                <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  PENDIENTE DE CONCILIACIÓN
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">
                  Pago en Verificación
                </h3>
                <p className="text-xs text-slate-500">
                  La pasarela externa no confirmó de inmediato. Tu saldo está retenido de forma segura mientras se concilia.
                </p>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  TRANSACCIÓN RECHAZADA
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">
                  No se pudo aplicar el pago
                </h3>
                <p className="text-xs text-slate-500">
                  {resultadoTx.mensaje || resultadoTx.motivoFalla || 'Rechazado por el proveedor.'} Tu saldo fue reintegrado automáticamente.
                </p>
              </div>
            )}

            {/* Recuadro de Comprobante Oficial */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90 text-xs space-y-2.5">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Folio de Operación:</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono font-bold text-slate-900 text-[11px]">{resultadoTx.folio}</span>
                  <button 
                    onClick={() => copiarFolio(resultadoTx.folio)}
                    title="Copiar folio"
                    className="p-1 hover:bg-slate-200 rounded"
                  >
                    {copiado ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                  </button>
                </div>
              </div>

              {resultadoTx.folioProveedor && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Folio Proveedor:</span>
                  <span className="font-mono font-bold text-slate-800">{resultadoTx.folioProveedor}</span>
                </div>
              )}

              {resultadoTx.autorizacionProveedor && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Autorización:</span>
                  <span className="font-mono font-bold text-emerald-700">{resultadoTx.autorizacionProveedor}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="text-slate-500">Servicio Pagado:</span>
                <span className="font-bold text-slate-900">{resultadoTx.nombreProducto || producto.nombre}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Referencia:</span>
                <span className="font-mono text-slate-800">{referencia}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Monto Aplicado:</span>
                <span className="font-bold text-slate-900">${Number(resultadoTx.monto).toFixed(2)} MXN</span>
              </div>

              {resultadoTx.saldoPosterior != null && (
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-slate-700">
                  <span>Nuevo Saldo Disponible:</span>
                  <span className="text-emerald-700">${Number(resultadoTx.saldoPosterior).toFixed(2)} MXN</span>
                </div>
              )}
            </div>

            {/* Botones de pie */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={descargarRecibo}
                className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                Descargar Recibo
              </button>

              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-sm text-center"
              >
                Cerrar y Volver
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
