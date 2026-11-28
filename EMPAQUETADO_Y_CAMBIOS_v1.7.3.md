# Empaquetado y Cambios — Organizador Escolar Pro v1.7.3

- **Versión:** `1.7.3` (`versionCode: 173`)
- **APK oficial firmado:** `downloads/Organizador-v1.7.3.apk`
- **Tamaño:** `4,663,238` bytes (~4.45 MB)
- **SHA-256:** `d14258593411ef050f289510001c31b74f3b76a641f9c9eceffad71e904978d0`
- **Certificado de firma:** `CN=Organizador, OU=ALPA Studio, O=ALPA Studio, L=CDMX, ST=CDMX, C=MX` (`SHA-256: 36852c0c0dc2846a3d582e41778f86d4f382aa0bdf8f0abed03bdfa8a80ffd0b`)

## Cambios principales en v1.7.3

1. **Nuevo ícono oficial en toda la app (Android + PWA):**
   - Regeneración automática de todos los íconos PWA (`assets/icons/icon-512x512.png`, `icon-192x192.png`, maskables, `apple-touch-icon.png`, `favicon.ico`) y de todas las densidades Android (`mipmap-mdpi` a `mipmap-xxxhdpi` + ícono adaptativo con color de fondo exacto `#0B0A2B`).
2. **Mitigación de falsos positivos en Google Play Protect:**
   - `WebView.setWebContentsDebuggingEnabled` limitado estrictamente a compilaciones debug (`FLAG_DEBUGGABLE`), nunca habilitado en el APK de producción.
   - Eliminación de permisos de alto riesgo que activaban la heurística de dropper en Play Protect: `REQUEST_INSTALL_PACKAGES`, `USE_EXACT_ALARM`, `WAKE_LOCK` y `FileProvider` de instalación interna.
   - `android:allowBackup="false"` y descarga oficial segura desde GitHub mediante el navegador/gestor del sistema (`AppUpdateManager.java`).
3. **Corrección del recorrido guiado de bienvenida (Spotlight):**
   - Eliminado `overflow: hidden` sobre `html`/`body` durante el tour (rompía `position: sticky` de `<header>` al iniciar el tutorial desde el final de Configuración).
   - Auto-scroll instantáneo al inicio en paso de cabecera y cambios de vista, y supresión del doble oscurecimiento de `#drawer-backdrop` en el paso del menú lateral.
4. **Desenfoque real al seleccionar tarjetas y fin de la transparencia lavada:**
   - Restaurado `backdrop-filter: blur(12px) saturate(145%)` en `#card-dynamic-popup-backdrop` y `blur(8px)` en modales dentro del APK Android.
   - Superficies de tarjetas y clones elevados (`.longpress-card-clone-elevated`, `.glass-panel`, `.subject-card`, `.task-card`, `.note-card`) ajustadas a opacidad nítida (`0.84–0.97`) para evitar que la app se vea lavada o excesivamente transparente.
5. **Cambio de tema Claro ↔ Oscuro acelerado por GPU (sin trabones):**
   - Sustituida la animación `clip-path` por barrido GPU-only `transform: translate3d(0, -100%, 0) → translate3d(0, 0, 0)`.
   - Eliminada la tormenta de transiciones en 500+ nodos hijos (`h1..svg` + `box-shadow`), dejando una cascada ligera bloque por bloque de arriba hacia abajo (tope 10 bloques visibles) y difiriendo trabajo pesado secundario al cierre de la animación.
6. **Optimización integral de 60 FPS en celulares sin reducir funciones:**
   - Desactivación de readbacks de CPU/Skia (`backdrop-filter: url(#svg)` `feDisplacementMap`) por defecto en `android-apk`, conservando el acabado visual en CSS GPU puro.
   - Eliminación de FBOs offscreen `mask-composite: exclude` en paneles/barras en `android-apk`.
   - Renderizado diferido de vistas ocultas en `App.refreshAll()`, caché de foto de perfil en cabecera/drawer para evitar re-decodificar imágenes en cada toque, debounce de sincronización de widgets y sincronización de widgets en hilo secundario durante `MainActivity.onPause()`.
   - Coalescencia por `requestAnimationFrame` en `SegmentedControl` omitiendo pistas ocultas.
