import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../models/transaccion_model.dart';

class ReciboDownloader {
  static String generarContenidoTexto(TransaccionModel tx, {String? nombreProducto}) {
    final servicio = nombreProducto ?? tx.nombreProducto ?? 'Pago de Servicio';
    final fecha = tx.fechaHora ?? DateTime.now().toIso8601String();
    final buffer = StringBuffer()
      ..writeln('================================================')
      ..writeln('           GESTO PAGO - COMPROBANTE             ')
      ..writeln('================================================')
      ..writeln('Estatus:          ${tx.estatus}')
      ..writeln('Importe Pagado:   \$${tx.monto.toStringAsFixed(2)} MXN')
      ..writeln('------------------------------------------------')
      ..writeln('Folio Sistema:    ${tx.folio}');

    if (tx.folioProveedor != null && tx.folioProveedor!.isNotEmpty) {
      buffer.writeln('Folio Proveedor:  ${tx.folioProveedor}');
    }
    if (tx.autorizacionProveedor != null && tx.autorizacionProveedor!.isNotEmpty) {
      buffer.writeln('Autorización:     ${tx.autorizacionProveedor}');
    }

    buffer
      ..writeln('Servicio:         $servicio')
      ..writeln('Referencia:       ${tx.referencia}')
      ..writeln('Cuenta Débito:    ${tx.numeroCuenta}')
      ..writeln('Fecha y Hora:     $fecha');

    if (tx.saldoAnterior != null) {
      buffer.writeln('Saldo Anterior:   \$${tx.saldoAnterior!.toStringAsFixed(2)} MXN');
    }
    if (tx.saldoPosterior != null) {
      buffer.writeln('Saldo Posterior:  \$${tx.saldoPosterior!.toStringAsFixed(2)} MXN');
    }
    if (tx.motivoFalla != null && tx.motivoFalla!.isNotEmpty) {
      buffer
        ..writeln('------------------------------------------------')
        ..writeln('Detalle:          ${tx.motivoFalla}');
    }

    buffer
      ..writeln('================================================')
      ..writeln('Comprobante emitido por Plataforma Gesto Pago');

    return buffer.toString();
  }

  static Future<void> descargar(
    BuildContext context,
    TransaccionModel tx, {
    String? nombreProducto,
  }) async {
    final contenido = generarContenidoTexto(tx, nombreProducto: nombreProducto);
    final folioCorto = tx.folio.length > 12 ? tx.folio.substring(0, 12) : tx.folio;
    final nombreArchivo = 'Recibo_GestoPago_$folioCorto.txt';

    if (kIsWeb) {
      await Clipboard.setData(ClipboardData(text: contenido));
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Recibo copiado al portapapeles'),
            backgroundColor: Color(0xFF059669),
          ),
        );
      }
      return;
    }

    String? rutaGuardada;
    final directoriosCandidatos = <Directory>[];

    try {
      if (Platform.isAndroid) {
        directoriosCandidatos.add(Directory('/storage/emulated/0/Download'));
      } else if (Platform.isWindows) {
        final userProfile = Platform.environment['USERPROFILE'];
        if (userProfile != null && userProfile.isNotEmpty) {
          directoriosCandidatos.add(Directory('$userProfile\\Downloads'));
        }
      } else {
        final home = Platform.environment['HOME'];
        if (home != null && home.isNotEmpty) {
          directoriosCandidatos.add(Directory('$home/Downloads'));
        }
      }
    } catch (_) {}

    directoriosCandidatos.add(Directory.systemTemp);

    for (final dir in directoriosCandidatos) {
      try {
        if (await dir.exists()) {
          final sep = Platform.pathSeparator;
          final file = File('${dir.path}$sep$nombreArchivo');
          await file.writeAsString(contenido, flush: true);
          rutaGuardada = file.path;
          break;
        }
      } catch (_) {
        continue;
      }
    }

    if (!context.mounted) return;

    if (rutaGuardada != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Recibo descargado: $nombreArchivo'),
          backgroundColor: const Color(0xFF059669),
          action: SnackBarAction(
            label: 'Copiar',
            textColor: Colors.white,
            onPressed: () {
              Clipboard.setData(ClipboardData(text: contenido));
            },
          ),
        ),
      );
    } else {
      await Clipboard.setData(ClipboardData(text: contenido));
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Comprobante copiado al portapapeles'),
            backgroundColor: Color(0xFF0284C7),
          ),
        );
      }
    }
  }
}
