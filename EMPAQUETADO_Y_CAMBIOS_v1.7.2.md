# Empaquetado y Cambios — Organizador v1.7.2

**Fecha de lanzamiento:** 2026-11-28  
**Versión:** `1.7.2` (`versionCode: 172`)  
**Paquete Android:** `com.organizador.escolar`  

## 1. Mejoras y Correcciones Incluidas (v1.7.2)
1. **Recorrido guiado de bienvenida con efecto Spotlight (`js/tour.js`, `css/styles.css`):**
   - Implementada la arquitectura de máscara inversa con `.wt-overlay` (`z-index: 4200`), `.wt-backdrop-dim` (desenfoque activo solo en `intro`/`outro`, transparente en pasos con foco), `.wt-spotlight` (`box-shadow: 0 0 0 9999px` con copia del `border-radius` computado y clase `.is-tracking` durante `ResizeObserver` + `rAF` de 520 ms) y `.wt-dialog-card` (`z-index: 4205`).
   - Navegación automática por vistas reales y apertura/cierre temporal del menú lateral; *bottom sheet* en `<= 900px` recortando el límite inferior del spotlight sin solapamiento; posicionamiento dinámico alrededor del foco en `> 900px`.
   - Bloqueo de scroll (`html.has-welcome-tour`, `wheel`, `touchmove` y teclas), soporte de flechas/Escape, aparición escalonada de líneas y etiquetas, modo `▶ Auto` / `⏸ Pausar` con barra `scaleX(0→1)` y soporte de `prefers-reduced-motion`.
2. **Transición Claro ↔ Oscuro con barrido de fondo y cascada progresiva (`js/app.js`, `css/styles.css`):**
   - Reemplazada la cortina difuminada sobre la UI por un barrido limpio exclusivo para el fondo (`.theme-bg-sweep-host` en `z-index: 2`) sincronizado con el cambio progresivo y rápido de color de cada bloque visible de arriba hacia abajo (`.theme-cascade-active` / `.theme-cascade-block` con retardo calculado por posición vertical).
3. **Corrección de opacidad en controles deslizables al bajar calidad de Liquid Glass (`css/liquid-glass.css`, `css/mobile-perf.css`):**
   - En `data-glass-intensity="suave"` y `data-reduced-effects="true"`, las píldoras deslizables (`.segmented-glass-indicator`, `.nav-sliding-indicator`, `.chip-glass-indicator`) y `.app-switch-thumb` conservan translucidez limpia y se mantienen por debajo de las etiquetas (`z-index`), eliminando por completo el error donde se volvían opacas.
4. **Mayor desenfoque en el menú lateral (`css/styles.css`, `css/mobile-perf.css`):**
   - Nuevo token `--lg-blur-drawer` (`46px` / `38px` / `20px`) con velo ligeramente más traslúcido en `#sidebar-drawer` y desenfoque suave (`4–5px`) en `#drawer-backdrop` para difuminar mejor el fondo al abrir el menú.
5. **Fondos simplificados (`index.html`, `js/backgrounds.js`):**
   - Eliminados los controles de punto de enfoque Horizontal (X) y Vertical (Y) en **Configuración → Fondo**, conservando únicamente **Desenfoque** y **Oscurecer / Aclarar**.
6. **Sonidos de notificación más cálidos (`assets/sounds/*.ogg`, `android/app/src/main/res/raw/*.ogg`, `NotificationHelper.java`):**
   - Reemplazados los 3 tonos (`notif_class.ogg`, `notif_task.ogg`, `notif_alert.ogg`) por acordes cálidos acústicos tipo marimba/fieltro con ataque suave, armónicos orgánicos y reverb sutil.
   - Actualizados los canales nativos Android a `v3` (eliminando los canales `v2` previos) para aplicar los nuevos tonos de inmediato al actualizar.
7. **Calendario optimizado y experiencia en Tablets / Horizontal (`js/calendar.js`, `index.html`, `css/styles.css`, `css/mobile-perf.css`):**
   - Eliminados los `backdrop-filter` anidados de las 40+ celdas del calendario modal; pre-indexación `O(N)` de materias por día y tareas por fecha; renderizado exclusivo del contenedor visible mediante `DocumentFragment` y selección instantánea dentro del mismo mes sin reconstruir la cuadrícula.
   - Diseño responsivo en 2 columnas (cuadrícula + detalle del día) en tablets y orientación horizontal tanto en la vista completa como en el modal rápido.
   - Optimización integral de tablets y modo horizontal: cabecera compacta sin envoltura, tareas en 2 columnas desde `960px`, `view-settings` centrado, modales compactos en pantallas horizontales bajas y contención GPU.
8. **Widgets Android renovados + nuevo Widget de Calendario Mensual Completo (`android/.../widgets/`, `js/widgets.js`, `MainActivity.java`):**
   - Diseño más redondeado en todos los widgets (`28dp` en tarjetas, `16–18dp` en celdas/ítems, `999dp` en botones/badges y píldoras de materias con `setColorFilter` sobre drawable curvo).
   - Acciones táctiles específicas dentro de cada widget (`+ Tarea`, `+ Nota`, `Calendario`, `Materias`, y apertura directa en fecha exacta al tocar cualquier día).
   - **Nuevo `MonthCalendarWidget`:** calendario mensual completo (6×7) con materias programadas por día (respetando el ciclo escolar), indicadores de tareas, toque por día para abrir esa fecha y navegación directa de mes (`‹`, `Hoy`, `›`) desde la pantalla de inicio.

## 2. Verificación Automatizada
- **Suite E2E (`npm test`):** **264 / 264 pruebas aprobadas** (0 fallos), incluyendo `T2_F34_01_v172_glass_suave_sidebar_blur_calendar_perf_tablet` y la verificación del nuevo Spotlight Tour y la transición progresiva de tema.
- **Compilación Android (`gradle assembleRelease`):** `BUILD SUCCESSFUL` con 0 errores.

## 3. Verificación del APK Firmado
- **Archivo:** `downloads/Organizador-v1.7.2.apk`
- **Tamaño:** `4,792,050` bytes
- **SHA-256:** `e2f8d3252c8358f9b7283bdaa241237ebc92b971918e1a1aa1c92681891f3ced`
- **Certificado oficial (`apksigner`):** `CN=Organizador, OU=ALPA Studio, O=ALPA Studio, L=CDMX, ST=CDMX, C=MX` (`36852c0c0dc2846a3d582e41778f86d4f382aa0bdf8f0abed03bdfa8a80ffd0b`)
