/**
 * tour.js - Recorrido Guiado de Bienvenida con Efecto Spotlight (v1.7.2)
 * Arquitectura de máscara inversa (box-shadow: 0 0 0 9999px) sobre el elemento real:
 * - .wt-overlay (z-index: 4200) -> .wt-backdrop-dim (solo en intro/outro) -> .wt-spotlight (z-index: 4201) -> .wt-dialog-card (z-index: 4205)
 * - Navegación automática por vistas y apertura/cierre de paneles temporales (menú lateral)
 * - Encuadre instantáneo, copia de border-radius y seguimiento ResizeObserver + rAF (.is-tracking)
 * - Bottom sheet en móvil/tablet vertical (<= 900px) con recorte de spotlight sin solapamiento
 * - Posicionamiento dinámico en escritorio/tablet horizontal (> 900px)
 * - Aparición escalonada de diálogos y chips, modo Auto con barra scaleX, bloqueo de scroll y accesibilidad
 */
(() => {
    'use strict';

    const AUTO_STEP_DURATION_MS = 5800;
    const DIALOGUE_BEAT_MS = 780;
    const PILL_BEAT_MS = 70;
    const SETTLE_MONITOR_MS = 520;
    const MOBILE_BREAKPOINT = 900;

    const STEPS = [
        {
            id: 'intro',
            kind: 'intro',
            chapter: 'Bienvenida',
            badge: '1 / 9 · Bienvenida',
            emblem: '🎓',
            title: 'Bienvenido a Organizador Escolar Pro',
            lines: [
                'Este recorrido interactivo te mostrará las zonas clave de tu espacio académico paso a paso.',
                'Todo funciona 100% sin conexión y se guarda de forma segura directamente en tu dispositivo.'
            ],
            highlights: ['100% Offline', 'Materias y Tareas', 'Calendario', 'Personalizable']
        },
        {
            id: 'header',
            kind: 'spotlight',
            chapter: 'Barra Superior',
            badge: '2 / 9 · Cabecera',
            targetSelector: 'header.liquid-glass-nav, header',
            fixedTarget: true,
            title: 'Tu perfil y cambio rápido de tema',
            lines: [
                'En la parte superior ves tu perfil, el periodo actual y los accesos directos de navegación.',
                'Usa el botón de sol/luna para alternar entre modo claro y oscuro al instante.'
            ],
            highlights: ['Perfil y periodo', 'Claro ↔ Oscuro', 'Navegación rápida']
        },
        {
            id: 'sidebar',
            kind: 'spotlight',
            chapter: 'Menú Lateral',
            badge: '3 / 9 · Menú Lateral',
            targetSelector: '#sidebar-drawer',
            fixedTarget: true,
            openSidebarMobile: true,
            openSidebarAlways: true,
            title: 'Menú lateral de cristal',
            lines: [
                'Abre el menú lateral desde cualquier vista para consultar tus contadores y tu ciclo escolar activo.',
                'Desde el pie del menú entras directo a Configuración para ajustar cada detalle de la app.'
            ],
            highlights: ['Contadores en vivo', 'Ciclo escolar', 'Acceso a Configuración']
        },
        {
            id: 'subjects',
            kind: 'spotlight',
            chapter: 'Materias',
            badge: '4 / 9 · Materias',
            previewAction: 'subjects',
            targetSelector: '#view-subjects .glass-panel, #add-subject-btn, #view-subjects',
            title: 'Organiza tus materias y avisos de clase',
            lines: [
                'Registra cada asignatura con color propio, salón, días de clase y horario.',
                'Activa recordatorios automáticos 15, 30, 45 o 60 minutos antes de entrar a clase.'
            ],
            highlights: ['Colores propios', 'Recordatorios previos', 'Botón adaptable']
        },
        {
            id: 'tasks',
            kind: 'spotlight',
            chapter: 'Tareas',
            badge: '5 / 9 · Tareas',
            previewAction: 'tasks',
            targetSelector: '#view-tasks .segmented-control-track, #view-tasks .glass-panel, #view-tasks',
            title: 'Controla entregas y desbloquea la Bóveda',
            lines: [
                'Filtra tus tareas deslizando la cápsula de cristal y reconoce cada materia por su barra lateral de color.',
                'Cada 5 tareas completadas desbloqueas temas y tipografías secretas en la Bóveda.'
            ],
            highlights: ['Filtros deslizables', 'Prioridades', 'Premios cada 5 tareas']
        },
        {
            id: 'notes',
            kind: 'spotlight',
            chapter: 'Notas y Galería',
            badge: '6 / 9 · Notas',
            previewAction: 'notes',
            targetSelector: '#view-notes .notes-segmented-control, #view-notes .glass-panel, #view-notes',
            title: 'Notas rápidas, fotos y privacidad',
            lines: [
                'Guarda apuntes, ideas o recordatorios y adjunta fotos de pizarrón en tu galería local.',
                'También puedes proteger notas personales con contraseña.'
            ],
            highlights: ['Galería offline', 'Recordatorios', 'Notas con clave']
        },
        {
            id: 'calendar',
            kind: 'spotlight',
            chapter: 'Calendario',
            badge: '7 / 9 · Calendario',
            previewAction: 'calendar',
            targetSelector: '#view-calendar .cal-grid-card, #cal-view-days-grid, #view-calendar .glass-panel, #view-calendar',
            title: 'Calendario mensual integrado',
            lines: [
                'Visualiza todo tu mes con tus clases vigentes del ciclo escolar y entregas marcadas por día.',
                'Toca cualquier fecha para ver su desglose inmediato de clases y tareas.'
            ],
            highlights: ['Ciclo escolar', 'Clases por día', 'Detalle interactivo']
        },
        {
            id: 'settings',
            kind: 'spotlight',
            chapter: 'Personalización',
            badge: '8 / 9 · Ajustes',
            previewAction: 'settings',
            targetSelector: '#view-settings .settings-accordion-card, #view-settings',
            title: 'Tu estilo, fondos y rendimiento',
            lines: [
                'Personaliza colores, tu propia foto de fondo con desenfoque y oscurecimiento, sonidos cálidos y calidad de cristal.',
                'Activa el modo rendimiento cuando quieras máxima fluidez y ahorro de batería.'
            ],
            highlights: ['Mi foto de fondo', 'Cristal líquido', 'Sonidos cálidos']
        },
        {
            id: 'outro',
            kind: 'outro',
            chapter: '¡Listo!',
            badge: '9 / 9 · Listo',
            emblem: '✨',
            title: '¡Todo listo para tu semestre!',
            lines: [
                'Ya conoces las herramientas principales de tu organizador escolar.',
                'Cuando quieras volver a ver este recorrido guiado, lo encontrarás en Configuración → Ver tutorial.'
            ],
            highlights: ['Empieza agregando materias', 'Configuración → Ver tutorial']
        }
    ];

    let rootEl = null;
    let backdropEl = null;
    let spotlightEl = null;
    let cardEl = null;

    let currentIdx = 0;
    let isTourVisible = false;
    let isAutoPlaying = false;
    let autoTimerId = null;
    let revealTimers = [];
    let allRevealed = false;
    let monitorRafId = null;
    let monitorResizeObs = null;
    let monitorEndTime = 0;
    let activeTargetEl = null;
    let prevViewBeforeTour = null;
    let openedTempSidebar = false;

    let boundKeyHandler = null;
    let boundResizeHandler = null;
    let boundWheelHandler = null;
    let boundTouchMoveHandler = null;
    let touchStartX = 0;
    let touchStartY = 0;

    function isMotionReduced() {
        const root = document.documentElement;
        if (root.getAttribute('data-reduced-effects') === 'true') return true;
        try {
            return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch {
            return false;
        }
    }

    function isMobileSheetLayout() {
        return (window.innerWidth || 1024) <= MOBILE_BREAKPOINT;
    }

    function clearAutoTimer() {
        if (autoTimerId !== null) {
            clearTimeout(autoTimerId);
            autoTimerId = null;
        }
        const bar = rootEl?.querySelector('#wt-auto-progress-fill');
        if (bar) {
            bar.style.transition = 'none';
            bar.style.transform = 'scaleX(0)';
        }
    }

    function clearRevealTimers() {
        revealTimers.forEach(id => clearTimeout(id));
        revealTimers = [];
    }

    function stopAlignmentMonitor() {
        if (monitorRafId !== null) {
            cancelAnimationFrame(monitorRafId);
            monitorRafId = null;
        }
        if (monitorResizeObs) {
            try { monitorResizeObs.disconnect(); } catch (_) {}
            monitorResizeObs = null;
        }
        if (spotlightEl) {
            spotlightEl.classList.remove('is-tracking');
        }
    }

    function closeTempSidebarIfNeeded() {
        if (!openedTempSidebar) return;
        openedTempSidebar = false;
        try {
            window.OrganizadorApp?.closeSidebarDrawer?.(false);
        } catch (_) {
            const drawer = document.getElementById('sidebar-drawer');
            const bd = document.getElementById('drawer-backdrop');
            drawer?.classList.add('-translate-x-full');
            drawer?.setAttribute('aria-hidden', 'true');
            bd?.classList.add('opacity-0', 'pointer-events-none');
            bd?.classList.remove('opacity-100');
        }
    }

    function openSidebarForTour() {
        const drawer = document.getElementById('sidebar-drawer');
        if (!drawer) return;
        if (drawer.classList.contains('-translate-x-full')) {
            openedTempSidebar = true;
            const toggleBtn = document.getElementById('drawer-toggle-btn');
            if (toggleBtn && typeof toggleBtn.onclick === 'function') {
                toggleBtn.onclick();
            } else {
                drawer.classList.remove('-translate-x-full');
                drawer.setAttribute('aria-hidden', 'false');
            }
        }
    }

    function ensureOverlayDOM() {
        if (rootEl && document.body.contains(rootEl)) return rootEl;

        const wrap = document.createElement('div');
        wrap.id = 'welcome-tour-root';
        wrap.className = 'wt-overlay no-print hidden is-centered-step';
        wrap.setAttribute('role', 'dialog');
        wrap.setAttribute('aria-modal', 'true');
        wrap.setAttribute('aria-label', 'Recorrido guiado de bienvenida');

        wrap.innerHTML = `
            <div class="wt-backdrop-dim tour-backdrop" aria-hidden="true"></div>
            <div id="tour-spotlight-ring" class="wt-spotlight" aria-hidden="true"></div>
            <div class="wt-dialog-card" id="wt-dialog-card">
                <div class="wt-auto-progress-track" aria-hidden="true">
                    <div id="wt-auto-progress-fill" class="wt-auto-progress-fill"></div>
                </div>
                <div class="wt-card-body">
                    <div class="wt-card-top">
                        <div class="wt-badges-row">
                            <span id="wt-chapter-pill" class="wt-chapter-pill"></span>
                            <span id="tour-step-badge" class="wt-step-badge"></span>
                        </div>
                        <button type="button" id="wt-skip-btn" class="wt-btn-ghost">Saltar</button>
                    </div>

                    <div id="wt-emblem-wrap" class="wt-emblem-wrap hidden" aria-hidden="true">
                        <span id="wt-emblem-icon" class="wt-emblem-icon"></span>
                    </div>

                    <h3 id="wt-title" class="wt-title"></h3>

                    <div id="wt-dialogue-box" class="wt-dialogue-box" title="Toca para mostrar todo el texto"></div>

                    <div id="wt-highlights" class="wt-highlights"></div>

                    <div id="wt-dots" class="wt-dots" role="tablist" aria-label="Pasos del recorrido"></div>

                    <div class="wt-actions-row">
                        <button type="button" id="wt-prev-btn" class="wt-btn-secondary">
                            <span class="wt-btn-arrow wt-arrow-prev" aria-hidden="true">←</span>
                            <span>Anterior</span>
                        </button>
                        <button type="button" id="wt-auto-btn" class="wt-btn-auto" aria-pressed="false">▶ Auto</button>
                        <button type="button" id="wt-next-btn" class="wt-btn-primary">
                            <span id="wt-next-label">Siguiente</span>
                            <span id="wt-next-arrow" class="wt-btn-arrow wt-arrow-next" aria-hidden="true">→</span>
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(wrap);
        rootEl = wrap;
        backdropEl = wrap.querySelector('.wt-backdrop-dim');
        spotlightEl = wrap.querySelector('.wt-spotlight');
        cardEl = wrap.querySelector('#wt-dialog-card');

        wrap.querySelector('#wt-skip-btn').onclick = (e) => {
            pulseTourButton(e.currentTarget);
            Tour.close(true);
        };
        wrap.querySelector('#wt-prev-btn').onclick = (e) => {
            pulseTourButton(e.currentTarget);
            Tour.prev();
        };
        wrap.querySelector('#wt-next-btn').onclick = (e) => {
            pulseTourButton(e.currentTarget);
            if (currentIdx >= STEPS.length - 1) {
                Tour.close(true);
            } else {
                Tour.next();
            }
        };
        wrap.querySelector('#wt-auto-btn').onclick = (e) => {
            pulseTourButton(e.currentTarget);
            toggleAutoMode();
        };

        // Tocar el cuadro de diálogo revela inmediatamente todas las líneas y chips
        const dialogueBox = wrap.querySelector('#wt-dialogue-box');
        if (dialogueBox) {
            dialogueBox.addEventListener('click', () => revealAllDialogueInstantly());
        }

        // Gestos swipe izquierda/derecha sobre la tarjeta
        cardEl.addEventListener('pointerdown', (e) => {
            touchStartX = e.clientX;
            touchStartY = e.clientY;
        }, { passive: true });
        cardEl.addEventListener('pointerup', (e) => {
            if (e.target.closest('button')) return;
            const dx = e.clientX - touchStartX;
            const dy = e.clientY - touchStartY;
            if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.45) {
                if (dx < 0) {
                    if (currentIdx < STEPS.length - 1) Tour.next();
                } else {
                    Tour.prev();
                }
            }
        }, { passive: true });

        return wrap;
    }

    function pulseTourButton(btn) {
        if (!btn || isMotionReduced()) return;
        btn.classList.remove('is-tapped');
        void btn.offsetWidth;
        btn.classList.add('is-tapped');
    }

    function updateAutoButtonUI() {
        const btn = rootEl?.querySelector('#wt-auto-btn');
        if (!btn) return;
        btn.setAttribute('aria-pressed', isAutoPlaying ? 'true' : 'false');
        btn.classList.toggle('is-active', isAutoPlaying);
        btn.textContent = isAutoPlaying ? '⏸ Pausar' : '▶ Auto';
    }

    function startAutoStepTimer() {
        clearAutoTimer();
        if (!isAutoPlaying || !isTourVisible) return;

        const bar = rootEl?.querySelector('#wt-auto-progress-fill');
        const duration = AUTO_STEP_DURATION_MS;
        if (bar) {
            bar.style.transition = 'none';
            bar.style.transform = 'scaleX(0)';
            if (!isMotionReduced()) {
                void bar.offsetWidth;
                bar.style.transition = `transform ${duration}ms linear`;
                bar.style.transform = 'scaleX(1)';
            } else {
                bar.style.transform = 'scaleX(1)';
            }
        }

        autoTimerId = setTimeout(() => {
            autoTimerId = null;
            if (!isTourVisible || !isAutoPlaying) return;
            if (currentIdx < STEPS.length - 1) {
                renderStep(currentIdx + 1);
            } else {
                isAutoPlaying = false;
                updateAutoButtonUI();
                Tour.close(true);
            }
        }, duration);
    }

    function toggleAutoMode() {
        window.HapticsModule?.light?.();
        isAutoPlaying = !isAutoPlaying;
        updateAutoButtonUI();
        if (isAutoPlaying) {
            startAutoStepTimer();
        } else {
            clearAutoTimer();
        }
    }

    function findVisibleTarget(selectorList) {
        if (!selectorList) return null;
        const selectors = selectorList.split(',').map(s => s.trim()).filter(Boolean);
        for (const sel of selectors) {
            let candidates = [];
            try {
                candidates = Array.from(document.querySelectorAll(sel));
            } catch (_) {
                continue;
            }
            for (const el of candidates) {
                const cs = window.getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) {
                    continue;
                }
                const rect = el.getBoundingClientRect();
                if (rect.width > 12 && rect.height > 12) {
                    return el;
                }
            }
        }
        return null;
    }

    function resolveSpotlightRadius(target, rect) {
        if (!target) return 16;
        try {
            const cs = window.getComputedStyle(target);
            const raw = parseFloat(cs.borderTopLeftRadius) || 0;
            if (raw <= 1 && rect.left <= 4 && rect.top <= 4) {
                return 4;
            }
            return Math.max(8, Math.min(28, Math.round(raw + 4)));
        } catch (_) {
            return 16;
        }
    }

    function scrollInstantTo(top = 0) {
        const html = document.documentElement;
        const prevBehavior = html.style.scrollBehavior;
        html.style.scrollBehavior = 'auto';
        try {
            window.scrollTo({ top: Math.max(0, top), left: 0, behavior: 'instant' });
        } catch (_) {
            window.scrollTo(0, Math.max(0, top));
        }
        html.style.scrollBehavior = prevBehavior;
    }

    function frameTargetInstantly(target, step) {
        if (!target) return;
        if (step.id === 'header') {
            if (window.scrollY > 0 || target.getBoundingClientRect().top < 0) {
                scrollInstantTo(0);
            }
            return;
        }
        if (step.fixedTarget) return;
        const vw = window.innerWidth || 390;
        const vh = window.innerHeight || 844;
        const headerEl = document.querySelector('header');
        const hRect = headerEl ? headerEl.getBoundingClientRect() : null;
        const safeTop = (hRect && hRect.bottom > 10 && hRect.bottom < vh * 0.35 ? hRect.bottom : 68) + 12;
        const mobile = vw <= MOBILE_BREAKPOINT;
        const cardHeight = mobile && cardEl ? Math.min(vh * 0.48, cardEl.offsetHeight || 240) : 0;
        const safeBottom = mobile ? (vh - cardHeight - 24) : (vh - 24);

        const rect = target.getBoundingClientRect();
        if (rect.top < safeTop || rect.bottom > safeBottom) {
            const targetScrollTop = Math.max(0, window.scrollY + rect.top - safeTop - 8);
            scrollInstantTo(targetScrollTop);
        }
    }

    function positionSpotlightAndCard(step, target) {
        if (!rootEl || !spotlightEl || !cardEl) return;
        const vw = window.innerWidth || 390;
        const vh = window.innerHeight || 844;
        const mobile = isMobileSheetLayout();

        if (step.kind === 'intro' || step.kind === 'outro' || !target) {
            rootEl.classList.add('is-centered-step');
            spotlightEl.classList.remove('is-active');
            cardEl.classList.remove('is-mobile-sheet', 'is-floating-card');
            cardEl.style.left = '';
            cardEl.style.top = '';
            cardEl.style.right = '';
            cardEl.style.bottom = '';
            return;
        }

        rootEl.classList.remove('is-centered-step');

        let rawRect = target.getBoundingClientRect();
        if (step.id === 'header' && (rawRect.top < -4 || rawRect.bottom < 32)) {
            scrollInstantTo(0);
            rawRect = target.getBoundingClientRect();
        }
        const pad = mobile ? 4 : 6;
        const edge = 2;

        let left = Math.max(edge, rawRect.left - pad);
        let top = Math.max(edge, rawRect.top - pad);
        let right = Math.min(vw - edge, rawRect.right + pad);
        let bottom = Math.min(vh - edge, rawRect.bottom + pad);

        if (mobile) {
            cardEl.classList.add('is-mobile-sheet');
            cardEl.classList.remove('is-floating-card');
            cardEl.style.left = '';
            cardEl.style.top = '';
            cardEl.style.right = '';
            cardEl.style.bottom = '';

            // Medir la tarjeta bottom-sheet y recortar el límite inferior del spotlight
            const cardRect = cardEl.getBoundingClientRect();
            if (cardRect.top > 40) {
                const maxSpotBottom = Math.max(top + 28, cardRect.top - 10);
                bottom = Math.min(bottom, maxSpotBottom);
            }
        }

        const width = Math.max(24, right - left);
        const height = Math.max(24, bottom - top);
        const radius = resolveSpotlightRadius(target, rawRect);

        spotlightEl.style.left = `${Math.round(left)}px`;
        spotlightEl.style.top = `${Math.round(top)}px`;
        spotlightEl.style.width = `${Math.round(width)}px`;
        spotlightEl.style.height = `${Math.round(height)}px`;
        spotlightEl.style.borderRadius = `${radius}px`;
        spotlightEl.classList.add('is-active');

        if (!mobile) {
            cardEl.classList.remove('is-mobile-sheet');
            cardEl.classList.add('is-floating-card');
            cardEl.style.right = 'auto';
            cardEl.style.bottom = 'auto';

            const margin = 14;
            const cw = cardEl.offsetWidth || 380;
            const ch = cardEl.offsetHeight || 260;

            const clampX = (x) => Math.max(margin, Math.min(vw - cw - margin, x));
            const clampY = (y) => Math.max(margin, Math.min(vh - ch - margin, y));

            const spotCenterX = left + width / 2;
            const fitsRight = (right + margin + cw) <= (vw - margin);
            const fitsBelow = (bottom + margin + ch) <= (vh - margin);
            const fitsAbove = (top - margin - ch) >= margin;
            const fitsLeft = (left - margin - cw) >= margin;

            let cardX, cardY;
            if (step.id === 'sidebar' && fitsRight) {
                cardX = right + margin;
                cardY = clampY(top + 18);
            } else if (fitsBelow) {
                cardX = clampX(spotCenterX - cw / 2);
                cardY = bottom + margin;
            } else if (fitsAbove) {
                cardX = clampX(spotCenterX - cw / 2);
                cardY = top - ch - margin;
            } else if (fitsRight) {
                cardX = right + margin;
                cardY = clampY(top);
            } else if (fitsLeft) {
                cardX = left - cw - margin;
                cardY = clampY(top);
            } else {
                cardX = clampX(vw - cw - margin);
                cardY = clampY(vh - ch - margin);
            }

            cardEl.style.left = `${Math.round(cardX)}px`;
            cardEl.style.top = `${Math.round(cardY)}px`;
        }
    }

    function startAlignmentMonitor(step, target) {
        stopAlignmentMonitor();
        if (!target || step.kind !== 'spotlight') return;

        spotlightEl?.classList.add('is-tracking');
        monitorEndTime = performance.now() + SETTLE_MONITOR_MS;

        if (typeof ResizeObserver !== 'undefined') {
            try {
                monitorResizeObs = new ResizeObserver(() => {
                    if (isTourVisible && activeTargetEl) {
                        positionSpotlightAndCard(STEPS[currentIdx], activeTargetEl);
                    }
                });
                monitorResizeObs.observe(target);
            } catch (_) {}
        }

        const tick = () => {
            if (!isTourVisible || !activeTargetEl) {
                stopAlignmentMonitor();
                return;
            }
            positionSpotlightAndCard(STEPS[currentIdx], activeTargetEl);
            if (performance.now() < monitorEndTime) {
                monitorRafId = requestAnimationFrame(tick);
            } else {
                monitorRafId = null;
                spotlightEl?.classList.remove('is-tracking');
            }
        };
        monitorRafId = requestAnimationFrame(tick);
    }

    function revealAllDialogueInstantly() {
        if (allRevealed || !rootEl) return;
        allRevealed = true;
        clearRevealTimers();
        rootEl.querySelectorAll('.wt-dialogue-line, .wt-highlight-pill').forEach(el => {
            el.classList.add('is-shown');
        });
    }

    function renderDialogueAndPills(step) {
        clearRevealTimers();
        allRevealed = false;
        const dialogueBox = rootEl.querySelector('#wt-dialogue-box');
        const highlightsBox = rootEl.querySelector('#wt-highlights');
        const reduced = isMotionReduced();

        const lines = Array.isArray(step.lines) ? step.lines : [];
        const pills = Array.isArray(step.highlights) ? step.highlights : [];

        if (dialogueBox) {
            dialogueBox.innerHTML = lines.map((line, i) =>
                `<p class="wt-dialogue-line${(i === 0 || reduced) ? ' is-shown' : ''}">${line}</p>`
            ).join('');
        }

        if (highlightsBox) {
            highlightsBox.innerHTML = pills.map(label =>
                `<span class="wt-highlight-pill${reduced ? ' is-shown' : ''}">${label}</span>`
            ).join('');
        }

        if (reduced) {
            allRevealed = true;
            return;
        }

        const lineNodes = dialogueBox ? Array.from(dialogueBox.querySelectorAll('.wt-dialogue-line')) : [];
        const pillNodes = highlightsBox ? Array.from(highlightsBox.querySelectorAll('.wt-highlight-pill')) : [];

        for (let i = 1; i < lineNodes.length; i++) {
            const t = setTimeout(() => {
                lineNodes[i].classList.add('is-shown');
            }, i * DIALOGUE_BEAT_MS);
            revealTimers.push(t);
        }

        const pillsStartDelay = Math.max(260, lineNodes.length * DIALOGUE_BEAT_MS - 300);
        pillNodes.forEach((pill, i) => {
            const t = setTimeout(() => {
                pill.classList.add('is-shown');
                if (i === pillNodes.length - 1) allRevealed = true;
            }, pillsStartDelay + i * PILL_BEAT_MS);
            revealTimers.push(t);
        });
    }

    function renderStep(idx, direction = null) {
        const prevIdx = currentIdx;
        currentIdx = Math.max(0, Math.min(STEPS.length - 1, idx));
        const dir = direction || (currentIdx < prevIdx ? 'backward' : 'forward');
        const step = STEPS[currentIdx];
        const wrap = ensureOverlayDOM();

        stopAlignmentMonitor();
        clearAutoTimer();

        // Cerrar paneles temporales del paso previo si no corresponden al nuevo paso
        if (!step.openSidebarAlways && !(step.openSidebarMobile && isMobileSheetLayout())) {
            closeTempSidebarIfNeeded();
        }

        // Navegación automática a la vista correspondiente antes de medir
        if (step.previewAction && window.OrganizadorApp?.switchView) {
            if (window.OrganizadorApp.currentView !== step.previewAction) {
                window.OrganizadorApp.switchView(step.previewAction);
            }
            scrollInstantTo(0);
        } else if (step.id === 'header') {
            scrollInstantTo(0);
        }
        if (step.openSidebarAlways || (step.openSidebarMobile && isMobileSheetLayout())) {
            openSidebarForTour();
        }

        // Actualizar contenido de tarjeta
        wrap.querySelector('#wt-chapter-pill').textContent = step.chapter;
        wrap.querySelector('#tour-step-badge').textContent = step.badge;
        wrap.querySelector('#wt-title').textContent = step.title;

        const emblemWrap = wrap.querySelector('#wt-emblem-wrap');
        const emblemIcon = wrap.querySelector('#wt-emblem-icon');
        if (emblemWrap && emblemIcon) {
            if (step.emblem && (step.kind === 'intro' || step.kind === 'outro')) {
                emblemIcon.textContent = step.emblem;
                emblemWrap.classList.remove('hidden');
            } else {
                emblemWrap.classList.add('hidden');
            }
        }

        renderDialogueAndPills(step);

        // Animación de entrada de tarjeta y transición direccional de contenido (Anterior ↔ Siguiente)
        const cardBodyEl = wrap.querySelector('.wt-card-body');
        if (!isMotionReduced() && cardEl) {
            cardEl.classList.remove('is-entering');
            void cardEl.offsetWidth;
            cardEl.classList.add('is-entering');
            if (cardBodyEl) {
                cardBodyEl.classList.remove('is-step-forward', 'is-step-backward');
                void cardBodyEl.offsetWidth;
                cardBodyEl.classList.add(dir === 'backward' ? 'is-step-backward' : 'is-step-forward');
            }
        }

        // Botones
        const prevBtn = wrap.querySelector('#wt-prev-btn');
        const nextBtn = wrap.querySelector('#wt-next-btn');
        const nextLabel = wrap.querySelector('#wt-next-label');
        const nextArrow = wrap.querySelector('#wt-next-arrow');
        if (prevBtn) {
            prevBtn.disabled = currentIdx === 0;
            prevBtn.classList.toggle('is-disabled', currentIdx === 0);
        }
        if (nextLabel) {
            const isLast = currentIdx === STEPS.length - 1;
            nextLabel.textContent = isLast ? '¡Empezar!' : 'Siguiente';
            if (nextArrow) nextArrow.textContent = isLast ? '✨' : '→';
        } else if (nextBtn) {
            nextBtn.textContent = currentIdx === STEPS.length - 1 ? '¡Empezar!' : 'Siguiente';
        }

        // Indicadores de puntos
        const dotsWrap = wrap.querySelector('#wt-dots');
        if (dotsWrap) {
            dotsWrap.innerHTML = '';
            STEPS.forEach((s, i) => {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.setAttribute('role', 'tab');
                dot.setAttribute('aria-selected', i === currentIdx ? 'true' : 'false');
                dot.setAttribute('aria-label', `Paso ${i + 1}: ${s.title}`);
                dot.className = i === currentIdx ? 'wt-dot is-active' : 'wt-dot';
                dot.onclick = () => {
                    window.HapticsModule?.light?.();
                    renderStep(i);
                };
                dotsWrap.appendChild(dot);
            });
        }

        // Encuadre y medición del spotlight
        if (step.kind === 'spotlight') {
            const target = findVisibleTarget(step.targetSelector);
            activeTargetEl = target;
            if (target) {
                frameTargetInstantly(target, step);
                positionSpotlightAndCard(step, target);
                startAlignmentMonitor(step, target);
            } else {
                positionSpotlightAndCard(step, null);
            }
        } else {
            activeTargetEl = null;
            positionSpotlightAndCard(step, null);
        }

        updateAutoButtonUI();
        if (isAutoPlaying) {
            startAutoStepTimer();
        }
    }

    function bindInputLocks() {
        if (!boundKeyHandler) {
            boundKeyHandler = (e) => {
                if (!Tour.isOpen()) return;
                const blockedScrollKeys = [' ', 'Spacebar', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
                if (blockedScrollKeys.includes(e.key)) {
                    e.preventDefault();
                    return;
                }
                if (e.key === 'Escape') {
                    e.preventDefault();
                    Tour.close(true);
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    Tour.next();
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    Tour.prev();
                }
            };
            window.addEventListener('keydown', boundKeyHandler, true);
        }

        const allowCardScrollOnly = (e) => {
            if (!Tour.isOpen()) return;
            const insideCard = cardEl && cardEl.contains(e.target);
            if (insideCard && cardEl.scrollHeight > cardEl.clientHeight + 2) {
                return;
            }
            if (e.cancelable) e.preventDefault();
        };

        if (!boundWheelHandler) {
            boundWheelHandler = allowCardScrollOnly;
            window.addEventListener('wheel', boundWheelHandler, { capture: true, passive: false });
        }
        if (!boundTouchMoveHandler) {
            boundTouchMoveHandler = allowCardScrollOnly;
            window.addEventListener('touchmove', boundTouchMoveHandler, { capture: true, passive: false });
        }

        if (!boundResizeHandler) {
            boundResizeHandler = () => {
                if (!Tour.isOpen()) return;
                const step = STEPS[currentIdx];
                if (step?.kind === 'spotlight') {
                    const target = findVisibleTarget(step.targetSelector);
                    activeTargetEl = target;
                    positionSpotlightAndCard(step, target);
                } else {
                    positionSpotlightAndCard(step, null);
                }
            };
            window.addEventListener('resize', boundResizeHandler);
        }
    }

    function unbindInputLocks() {
        if (boundKeyHandler) {
            window.removeEventListener('keydown', boundKeyHandler, true);
            boundKeyHandler = null;
        }
        if (boundWheelHandler) {
            window.removeEventListener('wheel', boundWheelHandler, true);
            boundWheelHandler = null;
        }
        if (boundTouchMoveHandler) {
            window.removeEventListener('touchmove', boundTouchMoveHandler, true);
            boundTouchMoveHandler = null;
        }
        if (boundResizeHandler) {
            window.removeEventListener('resize', boundResizeHandler);
            boundResizeHandler = null;
        }
    }

    const Tour = {
        STEPS,

        isOpen() {
            return Boolean(isTourVisible && rootEl && !rootEl.classList.contains('hidden'));
        },

        start(opts = {}) {
            const Storage = window.StorageModule;
            if (!opts.force && Storage?.isTourCompleted?.()) {
                return false;
            }
            const wrap = ensureOverlayDOM();
            prevViewBeforeTour = window.OrganizadorApp?.currentView || 'subjects';
            isTourVisible = true;
            isAutoPlaying = Boolean(opts.auto);

            document.documentElement.classList.add('has-welcome-tour');
            document.body.classList.add('has-welcome-tour');
            scrollInstantTo(0);

            wrap.classList.remove('hidden');
            wrap.classList.add('active');

            bindInputLocks();
            renderStep(typeof opts.startIndex === 'number' ? opts.startIndex : 0);
            return true;
        },

        next() {
            if (!Tour.isOpen()) return;
            window.HapticsModule?.light?.();
            if (currentIdx >= STEPS.length - 1) {
                Tour.close(true);
            } else {
                renderStep(currentIdx + 1, 'forward');
            }
        },

        prev() {
            if (!Tour.isOpen() || currentIdx <= 0) return;
            window.HapticsModule?.light?.();
            renderStep(currentIdx - 1, 'backward');
        },

        goTo(index) {
            if (!Tour.isOpen()) return;
            renderStep(index);
        },

        toggleAuto() {
            if (!Tour.isOpen()) return;
            toggleAutoMode();
        },

        close(markCompleted = true) {
            clearAutoTimer();
            clearRevealTimers();
            stopAlignmentMonitor();
            unbindInputLocks();
            closeTempSidebarIfNeeded();

            isTourVisible = false;
            isAutoPlaying = false;
            activeTargetEl = null;

            if (markCompleted) {
                window.StorageModule?.setTourCompleted?.(true);
            }

            if (rootEl) {
                rootEl.classList.remove('active');
                rootEl.classList.add('hidden');
            }
            if (spotlightEl) {
                spotlightEl.classList.remove('is-active', 'is-tracking');
            }

            document.documentElement.classList.remove('has-welcome-tour');
            document.body.classList.remove('has-welcome-tour');
            if (!document.querySelector('.modal-overlay.active:not(.hidden)')) {
                document.body.classList.remove('overflow-hidden');
            }

            if (prevViewBeforeTour && window.OrganizadorApp?.switchView && window.OrganizadorApp.currentView !== prevViewBeforeTour) {
                window.OrganizadorApp.switchView(prevViewBeforeTour);
            }
            prevViewBeforeTour = null;
        }
    };

    window.TourModule = Tour;
})();
