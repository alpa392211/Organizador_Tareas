# Empaquetado y Cambios — Organizador Escolar v1.7.5 (`versionCode: 175`)

## Cambios principales incluidos en v1.7.5
1. **Nitidez en diseños temáticos:** Se eliminó la transparencia excesiva en los 10 temas clasificados de la Bóveda y en el tema Monocromático (Claro y Oscuro), incluyendo vistas dentro de la APK Android y Configuración.
2. **Filtros de Notas Rápidas (`Todas`, `Ideas`, `Apuntes`, ...):** Se desactivó el controlador de arrastre tipo píldora para que actúen como botones independientes dentro de una barra con deslizamiento horizontal fluido (`pan-x`) para alcanzar las opciones de la derecha.
3. **Borde izquierdo completo en Tareas:** Se reemplazó la línea flotante recortada por una franja izquierda continua (`border-left: 6px solid`) alineada limpiamente con la curvatura de cada tarjeta.
4. **Tema preservado al mantener presionado (Long-Press):** Tanto la tarjeta elevada como el menú contextual conservan exactamente los colores, bordes y acentos del tema activo al editar o eliminar materias, tareas y notas.
5. **Acrílico difuminado más marcado:** Se incrementó la intensidad de desenfoque (`18px` en modo normal, `10px` suave, `24px` intenso) con mayor contraste transparente mientras se desliza y textura acrílica al asentarse.
6. **Cambio de tema estético sin barrido:** Se retiró el barrido/cortina vertical de cambio Claro ↔ Oscuro y se sustituyó por un desvanecido limpio 100% GPU (`opacity` crossfade).
7. **Descargas e instalación de actualizaciones dentro de la app:** Se restauró el descargador nativo con barra de progreso, verificación SHA-256 e instalador vía `FileProvider` sin salir al navegador.
8. **Widgets de Android minimalistas:** Se rediseñaron los 4 widgets (`QuickTaskWidget`, `WeekCalendarWidget`, `TaskDeadlinesWidget`, `MonthCalendarWidget`) con estética minimalista limpia, bordes finos, tipografía sobria y todas sus acciones táctiles intactas.
