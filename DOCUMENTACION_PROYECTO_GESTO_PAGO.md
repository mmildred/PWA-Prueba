# PLATAFORMA DE PAGOS DE SERVICIOS – GESTO PAGO
## Documentación Técnica y Manual de Demostración del Proyecto

---

### 1. Resumen Ejecutivo y Arquitectura del Sistema
El proyecto implementa una plataforma transaccional integral de pagos de servicios y tiempo aire conectada a la pasarela externa de **Gesto Pago**. La solución consta de tres componentes arquitectónicos principales:

1. **Backend REST API (Spring Boot 3.3.6 / Java 17 LTS):**
   - Expone endpoints desacoplados en el puerto `8081`.
   - Módulo de autenticación con tokens JWT (HS256) válidos para sesiones Web y Móvil.
   - Integración con base de datos relacional **PostgreSQL 17** bajo migraciones automáticas con **Flyway** (V1 a V4).
   - Control de concurrencia y prevención de doble gasto mediante bloqueo pesimista en base de datos (`@Lock(LockModeType.PESSIMISTIC_WRITE)`).
   - Prevención de cargos duplicados y reintentos de red mediante claves de idempotencia (`idempotencyKey` UNIQUE).
   - **Mecanismo estricto de protección contra bloqueo de IP** ante APIs externas de Gesto Pago.

2. **Frontend Web (React 18 / Vite 5 / Tailwind CSS / Lucide Icons):**
   - Interfaz web moderna, intuitiva y 100% responsiva (Mobile-First / Desktop).
   - Ubicación: `C:\Users\marim\Desktop\prueba\frontend-web`.
   - Flujo de pago en 4 pasos: Selección de Servicio $\to$ Validación de Referencia $\to$ Resumen y Confirmación explícita $\to$ Comprobante Digital con Folio y descarga de recibo.

3. **Aplicación Móvil (Flutter 3.16.9 / Dart 3.2.6 / Material Design 3):**
   - Aplicación móvil nativa multiplataforma.
   - Ubicación: `C:\Users\marim\Desktop\prueba\mobile_app`.
   - Binario compilado listo para pruebas: `mobile_app/build/app/outputs/flutter-apk/app-debug.apk`.
   - Diálogo de configuración dinámica de host (conmutación en 1 toque entre `localhost:8081`, emulador Android `10.0.2.2:8081` o IP de red local).
   - Misma lógica de negocio, mismas credenciales, catálogo sincronizado e historial en tiempo real.

---

### 2. Medidas Especiales de Seguridad y Protección Anti-Bloqueo de IP
Debido a que múltiples usuarios experimentaron bloqueos de IP en la pasarela externa de Gesto Pago al reiniciar aplicaciones con loops de autenticación no controlados, se implementaron las siguientes salvaguardas críticas:

1. **Eliminación de la Autenticación Eager al Iniciar:**
   - Se removió la ejecución con `initialDelay = 0`. El sistema no satura el endpoint de autenticación externa en cada reinicio.
2. **Persistencia y Reutilización de Tokens en PostgreSQL:**
   - Tabla `gestopago_tokens`. La aplicación consulta primero si existe un token activo y válido en base de datos antes de solicitar uno nuevo.
3. **Ventana de Cooldown de Seguridad (5 minutos):**
   - Se incorporó un seguro sincronizado (`COOLDOWN_RENOVACION_MS = 300_000`) que impide emitir solicitudes sucesivas de autenticación a Gesto Pago en intervalos menores a 5 minutos.
4. **Caché en Memoria del Catálogo (TTL de 30 minutos):**
   - El catálogo de servicios y productos se mantiene en memoria durante 30 minutos (`TTL_CACHE_MS = 1_800_000`), reduciendo a cero las llamadas redundantes a `getProductList.do`.
5. **Validación Sintáctica Local Previa:**
   - Las referencias se validan primero sintácticamente en local (longitud, expresiones regulares por proveedor) antes de comunicarse con cualquier servicio remoto.

---

### 3. Credenciales y Usuarios de Prueba Disponibles

Todos los usuarios comparten las mismas credenciales tanto en la Web como en la App Móvil:

| Nombre | Correo Electrónico / Identificador | Contraseña | Número de Cuenta | Saldo Inicial |
| :--- | :--- | :--- | :--- | :---: |
| **Mariana Banda Gómez** | `mariana.banda@example.com` | `Password123!` | `CTA-1344784640` | $1,000.00 MXN |
| **Juan Juárez Martínez** | `juan.juarez@example.com` | `Password123!` | `CTA-9982466321` | $1,000.00 MXN |
| **Gerardo Manzano** | `gerardo.manzano@example.com` | `Password123!` | `CTA-6621536960` | $1,000.00 MXN |

*Nota:* El formulario de registro (`POST /auth/registro`) también permite crear nuevos usuarios instantáneamente, asignándoles automáticamente una cuenta bancaria con **$1,000.00 MXN de saldo de bienvenida**.

---

### 4. Guía de Ejecución Rápida

#### 4.1. Iniciar el Backend (Spring Boot en puerto 8081)
Abrir una terminal PowerShell y ejecutar:
```powershell
cd C:\Users\marim\Desktop\prueba
$env:JAVA_HOME = "C:\Users\marim\.jdks\ms-17.0.20.1"
.\gradlew.bat bootRun
```
*O bien ejecutar directamente el paquete JAR generado:*
```powershell
& "C:\Users\marim\.jdks\ms-17.0.20.1\bin\java.exe" -jar "C:\Users\marim\Desktop\prueba\build\libs\prueba-1.0.jar"
```
*Verificación:* Documentación Swagger UI disponible en `http://localhost:8081/swagger-ui/index.html`.

#### 4.2. Iniciar el Frontend Web (Puerto 3000)
Abrir otra terminal PowerShell y ejecutar:
```powershell
cd C:\Users\marim\Desktop\prueba\frontend-web
npm run dev
```
Abrir en el navegador: **`http://localhost:3000`**

#### 4.3. Iniciar la Aplicación Móvil Flutter
Para ejecutar en emulador Android o dispositivo físico:
```powershell
cd C:\Users\marim\Desktop\prueba\mobile_app
flutter run
```
*Para instalar el APK directamente en un emulador o teléfono Android conectado por USB:*
```powershell
adb install -r C:\Users\marim\Desktop\prueba\mobile_app\build\app\outputs\flutter-apk\app-debug.apk
```
*Tip en el Móvil:* En la esquina superior derecha de la pantalla de Login de Flutter, hay un ícono de engrane donde se puede seleccionar en 1 clic la URL del servidor (`http://localhost:8081` para Windows o `http://10.0.2.2:8081` para el emulador oficial de Android).

---

### 5. Demostración de Escenarios de Prueba Obligatorios

| # | Escenario Solicitado | Procedimiento de Verificación | Resultado Observado |
| :-: | :--- | :--- | :--- |
| **1** | **Inicio de sesión en Web** | Ingresar `mariana.banda@example.com` / `Password123!` en `http://localhost:3000`. | Acceso inmediato, generación de JWT, visualización de tarjeta virtual con saldo y número de cuenta. |
| **2** | **Inicio de sesión en Móvil** | Ingresar las mismas credenciales en la App Flutter. | Acceso concedido con el mismo usuario, mismo saldo sincronizado y mismo número de cuenta. |
| **3** | **Consulta del catálogo** | Navegar a la pestaña "Catálogo de Servicios". | Despliegue de los 10 servicios ordenados por categorías (Luz, Telefonía, Gas, Televisión, Agua). |
| **4** | **Visualización de logotipos** | Observar las tarjetas de productos en Web y Móvil. | Insignias vectoriales y colores corporativos de CFE, Telmex, Telcel, Movistar, AT&T, Naturgy, Izzi, Sky, Agua. |
| **5** | **Validación de referencia correcta** | Seleccionar **CFE** e ingresar `012345678901` (12 dígitos). | Aprobación en verde, identificación del titular ("Usuario Residencial") e importe a pagar ($485.50 sugerido). |
| **6** | **Rechazo de referencia incorrecta** | Seleccionar **CFE** e ingresar `123`. | Alerta de error en rojo: *"Ingresa los 12 dígitos del número de servicio de tu recibo"*. El botón de pago permanece bloqueado. |
| **7** | **Confirmación de pago** | En el paso 3 del modal de pago, hacer clic en "Confirmar y Pagar". | Se envía clave de idempotencia única, se debita el saldo y se procesa la transacción de forma segura. |
| **8** | **Resultado de la transacción** | Observar pantalla de confirmación. | Visualización de recibo digital con folio UUID único (`TX-...`), fecha/hora y saldo restante actualizado. |
| **9** | **Consulta de historial de pagos** | Navegar a la sección "Historial de Transacciones". | Listado de todas las transacciones realizadas por el usuario con filtros por estatus y búsqueda por folio. |
| **10** | **Consulta cruzada entre plataformas** | Realizar un pago en la App Móvil y refrescar el historial en la Web (o viceversa). | Los pagos realizados en una plataforma se reflejan inmediatamente en la otra en tiempo real. |

---

### 6. Matriz de Endpoints de la API REST

| Método | Endpoint | Descripción | Parámetros Clave | Códigos HTTP |
| :--- | :--- | :--- | :--- | :---: |
| `POST` | `/auth/login` | Inicio de sesión unificado Web y Móvil | `identificador`, `password` | 200, 401 |
| `POST` | `/auth/registro` | Registro de nuevos clientes y creación de cuenta | Datos personales, contraseña | 201, 400 |
| `GET` | `/auth/me` | Consulta de perfil y saldo de sesión activa | Bearer Token en header | 200, 401 |
| `GET` | `/productos` | Catálogo enriquecido de servicios externos con logos | Bearer Token en header | 200, 401, 502 |
| `POST` | `/referencias/validar` | Validación de referencias según reglas del proveedor | `idProducto`, `referencia`, `monto` | 200, 400 |
| `POST` | `/transacciones/pagar` | Procesamiento transaccional de pagos | `numeroCuenta`, `monto`, `idempotencyKey` | 200, 400, 409, 422 |
| `GET` | `/transacciones/{folio}` | Consulta de detalle de una operación por su UUID | `folio` (Path variable) | 200, 404 |
| `GET` | `/transacciones/cliente/{id}` | Historial de operaciones de un cliente | `clienteId` (Path variable) | 200 |
| `POST` | `/transacciones/{folio}/conciliar` | Conciliación de operaciones en duda | `folio`, `accion` (`CONFIRMAR`/`REVERSAR`) | 200, 400 |

---

### 7. Evidencia de Pruebas Automatizadas
- **Backend Spring Boot:** 42 pruebas unitarias y de integración pasando al 100% (`./gradlew.bat test`).
- **Frontend Web:** Compilación de producción en Vite (`npm run build`) completada con 0 advertencias o errores.
- **Mobile Flutter:** Análisis estático (`flutter analyze`) con **0 issues** y pruebas de widgets (`flutter test`) con **100% de éxito**.
- **Binario Móvil:** APK de depuración generado exitosamente en `mobile_app/build/app/outputs/flutter-apk/app-debug.apk`.
