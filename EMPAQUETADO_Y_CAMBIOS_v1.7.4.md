# Empaquetado y Cambios — Organizador Escolar Pro v1.7.4

- **Versión:** `1.7.4` (`versionCode: 174`)
- **APK oficial firmado:** `downloads/Organizador-v1.7.4.apk`
- **Tamaño:** `4,664,186` bytes (~4.45 MB)
- **SHA-256:** `a58b9bba11e6659672e5ba8db39023850e8eca24d4fa65a4c76315fec814d127`
- **Certificado de firma:** `CN=Organizador, OU=ALPA Studio, O=ALPA Studio, L=CDMX, ST=CDMX, C=MX` (`SHA-256: 36852c0c0dc2846a3d582e41778f86d4f382aa0bdf8f0abed03bdfa8a80ffd0b`)

## Cambios principales en v1.7.4

1. **Optimización extrema para Android y eliminación de congelamientos al reabrir tras cerrar:**
   - `MainActivity.java`: ciclo de vida completo de WebView (`onResume`, `onPause`, `onDestroy` limpiando el renderer al cerrar) + `webView.setRendererPriorityPolicy(RENDERER_PRIORITY_IMPORTANT, false)` e inicialización de canales de notificación fuera del hilo UI.
   - `WidgetJsBridge.java` + `NotificationHelper.java`: uso de `ExecutorService` (`BRIDGE_IO`) para no bloquear el hilo JS con llamadas Binder IPC de widgets/alarmas, y caché `channelsEnsured` en canales de notificación.
   - `js/notifications.js`: resincronización diferida (`1500 ms`) tras el primer pintado para arranque instantáneo.
   - `js/backgrounds.js`: caché persistente en IndexedDB de la foto de fondo pre-desenfocada (`blurredDataUrl` + `blurredPx`) para carga en 0 ms al reabrir sin re-ejecutar box-blur en CPU.
2. **Acrílico difuminado GPU en lugar de refracción SVG:**
   - Botones y etiquetas siempre nítidos por encima del indicador (`z-index: 3`).
   - El selector deslizante se vuelve más transparente al moverse/arrastrarse (`opacity: 0.58`) y regresa suavemente a acrílico difuminado al asentarse.
3. **Cambio Claro ↔ Oscuro sin trabones:**
   - Cascada de bloques reducida a animación pura de GPU compositor (`opacity` + `translate3d`, máx. 8 bloques visibles) con barrido de fondo en `240ms` y omisión de blurs temporales durante la transición.
4. **Configuración unificada en 5 acordeones claros:**
   - *Perfil y Ciclo Escolar*, *Tema y Apariencia*, *Fondo de Pantalla*, *Controles, Sonidos y Háptica*, y *Datos, Baúl y Privacidad* (todas las opciones intactas).
5. **Guía de bienvenida más animada y direccional:**
   - Botones interactivos con rebote táctil, flechas animadas y transición direccional derecha/izquierda al presionar **Siguiente** o **Anterior**.
6. **Límite de 16 materias implícito:**
   - Se ocultaron las leyendas visibles `/16` y `máximo 16` en Materias y Horarios manteniendo el tope implícito en almacenamiento.
