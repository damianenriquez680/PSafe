# 🚧 PSafe — Navegación vial preventiva

Aplicación móvil desarrollada en **React Native (Expo)** que permite consultar un mapa de incidencias viales de Hermosillo (baches, obras, retenes, marchas y más), elegir rutas viendo cuántos reportes activos pasan por cada una, y reportar problemas de forma sencilla. Incluye una vista de **Administrador** para validar y dar seguimiento a los reportes ciudadanos.

> Proyecto universitario — Ingeniería de Software I
> Universidad de Sonora · Noviembre 2026

---

## 👥 Integrantes

| Nombre |
|--------|
| Damian de Jesus Enriquez Solorzano |
| Victor Miguel Ochoa Camargo |
| Brandon Isaac Miranda Montes |

---

## 🙏 Agradecimientos

Gracias a la profesora **Alexia Isabel Carrazco Sanchez** por su apoyo y orientación durante el desarrollo de este proyecto.

---

## 🛠️ Tecnologías utilizadas

- **Lenguaje:** TypeScript
- **Framework:** React Native 0.88 con Expo (SDK 58) y expo-router
- **Mapas y ubicación:** react-native-maps y expo-location
- **Rutas, búsqueda de lugares y validación de calles:** OpenRouteService, con datos de OpenStreetMap (requiere clave gratuita)
- **Respaldo del buscador:** Photon, con datos de OpenStreetMap (sin clave)
- **Herramientas:** Visual Studio Code y Expo Go

---

## 📋 Funcionalidades

La aplicación cuenta con dos vistas. Se cambia entre ellas con el **botón de perfil** de la esquina superior izquierda, que despliega las cuentas disponibles.

### Vista Conductor

| Función | Descripción |
|---------|-------------|
| Mapa en tiempo real | Ubicación del usuario y marcadores de incidencias por categoría |
| Detalle de incidencia | Categoría, origen (oficial o ciudadano), estatus y gravedad |
| Aviso de proximidad | Banner cuando hay una incidencia activa a menos de 300 m |
| Buscador | Autocompleta lugares de Hermosillo y alrededores desde 3 caracteres |
| Pin manual | Mantener presionado el mapa coloca el destino y muestra su dirección |
| Rutas | Hasta 3 opciones con tiempo, distancia y reportes activos en cada una |
| Reportar problema | Mira sobre el mapa, tipo, gravedad, descripción y aviso de reporte duplicado |
| Validación de calle | Indica si la mira está sobre una calle; si no lo está, muestra un aviso en rojo y no permite enviar el reporte |

### Vista Administrador

| Función | Descripción |
|---------|-------------|
| Lista de reportes | Ordenada por prioridad: críticos, pendientes, activos y cerrados |
| Alerta de críticos | Aviso con el número de reportes críticos (bloquean el paso o tienen 10 o más confirmaciones) |
| Validar reportes | Aprobar, rechazar o **solicitar información** al usuario con un campo de texto |
| Ubicación sin validar | Etiqueta en los reportes cuyo punto no pudo validarse automáticamente, para que el administrador lo revise en el mapa |
| Ciclo de vida | Recibido → Denuncia oficializada → En reparación → Reparado |
| Registrar incidencias | Botón **+ Registrar** para publicar obras, retenes, marchas y otras incidencias como oficiales |
| Eliminar reportes | Con confirmación |

### Alcance del prototipo

Lo siguiente está en la especificación de requisitos, pero **aún no está implementado**:

| Pendiente | Nota |
|-----------|------|
| Inicio de sesión real | Hoy el cambio de cuenta es una simulación |
| Guardado permanente | Los reportes se pierden al cerrar la app |
| Fotografía y verificación telefónica | Parte de la versión completa |
| Avisos sonoros y por voz | Hoy el aviso de proximidad es solo visual |
| Reputación y suspensión de números | Requieren servidor y usuarios |

---

## 🚀 Cómo ejecutar el proyecto

### Requisitos previos
- Node.js (versión LTS)
- La app **Expo Go** en tu celular, o un emulador de Android o iOS
- Una clave gratuita de [OpenRouteService](https://openrouteservice.org/) para el cálculo de rutas, la búsqueda y la validación de calles. Sin ella, las rutas no funcionan, el buscador usa el servicio de respaldo y los reportes se envían como "Ubicación sin validar".

### Pasos

1. Clona el repositorio y entra a la carpeta del proyecto:
   ```bash
   git clone <URL-del-repositorio>
   cd PSafe
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

3. Crea un archivo llamado exactamente `.env` junto a `package.json`, con tu clave:
   ```
   EXPO_PUBLIC_ORS_API_KEY=tu_clave_aqui
   ```
   Sin comillas ni espacios alrededor del `=`. Puedes generar la clave gratis en tu cuenta de OpenRouteService (panel de cuenta en [account.heigit.org](https://account.heigit.org)).
   El archivo `.env` está en `.gitignore`: **nunca lo subas al repositorio**.

4. Inicia la aplicación (la opción `-c` limpia la caché y asegura que se lea el `.env`):
   ```bash
   npx expo start -c
   ```

5. Escanea el código QR con Expo Go y permite el acceso a tu ubicación.

> ⚠️ El mapa usa `react-native-maps`, que **no funciona en navegador**. Usa un celular o un emulador.

---

## 📁 Estructura del repositorio

```
📦 PSafe
 ┣ 📂 src/
 ┃ ┣ 📂 app/          → Pantallas (mapa principal y navegación)
 ┃ ┣ 📂 components/
 ┃ ┃ ┣ 📂 map/        → Buscador, tarjetas, rutas, marcadores y menú de perfil
 ┃ ┃ ┣ 📂 report/     → Formulario de reporte
 ┃ ┃ ┗ 📂 admin/      → Panel de administrador
 ┃ ┣ 📂 config/       → Tema, categorías, estatus y variables de entorno
 ┃ ┣ 📂 hooks/        → Ubicación, búsqueda, rutas, validación de calle y dirección del punto
 ┃ ┣ 📂 services/     → Conexión con OpenRouteService y Photon
 ┃ ┣ 📂 data/         → Incidencias de ejemplo
 ┃ ┣ 📂 types/        → Tipos de TypeScript
 ┃ ┗ 📂 utils/        → Cálculos de distancia y formato
 ┣ 📄 app.json        → Configuración de Expo
 ┣ 📄 package.json
 ┣ 📄 LICENSE
 ┗ 📄 README.md
```

---

## 🗺️ Créditos y datos

- Mapas, búsqueda de lugares y direcciones: datos © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Cálculo de rutas, búsqueda y validación de calles: [OpenRouteService](https://openrouteservice.org/), de HeiGIT.
- Respaldo del buscador: [Photon](https://photon.komoot.io/), de Komoot. Su servidor público es de uso justo y no garantiza disponibilidad.
- Proyecto creado a partir de la plantilla de [Expo](https://expo.dev), con licencia MIT (ver `LICENSE`).

---

## 🎓 Contexto académico

Proyecto académico de la materia Ingeniería de Software I — Universidad de Sonora, 2026. Parte de la propuesta del Concurso de Innovación Tecnológica (Actividad 6) y de su Especificación de Requisitos de Software.
