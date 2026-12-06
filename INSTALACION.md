# PSafe — Instalación y ejecución

Guía rápida para instalar y probar la aplicación. Tiempo estimado: 10 a 15 minutos (la mayor parte es la descarga de dependencias).

La app es **móvil** (React Native con Expo). Se prueba en un celular con la app gratuita **Expo Go**, o en un emulador. **No funciona en navegador**, porque el mapa no es compatible con web.

---

## 1. Qué necesitas

| Requisito | Dónde conseguirlo |
|-----------|-------------------|
| Node.js, versión LTS (la más reciente) | https://nodejs.org |
| Un celular con **Expo Go** instalado y actualizado | App Store o Google Play (busca "Expo Go") |
| Conexión a internet | Para instalar y para el mapa |
| El celular y la computadora en la **misma red Wi-Fi** | Necesario para abrir la app en el celular |

Alternativa al celular: un emulador de Android (Android Studio) o el simulador de iOS (solo en Mac).

---

## 2. Instalación

1. **Descomprime** el archivo zip.
2. Abre una **terminal dentro de la carpeta `PSafe`** (la que contiene el archivo `package.json`).
   - Windows: abre la carpeta, haz clic en la barra de direcciones, escribe `cmd` y presiona Enter.
   - Mac: clic derecho en la carpeta, "Nuevo terminal en la carpeta".
3. Instala las dependencias:

   ```
   npm install
   ```

   Tarda unos minutos. Si la carpeta `node_modules` ya viene incluida en el zip, terminará en pocos segundos.

---

## 3. Clave de OpenRouteService

La aplicación usa el servicio gratuito OpenRouteService para calcular rutas, buscar lugares y validar que el punto de un reporte esté sobre una calle.

**Se lo enviamos con clave maestra:** la clave ya viene incluida en este envío, dentro del archivo `.env` de la carpeta `PSafe`. **No necesitas crear una cuenta ni modificar nada.**

> El archivo `.env` es un archivo oculto: puede que no lo veas en el Explorador de archivos o en el Finder. No hay que abrirlo; la app lo lee sola al iniciar.

Si por alguna razón el archivo `.env` no estuviera, la app sigue funcionando con limitaciones:

| Función | Sin la clave |
|---------|--------------|
| Mapa, vista de administrador, reportes | Funcionan |
| Buscador de lugares | Funciona con un servicio de respaldo |
| Validación de calle al reportar | No se realiza; el reporte se envía como "Ubicación sin validar" |
| Botón "Cómo llegar" (rutas) | No funciona: muestra "Falta configurar la clave de OpenRouteService" |

Para restaurarla, crea en la carpeta `PSafe`, junto a `package.json`, un archivo llamado exactamente **`.env`** con una sola línea (sin comillas ni espacios alrededor del `=`):

```
EXPO_PUBLIC_ORS_API_KEY=pega_aqui_la_clave
```

---

## 4. Ejecución

En la misma terminal:

```
npx expo start -c
```

Aparecerá un **código QR** en la terminal.

- **Android:** abre Expo Go y toca "Scan QR code".
- **iPhone:** abre la cámara y escanea el código; se abrirá en Expo Go.
- **Emulador:** con la terminal activa, presiona `a` (Android) o `i` (iOS).

Al abrir la app, **permite el acceso a la ubicación**. La primera carga puede tardar unos segundos.

Si el celular no logra conectarse, detén el programa con `Ctrl + C` y usa:

```
npx expo start --tunnel
```

(Pedirá instalar un complemento; acepta con `y`.)

> No presiones `w` en la terminal: la versión web no soporta el mapa.

---

## 5. Cómo probarla

La app tiene dos vistas. Se cambia entre ellas con el **botón de perfil** (círculo de la esquina superior izquierda).

**Vista Conductor**
1. El mapa muestra tu ubicación y las incidencias de ejemplo. Toca un marcador para ver su detalle.
2. Escribe un lugar en la barra de búsqueda (por ejemplo, "Plaza Zona Hermosillo") y elígelo, o mantén presionado un punto del mapa para poner un destino.
3. Toca **"Cómo llegar"** para ver hasta 3 rutas con los reportes activos de cada una.
4. Toca el botón **"!"** (esquina superior derecha) para reportar un problema: mueve el mapa hasta que la mira quede sobre una calle, elige el tipo y la gravedad, y presiona **"Enviar reporte"**.
   - Si la mira está sobre una calle, aparece **"✓ Calle válida"** y puedes enviar.
   - Si la mira no está sobre una calle, aparece un **aviso en rojo** y el botón de enviar queda bloqueado hasta que muevas el mapa.

**Vista Administrador**
1. Toca el botón de perfil y elige **"Administrador"**.
2. El panel inferior muestra la lista de reportes. Los reportes críticos aparecen primero y con un aviso rojo.
3. Toca un reporte: puedes **Aprobar**, **Rechazar**, **Solicitar información** (abre un campo de texto), pasarlo a reparación, marcarlo como reparado o eliminarlo. Si un reporte tiene la etiqueta **"Ubicación sin validar"**, revisa en el mapa que el punto esté sobre una calle antes de aprobarlo.
4. El botón **"+ Registrar"** permite registrar una incidencia oficial (obras, retenes, marchas, etc.).

Para volver, toca el botón de perfil y elige **"Conductor"**. El reporte que enviaste como conductor aparecerá como "Recibido" en el panel de administrador.

---

## 6. Notas

- Es un **prototipo**: los reportes se guardan solo en memoria y se pierden al cerrar la app. Los datos iniciales son de ejemplo.
- El cambio de cuenta (Conductor / Administrador) es una simulación; el inicio de sesión real forma parte de la versión completa descrita en la especificación de requisitos.
- La búsqueda de lugares usa OpenRouteService y, si no responde, el servicio de respaldo Photon. Ambos usan datos de OpenStreetMap. Si ninguno responde, la barra lo indica y se puede colocar el destino con el pin.

## 7. Problemas comunes

| Problema | Solución |
|----------|----------|
| `npm` no se reconoce como comando | Instala Node.js desde https://nodejs.org y abre una terminal nueva |
| La terminal dice que no encuentra `package.json` | Estás en la carpeta equivocada; entra a la carpeta `PSafe` |
| Expo Go dice que el proyecto es incompatible | Actualiza Expo Go desde la tienda de aplicaciones |
| El celular no abre la app | Verifica que esté en la misma red Wi-Fi o usa `npx expo start --tunnel` |
| "Falta configurar la clave de OpenRouteService" | Falta el archivo `.env`; sigue el paso 3 y reinicia con `npx expo start -c` |
| "La clave de OpenRouteService no es válida" | La clave del `.env` está incompleta o mal copiada; cópiala de nuevo completa y reinicia |
| El mapa no muestra mi ubicación | Activa el GPS del celular y permite la ubicación a Expo Go en Ajustes |
