import React, { useState, useEffect } from 'react';
import {
  X, CheckCircle2, AlertTriangle, ArrowRight, ArrowLeft, ShieldCheck,
  Download, Copy, Check, Loader2, RefreshCw, Fingerprint
} from 'lucide-react';
import { api } from '../services/api';
import { ProviderLogo } from '../utils/logos';
import { descargarComprobante } from '../utils/recibo';
import {
  esRecargaProducto,
  validarReferenciaLocal,
  validarMontoDecimal,
} from '../utils/validaciones';

export const PagoModal = ({ isOpen, onClose, producto, user, onPagoExitoso }) => {
  const [paso, setPaso] = useState('REFERENCIA'); // 'REFERENCIA' | 'CONFIRMACION' | 'PROCESANDO' | 'RESULTADO'
  const [referencia, setReferencia] = useState('');
  const [montoPersonalizado, setMontoPersonalizado] = useState('');

  // Estado de validación de referencia (TTL 300s)
  const [validandoRef, setValidandoRef] = useState(false);
  const [resultadoValidacion, setResultadoValidacion] = useState(null);
  const [errorValidacion, setErrorValidacion] = useState(null);

  // Estado del pago y actualización de estatus
  const [procesandoPago, setProcesandoPago] = useState(false);
  const [actualizandoEstado, setActualizandoEstado] = useState(false);
  const [resultadoTx, setResultadoTx] = useState(null);
  const [errorPago, setErrorPago] = useState(null);
  const [confirmacionExplicita, setConfirmacionExplicita] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (producto) {
      setPaso('REFERENCIA');
      setReferencia('');
      setResultadoValidacion(null);
      setErrorValidacion(null);
      setResultadoTx(null);
      setErrorPago(null);
      setConfirmacionExplicita(false);
      setMontoPersonalizado(producto.precio && Number(producto.precio) > 0 ? String(producto.precio) : '');
    }
  }, [producto]);

  if (!isOpen || !producto || !user) return null;

  const esRecarga = esRecargaProducto(producto);
  const esPrecioFijo = producto.tipoPago === 'FIJO' && producto.precio && Number(producto.precio) > 0;

  const montoFinal = Number(
    esPrecioFijo
      ? producto.precio
      : montoPersonalizado || resultadoValidacion?.montoSugerido || 0
  );

  const saldoDisponible = Number(user.saldo || 0);
  const limiteOperacion = user.montoOperacionMax ? Number(user.montoOperacionMax) : null;
  const superaLimiteOperacion = limiteOperacion != null && limiteOperacion > 0 && montoFinal > limiteOperacion;
  const saldoInsuficiente = montoFinal > saldoDisponible;
  const saldoPosterior = Math.max(0, saldoDisponible - montoFinal);

  // 1. Validar Referencia / Teléfono (local + API)
  const handleValidarReferencia = async (e) => {
    if (e) e.preventDefault();
    const errLocal = validarReferenciaLocal(referencia, producto);
    if (errLocal) {
      setErrorValidacion(errLocal);
      return;
    }

    if (!esPrecioFijo && montoPersonalizado) {
      const errMonto = validarMontoDecimal(montoPersonalizado, 'El importe');
      if (errMonto) {
        setErrorValidacion(errMonto);
        return;
      }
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
        if (resp.montoSugerido && !montoPersonalizado) {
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

  // 2. Ejecutar Pago con X-Confirmation-Token (TTL 120s, un solo uso)
  const handleProcesarPago = async () => {
    setErrorPago(null);
    const errMonto = validarMontoDecimal(montoFinal, 'El monto del pago');
    if (errMonto) {
      setErrorPago(errMonto);
      return;
    }
    if (superaLimiteOperacion) {
      setErrorPago(
        `El monto ($${montoFinal.toFixed(2)}) supera tu límite de operación configurado ($${limiteOperacion.toFixed(2)} MXN).`
      );
      return;
    }
    if (saldoInsuficiente) {
      setErrorPago('Saldo insuficiente en la cuenta para realizar este pago.');
      return;
    }
    if (!confirmacionExplicita) {
      setErrorPago('Debes marcar la confirmación explícita de seguridad antes de pagar.');
      return;
    }

    setPaso('PROCESANDO');
    setProcesandoPago(true);

    try {
      const confirmationToken = await api.generarTokenConfirmacion();
      const tx = await api.procesarPago(
        {
          numeroCuenta: user.numeroCuenta,
          clienteId: user.clienteId,
          idServicio: producto.categoria || 'SERVICIOS',
          idProducto: producto.id || producto.sku,
          monto: montoFinal,
          referencia: referencia.trim(),
        },
        confirmationToken
      );

      setResultadoTx(tx);
      setPaso('RESULTADO');
      if (onPagoExitoso) onPagoExitoso(tx);
    } catch (err) {
      setErrorPago(err.message || 'Error al procesar la transacción.');
      setPaso('CONFIRMACION');
    } finally {
      setProcesandoPago(false);
    }
  };

  const handleActualizarEstado = async () => {
    if (!resultadoTx?.folio) return;
    setActualizandoEstado(true);
    try {
      const actualizada = await api.obtenerTransaccion(resultadoTx.folio);
      setResultadoTx(actualizada);
      if (onPagoExitoso) onPagoExitoso(actualizada);
    } catch {}
    setActualizandoEstado(false);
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
              <h3 className="text-base font-extrabold text-slate-900 leading-tight">{producto.nombre}</h3>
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
              1. {esRecarga ? 'Teléfono' : 'Referencia'}
            </span>
            <span className="h-0.5 w-8 bg-slate-200" />
            <span className={paso === 'CONFIRMACION' ? 'text-sky-600 font-extrabold' : ''}>2. Confirmación</span>
            <span className="h-0.5 w-8 bg-slate-200" />
            <span className={paso === 'RESULTADO' ? 'text-sky-600 font-extrabold' : ''}>3. Comprobante</span>
          </div>
        </div>

        {/* PASO 1: REFERENCIA / TELÉFONO */}
        {paso === 'REFERENCIA' && (
          <div className="p-6 space-y-4">
            <div className="bg-sky-50 border border-sky-100 p-3 rounded-2xl flex items-start gap-2.5 text-xs text-sky-800">
              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Información requerida</p>
                <p className="text-[11px] text-sky-700 mt-0.5">
                  {esRecarga
                    ? 'Ingresa el número celular de 10 dígitos numéricos (sin espacios ni solo ceros).'
                    : producto.ayudaReferencia || 'Ingresa la referencia (4 a 60 caracteres, sin espacios) para validarla con el proveedor.'}
                </p>
              </div>
            </div>

            {errorValidacion && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-800">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Validación Rechazada</p>
                  <p className="text-[11px] text-rose-600 mt-0.5">{errorValidacion}</p>
                </div>
              </div>
            )}

            {resultadoValidacion && resultadoValidacion.valida && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Referencia Verificada con Éxito (vigencia 5 min)</span>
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
                      ${Number(montoFinal || 0).toFixed(2)} MXN
                    </span>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleValidarReferencia} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {esRecarga ? 'Teléfono Celular (10 dígitos)' : 'Referencia / Número de Servicio'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={esRecarga ? 10 : 60}
                    value={referencia}
                    onChange={(e) => {
                      const val = esRecarga
                        ? e.target.value.replace(/\D/g, '').slice(0, 10)
                        : e.target.value.replace(/\s/g, '');
                      setReferencia(val);
                      // Cambiar referencia invalida validación previa y exige revalidar
                      setResultadoValidacion(null);
                      setErrorValidacion(null);
                    }}
                    placeholder={esRecarga ? '5512345678' : '012345678901'}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                  {resultadoValidacion && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
              </div>

              {!esPrecioFijo && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Importe a Pagar ($ MXN)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={montoPersonalizado}
                    onChange={(e) => {
                      setMontoPersonalizado(e.target.value);
                      // Si cambia el monto en servicio, invalida y exige revalidar
                      if (!esRecarga) {
                        setResultadoValidacion(null);
                      }
                      setErrorValidacion(null);
                    }}
                    placeholder="ej. 350.00"
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>
              )}

              {!resultadoValidacion ? (
                <button
                  type="submit"
                  disabled={validandoRef || !referencia.trim()}
                  className="w-full py-2.5 bg-brand-700 hover:bg-brand-800 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 shadow-sm"
                >
                  {validandoRef ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Validando con el proveedor...
                    </>
                  ) : (
                    <>
                      Validar {esRecarga ? 'Teléfono' : 'Referencia'}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmacionExplicita(false);
                    setErrorPago(null);
                    setPaso('CONFIRMACION');
                  }}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20"
                >
                  Continuar al Resumen de Pago
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>
        )}

        {/* PASO 2: RESUMEN Y CONFIRMACIÓN FUERTE */}
        {paso === 'CONFIRMACION' && (
          <div className="p-6 space-y-4">
            {errorPago && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-800">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">No se pudo autorizar el pago</p>
                  <p className="text-[11px] text-rose-600 mt-0.5">{errorPago}</p>
                </div>
              </div>
            )}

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
                  <span className="text-slate-500">{esRecarga ? 'Teléfono:' : 'Referencia:'}</span>
                  <span className="font-mono font-bold text-slate-800">{referencia}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cuenta de Cargo:</span>
                  <span className="font-mono font-semibold text-slate-700">{user.numeroCuenta}</span>
                </div>
                {limiteOperacion && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Límite de Operación:</span>
                    <span className={`font-semibold ${superaLimiteOperacion ? 'text-rose-600 font-bold' : 'text-slate-700'}`}>
                      ${limiteOperacion.toFixed(2)} MXN
                    </span>
                  </div>
                )}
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

            {superaLimiteOperacion && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>El pago supera tu límite de monto de operación configurado (${limiteOperacion.toFixed(2)} MXN).</span>
              </div>
            )}

            {saldoInsuficiente && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Tu saldo actual no es suficiente para cubrir este importe.</span>
              </div>
            )}

            {/* Confirmación fuerte explícita (emite X-Confirmation-Token TTL 120s) */}
            <label className="flex items-start gap-2.5 p-3 bg-sky-50/70 border border-sky-200 rounded-xl cursor-pointer text-xs text-slate-700">
              <input
                type="checkbox"
                checked={confirmacionExplicita}
                onChange={(e) => setConfirmacionExplicita(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <span className="leading-snug">
                <strong className="text-slate-900 flex items-center gap-1">
                  <Fingerprint className="w-3.5 h-3.5 text-sky-600" />
                  Autorizo explícitamente este cargo
                </strong>
                Se generará un token de confirmación de un solo uso (vigencia 120 s) para procesar el pago.
              </span>
            </label>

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
                disabled={saldoInsuficiente || superaLimiteOperacion || !confirmacionExplicita || procesandoPago}
                onClick={handleProcesarPago}
                className="flex-1 py-2.5 bg-brand-700 hover:bg-brand-800 disabled:opacity-50 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-700/20 transition flex items-center justify-center gap-2"
              >
                Confirmar y Pagar
                <Check className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* PASO 3: PROCESANDO */}
        {paso === 'PROCESANDO' && (
          <div className="p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-sky-50 border-4 border-sky-100 border-t-sky-600 animate-spin mx-auto" />
            <h4 className="text-base font-bold text-slate-900">Procesando pago con Gesto Pago</h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Validando token de confirmación, debitando saldo y comunicando con el proveedor. No cierres esta ventana.
            </p>
          </div>
        )}

        {/* PASO 4: RESULTADO DIFERENCIADO (APLICADO / POR CONFIRMAR / RECHAZADO) */}
        {paso === 'RESULTADO' && resultadoTx && (
          <div className="p-6 space-y-5">
            {resultadoTx.estatus === 'COMPLETADA' ? (
              <div className="text-center">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  APLICADO / TRANSACCIÓN EXITOSA
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">¡Pago Aplicado Correctamente!</h3>
                <p className="text-xs text-slate-500">
                  Conserva este comprobante oficial. Para aclaraciones presenta tu folio de operación en soporte.
                </p>
              </div>
            ) : resultadoTx.estatus === 'PENDIENTE_CONCILIACION' ? (
              <div className="text-center">
                <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  POR CONFIRMAR / PENDIENTE
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">Pago Pendiente de Confirmación</h3>
                <p className="text-xs text-slate-500">
                  La pasarela no confirmó de inmediato. Tu saldo está retenido de forma segura mientras se concilia.
                </p>
                <button
                  type="button"
                  disabled={actualizandoEstado}
                  onClick={handleActualizarEstado}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${actualizandoEstado ? 'animate-spin' : ''}`} />
                  {actualizandoEstado ? 'Consultando...' : 'Actualizar estado'}
                </button>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  RECHAZADO — REVERSO ÍNTEGRO DE SALDO
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">No se pudo aplicar el pago</h3>
                <p className="text-xs text-slate-500">
                  {resultadoTx.mensaje || resultadoTx.motivoFalla || 'Rechazado por el proveedor.'} Tu saldo fue reintegrado íntegramente.
                </p>
              </div>
            )}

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
                <span className="text-slate-500">{esRecarga ? 'Teléfono:' : 'Referencia:'}</span>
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
