# Empaquetado y Cambios — Organizador Escolar v1.7.6 (`versionCode: 176`)

## Cambios principales incluidos en v1.7.6
1. **Transparencias restauradas y configurables:** Se devolvió el efecto translúcido por defecto (`50%`) sobre tarjetas, barras, menús, Modo Claro, Modo Oscuro, Monocromático y los 10 temas de la Bóveda (incluso en Android APK), añadiendo el control **Nivel de transparencia (`0%` Sólido a `100%` Cristalino)** dentro de *Apariencia, Tema y Efectos*.
2. **Acrílico esmerilado más notorio:** Se incrementó el desenfoque y la saturación (`22px` en modo normal, `12px` suave, `30px` intenso, `22px` en barras y `26px` en menú lateral APK) con bisel especular más definido y contraste transparente marcado al mover o arrastrar (`opacity: 0.34`).
3. **Límite de protección en cambio Claro ↔ Oscuro:** Se permite cambiar hasta 2 veces seguidas y luego activa un cooldown de **5 segundos** con aviso discreto, evitando cambios accidentales o saturación gráfica en el dispositivo.
4. **Optimización profunda del cambio Claro ↔ Oscuro y fluidez general:**
   - Cero reflows forzados ni consultas `getBoundingClientRect()` durante el cambio de tema; pausa automática de `backdrop-filter` durante los `220ms` del crossfade GPU y escritura diferida de preferencias/puente nativo.
   - Eliminado el listener global permanente `touchmove` (`passive: false`) del documento para que el desplazamiento en pantallas táctiles sea 100% fluido; listeners `passive: true` en tarjetas y vía rápida CSS-only en `LiquidGlassModule`.
