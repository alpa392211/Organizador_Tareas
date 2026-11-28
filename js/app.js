/**
 * Aplicación Principal - Orquestador
 * Integra UI, navegación por Drawer, perfil de usuario y periodo manual,
 * ciclo escolar obligatorio, notas rápidas con galería de fotos,
 * baúl de archivados con depuración de 60 días y telarañas decorativas,
 * selector de 5 tipografías mediante botones interactivos, sistema háptico,
 * botón central de atajo de acción rápida personalizable y widgets nativos.
 */

(() => {
    const DIAG_STORAGE_KEY = 'org_escolar_diag_log_v1';
    const DIAG_MAX_ENTRIES = 20;

    const DiagnosticsModule = (() => {
        let memoryLog = [];
        try {
            const raw = localStorage.getItem(DIAG_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    memoryLog = parsed.slice(-DIAG_MAX_ENTRIES);
                }
            }
        } catch (_) {
            memoryLog = [];
        }

        function getVersion() {
            return window.StorageModule?.APP_VERSION || '1.7.0';
        }

        function persist() {
            try {
                localStorage.setItem(DIAG_STORAGE_KEY, JSON.stringify(memoryLog));
            } catch (_) {}
        }

        function record(step, err) {
            const entry = {
                step: String(step || 'desconocido'),
                message: (err && err.message) ? String(err.message) : String(err || 'Error desconocido'),
                stack: (err && err.stack) ? String(err.stack).split('\n').slice(0, 4).join(' | ') : '',
                timestamp: new Date().toISOString(),
                version: getVersion(),
                userAgent: (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : 'unknown'
            };
            memoryLog.push(entry);
            if (memoryLog.length > DIAG_MAX_ENTRIES) {
                memoryLog = memoryLog.slice(-DIAG_MAX_ENTRIES);
            }
            persist();
            return entry;
        }

        function getEntries() {
            return memoryLog.slice();
        }

        function clear() {
            memoryLog = [];
            try {
                localStorage.removeItem(DIAG_STORAGE_KEY);
            } catch (_) {}
        }

        function buildReport() {
            const entries = getEntries();
            const header = [
                '=== Informe de Diagnóstico — Organizador Escolar Pro ===',
                `Versión: ${getVersion()}`,
                `Fecha: ${new Date().toISOString()}`,
                `Navegador: ${(typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : 'unknown'}`,
                `Pantalla: ${window.innerWidth || 0}x${window.innerHeight || 0} (dpr ${window.devicePixelRatio || 1})`,
                `Errores registrados (${entries.length}/${DIAG_MAX_ENTRIES}):`
            ];
            if (entries.length === 0) {
                header.push('  (Sin errores registrados)');
            } else {
                entries.forEach((item, idx) => {
                    header.push(`  #${idx + 1} [${item.timestamp}] paso="${item.step}" msg="${item.message}"`);
                });
            }
            return header.join('\n');
        }

        async function copyReport() {
            const report = buildReport();
            try {
                if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                    await navigator.clipboard.writeText(report);
                    return { copied: true, report };
                }
            } catch (_) {}

            try {
                const ta = document.createElement('textarea');
                ta.value = report;
                ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
                document.body.appendChild(ta);
                ta.select();
                ta.setSelectionRange(0, report.length);
                const ok = Boolean(document.execCommand && document.execCommand('copy'));
                ta.remove();
                if (ok) return { copied: true, report };
            } catch (_) {}

            return { copied: false, report };
        }

        if (typeof window !== 'undefined' && !window.__diagListenersBound) {
            window.__diagListenersBound = true;
            window.addEventListener('error', (event) => {
                record('window.error', event?.error || event?.message || 'Error global');
            });
            window.addEventListener('unhandledrejection', (event) => {
                record('window.unhandledrejection', event?.reason || 'Promesa rechazada');
            });
        }

        return { record, getEntries, clear, buildReport, copyReport };
    })();

    window.DiagnosticsModule = DiagnosticsModule;

    function safeStep(nombre, fn) {
        try {
            const res = fn();
            if (res && typeof res.then === 'function') {
                return res.catch((err) => {
                    DiagnosticsModule.record(nombre, err);
                    console.error(`[safeStep:${nombre}] Error asíncrono:`, err);
                    return undefined;
                });
            }
            return res;
        } catch (err) {
            DiagnosticsModule.record(nombre, err);
            console.error(`[safeStep:${nombre}] Error:`, err);
            return undefined;
        }
    }

    const VAULT_CATALOG = {
        'APOLLO11': {
            id: 'APOLLO11',
            name: 'Misión Espacial Apollo 11',
            icon: '🚀',
            category: 'PROTOCOLO CÓSMICO',
            themeId: 'apollo',
            badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30',
            phrase: '«Un pequeño paso para el estudiante, un gran salto para tu semestre»',
            description: 'Has desbloqueado el diseño cósmico interestelar. Despliega fondos galácticos profundos, propulsores 🚀 en botones principales y lluvia de cohetes espaciales al completar asignaciones.',
            actionLabel: 'Activar Tema Apollo 11 🚀',
            themeClass: 'theme-apollo',
            supportsRockets: true
        },
        '06062009': {
            id: '06062009',
            name: 'Starlight Tribute ✨',
            icon: '✨',
            category: 'DEDICATORIA PRIVADA',
            themeId: 'starlight',
            badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-400/30',
            phrase: 'Tu eres alguien especial por conocer esta fecha...',
            description: 'Bajo el manto de las estrellas, este protocolo conmemorativo rinde homenaje a un lazo eterno que trasciende el tiempo y el espacio. Activa el diseño cósmico Starlight con acentos celestiales y violeta nocturno.',
            actionLabel: 'Activar Tema Starlight ✨',
            themeClass: 'theme-starlight',
            supportsRockets: false
        },
        'EDUARDO': {
            id: 'EDUARDO',
            name: 'Protocolo Creador VIP',
            icon: '👑',
            category: 'CREDENCIAL DE FUNDADOR',
            themeId: 'eduardo-gold',
            badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
            phrase: '«Reconocimiento de Autoría y Excelencia al Creador»',
            description: '¡Bienvenido! Has activado la credencial de Fundador y el Tema Maestro Dorado, reservado con acabados en oro pulido, acentos de corona VIP 👑 y bordes de máxima distinción estudiantil.',
            actionLabel: 'Activar Tema Maestro Dorado 👑',
            themeClass: 'theme-eduardo-gold',
            supportsRockets: false
        },
        'PINGUINO': {
            id: 'PINGUINO',
            name: 'Edición Glacial Pingüino',
            icon: '🐧',
            category: 'VERSIÓN MAESTRA',
            themeId: 'penguin',
            badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30',
            phrase: '«Elegancia polar, resistencia bajo cero y concentración absoluta»',
            description: 'Tema conmemorativo polar glacial. Acentos en cian polar glacial, pingüinos vigilando tus metas y escarcha visual en recordatorios.',
            actionLabel: 'Activar Modo Polar Pingüino 🐧',
            themeClass: 'theme-penguin',
            supportsRockets: false
        },
        'RETRO80S': {
            id: 'RETRO80S',
            name: 'Synthwave Neon 1984',
            icon: '🌆',
            category: 'RETROFUTURISMO',
            themeId: 'synthwave',
            badgeClass: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/30',
            phrase: '«Conduciendo por la autopista digital bajo el sol poniente de neón»',
            description: 'Estética cyberpunk retro con degradados en magenta electrizante, violeta y cian brillante. Perfecto para sesiones de programación o estudio con música lo-fi.',
            actionLabel: 'Activar Synthwave Neón 🌆',
            themeClass: 'theme-synthwave',
            supportsRockets: false
        },
        'MATRIX99': {
            id: 'MATRIX99',
            name: 'Terminal Matrix / Cyberspace',
            icon: '🟢',
            category: 'HACKER PROTOCOL',
            themeId: 'matrix',
            badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
            phrase: '«Despierta, estudiante... Matrix tiene tus materias»',
            description: 'Modo consola monocromática verde fósforo sobre negro azabache puro. Tipografía monoespaciada con aura de terminal UNIX y cero distracciones.',
            actionLabel: 'Entrar a la Matrix 🟢',
            themeClass: 'theme-matrix',
            supportsRockets: false
        },
        'ZENPEACE': {
            id: 'ZENPEACE',
            name: 'Jardín Zen / Cerezo Sakura',
            icon: '🌸',
            category: 'BIENESTAR Y PAZ',
            themeId: 'sakura',
            badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
            phrase: '«Calma mental y serenidad ante los exámenes finales»',
            description: 'Paleta pastel inspirada en la flor de cerezo y jardines tradicionales de Kioto. Suaviza la fatiga visual con tonos rosa tenue y verde salvia pacífico.',
            actionLabel: 'Activar Jardín Zen 🌸',
            themeClass: 'theme-sakura',
            supportsRockets: false
        },
        'COFFEE42': {
            id: 'COFFEE42',
            name: 'Modo Barista / Dark Roast',
            icon: '☕',
            category: 'ESTUDIO NOCTURNO',
            themeId: 'coffee',
            badgeClass: 'bg-amber-600/20 text-amber-300 border-amber-600/30',
            phrase: '«La respuesta a la vida, el universo y una taza de café perfecta»',
            description: 'Gama aromática de moka, caramelo y café tostado profundo. Diseñado para acompañar tus largas noches de lecturas académicas con una sensación cálida y acogedora.',
            actionLabel: 'Servir Café Tostado ☕',
            themeClass: 'theme-coffee',
            supportsRockets: false
        },
        'ARCADE90': {
            id: 'ARCADE90',
            name: 'Arcade Gamer 8-Bit',
            icon: '👾',
            category: 'NOSTALGIA RETRO',
            themeId: 'arcade',
            badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/30',
            phrase: '«INSERT COIN TO STUDY • HIGH SCORE: 10.0 EN CÁLCULO»',
            description: 'Viaja a los salones recreativos de los 90. Insignias pixeladas, bordes llamativos retro y efectos de gamificación en el seguimiento de tus metas.',
            actionLabel: 'Start Game 8-Bit 👾',
            themeClass: 'theme-arcade',
            supportsRockets: false
        },
        'STUDYMAX': {
            id: 'STUDYMAX',
            name: 'Hiperenfoque / Modo Einstein',
            icon: '⚡',
            category: 'ALTO RENDIMIENTO',
            themeId: 'hyperfocus',
            badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-400/30',
            phrase: '«Estado de flujo puro: 100% productividad, 0% procrastinación»',
            description: 'Tema azul marino profundo de alto contraste optimizado para máxima legibilidad científica. Elimina elementos superfluos para entrar en sesión de estudio profundo.',
            actionLabel: 'Activar Hiperenfoque ⚡',
            themeClass: 'theme-hyperfocus',
            supportsRockets: false
        },
        'READABLE': {
            id: 'READABLE',
            name: 'Tipografía Lexend Hiperlegible',
            icon: '📖',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'readable',
            badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-400/30',
            phrase: '«Claridad sin esfuerzo para cada palabra y cada examen»',
            description: 'Desbloquea la tipografía Lexend, diseñada para reducir la fatiga ocular y facilitar la lectura fluida en sesiones maratónicas de estudio.',
            actionLabel: 'Aplicar Tipografía Lexend 📖',
            themeClass: null,
            supportsRockets: false
        },
        'FIRACODE': {
            id: 'FIRACODE',
            name: 'Tipografía Fira Code Hacker',
            icon: '💻',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'firacode',
            badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
            phrase: '«01000011 01001111 01000100 01000101 — Todo bajo control»',
            description: 'Convierte toda la interfaz en una terminal de desarrollo con Fira Code. Para estudiantes de ingeniería y devoradores de código.',
            actionLabel: 'Aplicar Fira Code Mono 💻',
            themeClass: null,
            supportsRockets: false
        },
        'PLAYFAIR': {
            id: 'PLAYFAIR',
            name: 'Tipografía Playfair Imperial',
            icon: '🖋️',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'playfair',
            badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
            phrase: '«La excelencia académica escrita con remates de alta distinción»',
            description: 'Tipografía con serifa editorial de alto contraste, inspirada en las imprentas europeas del siglo XVIII. Dale a tu horario el porte de un manuscrito de honor.',
            actionLabel: 'Aplicar Playfair Imperial 🖋️',
            themeClass: null,
            supportsRockets: false
        },
        'HANDNOTE': {
            id: 'HANDNOTE',
            name: 'Tipografía Caveat Cuaderno',
            icon: '📝',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'caveat',
            badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
            phrase: '«Como los mejores apuntes en la libreta de tu compañero estrella»',
            description: 'Aura manuscrita casual y cálida con la fuente Caveat. Hace que cada tarea y apunte se sienta auténtico, cercano y libre de estrés.',
            actionLabel: 'Aplicar Caveat Cuaderno 📝',
            themeClass: null,
            supportsRockets: false
        },
        'ORBITRON': {
            id: 'ORBITRON',
            name: 'Tipografía Orbitron Cyber HUD',
            icon: '🛸',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'orbitron',
            badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30',
            phrase: '«SISTEMAS ACADÉMICOS 100% OPERATIVOS • COORDENADAS FIJADAS»',
            description: 'Diseño geométrico cibernético angular. Transforma tu organizador en el panel de control táctico de una nave de exploración espacial.',
            actionLabel: 'Aplicar Orbitron Cyber 🛸',
            themeClass: null,
            supportsRockets: false
        },
        'GROTESK': {
            id: 'GROTESK',
            name: 'Tipografía Space Grotesk Geométrica',
            icon: '🛰️',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'spacegrotesk',
            badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30',
            phrase: '«PRECISIÓN MODERNA • PROPORCIONES ARQUITECTÓNICAS»',
            description: 'Tipografía geométrica limpia de alto carácter editorial. Equilibra claridad matemática con estilo técnico contemporáneo.',
            actionLabel: 'Aplicar Space Grotesk 🛰️',
            themeClass: null,
            supportsRockets: false
        },
        'FREDOKA': {
            id: 'FREDOKA',
            name: 'Tipografía Fredoka Redondeada',
            icon: '🫧',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'fredoka',
            badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
            phrase: '«ENERGÍA AMIGABLE • TUS CURSOS EN ARMONÍA»',
            description: 'Trazos suaves, redondeados y expresivos para hacer tus listas de materias y recordatorios mucho más agradables.',
            actionLabel: 'Aplicar Fredoka 🫧',
            themeClass: null,
            supportsRockets: false
        },
        'SCRIPTY': {
            id: 'SCRIPTY',
            name: 'Tipografía Dancing Script Caligráfica',
            icon: '🪶',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'dancingscript',
            badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-400/30',
            phrase: '«TRAZO ARTESANAL • TU CUADERNO DE AUTOR»',
            description: 'Caligrafía elegante de trazo fluido que convierte tus encabezados y libretas en apuntes con firma personal.',
            actionLabel: 'Aplicar Dancing Script 🪶',
            themeClass: null,
            supportsRockets: false
        },
        'PIXEL88': {
            id: 'PIXEL88',
            name: 'Tipografía Pixelify Retro 8-Bit',
            icon: '🕹️',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'pixelify',
            badgeClass: 'bg-violet-500/20 text-violet-300 border-violet-400/30',
            phrase: '«READY PLAYER ONE • LEVEL UP ACADEMICS»',
            description: 'Estilo pixel art clásico inspirado en consolas portátiles retro para acompañar sesiones de estudio con espíritu arcade.',
            actionLabel: 'Aplicar Pixelify Retro 🕹️',
            themeClass: null,
            supportsRockets: false
        },
        'TYPEWRIT': {
            id: 'TYPEWRIT',
            name: 'Tipografía Special Elite Máquina de Escribir',
            icon: '⌨️',
            category: 'TIPOGRAFÍA SECRETA',
            type: 'font',
            fontKey: 'specialelite',
            badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
            phrase: '«EDICIÓN ARCHIVADA • BORRADOR ORIGINAL»',
            description: 'Estética auténtica de máquina de escribir vintage sobre papel para ensayos, notas literarias y crónicas diarias.',
            actionLabel: 'Aplicar Special Elite ⌨️',
            themeClass: null,
            supportsRockets: false
        },
        'KRONOS99': {
            id: 'KRONOS99',
            name: '⚡ Llave Maestra Universal (KRONOS99)',
            icon: '⚡',
            category: 'PROTOCOLO MAESTRO • ACCESO TOTAL',
            badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
            phrase: '«ACCESO TOTAL CONCEDIDO • 100% PROTOCOLOS Y FUENTES DESBLOQUEADOS»',
            description: '¡Has descifrado la clave maestra universal! Se han desbloqueado simultáneamente los 10 temas de personalización (en modo claro y oscuro), el modo monocromático y las 10 familias tipográficas secretas en tu organizador.',
            actionLabel: 'Explorar Bóveda Completa 🔓',
            themeId: null,
            themeClass: null,
            supportsRockets: false,
            isMasterCode: true
        }
    };

    const VAULT_ALIASES = {
        // APOLLO11
        'APOLLO11': 'APOLLO11', 'APOLLO': 'APOLLO11', 'APOLO11': 'APOLLO11', 'APOL-LO11': 'APOLLO11', 'APOLLO_1': 'APOLLO11',
        // 06062009
        '06062009': '06062009', '6062009': '06062009', '0606-2009': '06062009', '0606/2009': '06062009', '060609': '06062009', '06-06-2009': '06062009', '06/06/2009': '06062009',
        // EDUARDO (7 letters!)
        'EDUARDO': 'EDUARDO', 'EDUARDO1': 'EDUARDO', 'EDUARDO_': 'EDUARDO', 'EDUARD0': 'EDUARDO',
        '0EDUARDO': 'EDUARDO', 'EDWARD00': 'EDUARDO', 'EDUARD': 'EDUARDO', 'EDWARDO': 'EDUARDO', 'EDUARDOO': 'EDUARDO',
        // PINGUINO
        'PINGUINO': 'PINGUINO', 'PENGUIN1': 'PINGUINO', 'PINGUIN0': 'PINGUINO', 'PENGUIN': 'PINGUINO', 'PINGUIN': 'PINGUINO',
        // RETRO80S
        'RETRO80S': 'RETRO80S', 'SYNTHWAV': 'RETRO80S', 'NEON1984': 'RETRO80S', 'RETRO80_': 'RETRO80S', 'RETRO80': 'RETRO80S',
        // MATRIX99
        'MATRIX99': 'MATRIX99', 'NEOHACKR': 'MATRIX99', 'CYBERNET': 'MATRIX99', 'MATRIX_1': 'MATRIX99', 'MATRIX': 'MATRIX99',
        // ZENPEACE
        'ZENPEACE': 'ZENPEACE', 'SAKURA01': 'ZENPEACE', 'MINIMAL_': 'ZENPEACE', 'ZENPEAC_': 'ZENPEACE', 'ZENPEAC': 'ZENPEACE',
        // COFFEE42
        'COFFEE42': 'COFFEE42', 'CAFECITO': 'COFFEE42', 'ESPRESSO': 'COFFEE42', 'COFFEE__': 'COFFEE42', 'COFFEE': 'COFFEE42',
        // ARCADE90
        'ARCADE90': 'ARCADE90', 'PIXEL8BT': 'ARCADE90', 'GAMEBOY_': 'ARCADE90', 'ARCADE__': 'ARCADE90', 'ARCADE': 'ARCADE90',
        // STUDYMAX
        'STUDYMAX': 'STUDYMAX', 'EINSTEIN': 'STUDYMAX', 'HYPERFOC': 'STUDYMAX', 'STUDY___': 'STUDYMAX', 'STUDY': 'STUDYMAX',
        // READABLE (Lexend)
        'READABLE': 'READABLE', 'LEXEND24': 'READABLE', 'DYSLEXIC': 'READABLE', 'LEXEND__': 'READABLE', 'READWELL': 'READABLE', 'LECTURA_': 'READABLE', 'LEXEND': 'READABLE',
        // FIRACODE (Fira Code)
        'FIRACODE': 'FIRACODE', 'FIRA____': 'FIRACODE', 'HACKER88': 'FIRACODE', 'DEVSPACE': 'FIRACODE', 'MONOCODE': 'FIRACODE', 'TERMINAL': 'FIRACODE', 'FIRA': 'FIRACODE',
        // PLAYFAIR (Playfair Display)
        'PLAYFAIR': 'PLAYFAIR', 'CINZEL99': 'PLAYFAIR', 'ROYALFNT': 'PLAYFAIR', 'ELEGANCE': 'PLAYFAIR', 'IMPERIAL': 'PLAYFAIR', 'PLAYFA__': 'PLAYFAIR',
        // HANDNOTE (Caveat)
        'HANDNOTE': 'HANDNOTE', 'CAVEAT24': 'HANDNOTE', 'NOTEBOOK': 'HANDNOTE', 'APUNTES_': 'HANDNOTE', 'HANDMADE': 'HANDNOTE', 'CAVEAT__': 'HANDNOTE', 'CAVEAT': 'HANDNOTE',
        // ORBITRON (Orbitron)
        'ORBITRON': 'ORBITRON', 'CYBERFNT': 'ORBITRON', 'SCIFIHUD': 'ORBITRON', 'FUTURIST': 'ORBITRON', 'KINETIC_': 'ORBITRON', 'ORBITR__': 'ORBITRON',
        // GROTESK (Space Grotesk)
        'GROTESK': 'GROTESK', 'SPACEGROTESK': 'GROTESK', 'GEOMETRICA': 'GROTESK',
        // FREDOKA (Fredoka)
        'FREDOKA': 'FREDOKA', 'REDONDA': 'FREDOKA',
        // SCRIPTY (Dancing Script)
        'SCRIPTY': 'SCRIPTY', 'DANCINGSCRIPT': 'SCRIPTY', 'CALIGRAFICA': 'SCRIPTY',
        // PIXEL88 (Pixelify Sans)
        'PIXEL88': 'PIXEL88', 'PIXELIFY': 'PIXEL88', 'PIXELFONT': 'PIXEL88',
        // TYPEWRIT (Special Elite)
        'TYPEWRIT': 'TYPEWRIT', 'SPECIALELITE': 'TYPEWRIT', 'MAQUINA': 'TYPEWRIT',
        // KRONOS99 (Master Code - Unlocks everything)
        'KRONOS99': 'KRONOS99', 'KRONOS': 'KRONOS99', 'KRONOS__': 'KRONOS99', 'KRONOS_1': 'KRONOS99',
        'CIPHER99': 'KRONOS99', 'CIPHER': 'KRONOS99', 'X9CIPHER': 'KRONOS99',
        'PENGUINX': 'KRONOS99', 'PENGUIN_': 'KRONOS99',
        'ENIGMA88': 'KRONOS99', 'ENIGMA': 'KRONOS99',
        'OMEGA777': 'KRONOS99', 'OMEGA': 'KRONOS99',
        'MASTERKEY': 'KRONOS99', 'OVERRIDE': 'KRONOS99', 'ALLCODES': 'KRONOS99', 'DESBLOQUEAR': 'KRONOS99', 'GODMODE8': 'KRONOS99'
    };

    window.VaultCatalog = VAULT_CATALOG;
    window.VaultAliases = VAULT_ALIASES;

    class App {
        constructor() {
            this.currentView = 'subjects'; // 'subjects' | 'tasks' | 'notes' | 'calendar' | 'archive' | 'settings'
            this._viewHistory = ['subjects'];
            this._themeSwitchTimestamps = [];
            this._themeCooldownUntil = 0;
            this._themeCooldownTimer = null;
            this._pendingThemeIsDark = null;
            this._themeAnimRaf = 0;
            this._themeAnimToken = 0;
        }

        init() {
            try {
                const Storage = window.StorageModule;
                const SubjectsModule = window.SubjectsModule;
                const TasksModule = window.TasksModule;
                const CalendarModule = window.CalendarModule;
                const NotesModule = window.NotesModule;
                const ArchiveModule = window.ArchiveModule;
                const HapticsModule = window.HapticsModule;
                const NotificationsModule = window.NotificationsModule;
                const WidgetSyncModule = window.WidgetSyncModule;

                // 1. Limpieza de claves heredadas e inicialización en localStorage
                safeStep('storage.cleanupLegacyKeys', () => Storage?.cleanupLegacyKeys?.());
                safeStep('storage.initIfFirstTime', () => Storage?.initIfFirstTime?.());

                // Depuración de archivados de 60 días y auto-archivo de tareas de 30 días
                safeStep('storage.runArchivePurge', () => Storage?.runArchivePurge?.());
                safeStep('storage.checkAutoArchiveTasks', () => Storage?.checkAutoArchiveTasks?.());

                // 2. Inicializar sistema háptico y notificaciones locales enriquecidas
                safeStep('haptics.bindGlobalInteractions', () => HapticsModule?.bindGlobalInteractions?.());
                safeStep('notifications.init', () => NotificationsModule?.init?.());

                // 3. Inicializar y aplicar modo oscuro / claro y visibilidad del botón de tema
                safeStep('app.initTheme', () => this.initTheme());
                safeStep('app.applyHeaderThemeBtnVisibility', () => this.applyHeaderThemeBtnVisibility());
                safeStep('app.applySecretFeaturesUI', () => this.applySecretFeaturesUI());
                safeStep('app.applySpecialThemeFromStorage', () => this.applySpecialThemeFromStorage());
                safeStep('app.updateApolloRockets', () => this.updateApolloRockets());

                // 4. Inicializar y aplicar tipografía, transparencia e intensidad de efectos acrílicos
                safeStep('app.initFontFamily', () => this.initFontFamily());
                safeStep('app.initGlassIntensity', () => this.initGlassIntensity());
                safeStep('app.initSurfaceTransparency', () => this.initSurfaceTransparency());
                safeStep('liquidGlass.init', () => window.LiquidGlassModule?.init?.());
                safeStep('backgrounds.init', () => window.BackgroundsModule?.init?.());

                // Permitir orientación libre (desbloquear si existía un bloqueo previo en la PWA)
                safeStep('screen.orientation.unlock', () => {
                    if (window.screen?.orientation?.unlock) {
                        window.screen.orientation.unlock();
                    }
                });

                // 5. Inicializar submódulos
                safeStep('subjects.init', () => SubjectsModule?.init?.());
                safeStep('tasks.init', () => TasksModule?.init?.());
                safeStep('notes.init', () => NotesModule?.init?.());
                safeStep('calendar.init', () => CalendarModule?.init?.());
                safeStep('archive.init', () => ArchiveModule?.init?.());
                safeStep('widgetSync.init', () => WidgetSyncModule?.init?.());

                // 6. Configurar navegación, drawer, botón principal de atajo, modales y confirmación de salida
                safeStep('app.setupNavigation', () => this.setupNavigation());
                safeStep('app.setupSidebarDrawer', () => this.setupSidebarDrawer());
                safeStep('app.setupBottomActionButton', () => this.setupBottomActionButton());
                safeStep('app.setupModalsAndShortcuts', () => this.setupModalsAndShortcuts());
                safeStep('app.setupMobileBottomSheets', () => this.setupMobileBottomSheets());
                safeStep('app.setupCycleWelcomeModal', () => this.setupCycleWelcomeModal());
                safeStep('app.setupExitModal', () => this.setupExitModal());
                safeStep('app.setupSettingsView', () => this.setupSettingsView());
                safeStep('app.setupSecretVault', () => this.setupSecretVault());
                safeStep('app.initPwa', () => this.initPwa());
                safeStep('updater.init', () => window.AppUpdater?.init?.());

                // 7. Sincronizar UI inicial de perfil y periodo
                safeStep('app.syncPeriodUI', () => this.syncPeriodUI());

                // 8. Exponer funciones globales para interacción fluida entre módulos
                safeStep('app.bindGlobals', () => {
                    window.onDataChanged = () => this.refreshAll();
                    window.showNotification = (msg, type) => this.showToast(msg, type);
                    window.navigateToSubjects = () => this.switchView('subjects');
                    window.navigateToTasks = () => this.switchView('tasks');
                    window.navigateToNotes = () => this.switchView('notes');
                    window.navigateToCalendar = () => this.switchView('calendar');
                    window.navigateToArchive = () => this.switchView('archive');
                    window.navigateToSettings = () => this.switchView('settings');
                    window.promptPwaInstall = () => this.promptPwaInstall();
                    window.navigateToTasksWithSubject = (subjectId) => {
                        this.switchView('tasks');
                        if (window.TasksModule) {
                            window.TasksModule.subjectFilter = subjectId;
                            const select = document.getElementById('task-subject-filter');
                            if (select) select.value = subjectId;
                            window.TasksModule.render();
                        }
                    };
                });

                // 9. Atender posibles accesos directos desde Widgets de Android
                safeStep('widgetSync.handleIntent', () => WidgetSyncModule?.handleIntent?.({
                    TasksModule,
                    NotesModule,
                    CalendarModule,
                    ArchiveModule,
                    switchView: (v) => this.switchView(v)
                }));

                // 10. Soporte para parámetros URL (Widgets de Android y Deep Linking)
                safeStep('app.handleUrlParams', () => {
                    const urlParams = new URLSearchParams(window.location.search);
                    const initialView = urlParams.get('view');
                    if (initialView && ['subjects', 'tasks', 'notes', 'calendar', 'archive', 'settings', 'secret-codes'].includes(initialView)) {
                        this.switchView(initialView);
                    }
                    if (urlParams.get('openDrawer') === '1') {
                        setTimeout(() => document.getElementById('drawer-toggle-btn')?.click(), 50);
                    }
                    if (urlParams.get('openExit') === '1') {
                        setTimeout(() => this.openExitModal?.(), 50);
                    }
                });

                // 11. Renderizado inicial completo
                safeStep('app.refreshAll', () => this.refreshAll());
                safeStep('app.updateVaultProgressCard', () => this.updateVaultProgressCard?.());
                safeStep('app.updateNavIndicators', () => requestAnimationFrame(() => this.updateNavIndicators?.(this.currentView)));

                // 12. Flujo de inicio de presentación (Presentation-First Flow Ordering)
                // Si el onboarding NO se ha completado: NO solicitar notificaciones ni mostrar changelog; abrir bienvenida primero
                safeStep('app.presentationFlow', () => {
                    if (!Storage?.isOnboardingCompleted?.() || !Storage?.isCycleConfigured?.()) {
                        this.openCycleWelcomeModal?.();
                    } else {
                        if (window.NotificationsModule?.requestPermission) {
                            window.NotificationsModule.requestPermission().catch(() => {});
                        }

                        const lastSeenVersion = Storage.getLastSeenVersion?.();
                        if (lastSeenVersion !== '1.7.6') {
                            clearTimeout(this._changelogTimer);
                            this._changelogTimer = setTimeout(() => {
                                this.openChangelogModal?.();
                            }, 600);
                        } else {
                            this.initApkDownloadBanner?.();
                        }
                    }
                });
                safeStep('app.initApkBanner', () => {
                    if (this.isNativeAndroidApp()) {
                        this.hideApkDownloadEntries();
                    }
                });
            } finally {
                try {
                    window.__hideAppSplash?.();
                } catch (_) {}
                try {
                    const splashEl = document.getElementById('app-splash-screen');
                    if (splashEl) {
                        splashEl.style.display = 'none';
                        splashEl.setAttribute('aria-hidden', 'true');
                    }
                    window.__appInitDone = true;
                } catch (_) {}
            }
        }

        refreshAll() {
            safeStep('refresh.renderHeader', () => this.renderHeader());
            safeStep('refresh.renderDrawer', () => this.renderDrawer());
            safeStep('refresh.syncPeriodUI', () => this.syncPeriodUI());
            safeStep('refresh.settingsProfile', () => this.refreshSettingsProfileUI?.());

            // Renderizado inmediato SOLO de la vista activa; vistas ocultas se actualizan en micro-idle
            // o de forma instantánea al navegar hacia ellas (evita trabones al editar en celular)
            const active = this.currentView || 'subjects';
            const viewRenderers = {
                subjects: () => window.SubjectsModule?.render?.(),
                tasks: () => window.TasksModule?.render?.(),
                notes: () => window.NotesModule?.render?.(),
                archive: () => window.ArchiveModule?.render?.()
            };
            if (!this._dirtyViews) this._dirtyViews = new Set();

            if (viewRenderers[active]) {
                this._dirtyViews.delete(active);
                safeStep(`refresh.${active}`, viewRenderers[active]);
            }
            Object.keys(viewRenderers).forEach(v => {
                if (v !== active) this._dirtyViews.add(v);
            });

            clearTimeout(this._deferredRefreshTimer);
            this._deferredRefreshTimer = setTimeout(() => {
                this._deferredRefreshTimer = null;
                if (!this._dirtyViews || this._dirtyViews.size === 0) return;
                const pending = Array.from(this._dirtyViews);
                this._dirtyViews.clear();
                pending.forEach(v => {
                    if (viewRenderers[v]) safeStep(`refresh.deferred.${v}`, viewRenderers[v]);
                });
            }, 60);

            safeStep('refresh.headerStats', () => this.updateHeaderStats());
            safeStep('refresh.cycleBadges', () => this.updateCycleBadges());

            if (active === 'settings') {
                safeStep('refresh.storageMetrics', () => this.updateStorageMetrics());
            }

            // Debounce de sincronización JNI con Widgets Android para no bloquear toques consecutivos
            clearTimeout(this._widgetSyncTimer);
            this._widgetSyncTimer = setTimeout(() => {
                this._widgetSyncTimer = null;
                safeStep('refresh.widgetSync', () => window.WidgetSyncModule?.sync?.());
            }, 120);
        }

        renderHeader() {
            const Storage = window.StorageModule;
            if (!Storage) return;

            const userName = (Storage.getUserName?.() || '').trim();
            const userPhoto = Storage.getUserPhoto?.() || '';
            const period = (Storage.getAcademicPeriod?.() || '').trim();

            const headerUserName = document.getElementById('header-user-name');
            if (headerUserName) {
                headerUserName.textContent = '';
                headerUserName.classList.add('hidden');
            }

            const headerInstName = document.getElementById('header-inst-name');
            if (headerInstName) {
                headerInstName.textContent = userName || 'Mi Organizador';
            }

            const headerPeriodSep = document.getElementById('header-period-sep');
            const headerInstPeriod = document.getElementById('header-inst-period');
            if (headerInstPeriod) {
                headerInstPeriod.textContent = period;
                headerInstPeriod.classList.toggle('hidden', !period);
            }
            if (headerPeriodSep) {
                headerPeriodSep.classList.toggle('hidden', !period);
            }

            const logoContainer = document.getElementById('header-inst-logo');
            if (logoContainer && this._lastHeaderPhotoKey !== userPhoto) {
                this._lastHeaderPhotoKey = userPhoto;
                if (userPhoto) {
                    logoContainer.innerHTML = `<img src="${userPhoto}" class="w-10 h-10 rounded-2xl object-cover border border-slate-200/60 dark:border-slate-700/60 shadow-xs" alt="Foto de perfil">`;
                } else {
                    logoContainer.innerHTML = '<div class="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-slate-700 flex items-center justify-center text-lg leading-none select-none">👤</div>';
                }
            }
        }

        renderDrawer() {
            const Storage = window.StorageModule;
            if (!Storage) return;

            const userName = (Storage.getUserName?.() || '').trim();
            const userPhoto = Storage.getUserPhoto?.() || '';
            const period = (Storage.getAcademicPeriod?.() || '').trim();

            const drawerName = document.getElementById('drawer-inst-name');
            if (drawerName) drawerName.textContent = userName || 'Mi Organizador';

            const drawerPeriod = document.getElementById('drawer-inst-period');
            if (drawerPeriod) {
                drawerPeriod.textContent = period;
                drawerPeriod.classList.toggle('hidden', !period);
            }

            const drawerSlogan = document.getElementById('drawer-inst-slogan');
            if (drawerSlogan) {
                drawerSlogan.textContent = '';
                drawerSlogan.classList.add('hidden');
            }

            const drawerLogo = document.getElementById('drawer-inst-logo');
            if (drawerLogo && this._lastDrawerPhotoKey !== userPhoto) {
                this._lastDrawerPhotoKey = userPhoto;
                if (userPhoto) {
                    drawerLogo.innerHTML = `<img src="${userPhoto}" class="w-12 h-12 rounded-2xl object-cover border border-slate-200/60 dark:border-slate-700/60 shadow-sm" alt="Foto de perfil">`;
                } else {
                    drawerLogo.innerHTML = '<div class="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-slate-700 flex items-center justify-center text-xl leading-none select-none">👤</div>';
                }
            }
        }

        updateHeaderStats() {
            const Storage = window.StorageModule;
            const subjects = Storage.getSubjects();
            const tasks = Storage.getTasks();
            const notes = Storage.getNotes();
            const archivedTasks = Storage.getArchivedTasks?.() || [];
            const archivedNotes = Storage.getArchivedNotes?.() || [];
            const pendingTasks = tasks.filter(t => !t.completed).length;

            const drawerSubCount = document.getElementById('drawer-sub-count');
            const drawerTaskCount = document.getElementById('drawer-task-count');
            const drawerNoteCount = document.getElementById('drawer-note-count');
            const drawerArchiveCount = document.getElementById('drawer-archive-count');

            const navSubCount = document.getElementById('nav-sub-count');
            const navTaskCount = document.getElementById('nav-task-count');
            const navNoteCount = document.getElementById('nav-note-count');
            const navArchiveCount = document.getElementById('nav-archive-count');

            const archiveBadge = document.getElementById('archive-count-badge');

            if (drawerSubCount) drawerSubCount.textContent = subjects.length;
            if (drawerTaskCount) drawerTaskCount.textContent = pendingTasks;
            if (drawerNoteCount) drawerNoteCount.textContent = notes.length;
            if (drawerArchiveCount) drawerArchiveCount.textContent = archivedTasks.length + archivedNotes.length;

            if (navSubCount) navSubCount.textContent = subjects.length;
            if (navTaskCount) navTaskCount.textContent = pendingTasks;
            if (navNoteCount) navNoteCount.textContent = notes.length;
            if (navArchiveCount) navArchiveCount.textContent = archivedTasks.length + archivedNotes.length;

            if (archiveBadge) archiveBadge.textContent = `${archivedTasks.length + archivedNotes.length} elementos`;
        }

        updateCycleBadges() {
            const Storage = window.StorageModule;
            const cycle = Storage.getAcademicCycle?.();
            const isProvisional = Storage.isCycleProvisional?.();

            const drawerCycleText = document.getElementById('drawer-cycle-text');
            const drawerCycleWarning = document.getElementById('drawer-cycle-warning');
            const headerCycleWarning = document.getElementById('header-cycle-warning');
            const settingsCycleWarningBox = document.getElementById('settings-cycle-warning-box');
            const settingsCycleStatus = document.getElementById('settings-cycle-status-pill');

            // Actualizar advertencias de ciclo provisional / pendiente
            if (headerCycleWarning) {
                headerCycleWarning.classList.toggle('hidden', !isProvisional);
            }
            if (drawerCycleWarning) {
                drawerCycleWarning.classList.toggle('hidden', !isProvisional);
            }
            if (settingsCycleWarningBox) {
                settingsCycleWarningBox.classList.toggle('hidden', !isProvisional);
            }

            if (cycle && cycle.startDate && cycle.endDate) {
                if (drawerCycleText) {
                    drawerCycleText.textContent = `📅 ${cycle.startDate} - ${cycle.endDate}`;
                }
                if (settingsCycleStatus) {
                    if (isProvisional) {
                        settingsCycleStatus.textContent = 'Provisional (Actualizar)';
                        settingsCycleStatus.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-600 text-white animate-pulse';
                    } else {
                        const todayStr = new Date().toISOString().split('T')[0];
                        if (cycle.endDate && todayStr > cycle.endDate) {
                            settingsCycleStatus.textContent = 'Terminado';
                            settingsCycleStatus.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-500 text-white';
                        } else if (cycle.startDate && todayStr < cycle.startDate) {
                            settingsCycleStatus.textContent = 'Programado';
                            settingsCycleStatus.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-600 text-white';
                        } else {
                            settingsCycleStatus.textContent = 'Ciclo Vigente';
                            settingsCycleStatus.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white';
                        }
                    }
                }
            }
        }

        /* ========================================================
           SISTEMA DE TIPOGRAFÍAS (5 Estándar + 5 Desbloqueables Bóveda)
           ======================================================== */
        initFontFamily() {
            const Storage = window.StorageModule;
            let font = Storage.getFontFamily?.() || 'calibri';
            if (Storage.isFontUnlocked && !Storage.isFontUnlocked(font)) {
                font = 'calibri';
                Storage.setFontFamily?.('calibri');
            }
            this.syncSettingsFontButtons();
            this.applyFontFamily(font);
        }

        initGlassIntensity() {
            const Storage = window.StorageModule;
            const level = Storage?.getGlassIntensity?.() || 'normal';
            this.applyGlassIntensity(level);
        }

        applyGlassIntensity(level) {
            const normalized = (level === 'suave' || level === 'normal' || level === 'intenso') ? level : 'normal';
            const root = document.documentElement;
            root.setAttribute('data-glass-intensity', normalized);

            const labels = {
                suave: 'Suave',
                normal: 'Normal',
                intenso: 'Intenso'
            };
            const pill = document.getElementById('settings-glass-pill');
            if (pill) {
                pill.textContent = labels[normalized] || 'Normal';
            }

            const group = document.getElementById('settings-glass-intensity-group');
            document.querySelectorAll('#settings-glass-intensity-group [data-glass-intensity]').forEach(btn => {
                const isSelected = btn.dataset.glassIntensity === normalized;
                btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
            });
            if (group) {
                window.SegmentedControl?.sync?.(group);
            }
            try {
                window.LiquidGlassModule?.setIntensity?.(normalized);
            } catch (_) {}
        }

        initSurfaceTransparency() {
            const Storage = window.StorageModule;
            const level = Storage?.getSurfaceTransparency ? Storage.getSurfaceTransparency() : 50;
            this.applySurfaceTransparency(level, false);
        }

        applySurfaceTransparency(level, save = false) {
            const Storage = window.StorageModule;
            const parsed = Number(level);
            const val = Number.isFinite(parsed) ? Math.max(0, Math.min(100, Math.round(parsed))) : 50;
            const t = val / 100;

            const cardA = (0.95 - t * 0.60).toFixed(3);
            const barA = (0.93 - t * 0.60).toFixed(3);
            const modalA = (0.96 - t * 0.44).toFixed(3);
            const scrimHi = (0.96 - t * 0.34).toFixed(3);
            const scrimMid = (0.92 - t * 0.56).toFixed(3);
            const scrimLo = (0.86 - t * 0.64).toFixed(3);

            const root = document.documentElement;
            root.dataset.surfaceTransparency = String(val);
            root.style.setProperty('--app-card-a', cardA);
            root.style.setProperty('--app-bar-a', barA);
            root.style.setProperty('--app-modal-a', modalA);
            root.style.setProperty('--app-scrim-hi', scrimHi);
            root.style.setProperty('--app-scrim-mid', scrimMid);
            root.style.setProperty('--app-scrim-lo', scrimLo);

            if (save && Storage?.setSurfaceTransparency) {
                Storage.setSurfaceTransparency(val);
            }

            const range = document.getElementById('settings-transparency-range');
            if (range && String(range.value) !== String(val)) {
                range.value = String(val);
            }
            const pill = document.getElementById('settings-transparency-pill');
            if (pill) {
                const desc = val <= 15
                    ? 'Sólido'
                    : val <= 40
                        ? 'Sutil'
                        : val <= 65
                            ? 'Equilibrado'
                            : val <= 85
                                ? 'Translúcido'
                                : 'Cristalino';
                pill.textContent = `${val}% · ${desc}`;
            }
            return val;
        }

        syncSettingsFontButtons() {
            const grid = document.getElementById('settings-font-buttons-grid');
            if (!grid) return;

            const Storage = window.StorageModule;
            const fontDefs = [
                {
                    codeId: 'READABLE',
                    fontKey: 'readable',
                    name: 'Lexend (Accesible)',
                    icon: '📖',
                    desc: 'Hiperlegible, lectura descansada y máxima accesibilidad.',
                    fontClass: ''
                },
                {
                    codeId: 'FIRACODE',
                    fontKey: 'firacode',
                    name: 'Fira Code (Hacker)',
                    icon: '💻',
                    desc: 'Monoespaciada hacker terminal para código.',
                    fontClass: 'font-mono'
                },
                {
                    codeId: 'PLAYFAIR',
                    fontKey: 'playfair',
                    name: 'Playfair Display',
                    icon: '🖋️',
                    desc: 'Editorial serif clásica de alta distinción académica.',
                    fontClass: 'font-serif'
                },
                {
                    codeId: 'HANDNOTE',
                    fontKey: 'caveat',
                    name: 'Caveat (Cuaderno)',
                    icon: '📝',
                    desc: 'Manuscrita casual, como notas en libreta.',
                    fontClass: ''
                },
                {
                    codeId: 'ORBITRON',
                    fontKey: 'orbitron',
                    name: 'Orbitron (Cyber HUD)',
                    icon: '🛸',
                    desc: 'Futurista angular con display cibernético táctico.',
                    fontClass: ''
                },
                {
                    codeId: 'GROTESK',
                    fontKey: 'spacegrotesk',
                    name: 'Space Grotesk',
                    icon: '🛰️',
                    desc: 'Geométrica moderna con proporciones arquitectónicas.',
                    fontClass: ''
                },
                {
                    codeId: 'FREDOKA',
                    fontKey: 'fredoka',
                    name: 'Fredoka (Redonda)',
                    icon: '🫧',
                    desc: 'Suave, redondeada y amigable para estudio diario.',
                    fontClass: ''
                },
                {
                    codeId: 'SCRIPTY',
                    fontKey: 'dancingscript',
                    name: 'Dancing Script',
                    icon: '🪶',
                    desc: 'Caligrafía fluida con estilo artesanal de cuaderno.',
                    fontClass: ''
                },
                {
                    codeId: 'PIXEL88',
                    fontKey: 'pixelify',
                    name: 'Pixelify Sans (8-Bit)',
                    icon: '🕹️',
                    desc: 'Estética retro pixel art inspirada en consolas arcade.',
                    fontClass: ''
                },
                {
                    codeId: 'TYPEWRIT',
                    fontKey: 'specialelite',
                    name: 'Special Elite (Máquina)',
                    icon: '⌨️',
                    desc: 'Máquina de escribir clásica para ensayos y notas.',
                    fontClass: 'font-mono'
                }
            ];

            const currentFont = Storage.getFontFamily ? Storage.getFontFamily() : 'calibri';

            fontDefs.forEach(item => {
                const isUnlocked = Storage.isCodeUnlocked ? Storage.isCodeUnlocked(item.codeId) : false;
                let btn = grid.querySelector(`[data-font-btn="${item.fontKey}"]`);

                if (isUnlocked) {
                    if (!btn) {
                        btn = document.createElement('button');
                        btn.type = 'button';
                        btn.setAttribute('data-font-btn', item.fontKey);
                        btn.setAttribute('data-vault-font', 'true');
                        btn.className = `font-choice-btn tap-effect p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 ${item.fontClass}`;
                        btn.innerHTML = `
                            <div class="flex items-center justify-between mb-1">
                                <span class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                    <span>${item.icon}</span>
                                    <span>${item.name}</span>
                                </span>
                                <span class="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-300 font-bold border border-purple-500/30">✨ Secreto</span>
                            </div>
                            <span class="text-[11px] text-slate-500 dark:text-slate-400 font-sans">${item.desc}</span>
                        `;
                        btn.onclick = () => {
                            Storage.setFontFamily(item.fontKey);
                            this.applyFontFamily(item.fontKey);
                            window.HapticsModule?.light?.();
                            this.showToast(`Tipografía secreta aplicada: ${item.name}`, 'success');
                        };
                        grid.appendChild(btn);
                    }
                } else if (btn) {
                    btn.remove();
                }
            });

            this.applyFontFamily(currentFont);
        }

        applyFontFamily(fontKey) {
            const valid = [
                'calibri', 'times', 'montserrat', 'lora', 'poppins',
                'readable', 'firacode', 'playfair', 'caveat', 'orbitron',
                'spacegrotesk', 'fredoka', 'dancingscript', 'pixelify', 'specialelite'
            ];
            const activeFont = valid.includes(fontKey) ? fontKey : 'calibri';

            // Aplicar data-font en la etiqueta raíz y body
            document.documentElement.setAttribute('data-font', activeFont);
            document.body.setAttribute('data-font', activeFont);

            const labels = {
                calibri: 'Calibri',
                times: 'Times New Roman',
                montserrat: 'Montserrat',
                lora: 'Lora',
                poppins: 'Poppins',
                readable: 'Lexend (Accesible)',
                firacode: 'Fira Code (Hacker)',
                playfair: 'Playfair Display (Imperial)',
                caveat: 'Caveat (Cuaderno)',
                orbitron: 'Orbitron (Cyber HUD)',
                spacegrotesk: 'Space Grotesk',
                fredoka: 'Fredoka',
                dancingscript: 'Dancing Script',
                pixelify: 'Pixelify Sans',
                specialelite: 'Special Elite'
            };

            const descs = {
                calibri: 'Tipografía institucional clara, moderna y de lectura descansada.',
                times: 'Serif formal y tradicional para estilo académico formal.',
                montserrat: 'Geométrica estilizada con excelente legibilidad en títulos.',
                lora: 'Serif literaria cálida, sofisticada y con estilo editorial.',
                poppins: 'Moderna, geométrica y amigable con proporciones equilibradas.',
                readable: 'Diseño hiperlegible de máxima claridad visual para reducir la fatiga en sesiones largas.',
                firacode: 'Monoespaciada de desarrollo estilo terminal, ideal para futuros ingenieros y programadores.',
                playfair: 'Serif editorial de alto contraste con remates clásicos y aura de prestigio académico.',
                caveat: 'Estilo manuscrito fluido y cálido que emula los mejores apuntes en tu libreta de estudio.',
                orbitron: 'Geométrica futurista HUD con estética cibernética de panel táctico espacial.',
                spacegrotesk: 'Geométrica estilizada con personalidad técnica de diseño contemporáneo.',
                fredoka: 'Trazo amigable y redondeado ideal para una experiencia visual relajada.',
                dancingscript: 'Caligrafía expresiva y elegante con apariencia de firma manuscrita.',
                pixelify: 'Pixel art clásico retro de 8-bit para el modo arcade y notas creativas.',
                specialelite: 'Auténtico estilo de máquina de escribir sobre papel archivado.'
            };

            const fontPill = document.getElementById('settings-font-pill');
            if (fontPill) {
                fontPill.textContent = labels[activeFont] || activeFont;
            }

            const previewDesc = document.getElementById('settings-font-preview-desc');
            if (previewDesc) {
                previewDesc.textContent = descs[activeFont] || '';
            }

            // Sincronizar estilo visual de los botones de selección directa
            document.querySelectorAll('#settings-font-buttons-grid [data-font-btn]').forEach(btn => {
                const isSelected = btn.dataset.fontBtn === activeFont;
                const fontType = btn.dataset.fontBtn;
                const fontClass = (fontType === 'times' || fontType === 'playfair') ? 'font-serif' : (fontType === 'firacode' ? 'font-mono' : '');

                if (isSelected) {
                    btn.className = `font-choice-btn tap-effect p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all ring-2 ring-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 border-indigo-500 shadow-xs ${fontClass}`;
                } else {
                    btn.className = `font-choice-btn tap-effect p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400 ${fontClass}`;
                }
            });
        }

        applyHeaderThemeBtnVisibility() {
            const Storage = window.StorageModule;
            const isVisible = Storage.getHeaderThemeBtnEnabled?.() !== false;
            const btn = document.getElementById('theme-toggle-btn');
            if (btn) {
                btn.style.display = isVisible ? 'inline-flex' : 'none';
            }
        }

        initTheme() {
            const Storage = window.StorageModule;
            const savedTheme = Storage.getTheme(); // 'light' | 'dark' | null

            if (savedTheme === 'dark' || savedTheme === 'light') {
                this.applyTheme(savedTheme, false);
            } else {
                // Detección automática según preferencia del sistema operativo
                const systemPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                this.applyTheme(systemPrefersDark ? 'dark' : 'light', false);
            }

            // Escuchar cambios automáticos del sistema si el usuario no ha fijado una preferencia manual
            if (window.matchMedia) {
                const darkMql = window.matchMedia('(prefers-color-scheme: dark)');
                const onSchemeChange = (e) => {
                    const currentSaved = Storage.getTheme();
                    if (!currentSaved) {
                        this.applyTheme(e.matches ? 'dark' : 'light', false);
                    }
                };
                if (typeof darkMql.addEventListener === 'function') {
                    darkMql.addEventListener('change', onSchemeChange);
                } else if (typeof darkMql.addListener === 'function') {
                    darkMql.addListener(onSchemeChange);
                }
            }

            // Botón de cambio rápido en el Header
            const headerToggleBtn = document.getElementById('theme-toggle-btn');
            if (headerToggleBtn) {
                headerToggleBtn.onclick = () => this.toggleTheme();
            }
        }

        isSpecialThemeActive() {
            const Storage = window.StorageModule;
            const current = Storage?.getActiveSpecialTheme ? Storage.getActiveSpecialTheme() : 'default';
            // Únicamente el modo monocromático ('gray' / 'theme-gray') permite modo claro sin bloquearlo
            return current && current !== 'default' && current !== 'gray' && current !== 'theme-gray';
        }

        isDarkOnlyBackgroundActive() {
            const Bg = window.BackgroundsModule;
            if (!Bg) return false;
            if (typeof Bg.isDarkOnlyBackgroundActive === 'function') {
                return Boolean(Bg.isDarkOnlyBackgroundActive());
            }
            const preset = window.StorageModule?.getBackgroundPreset?.() || 'default';
            return Boolean(Bg.isDarkOnlyPreset?.(preset));
        }

        isDarkModeForced() {
            return false;
        }

        applyTheme(theme, save = true, options = {}) {
            const Storage = window.StorageModule;
            const effectiveTheme = this.isDarkModeForced() ? 'dark' : theme;
            const isDark = effectiveTheme === 'dark';
            const root = document.documentElement;
            const wasDark = typeof this._pendingThemeIsDark === 'boolean'
                ? this._pendingThemeIsDark
                : root.classList.contains('dark');

            const reducedEffects = root.getAttribute('data-reduced-effects') === 'true'
                || root.getAttribute('data-device-profile') === 'low'
                || Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
            const shouldAnimate = Boolean(options.animate && wasDark !== isDark && !reducedEffects);

            const cleanupThemeCascade = () => {
                this._pendingThemeIsDark = null;
                this._themeAnimToken = (this._themeAnimToken || 0) + 1;
                if (this._themeAnimRaf) {
                    cancelAnimationFrame(this._themeAnimRaf);
                    this._themeAnimRaf = 0;
                }
                if (Array.isArray(this._themeWaveTimers)) {
                    this._themeWaveTimers.forEach(id => clearTimeout(id));
                }
                this._themeWaveTimers = [];
                root.classList.remove('theme-cascade-active', 'theme-switching');
                document.querySelectorAll('.theme-cascade-block').forEach(el => {
                    el.classList.remove('theme-cascade-block');
                    el.style.removeProperty('--theme-cascade-delay');
                });
                document.querySelectorAll('.theme-bg-sweep-host, .theme-blur-wave, .theme-wipe-fallback-curtain').forEach(el => el.remove());
            };

            const applySecondaryWork = () => {
                const calModal = document.getElementById('calendar-modal');
                if (calModal && !calModal.classList.contains('hidden') && window.CalendarModule?.render) {
                    window.CalendarModule.render();
                }
                const bgPreset = window.BackgroundsModule?.resolveEffectiveBackgroundId?.();
                if (bgPreset && bgPreset !== 'custom_photo') {
                    window.BackgroundsModule?.applyBackground?.();
                }
            };

            const syncQuickThemeIcons = (darkState) => {
                const sunIcon = document.getElementById('theme-icon-sun');
                const moonIcon = document.getElementById('theme-icon-moon');
                if (sunIcon) sunIcon.style.display = darkState ? 'block' : 'none';
                if (moonIcon) moonIcon.style.display = darkState ? 'none' : 'block';
            };

            const applyCoreDom = (freezeAll = false, deferSecondary = false) => {
                if (freezeAll && wasDark !== isDark) {
                    root.classList.add('theme-switching');
                    root.classList.toggle('dark', isDark);
                    clearTimeout(this._themeSwitchTimer);
                    this._themeSwitchTimer = setTimeout(() => {
                        root.classList.remove('theme-switching');
                    }, 40);
                } else {
                    root.classList.toggle('dark', isDark);
                }
                this._pendingThemeIsDark = null;
                syncQuickThemeIcons(isDark);

                const commitState = () => {
                    if (save) {
                        Storage.setTheme(effectiveTheme);
                    }
                    try {
                        window.AndroidWidgetBridge?.setSystemBarsTheme?.(isDark);
                    } catch (_) {}
                    this.updateThemeUI(effectiveTheme, !Storage.getTheme());
                };

                if (!deferSecondary) {
                    commitState();
                    applySecondaryWork();
                } else {
                    this._themeWaveTimers.push(setTimeout(commitState, 120));
                }
            };

            if (shouldAnimate) {
                try {
                    cleanupThemeCascade();
                    this._pendingThemeIsDark = isDark;
                    window.BackgroundsModule?.pauseTemporarily?.(320);

                    // 1. Fondo previo para crossfade GPU sin forzar reflows
                    const bgEl = document.getElementById('app-background');
                    const oldBgColor = wasDark ? '#070b15' : '#e6ebf5';
                    const oldBgImage = bgEl?.style?.backgroundImage || '';

                    // 2. Recolectar hasta 6 contenedores principales visibles sin getBoundingClientRect()
                    const candidates = [];
                    const addBlock = (node) => {
                        if (node && candidates.length < 6 && !candidates.includes(node)) {
                            candidates.push(node);
                        }
                    };
                    addBlock(document.querySelector('header.liquid-glass-nav'));
                    const activeSection = document.querySelector('main section.view-transition:not(.hidden)');
                    if (activeSection) {
                        const blocks = activeSection.querySelectorAll('.glass-panel, .subject-card, .task-card, .note-card, .settings-accordion-card');
                        for (let i = 0; i < blocks.length && candidates.length < 5; i++) {
                            addBlock(blocks[i]);
                        }
                    }
                    addBlock(document.getElementById('bottom-nav'));

                    candidates.forEach((el, idx) => {
                        el.style.setProperty('--theme-cascade-delay', `${idx * 12}ms`);
                        el.classList.add('theme-cascade-block');
                    });

                    // 3. Montar capa única de crossfade GPU (solo opacity, sin barrido vertical ni reflow)
                    const sweepHost = document.createElement('div');
                    sweepHost.className = `theme-bg-sweep-host ${isDark ? 'to-dark' : 'to-light'}`;
                    sweepHost.setAttribute('aria-hidden', 'true');

                    const underLayer = document.createElement('div');
                    underLayer.className = 'theme-bg-sweep-under';
                    underLayer.style.backgroundColor = oldBgColor;
                    if (oldBgImage && oldBgImage !== 'none') {
                        underLayer.style.backgroundImage = oldBgImage;
                    }

                    sweepHost.appendChild(underLayer);
                    document.body?.appendChild(sweepHost);

                    // Activar crossfade pausando backdrop-filter solo 220ms para mantener 60 FPS
                    root.classList.add('theme-cascade-active');
                    const animToken = this._themeAnimToken;

                    this._themeAnimRaf = requestAnimationFrame(() => {
                        if (animToken !== this._themeAnimToken) return;
                        applyCoreDom(false, true);
                        this._themeAnimRaf = requestAnimationFrame(() => {
                            this._themeAnimRaf = 0;
                            if (animToken !== this._themeAnimToken) return;
                            sweepHost.classList.add('is-done');
                        });
                    });

                    this._themeWaveTimers.push(
                        setTimeout(() => {
                            applySecondaryWork();
                        }, 210),
                        setTimeout(() => {
                            cleanupThemeCascade();
                        }, 270)
                    );
                    return;
                } catch (_) {
                    cleanupThemeCascade();
                }
            }

            applyCoreDom(true, false);
        }

        getThemeCooldownRemainingMs() {
            return Math.max(0, (this._themeCooldownUntil || 0) - Date.now());
        }

        resetThemeRateLimit() {
            this._themeSwitchTimestamps = [];
            this._themeCooldownUntil = 0;
            if (this._themeCooldownTimer) {
                clearTimeout(this._themeCooldownTimer);
                this._themeCooldownTimer = null;
            }
            this._syncThemeCooldownUI(false);
        }

        _syncThemeCooldownUI(active) {
            ['theme-toggle-btn', 'settings-theme-light', 'settings-theme-dark', 'settings-theme-auto'].forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                el.classList.toggle('is-theme-cooldown', Boolean(active));
                el.setAttribute('data-theme-cooldown', active ? 'true' : 'false');
            });
        }

        _consumeThemeSwitchQuota() {
            const now = Date.now();
            if (now < (this._themeCooldownUntil || 0)) {
                const secs = Math.max(1, Math.ceil((this._themeCooldownUntil - now) / 1000));
                this.showToast(`Espera ${secs}s para volver a cambiar de modo.`, 'warning');
                window.HapticsModule?.light?.();
                return false;
            }
            const windowMs = 5000;
            this._themeSwitchTimestamps = (this._themeSwitchTimestamps || []).filter(ts => (now - ts) < windowMs);
            this._themeSwitchTimestamps.push(now);
            if (this._themeSwitchTimestamps.length >= 2) {
                this._themeCooldownUntil = now + windowMs;
                this._syncThemeCooldownUI(true);
                clearTimeout(this._themeCooldownTimer);
                this._themeCooldownTimer = setTimeout(() => {
                    this.resetThemeRateLimit();
                }, windowMs);
            }
            return true;
        }

        setTheme(themeMode) {
            const Storage = window.StorageModule;
            const currentlyDark = typeof this._pendingThemeIsDark === 'boolean'
                ? this._pendingThemeIsDark
                : document.documentElement.classList.contains('dark');
            const systemPrefersDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
            const targetIsDark = this.isDarkModeForced()
                ? true
                : (themeMode === 'auto' ? systemPrefersDark : themeMode === 'dark');

            if (targetIsDark !== currentlyDark || themeMode === 'auto') {
                if (!this._consumeThemeSwitchQuota()) {
                    return false;
                }
            }

            window.HapticsModule?.light();

            if (themeMode === 'auto') {
                Storage.setTheme(null);
                const effectiveMode = systemPrefersDark ? 'dark' : 'light';
                this.applyTheme(effectiveMode, false, { animate: true });
                this.showToast('Tema ajustado automáticamente según tu sistema.', 'info');
            } else {
                this.applyTheme(themeMode, true, { animate: true });
                this.showToast(`Modo ${themeMode === 'dark' ? 'Oscuro' : 'Claro'} activado.`, 'success');
            }
            return true;
        }

        toggleTheme() {
            const isCurrentlyDark = typeof this._pendingThemeIsDark === 'boolean'
                ? this._pendingThemeIsDark
                : document.documentElement.classList.contains('dark');
            const newTheme = isCurrentlyDark ? 'light' : 'dark';
            return this.setTheme(newTheme);
        }

        updateThemeUI(activeTheme, isAuto = false) {
            const isDark = activeTheme === 'dark';

            // Sincronizar iconos de Sol y Luna en Header explícitamente
            const sunIcon = document.getElementById('theme-icon-sun');
            const moonIcon = document.getElementById('theme-icon-moon');
            if (sunIcon) sunIcon.style.display = isDark ? 'block' : 'none';
            if (moonIcon) moonIcon.style.display = isDark ? 'none' : 'block';

            const pill = document.getElementById('settings-theme-pill');
            if (pill) {
                if (isAuto) {
                    pill.textContent = `💻 Sistema (${isDark ? 'Oscuro' : 'Claro'})`;
                } else {
                    pill.textContent = isDark ? '🌙 Modo Oscuro' : '☀️ Modo Claro';
                }
            }

            const lightBtn = document.getElementById('settings-theme-light');
            const darkBtn = document.getElementById('settings-theme-dark');
            const autoBtn = document.getElementById('settings-theme-auto');

            if (lightBtn) {
                lightBtn.disabled = false;
                lightBtn.classList.remove('opacity-40', 'cursor-not-allowed');
                lightBtn.title = 'Activar Modo Claro';
            }

            const updateBtn = (btn, isActive) => {
                if (!btn) return;
                btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                btn.className = `touch-target-44 min-h-[44px] tap-effect px-3 py-2 rounded-full text-xs font-bold flex items-center justify-center gap-2 transition-all ${isActive ? 'seg-btn-active' : 'seg-btn-inactive'}`;
            };

            updateBtn(lightBtn, !isAuto && !isDark);
            updateBtn(darkBtn, !isAuto && isDark);
            updateBtn(autoBtn, isAuto);

            const modeTrack = document.getElementById('settings-theme-mode-track');
            if (modeTrack) {
                window.SegmentedControl?.sync?.(modeTrack);
            }
        }

        applyGrayMode(enabled) {
            const Storage = window.StorageModule;
            if (typeof enabled === 'boolean') {
                Storage.setGrayModeEnabled(enabled);
            }
            const isGray = Storage.getGrayModeEnabled();
            document.documentElement.classList.toggle('theme-gray', isGray);
            document.body.classList.toggle('theme-gray', isGray);
            const toggle = document.getElementById('settings-gray-mode-toggle');
            if (toggle) toggle.checked = isGray;
            const grayBtn = document.getElementById('settings-gray-mode-btn');
            if (grayBtn) {
                grayBtn.textContent = isGray ? 'Desactivar' : 'Activar';
                grayBtn.className = `tap-effect shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    isGray
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30'
                        : 'bg-purple-600/30 text-purple-900 dark:text-purple-200 border border-purple-500/30 hover:bg-purple-600/50'
                }`;
            }

            // Actualizar inmediatamente el botón central inferior y componentes visuales
            this.setupBottomActionButton();
            if (window.CalendarModule?.render) {
                window.CalendarModule.render();
            }
            window.BackgroundsModule?.onGrayModeChanged?.(isGray);
        }

        applySecretFeaturesUI() {
            const Storage = window.StorageModule;
            const secretSection = document.getElementById('secret-theme-controls');
            if (secretSection) {
                // Las funciones secretas viven dentro del inventario de la bóveda.
                secretSection.classList.add('hidden');
            }

            const updateSecretButtons = () => {
                const isGrayActive = Storage.getGrayModeEnabled();
                const grayBtn = document.getElementById('settings-gray-mode-btn');
                if (grayBtn) {
                    grayBtn.textContent = isGrayActive ? 'Desactivar' : 'Activar';
                    grayBtn.className = `tap-effect shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        isGrayActive
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30'
                            : 'bg-purple-600/30 text-purple-900 dark:text-purple-200 border border-purple-500/30 hover:bg-purple-600/50'
                    }`;
                }
            };

            const grayToggle = document.getElementById('settings-gray-mode-toggle');
            if (grayToggle) {
                grayToggle.checked = Storage.getGrayModeEnabled();
                grayToggle.onchange = (e) => {
                    window.HapticsModule?.light();
                    this.applyGrayMode(e.target.checked);
                    updateSecretButtons();
                    this.showToast(e.target.checked ? 'Modo Monocromático activado.' : 'Modo Monocromático desactivado.', 'info');
                };
            }

            const grayBtn = document.getElementById('settings-gray-mode-btn');
            if (grayBtn) {
                grayBtn.onclick = () => {
                    window.HapticsModule?.light();
                    const next = !Storage.getGrayModeEnabled();
                    this.applyGrayMode(next);
                    if (grayToggle) grayToggle.checked = next;
                    updateSecretButtons();
                    this.renderVaultInventory?.();
                    this.showToast(next ? 'Modo Monocromático activado.' : 'Modo Monocromático desactivado.', 'info');
                };
            }

            this.applyGrayMode(Storage.getGrayModeEnabled());
            updateSecretButtons();
        }

        syncPeriodUI() {
            const Storage = window.StorageModule;
            if (!Storage) return;

            const period = (Storage.getAcademicPeriod?.() || '').trim();
            const headerPeriodSep = document.getElementById('header-period-sep');
            const headerPeriodLabel = document.getElementById('header-inst-period');
            const drawerPeriodLabel = document.getElementById('drawer-inst-period');
            const settingsPeriodBadge = document.getElementById('settings-inst-period-badge');
            const settingsBadgePill = document.getElementById('settings-inst-badge-pill');
            const customPeriodInput = document.getElementById('custom-period-input');
            const clearPeriodBtn = document.getElementById('clear-custom-period-btn');

            if (headerPeriodLabel) {
                headerPeriodLabel.textContent = period;
                headerPeriodLabel.classList.toggle('hidden', !period);
            }
            if (headerPeriodSep) {
                headerPeriodSep.classList.toggle('hidden', !period);
            }
            if (drawerPeriodLabel) {
                drawerPeriodLabel.textContent = period;
                drawerPeriodLabel.classList.toggle('hidden', !period);
            }
            if (settingsPeriodBadge) {
                settingsPeriodBadge.textContent = period;
                settingsPeriodBadge.classList.toggle('hidden', !period);
            }
            if (settingsBadgePill) {
                settingsBadgePill.textContent = period;
                settingsBadgePill.classList.toggle('hidden', !period);
            }
            if (customPeriodInput) {
                customPeriodInput.value = period;
            }
            if (clearPeriodBtn) {
                clearPeriodBtn.classList.toggle('hidden', !period);
            }
        }

        setAcademicPeriod(period) {
            const Storage = window.StorageModule;
            const cleanPeriod = typeof period === 'string' ? period.trim() : '';
            window.HapticsModule?.light();
            Storage.setAcademicPeriod(cleanPeriod);
            this.syncPeriodUI();
            this.showToast(
                cleanPeriod ? `Periodo actualizado: ${cleanPeriod}` : 'Periodo ocultado de la cabecera.',
                'info'
            );
        }

        setupNavigation() {
            const navButtons = document.querySelectorAll('[data-view-target]');
            navButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    const targetView = btn.dataset.viewTarget;
                    this.switchView(targetView);
                    this.closeSidebarDrawer?.();
                });
            });

            if (!this._navResizeBound) {
                this._navResizeBound = true;
                let resizeRaf = null;
                window.addEventListener('resize', () => {
                    if (resizeRaf) cancelAnimationFrame(resizeRaf);
                    resizeRaf = requestAnimationFrame(() => {
                        this.updateNavIndicators(this.currentView);
                    });
                });
                document.fonts?.ready?.then(() => {
                    requestAnimationFrame(() => this.updateNavIndicators(this.currentView));
                });

                const railToggleBtn = document.getElementById('tablet-rail-toggle-btn');
                const railNav = document.getElementById('tablet-rail-nav');
                if (railToggleBtn && railNav) {
                    const setRailExpanded = (open) => {
                        railNav.classList.toggle('tablet-rail-collapsed', !open);
                        railNav.setAttribute('aria-hidden', open ? 'false' : 'true');
                        railToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
                        if (open) {
                            window.applyLiquidGlass?.(railNav, { variant: 'rail', shape: 'pill' });
                        }
                    };
                    this.closeTabletRailNav = () => setRailExpanded(false);
                    railToggleBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        window.HapticsModule?.light?.();
                        const next = railNav.classList.contains('tablet-rail-collapsed');
                        setRailExpanded(next);
                    });
                    document.addEventListener('click', (e) => {
                        if (!railNav.classList.contains('tablet-rail-collapsed') && !e.target.closest?.('#tablet-quick-rail')) {
                            setRailExpanded(false);
                        }
                    });
                    document.addEventListener('keydown', (e) => {
                        if (e.key === 'Escape' && !railNav.classList.contains('tablet-rail-collapsed')) {
                            setRailExpanded(false);
                        }
                    });
                }
            }

            requestAnimationFrame(() => this.updateNavIndicators(this.currentView));
        }

        updateNavIndicators(viewName = this.currentView) {
            const targetView = viewName || this.currentView;
            const prefersReducedMotion = Boolean(
                window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
            );

            const isVisible = (el) => {
                if (!el || el.offsetParent === null) return false;
                const rect = el.getBoundingClientRect();
                return rect.width > 0 && rect.height > 0;
            };

            const positionIndicator = (container, indicator, activeBtn) => {
                if (!indicator) return;
                if (!container || !isVisible(container) || !activeBtn || !isVisible(activeBtn)) {
                    indicator.style.opacity = '0';
                    return;
                }
                const width = activeBtn.offsetWidth;
                const height = activeBtn.offsetHeight;
                if (width <= 0 || height <= 0) {
                    indicator.style.opacity = '0';
                    return;
                }
                indicator.style.transition = prefersReducedMotion ? 'none' : '';
                indicator.style.width = `${width}px`;
                indicator.style.height = `${height}px`;
                indicator.style.transform = `translate3d(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px, 0)`;
                indicator.style.opacity = '1';
                window.applyLiquidGlass?.(indicator, { variant: 'nav-indicator', shape: 'pill' });
            };

            const desktopNav = document.getElementById('desktop-nav-pill');
            const desktopIndicator = document.getElementById('desktop-nav-indicator');
            const desktopActiveBtn = desktopNav?.querySelector(`[data-view-target="${targetView}"]`) || null;
            positionIndicator(desktopNav, desktopIndicator, desktopActiveBtn);

            const bottomContainer = document.querySelector('#bottom-nav .bottom-nav-inner');
            const bottomIndicator = document.getElementById('bottom-nav-indicator');
            const bottomActiveBtn = bottomContainer?.querySelector(`[data-view-target="${targetView}"]`) || null;
            positionIndicator(bottomContainer, bottomIndicator, bottomActiveBtn);
        }

        closeAllSettingsSubmenus() {
            document.querySelectorAll('.settings-accordion-card.open').forEach(c => c.classList.remove('open'));
        }

        switchView(viewName, { fromBack = false } = {}) {
            if (!fromBack && viewName && viewName !== this.currentView) {
                if (!Array.isArray(this._viewHistory)) this._viewHistory = ['subjects'];
                if (viewName === 'subjects') {
                    this._viewHistory = ['subjects'];
                } else {
                    this._viewHistory.push(viewName);
                    if (this._viewHistory.length > 15) this._viewHistory.shift();
                }
            }
            this.currentView = viewName;
            window.HapticsModule?.light();
            window.CardContextMenu?.close?.();
            this.closeTabletRailNav?.();
            // v1.4.4: al cambiar de vista, todos los submenús de ajustes se cierran automáticamente.
            this.closeAllSettingsSubmenus();

            const views = ['dashboard', 'subjects', 'tasks', 'notes', 'calendar', 'archive', 'settings', 'secret-codes'];
            views.forEach(v => {
                const section = document.getElementById(`view-${v}`);
                if (section) {
                    if (v === viewName) {
                        section.classList.remove('hidden');
                        requestAnimationFrame(() => {
                            section.classList.add('active');
                        });
                    } else {
                        section.classList.remove('active');
                        section.classList.add('hidden');
                    }
                }
            });

            // Actualizar botones de navegación activos e indicadores flotantes
            document.querySelectorAll('[data-view-target]').forEach(btn => {
                const isMatch = btn.dataset.viewTarget === viewName;
                if (btn.classList.contains('nav-link-btn')) {
                    if (isMatch) {
                        btn.classList.add('nav-link-active', 'text-indigo-600', 'dark:text-indigo-400', 'font-bold');
                        btn.classList.remove('text-slate-600', 'dark:text-slate-400', 'font-semibold', 'bg-white', 'dark:bg-slate-700', 'shadow-xs');
                        if (btn.closest('#sidebar-drawer')) {
                            btn.classList.add('drawer-nav-active');
                        }
                    } else {
                        btn.classList.remove('nav-link-active', 'drawer-nav-active', 'text-indigo-600', 'dark:text-indigo-400', 'font-bold', 'bg-white', 'dark:bg-slate-700', 'shadow-xs');
                        btn.classList.add('text-slate-600', 'dark:text-slate-400', 'font-semibold');
                    }
                }
            });

            // Re-renderizado de la vista activada (y limpieza de bandera sucia si estaba pendiente)
            this._dirtyViews?.delete?.(viewName);
            if (viewName === 'dashboard') {
                this.renderHeader?.();
                this.renderDrawer?.();
            }
            if (viewName === 'subjects') window.SubjectsModule?.render?.();
            if (viewName === 'tasks') window.TasksModule?.render?.();
            if (viewName === 'notes') window.NotesModule?.render?.();
            if (viewName === 'calendar') window.CalendarModule?.render?.();
            if (viewName === 'archive') window.ArchiveModule?.render?.();
            if (viewName === 'settings') {
                this.updateStorageMetrics();
                this.syncSettingsFontButtons();
            }
            if (viewName === 'secret-codes') this.renderVaultInventory();

            requestAnimationFrame(() => {
                this.updateNavIndicators(viewName);
                if (viewName === 'notes') {
                    window.NotesModule?.syncNoteFilterIndicator?.(true);
                }
                window.SegmentedControl?.syncAll?.({ instant: true });
            });

            // Scroll hacia arriba: instantáneo en APK Android o durante el tutorial para evitar colisión de frames
            const useInstantScroll = document.documentElement.classList.contains('has-welcome-tour')
                || document.documentElement.dataset.platform === 'android-apk';
            window.scrollTo({ top: 0, behavior: useInstantScroll ? 'auto' : 'smooth' });
        }

        setupSidebarDrawer() {
            const toggleBtn = document.getElementById('drawer-toggle-btn');
            const closeBtn = document.getElementById('drawer-close-btn');
            const drawer = document.getElementById('sidebar-drawer');
            const backdrop = document.getElementById('drawer-backdrop');

            if (drawer) {
                drawer.setAttribute('aria-hidden', drawer.classList.contains('-translate-x-full') ? 'true' : 'false');
            }
            if (toggleBtn) {
                toggleBtn.setAttribute('aria-expanded', drawer && !drawer.classList.contains('-translate-x-full') ? 'true' : 'false');
            }

            const openDrawer = () => {
                if (!drawer || !backdrop) return;
                window.HapticsModule?.light();
                drawer.classList.remove('-translate-x-full');
                drawer.setAttribute('aria-hidden', 'false');
                if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
                backdrop.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
                backdrop.classList.add('opacity-100');
                document.body.classList.add('overflow-hidden');
            };

            const closeDrawer = (restoreFocus = false) => {
                if (!drawer || !backdrop) return;
                drawer.classList.add('-translate-x-full');
                drawer.setAttribute('aria-hidden', 'true');
                if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
                backdrop.classList.add('opacity-0', 'pointer-events-none');
                backdrop.classList.remove('opacity-100');
                document.body.classList.remove('overflow-hidden');
                if (restoreFocus && toggleBtn) {
                    toggleBtn.focus?.();
                }
            };

            this.closeSidebarDrawer = closeDrawer;

            if (toggleBtn) toggleBtn.onclick = openDrawer;
            if (closeBtn) closeBtn.onclick = () => {
                window.HapticsModule?.light();
                closeDrawer(true);
            };
            if (backdrop) backdrop.onclick = () => closeDrawer(false);
            if (!this._drawerKeyBound) {
                this._drawerKeyBound = true;
                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && drawer && !drawer.classList.contains('-translate-x-full')) {
                        closeDrawer(true);
                    }
                });
            }
        }

        setupBottomActionButton() {
            const Storage = window.StorageModule;
            const action = Storage.getBottomAction();
            const isGray = Storage.getGrayModeEnabled?.();

            const labelColorClass = isGray
                ? 'text-slate-600 dark:text-slate-300'
                : (action === 'notes' ? 'text-amber-600 dark:text-amber-400' : (action === 'calendar' ? 'text-indigo-600 dark:text-indigo-400' : 'text-teal-600 dark:text-teal-400'));

            const cfg = action === 'notes' ? {
                circleClass: 'w-14 h-14 rounded-full btn-gradient-note text-white flex items-center justify-center transition-all opacity-100',
                iconHtml: `
                    <svg class="w-7 h-7 stroke-[2.2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                `,
                labelText: '+ Nota',
                onClick: () => {
                    window.HapticsModule?.medium();
                    window.NotesModule?.openAddModal?.();
                }
            } : action === 'calendar' ? {
                circleClass: 'w-14 h-14 rounded-full btn-gradient-subject text-white flex items-center justify-center transition-all opacity-100',
                iconHtml: `
                    <svg class="w-7 h-7 stroke-[2.2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                    </svg>
                `,
                labelText: 'Calendario',
                onClick: () => {
                    window.HapticsModule?.medium();
                    window.CalendarModule?.openModal?.();
                }
            } : {
                circleClass: 'w-14 h-14 rounded-full fab-gradient-action text-white flex items-center justify-center transition-all opacity-100',
                iconHtml: `
                    <svg class="w-7 h-7 stroke-[2.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
                    </svg>
                `,
                labelText: '+ Tarea',
                onClick: () => {
                    window.HapticsModule?.medium();
                    window.TasksModule?.openAddModal?.();
                }
            };

            const targets = [
                {
                    btn: document.getElementById('bottom-main-action-btn'),
                    circle: document.getElementById('bottom-main-circle'),
                    icon: document.getElementById('bottom-main-icon'),
                    label: document.getElementById('bottom-main-label'),
                    baseLabelClass: 'text-[10px] font-extrabold mt-1 truncate max-w-[80px]'
                },
                {
                    btn: document.getElementById('tablet-main-action-btn'),
                    circle: document.getElementById('tablet-main-circle'),
                    icon: document.getElementById('tablet-main-icon'),
                    label: document.getElementById('tablet-main-label'),
                    baseLabelClass: 'tablet-main-label text-[10px] font-extrabold mt-1 px-2 py-0.5 rounded-full truncate max-w-[84px]'
                }
            ];

            targets.forEach(({ btn, circle, icon, label, baseLabelClass }) => {
                if (!btn || !circle || !icon || !label) return;
                circle.style.removeProperty('background');
                circle.style.removeProperty('border');
                circle.style.removeProperty('box-shadow');
                circle.className = cfg.circleClass;
                label.className = `${baseLabelClass} ${labelColorClass}`;
                icon.innerHTML = cfg.iconHtml;
                label.textContent = cfg.labelText;
                btn.onclick = cfg.onClick;
                window.applyLiquidGlass?.(circle, { variant: 'fab', shape: 'circle' });
            });

            this.updateApolloRockets?.();
        }

        setupModalsAndShortcuts() {
            const SubjectsModule = window.SubjectsModule;
            const TasksModule = window.TasksModule;
            const NotesModule = window.NotesModule;
            const CalendarModule = window.CalendarModule;

            // Botones directos para Materias
            const addSubBtn = document.getElementById('add-subject-btn');
            const addSubEmptyBtn = document.getElementById('empty-add-subject-btn');
            if (addSubBtn) addSubBtn.onclick = () => SubjectsModule?.openAddModal();
            if (addSubEmptyBtn) addSubEmptyBtn.onclick = () => SubjectsModule?.openAddModal();

            // Botones directos para Tareas
            const addTaskBtn = document.getElementById('add-task-btn');
            const addTaskEmptyBtn = document.getElementById('empty-add-task-btn');
            if (addTaskBtn) addTaskBtn.onclick = () => TasksModule?.openAddModal();
            if (addTaskEmptyBtn) addTaskEmptyBtn.onclick = () => TasksModule?.openAddModal();

            // Botones directos para Notas
            const addNoteBtn = document.getElementById('add-note-btn');
            const addNoteEmptyBtn = document.getElementById('empty-add-note-btn');
            if (addNoteBtn) addNoteBtn.onclick = () => NotesModule?.openAddModal();
            if (addNoteEmptyBtn) addNoteEmptyBtn.onclick = () => NotesModule?.openAddModal();

            // Botones para abrir Calendario
            const calendarBtns = document.querySelectorAll('[data-open-calendar]');
            calendarBtns.forEach(btn => {
                btn.onclick = () => {
                    window.HapticsModule?.light();
                    CalendarModule?.openModal();
                    this.closeSidebarDrawer?.();
                };
            });

            // Cerrar Modal Materias
            document.getElementById('close-subject-modal')?.addEventListener('click', () => SubjectsModule?.closeModal());
            document.getElementById('cancel-subject-btn')?.addEventListener('click', () => SubjectsModule?.closeModal());
            document.getElementById('subject-modal-backdrop')?.addEventListener('click', () => SubjectsModule?.closeModal());

            // Cerrar Modal Tareas
            document.getElementById('close-task-modal')?.addEventListener('click', () => TasksModule?.closeModal());
            document.getElementById('cancel-task-btn')?.addEventListener('click', () => TasksModule?.closeModal());
            document.getElementById('task-modal-backdrop')?.addEventListener('click', () => TasksModule?.closeModal());

            // Cerrar Modal Notas
            document.getElementById('close-note-modal')?.addEventListener('click', () => NotesModule?.closeModal());
            document.getElementById('cancel-note-btn')?.addEventListener('click', () => NotesModule?.closeModal());
            document.getElementById('note-modal-backdrop')?.addEventListener('click', () => NotesModule?.closeModal());

            // Cerrar con tecla Escape
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    SubjectsModule?.closeModal?.();
                    TasksModule?.closeModal?.();
                    NotesModule?.closeModal?.();
                    CalendarModule?.closeModal?.();
                    this.closeCycleWelcomeModal?.();
                    this.closeExitModal?.();
                    this.closeSidebarDrawer?.();
                }
            });
        }

        setupMobileBottomSheets() {
            let drag = null;

            const dismissSheet = (overlay, sheet, backdrop) => {
                const id = overlay?.id;
                window.HapticsModule?.light?.();
                if (sheet) {
                    sheet.style.transition = 'transform 0.22s cubic-bezier(0.32, 0.72, 0, 1)';
                    sheet.style.transform = 'translate3d(0, 100%, 0)';
                }
                if (backdrop) {
                    backdrop.style.transition = 'opacity 0.2s ease';
                    backdrop.style.opacity = '0';
                }

                if (id === 'subject-modal') window.SubjectsModule?.closeModal?.();
                else if (id === 'task-modal') window.TasksModule?.closeModal?.();
                else if (id === 'note-modal') window.NotesModule?.closeModal?.();
                else if (id === 'calendar-modal') window.CalendarModule?.closeModal?.();
                else if (id === 'exit-modal') this.closeExitModal?.();
                else if (id === 'archive-confirm-modal') document.getElementById('archive-cancel-btn')?.click();
                else if (id === 'changelog-modal') document.getElementById('changelog-confirm-btn')?.click();
                else if (id === 'note-unlock-modal') document.getElementById('note-unlock-cancel')?.click();
                else if (id === 'photo-editor-modal') window.PhotoEditorModule?.cancel?.();
                else if (overlay) {
                    overlay.classList.remove('active');
                    setTimeout(() => {
                        overlay.classList.add('hidden');
                        overlay.classList.remove('flex');
                        document.body.classList.remove('overflow-hidden');
                    }, 200);
                }

                setTimeout(() => {
                    if (sheet) {
                        sheet.style.transform = '';
                        sheet.style.transition = '';
                    }
                    if (backdrop) {
                        backdrop.style.opacity = '';
                        backdrop.style.transition = '';
                    }
                }, 240);
            };

            const onSheetTouchMove = (e) => {
                if (!drag) return;
                const touch = e.touches && e.touches[0];
                if (!touch) return;
                const dy = Math.max(0, touch.clientY - drag.startY);
                drag.prevY = drag.lastY;
                drag.prevTime = drag.lastTime;
                drag.lastY = touch.clientY;
                drag.lastTime = Date.now();
                drag.dy = dy;
                drag.sheet.style.transform = `translate3d(0, ${Math.round(dy)}px, 0)`;
                if (drag.backdrop) {
                    drag.backdrop.style.opacity = String(Math.max(0.1, 1 - dy / 320));
                }
                if (e.cancelable) e.preventDefault();
            };

            const endDrag = () => {
                document.removeEventListener('touchmove', onSheetTouchMove, { passive: false });
                if (!drag) return;
                const { overlay, sheet, backdrop, dy, prevY, prevTime, lastY, lastTime } = drag;
                drag = null;
                const dt = Math.max(16, lastTime - prevTime);
                const velocity = (lastY - prevY) / dt;
                sheet.style.transition = '';
                if (backdrop) backdrop.style.transition = '';
                if (dy > 80 || velocity > 0.45) {
                    dismissSheet(overlay, sheet, backdrop);
                } else {
                    sheet.style.transform = 'translate3d(0, 0, 0)';
                    if (backdrop) backdrop.style.opacity = '';
                    setTimeout(() => {
                        if (!overlay.classList.contains('hidden') && overlay.classList.contains('active')) {
                            sheet.style.transform = '';
                        }
                    }, 360);
                }
            };

            document.addEventListener('touchstart', (e) => {
                if ((window.innerWidth || 0) > 639) return;
                const grabber = e.target.closest?.('.modal-sheet-grabber');
                if (!grabber) return;
                const overlay = grabber.closest('.mobile-sheet-overlay');
                const sheet = overlay?.querySelector('.mobile-bottom-sheet');
                if (!overlay || !sheet || overlay.classList.contains('hidden')) return;
                const touch = e.touches && e.touches[0];
                if (!touch) return;
                const backdrop = overlay.querySelector('.app-modal-backdrop');
                sheet.style.transition = 'none';
                if (backdrop) backdrop.style.transition = 'none';
                const now = Date.now();
                drag = {
                    overlay,
                    sheet,
                    backdrop,
                    startY: touch.clientY,
                    prevY: touch.clientY,
                    prevTime: now,
                    lastY: touch.clientY,
                    lastTime: now,
                    dy: 0
                };
                document.addEventListener('touchmove', onSheetTouchMove, { passive: false });
            }, { passive: true });

            document.addEventListener('touchend', endDrag, { passive: true });
            document.addEventListener('touchcancel', endDrag, { passive: true });

            const adjustSheetForViewport = (focusedEl) => {
                if ((window.innerWidth || 0) > 639) return;
                const vvHeight = window.visualViewport?.height || window.innerHeight;
                const openSheets = document.querySelectorAll('.mobile-sheet-overlay:not(.hidden) .mobile-bottom-sheet');
                openSheets.forEach(sheet => {
                    sheet.style.maxHeight = `${Math.max(260, Math.floor(vvHeight * 0.90))}px`;
                });
                if (focusedEl && focusedEl.closest?.('.mobile-bottom-sheet')) {
                    setTimeout(() => {
                        focusedEl.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
                    }, 180);
                }
            };

            document.addEventListener('focusin', (e) => {
                if (!e.target?.matches?.('input, select, textarea')) return;
                if (!e.target.closest?.('.mobile-bottom-sheet')) return;
                adjustSheetForViewport(e.target);
            });

            if (window.visualViewport) {
                window.visualViewport.addEventListener('resize', () => {
                    adjustSheetForViewport(document.activeElement);
                });
            }
        }

        /* ========================================================
           GESTIÓN DE FOTO DE PERFIL (REUTILIZABLE: INICIO + AJUSTES)
           ======================================================== */
        applySavedProfilePhoto(dataUrl, originalSrc, onSaved) {
            const Storage = window.StorageModule;
            try {
                Storage?.setUserPhoto?.(dataUrl);
            } catch (err) {
                this.showToast(err?.message || 'No se pudo guardar la foto porque el almacenamiento está lleno.', 'error');
                return false;
            }
            if (originalSrc) {
                this._rawProfilePhotoSrc = originalSrc;
            }
            this.renderHeader?.();
            this.renderDrawer?.();
            this.refreshSettingsProfileUI?.();
            this.updateStorageMetrics?.();
            window.HapticsModule?.light?.();

            if (typeof onSaved === 'function') {
                onSaved(dataUrl);
            }
            return true;
        }

        async openProfilePhotoEditor({ file, src, title } = {}, onSaved) {
            if (!window.PhotoEditorModule) {
                if (file) this.downsampleAndSaveProfilePhoto(file, onSaved);
                return null;
            }
            const res = await window.PhotoEditorModule.open({
                file,
                src,
                aspectRatio: 1,
                shape: 'circle',
                outputWidth: 512,
                outputHeight: 512,
                mimeType: 'image/jpeg',
                quality: 0.88,
                title: title || 'Ajustar foto de perfil'
            });
            if (res && res.dataUrl) {
                const ok = this.applySavedProfilePhoto(res.dataUrl, res.originalSrc || src, onSaved);
                return ok ? res : null;
            }
            return null;
        }

        downsampleAndSaveProfilePhoto(file, onSaved) {
            if (!file || (!file.type.startsWith('image/') && !file.name.match(/\.(png|jpe?g|webp|gif|bmp)$/i))) {
                this.showToast('Solo se admiten archivos de imagen válidos.', 'warning');
                return;
            }

            const reader = new FileReader();
            reader.onerror = () => {
                this.showToast('Error al leer el archivo seleccionado.', 'error');
            };
            reader.onload = (e) => {
                const rawSrc = e.target?.result;
                const img = new Image();
                img.onerror = () => {
                    this.showToast('Archivo de imagen no válido o dañado.', 'error');
                };
                img.onload = () => {
                    const TARGET_SIZE = 512;
                    let targetW = img.width;
                    let targetH = img.height;

                    if (targetW > TARGET_SIZE || targetH > TARGET_SIZE) {
                        if (targetW > targetH) {
                            targetH = Math.round((targetH * TARGET_SIZE) / targetW);
                            targetW = TARGET_SIZE;
                        } else {
                            targetW = Math.round((targetW * TARGET_SIZE) / targetH);
                            targetH = TARGET_SIZE;
                        }
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, targetW);
                    canvas.height = Math.max(1, targetH);
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                    let dataUrl;
                    const isPng = file.type === 'image/png' || (file.name && file.name.toLowerCase().endsWith('.png'));
                    if (isPng) {
                        dataUrl = canvas.toDataURL('image/png');
                        if (dataUrl.length * 0.75 > 30 * 1024) {
                            dataUrl = canvas.toDataURL('image/jpeg', 0.88);
                        }
                    } else {
                        dataUrl = canvas.toDataURL('image/jpeg', 0.88);
                    }

                    this.applySavedProfilePhoto(dataUrl, rawSrc, onSaved);
                };
                img.src = rawSrc;
            };
            reader.readAsDataURL(file);
        }

        refreshSettingsProfileUI() {
            const Storage = window.StorageModule;
            if (!Storage) return;

            const userName = (Storage.getUserName?.() || '').trim();
            const savedPhoto = Storage.getUserPhoto?.() || '';

            const settingsName = document.getElementById('settings-inst-name');
            if (settingsName) {
                settingsName.textContent = userName || 'Mi Organizador';
            }

            const preview = document.getElementById('settings-photo-preview');
            const placeholder = document.getElementById('settings-photo-placeholder');
            const uploadBtn = document.getElementById('settings-photo-upload-btn');
            const adjustBtn = document.getElementById('settings-photo-adjust-btn');
            const clearBtn = document.getElementById('settings-photo-clear-btn');

            if (savedPhoto) {
                if (preview) {
                    preview.src = savedPhoto;
                    preview.classList.remove('hidden');
                }
                if (placeholder) placeholder.classList.add('hidden');
                if (adjustBtn) adjustBtn.classList.remove('hidden');
                if (clearBtn) clearBtn.classList.remove('hidden');
                if (uploadBtn) uploadBtn.textContent = 'Cambiar foto';
            } else {
                if (preview) {
                    preview.src = '';
                    preview.classList.add('hidden');
                }
                if (placeholder) placeholder.classList.remove('hidden');
                if (adjustBtn) adjustBtn.classList.add('hidden');
                if (clearBtn) clearBtn.classList.add('hidden');
                if (uploadBtn) uploadBtn.textContent = 'Subir foto';
            }
        }

        cancelPendingOnboardingTimers() {
            if (this._celebrationTimer) {
                clearTimeout(this._celebrationTimer);
                this._celebrationTimer = null;
            }
            if (this._changelogTimer) {
                clearTimeout(this._changelogTimer);
                this._changelogTimer = null;
            }
            if (this._welcomeCloseTimer) {
                clearTimeout(this._welcomeCloseTimer);
                this._welcomeCloseTimer = null;
            }
            this.isOnboardingSubmitting = false;
        }

        /* ========================================================
           MODAL DE BIENVENIDA / CONFIGURACIÓN OBLIGATORIA DEL CICLO
           ======================================================== */
        setupCycleWelcomeModal() {
            const modal = document.getElementById('cycle-setup-modal');
            const form = document.getElementById('cycle-setup-welcome-form');
            const laterBtn = document.getElementById('welcome-cycle-later-btn');
            const startInput = document.getElementById('welcome-cycle-start');
            const endInput = document.getElementById('welcome-cycle-end');

            const welcomeUserNameInput = document.getElementById('welcome-user-name');

            const welcomePhotoInput = document.getElementById('welcome-photo-input');
            const welcomePhotoPreview = document.getElementById('welcome-photo-preview');
            const welcomePhotoPlaceholder = document.getElementById('welcome-photo-placeholder');
            const welcomePhotoClearBtn = document.getElementById('welcome-photo-clear-btn');

            const celebrationContainer = document.getElementById('onboarding-celebration-container');
            const progressBar = document.getElementById('onboarding-progress-bar');
            const celebrationMsg = document.getElementById('onboarding-celebration-msg');
            const step1El = document.getElementById('welcome-step-1');
            const step2El = document.getElementById('welcome-step-2');
            const stepNextBtn = document.getElementById('welcome-step-next-btn');
            const stepBackBtn = document.getElementById('welcome-step-back-btn');
            const stepProgressFill = document.getElementById('welcome-step-progress-fill');
            const stepPills = [1, 2, 3].map(n => document.getElementById(`welcome-pill-${n}`));

            const Storage = window.StorageModule;

            if (!modal) return;

            let currentAccountType = Storage?.getAccountType?.() || 'organizer';
            let currentWelcomeStep = 1;

            const setWelcomeStep = (step) => {
                const target = step === 2 ? 2 : (step === 3 ? 3 : 1);
                currentWelcomeStep = target;
                const widths = { 1: '33.33%', 2: '66.66%', 3: '100%' };
                if (stepProgressFill) {
                    stepProgressFill.style.width = widths[target];
                }
                stepPills.forEach((pill, idx) => {
                    if (!pill) return;
                    const stepNum = idx + 1;
                    pill.classList.toggle('is-active', stepNum === target);
                    pill.classList.toggle('is-done', stepNum < target);
                });

                if (target === 3) {
                    if (form) form.classList.add('hidden');
                    if (celebrationContainer) celebrationContainer.classList.remove('hidden');
                    return;
                }

                if (form) form.classList.remove('hidden');
                if (celebrationContainer) celebrationContainer.classList.add('hidden');

                const showPanel = (el, visible) => {
                    if (!el) return;
                    el.classList.toggle('welcome-step-hidden', !visible);
                    el.classList.remove('welcome-step-enter');
                    if (visible) {
                        void el.offsetWidth;
                        el.classList.add('welcome-step-enter');
                    }
                };
                showPanel(step1El, target === 1);
                showPanel(step2El, target === 2);
            };

            this.setWelcomeStep = setWelcomeStep;

            if (stepNextBtn) {
                stepNextBtn.onclick = () => {
                    const userName = welcomeUserNameInput ? welcomeUserNameInput.value.trim() : '';
                    if (!userName) {
                        this.showToast('Por favor escribe tu nombre o apodo.', 'warning');
                        welcomeUserNameInput?.focus();
                        return;
                    }
                    window.HapticsModule?.light?.();
                    setWelcomeStep(2);
                    setTimeout(() => startInput?.focus?.(), 60);
                };
            }

            if (stepBackBtn) {
                stepBackBtn.onclick = () => {
                    window.HapticsModule?.light?.();
                    setWelcomeStep(1);
                };
            }

            if (welcomeUserNameInput) {
                welcomeUserNameInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' && currentWelcomeStep === 1) {
                        e.preventDefault();
                        stepNextBtn?.click?.();
                    }
                });
            }

            // 1. Subida de Foto de Perfil mediante Editor con recorte/zoom (512x512 JPEG 0.88)
            if (welcomePhotoInput) {
                const updateWelcomePreview = (dataUrl) => {
                    if (welcomePhotoPreview) {
                        welcomePhotoPreview.src = dataUrl;
                        welcomePhotoPreview.classList.remove('hidden');
                    }
                    if (welcomePhotoPlaceholder) {
                        welcomePhotoPlaceholder.classList.add('hidden');
                    }
                    if (welcomePhotoClearBtn) {
                        welcomePhotoClearBtn.classList.remove('hidden');
                    }
                };
                const handlePhotoChange = (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (e.isTrusted && window.PhotoEditorModule) {
                        this.openProfilePhotoEditor({ file, title: 'Encuadrar foto de perfil' }, updateWelcomePreview);
                    } else {
                        this.downsampleAndSaveProfilePhoto(file, updateWelcomePreview);
                    }
                };
                welcomePhotoInput.addEventListener('change', handlePhotoChange);
            }

            if (welcomePhotoClearBtn) {
                welcomePhotoClearBtn.onclick = () => {
                    window.HapticsModule?.light?.();
                    this._rawProfilePhotoSrc = '';
                    Storage?.setUserPhoto?.('');
                    if (welcomePhotoInput) welcomePhotoInput.value = '';
                    if (welcomePhotoPreview) {
                        welcomePhotoPreview.src = '';
                        welcomePhotoPreview.classList.add('hidden');
                    }
                    if (welcomePhotoPlaceholder) {
                        welcomePhotoPlaceholder.classList.remove('hidden');
                    }
                    welcomePhotoClearBtn.classList.add('hidden');
                    this.renderHeader?.();
                    this.renderDrawer?.();
                    this.refreshSettingsProfileUI?.();
                };
            }

            // 2. Apertura y Cierre de Onboarding
            const openWelcome = () => {
                this.cancelPendingOnboardingTimers();
                modal.style.display = '';
                const backdrop = document.getElementById('cycle-setup-backdrop');
                if (backdrop) {
                    backdrop.classList.remove('hidden', 'opacity-0');
                    backdrop.style.display = '';
                    backdrop.style.opacity = '';
                }
                const dialog = modal.querySelector('.modal-dialog');
                if (dialog) {
                    dialog.classList.remove('hidden');
                    dialog.style.display = '';
                }
                modal.classList.remove('hidden');
                modal.classList.add('flex');
                document.body.classList.add('overflow-hidden');

                if (form) form.classList.remove('hidden');
                if (celebrationContainer) celebrationContainer.classList.add('hidden');
                if (celebrationMsg) celebrationMsg.classList.add('hidden');
                if (progressBar) progressBar.style.width = '0%';
                setWelcomeStep(1);

                if (welcomeUserNameInput) {
                    welcomeUserNameInput.value = Storage?.getUserName?.() || '';
                }

                const savedPhoto = Storage?.getUserPhoto?.() || '';
                if (savedPhoto) {
                    if (welcomePhotoPreview) {
                        welcomePhotoPreview.src = savedPhoto;
                        welcomePhotoPreview.classList.remove('hidden');
                    }
                    if (welcomePhotoPlaceholder) welcomePhotoPlaceholder.classList.add('hidden');
                    if (welcomePhotoClearBtn) welcomePhotoClearBtn.classList.remove('hidden');
                } else {
                    if (welcomePhotoPreview) {
                        welcomePhotoPreview.src = '';
                        welcomePhotoPreview.classList.add('hidden');
                    }
                    if (welcomePhotoPlaceholder) welcomePhotoPlaceholder.classList.remove('hidden');
                    if (welcomePhotoClearBtn) welcomePhotoClearBtn.classList.add('hidden');
                }

                currentAccountType = Storage?.getAccountType?.() || 'organizer';

                const cycle = Storage?.getAcademicCycle?.() || {};
                if (startInput) startInput.value = cycle.startDate || '';
                if (endInput) endInput.value = cycle.endDate || '';
                if ((!startInput?.value || !endInput?.value) && Storage?.getDefaultCycleDates) {
                    const def = Storage.getDefaultCycleDates();
                    if (startInput && !startInput.value) startInput.value = def.startDate;
                    if (endInput && !endInput.value) endInput.value = def.endDate;
                }

                requestAnimationFrame(() => {
                    modal.classList.add('active');
                });
                setTimeout(() => {
                    if (!modal.classList.contains('hidden')) {
                        modal.classList.add('active');
                    }
                }, 60);
            };

            const closeWelcome = () => {
                this.cancelPendingOnboardingTimers();
                modal.classList.remove('active');
                this._welcomeCloseTimer = setTimeout(() => {
                    this._welcomeCloseTimer = null;
                    modal.classList.add('hidden');
                    modal.classList.remove('flex');
                    modal.style.display = 'none';
                    document.body.classList.remove('overflow-hidden');
                }, 200);
            };

            this.openCycleWelcomeModal = openWelcome;
            this.closeCycleWelcomeModal = closeWelcome;

            // 4. Animación de Celebración con Barra de Progreso y Transición a Dashboard
            const executeCelebration = (onFinish) => {
                setWelcomeStep(3);
                if (form) form.classList.add('hidden');
                if (celebrationContainer) celebrationContainer.classList.remove('hidden');
                if (celebrationMsg) celebrationMsg.classList.remove('hidden');

                if (progressBar) {
                    progressBar.style.width = '0%';
                    void progressBar.offsetWidth; // forzar reflow
                    progressBar.style.width = '100%';
                }

                window.HapticsModule?.success?.();

                let animDuration = 1100;
                if (progressBar) {
                    const computedDuration = parseFloat(window.getComputedStyle(progressBar).transitionDuration);
                    if (computedDuration === 0) {
                        animDuration = 20;
                    }
                }

                clearTimeout(this._celebrationTimer);
                this._celebrationTimer = setTimeout(() => {
                    this._celebrationTimer = null;
                    if (typeof onFinish === 'function') onFinish();
                }, animDuration);
            };

            // 5. Envío del Formulario
            if (form) {
                form.onsubmit = (e) => {
                    e.preventDefault();
                    if (this.isOnboardingSubmitting) return;

                    const s = startInput ? startInput.value : '';
                    const end = endInput ? endInput.value : '';
                    const userName = welcomeUserNameInput ? welcomeUserNameInput.value.trim() : '';

                    if (!userName) {
                        setWelcomeStep(1);
                        this.showToast('Por favor escribe tu nombre o apodo.', 'warning');
                        welcomeUserNameInput?.focus();
                        return;
                    }

                    if (!s || !end) {
                        setWelcomeStep(2);
                        this.showToast('Por favor confirma ambas fechas de tu ciclo.', 'warning');
                        startInput?.focus();
                        return;
                    }
                    if (s > end) {
                        setWelcomeStep(2);
                        this.showToast('La fecha de inicio debe ser anterior a la de término.', 'error');
                        endInput?.focus();
                        return;
                    }

                    this.isOnboardingSubmitting = true;

                    Storage?.setUserName?.(userName);
                    Storage?.setAccountType?.(currentAccountType);
                    Storage?.setAcademicCycle?.(s, end);

                    executeCelebration(() => {
                        Storage?.setCycleConfigured?.(true);
                        Storage?.setOnboardingCompleted?.(true);
                        closeWelcome();

                        this.switchView?.('subjects');
                        this.renderHeader?.();
                        this.renderDrawer?.();
                        this.refreshAll?.();

                        this.showToast('¡Configuración completada exitosamente! ¡Bienvenido!', 'success');

                        // Trigger deferred presentation flows
                        if (window.NotificationsModule?.requestPermission) {
                            window.NotificationsModule.requestPermission().catch(() => {});
                        }
                        const lastSeenVersion = Storage?.getLastSeenVersion?.();
                        if (!Storage?.isTourCompleted?.() && window.TourModule?.start) {
                            clearTimeout(this._tourTimer);
                            this._tourTimer = null;
                            window.TourModule.start();
                        } else if (lastSeenVersion !== '1.7.6') {
                            clearTimeout(this._changelogTimer);
                            this._changelogTimer = setTimeout(() => {
                                this._changelogTimer = null;
                                this.openChangelogModal?.();
                            }, 800);
                        }

                        this.isOnboardingSubmitting = false;
                    });
                };
            }

            // 6. Configuración con Ciclo Provisional
            if (laterBtn) {
                laterBtn.onclick = () => {
                    if (this.isOnboardingSubmitting) return;

                    const userName = welcomeUserNameInput ? welcomeUserNameInput.value.trim() : '';
                    if (userName) {
                        Storage?.setUserName?.(userName);
                    }

                    this.isOnboardingSubmitting = true;
                    Storage?.setAccountType?.(currentAccountType);
                    Storage?.setProvisionalCycle?.();

                    executeCelebration(() => {
                        Storage?.setCycleConfigured?.(true);
                        Storage?.setOnboardingCompleted?.(true);
                        closeWelcome();

                        this.switchView?.('subjects');
                        this.renderHeader?.();
                        this.renderDrawer?.();
                        this.refreshAll?.();

                        this.showToast('Bienvenido. Configuración completada con ciclo provisional.', 'info');

                        // Trigger deferred presentation flows
                        if (window.NotificationsModule?.requestPermission) {
                            window.NotificationsModule.requestPermission().catch(() => {});
                        }
                        const lastSeenVersion = Storage?.getLastSeenVersion?.();
                        if (!Storage?.isTourCompleted?.() && window.TourModule?.start) {
                            clearTimeout(this._tourTimer);
                            this._tourTimer = null;
                            window.TourModule.start();
                        } else if (lastSeenVersion !== '1.7.6') {
                            clearTimeout(this._changelogTimer);
                            this._changelogTimer = setTimeout(() => {
                                this._changelogTimer = null;
                                this.openChangelogModal?.();
                            }, 800);
                        }

                        this.isOnboardingSubmitting = false;
                    });
                };
            }
        }

        setupExitModal() {
            const exitModal = document.getElementById('exit-modal');
            const cancelBtn = document.getElementById('cancel-exit-btn');
            const confirmBtn = document.getElementById('confirm-exit-btn');
            const backdrop = document.getElementById('exit-modal-backdrop');

            const openExit = () => {
                if (!exitModal) return;
                window.HapticsModule?.medium();
                this.closeSidebarDrawer?.();
                exitModal.style.display = '';
                if (backdrop) {
                    backdrop.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
                    backdrop.style.opacity = '';
                }
                const sheet = exitModal.querySelector('.mobile-bottom-sheet');
                if (sheet) {
                    sheet.style.transform = '';
                    sheet.style.transition = '';
                    sheet.style.maxHeight = '';
                }
                exitModal.classList.remove('hidden');
                exitModal.classList.add('flex');
                document.body.classList.add('overflow-hidden');
                requestAnimationFrame(() => {
                    exitModal.classList.add('active');
                });
            };

            const closeExit = () => {
                if (!exitModal) return;
                window.HapticsModule?.light();
                exitModal.classList.remove('active');
                setTimeout(() => {
                    exitModal.classList.add('hidden');
                    exitModal.classList.remove('flex');
                    document.body.classList.remove('overflow-hidden');
                }, 200);
            };

            this.openExitModal = openExit;
            this.closeExitModal = closeExit;

            if (cancelBtn) cancelBtn.onclick = closeExit;
            if (backdrop) backdrop.onclick = closeExit;

            if (confirmBtn) {
                confirmBtn.onclick = () => {
                    window.HapticsModule?.double();
                    closeExit();

                    if (window.AndroidWidgetBridge && typeof window.AndroidWidgetBridge.exitApp === 'function') {
                        window.AndroidWidgetBridge.exitApp();
                    } else if (window.Capacitor?.Plugins?.App?.exitApp) {
                        window.Capacitor.Plugins.App.exitApp();
                    } else if (navigator.app && navigator.app.exitApp) {
                        navigator.app.exitApp();
                    } else {
                        this.showToast('¡Hasta pronto! Tus datos escolares están respaldados.', 'info');
                        setTimeout(() => {
                            try {
                                window.close();
                            } catch (_) {}
                        }, 500);
                    }
                };
            }

            // Enlaces externos (como Ko-fi) en APK Android: abrir en navegador nativo
            if (!document._externalLinkDelegated) {
                document._externalLinkDelegated = true;
                document.addEventListener('click', (e) => {
                    const link = e.target && typeof e.target.closest === 'function' ? e.target.closest('a[href]') : null;
                    if (!link) return;
                    const href = link.getAttribute('href') || '';
                    if (/^https?:\/\//i.test(href) && window.AndroidWidgetBridge && typeof window.AndroidWidgetBridge.openExternalUrl === 'function') {
                        e.preventDefault();
                        window.HapticsModule?.light?.();
                        window.AndroidWidgetBridge.openExternalUrl(href);
                    }
                });
            }

            window.addEventListener('popstate', () => {
                if (exitModal && !exitModal.classList.contains('hidden')) {
                    closeExit();
                }
            });
        }

        handleNativeBack() {
            // 1. Tutorial animado abierto
            if (window.TourModule?.isOpen?.()) {
                window.TourModule.close();
                return 'handled';
            }

            // 2. Cajón lateral abierto
            const drawer = document.getElementById('sidebar-drawer');
            if (drawer && !drawer.classList.contains('-translate-x-full')) {
                this.closeSidebarDrawer?.(true);
                return 'handled';
            }

            // 3. Menú contextual o rail lateral abierto
            if (window.CardContextMenu?.activeMenuEl && !window.CardContextMenu.activeMenuEl.classList.contains('hidden')) {
                window.CardContextMenu.close();
                return 'handled';
            }
            const railNav = document.getElementById('tablet-rail-nav');
            if (railNav && !railNav.classList.contains('tablet-rail-collapsed')) {
                this.closeTabletRailNav?.();
                return 'handled';
            }

            // 4. Modales visibles abiertos (incluye #exit-modal: un segundo Atrás cancela el aviso)
            const openModals = Array.from(document.querySelectorAll('.modal-overlay:not(.hidden)')).filter(m => {
                const cs = window.getComputedStyle(m);
                return cs.display !== 'none' && cs.visibility !== 'hidden';
            });
            if (openModals.length > 0) {
                const topModal = openModals[openModals.length - 1];
                const id = topModal.id;
                if (id === 'exit-modal') {
                    this.closeExitModal?.();
                } else if (id === 'subject-modal') {
                    window.SubjectsModule?.closeModal?.();
                } else if (id === 'task-modal') {
                    window.TasksModule?.closeModal?.();
                } else if (id === 'note-modal') {
                    window.NotesModule?.closeModal?.();
                } else if (id === 'calendar-modal') {
                    window.CalendarModule?.closeModal?.();
                } else if (id === 'photo-editor-modal') {
                    window.PhotoEditorModule?.cancel?.();
                } else {
                    const closeBtn = topModal.querySelector('[id^="close-"], [id*="cancel"], #changelog-confirm-btn, #photo-preview-close, #vault-reveal-dismiss-btn');
                    if (closeBtn) {
                        closeBtn.click();
                    } else {
                        topModal.classList.remove('active');
                        topModal.classList.add('hidden');
                        topModal.classList.remove('flex');
                        document.body.classList.remove('overflow-hidden');
                    }
                }
                return 'handled';
            }

            // 5. Navegación interna hacia vista anterior o pantalla principal ('subjects')
            if (this.currentView && this.currentView !== 'subjects') {
                if (Array.isArray(this._viewHistory) && this._viewHistory.length > 1) {
                    this._viewHistory.pop();
                    const prev = this._viewHistory[this._viewHistory.length - 1] || 'subjects';
                    this.switchView(prev, { fromBack: true });
                } else {
                    this._viewHistory = ['subjects'];
                    this.switchView('subjects', { fromBack: true });
                }
                return 'handled';
            }

            // 6. En la pantalla principal: mostrar aviso de salida en lugar de cerrar directo
            this.openExitModal?.();
            return 'handled';
        }

        updateStorageMetrics() {
            const Storage = window.StorageModule;
            const metrics = Storage.getStorageMetrics();
            const barFill = document.getElementById('storage-bar-fill');
            const percentLabel = document.getElementById('storage-percentage-label');
            const detailLabel = document.getElementById('storage-detail-used');
            const quotaLabel = document.getElementById('storage-quota-label');

            const applyMetrics = (m) => {
                const pctVal = m.barPercent !== undefined ? m.barPercent : (Number(m.percentage || m.percent) || 2);
                if (barFill) barFill.style.width = `${Math.min(100, Math.max(2, pctVal))}%`;
                if (percentLabel) percentLabel.textContent = `${m.percentage || m.percent || 0}%`;
                if (detailLabel) {
                    detailLabel.textContent = `${m.usedFormatted || (m.usedKb + ' KB')} utilizados • ${m.subjectsCount} materias, ${m.tasksCount} tareas, ${m.notesCount} notas`;
                }
                if (quotaLabel && m.quotaFormatted) {
                    quotaLabel.textContent = `Disponible: ${m.quotaFormatted}`;
                }
            };

            applyMetrics(metrics);

            if (typeof Storage.getFullStorageEstimate === 'function') {
                Storage.getFullStorageEstimate().then(applyMetrics).catch(() => {});
            }
        }

        /* ========================================================
           VISTA DE CONFIGURACIONES (ACORDEONES COLAPSABLES INTELIGENTES)
           ======================================================== */
        setupSettingsView() {
            const Storage = window.StorageModule;

            // 1. Manejo de Acordeones Colapsables (un acordeón abierto cierra a los demás, pero interactuar dentro NO lo cierra)
            document.querySelectorAll('.settings-accordion-header').forEach(header => {
                header.onclick = (e) => {
                    e.preventDefault();
                    window.HapticsModule?.light();
                    const card = header.closest('.settings-accordion-card');
                    if (card) {
                        const wasOpen = card.classList.contains('open');
                        document.querySelectorAll('.settings-accordion-card').forEach(c => {
                            if (c !== card) c.classList.remove('open');
                        });
                        if (wasOpen) {
                            card.classList.remove('open');
                        } else {
                            card.classList.add('open');
                            const frameCard = () => {
                                if (!card.classList.contains('open')) return;
                                const headerEl = document.querySelector('header');
                                const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 76;
                                const topOffset = Math.max(72, headerBottom + 12);
                                const rect = card.getBoundingClientRect();
                                const targetY = Math.max(0, Math.round(window.scrollY + rect.top - topOffset));
                                const reduced = document.documentElement.getAttribute('data-reduced-effects') === 'true'
                                    || Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
                                window.scrollTo({ top: targetY, behavior: reduced ? 'auto' : 'smooth' });
                            };
                            requestAnimationFrame(() => {
                                card.querySelectorAll('.segmented-control-track').forEach(track => {
                                    window.SegmentedControl?.sync?.(track, { instant: true });
                                });
                                frameCard();
                            });
                        }
                    }
                };
            });

            // 1.1 Configuración de Nombre de Usuario / Estudiante
            const userNameInput = document.getElementById('settings-user-name');
            const saveUserNameBtn = document.getElementById('settings-save-user-name-btn');
            if (userNameInput) {
                userNameInput.value = Storage.getUserName() || '';
            }
            if (saveUserNameBtn) {
                saveUserNameBtn.onclick = () => {
                    const name = userNameInput ? userNameInput.value.trim() : '';
                    Storage.setUserName(name);
                    this.renderHeader();
                    this.renderDrawer();
                    this.refreshSettingsProfileUI();
                    window.HapticsModule?.light();
                    this.showToast('Nombre de usuario guardado con éxito.', 'success');
                };
            }

            // 1.2 Gestión de Foto de Perfil en Configuraciones (subir, cambiar, ajustar o quitar)
            const settingsPhotoInput = document.getElementById('settings-photo-input');
            const settingsPhotoUploadBtn = document.getElementById('settings-photo-upload-btn');
            const settingsPhotoAdjustBtn = document.getElementById('settings-photo-adjust-btn');
            const settingsPhotoClearBtn = document.getElementById('settings-photo-clear-btn');

            this.refreshSettingsProfileUI();

            if (settingsPhotoUploadBtn && settingsPhotoInput) {
                settingsPhotoUploadBtn.onclick = () => {
                    window.HapticsModule?.light?.();
                    settingsPhotoInput.click();
                };
            }

            if (settingsPhotoInput) {
                const handleSettingsPhotoChange = (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (e.isTrusted && window.PhotoEditorModule) {
                        this.openProfilePhotoEditor({ file, title: 'Ajustar foto de perfil' }, () => {
                            this.showToast('Foto de perfil actualizada con éxito.', 'success');
                        });
                    } else {
                        this.downsampleAndSaveProfilePhoto(file, () => {
                            this.showToast('Foto de perfil actualizada con éxito.', 'success');
                        });
                    }
                    settingsPhotoInput.value = '';
                };
                settingsPhotoInput.onchange = handleSettingsPhotoChange;
            }

            if (settingsPhotoAdjustBtn) {
                settingsPhotoAdjustBtn.onclick = () => {
                    const src = this._rawProfilePhotoSrc || Storage.getUserPhoto?.() || '';
                    if (!src) {
                        this.showToast('Primero sube una foto para poder ajustarla.', 'info');
                        return;
                    }
                    window.HapticsModule?.light?.();
                    this.openProfilePhotoEditor({ src, title: 'Ajustar foto actual' }, () => {
                        this.showToast('Encuadre de foto actualizado con éxito.', 'success');
                    });
                };
            }

            if (settingsPhotoClearBtn) {
                settingsPhotoClearBtn.onclick = () => {
                    window.HapticsModule?.light?.();
                    this._rawProfilePhotoSrc = '';
                    Storage.setUserPhoto('');
                    if (settingsPhotoInput) settingsPhotoInput.value = '';
                    this.renderHeader();
                    this.renderDrawer();
                    this.refreshSettingsProfileUI();
                    this.updateStorageMetrics();
                    this.showToast('Foto de perfil eliminada.', 'info');
                };
            }

            // 1.3 Campo de Texto Libre para Semestre / Trimestre / Cuatrimestre / Periodo
            const customPeriodInput = document.getElementById('custom-period-input');
            const saveCustomPeriodBtn = document.getElementById('save-custom-period-btn');
            const clearCustomPeriodBtn = document.getElementById('clear-custom-period-btn');

            this.syncPeriodUI();

            const handleSaveCustomPeriod = () => {
                const val = (customPeriodInput ? customPeriodInput.value : '').trim();
                this.setAcademicPeriod(val);
                window.HapticsModule?.light?.();
                this.showToast(
                    val ? `Periodo actualizado: ${val}` : 'Periodo borrado y ocultado de la cabecera.',
                    val ? 'success' : 'info'
                );
            };

            if (saveCustomPeriodBtn) {
                saveCustomPeriodBtn.onclick = handleSaveCustomPeriod;
            }
            if (customPeriodInput) {
                customPeriodInput.onkeydown = (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveCustomPeriod();
                    }
                };
            }
            if (clearCustomPeriodBtn) {
                clearCustomPeriodBtn.onclick = () => {
                    this.setAcademicPeriod('');
                    window.HapticsModule?.light?.();
                    this.showToast('Periodo borrado y ocultado de la cabecera.', 'info');
                };
            }

            // 2. Formulario de Ciclo Escolar Activo (Obligatorio)
            const cycle = Storage.getAcademicCycle();
            const startInput = document.getElementById('settings-cycle-start');
            const endInput = document.getElementById('settings-cycle-end');
            const cycleForm = document.getElementById('settings-cycle-form');

            if (startInput && cycle.startDate) startInput.value = cycle.startDate;
            if (endInput && cycle.endDate) endInput.value = cycle.endDate;

            if (cycleForm) {
                cycleForm.onsubmit = (e) => {
                    e.preventDefault();
                    window.HapticsModule?.light();
                    const newStart = startInput.value;
                    const newEnd = endInput.value;

                    if (!newStart || !newEnd) {
                        this.showToast('Debes ingresar ambas fechas del ciclo escolar.', 'warning');
                        return;
                    }
                    if (newStart > newEnd) {
                        this.showToast('La fecha de inicio no puede ser posterior a la de término.', 'error');
                        return;
                    }

                    try {
                        Storage.setAcademicCycle(newStart, newEnd);
                        Storage.setCycleConfigured(true);
                        this.updateCycleBadges();
                        window.CalendarModule?.render?.();
                        window.WidgetSyncModule?.sync?.();
                        this.showToast(`Ciclo escolar guardado: ${newStart} al ${newEnd}`, 'success');
                    } catch (err) {
                        this.showToast(err.message, 'error');
                    }
                };
            }

            // 3. Tema y Modo Oscuro en Configuración
            document.getElementById('settings-theme-light')?.addEventListener('click', () => {
                this.setTheme('light');
            });
            document.getElementById('settings-theme-dark')?.addEventListener('click', () => {
                this.setTheme('dark');
            });
            document.getElementById('settings-theme-auto')?.addEventListener('click', () => {
                this.setTheme('auto');
            });

            this.updateThemeUI(
                document.documentElement.classList.contains('dark') ? 'dark' : 'light',
                !Storage.getTheme()
            );

            // Toggle para mostrar/ocultar botón de tema en Header
            const headerThemeToggle = document.getElementById('settings-header-theme-toggle');
            if (headerThemeToggle) {
                headerThemeToggle.checked = Storage.getHeaderThemeBtnEnabled?.() !== false;
                headerThemeToggle.onchange = (e) => {
                    const enabled = e.target.checked;
                    Storage.setHeaderThemeBtnEnabled(enabled);
                    this.applyHeaderThemeBtnVisibility();
                    window.HapticsModule?.light();
                    this.showToast(enabled ? 'Acceso rápido de tema visible en cabecera.' : 'Acceso rápido de tema oculto en cabecera.', 'info');
                };
            }

            // 5.5 Intensidad del cristal (Suave / Normal / Intenso)
            this.initGlassIntensity();
            document.querySelectorAll('#settings-glass-intensity-group [data-glass-intensity]').forEach(btn => {
                btn.onclick = () => {
                    const level = btn.dataset.glassIntensity;
                    Storage.setGlassIntensity(level);
                    this.applyGlassIntensity(level);
                    window.HapticsModule?.light?.();
                    const labels = { suave: 'Suave', normal: 'Normal', intenso: 'Intenso' };
                    this.showToast(`Intensidad del cristal: ${labels[level] || level}`, 'success');
                };
            });

            // 5.5b Nivel de transparencia configurable (0% Sólido .. 100% Muy transparente)
            this.initSurfaceTransparency();
            const transparencyRange = document.getElementById('settings-transparency-range');
            if (transparencyRange) {
                transparencyRange.oninput = (e) => {
                    this.applySurfaceTransparency(e.target.value, false);
                };
                transparencyRange.onchange = (e) => {
                    const savedVal = this.applySurfaceTransparency(e.target.value, true);
                    window.HapticsModule?.light?.();
                    this.showToast(`Transparencia ajustada al ${savedVal}%`, 'info');
                };
            }

            // 5.6 Fondo de Pantalla, Temáticos Experimentales y Mi foto (Etapa 3)
            window.BackgroundsModule?.bindSettingsUI?.();

            // 5.7 Temas de Bóveda desbloqueados en Apariencia
            this.renderSettingsVaultThemes();
            if (!this._vaultUnlockedListenerBound) {
                this._vaultUnlockedListenerBound = true;
                window.addEventListener('vault-unlocked', () => {
                    this.renderSettingsVaultThemes?.();
                    this.syncSettingsFontButtons?.();
                    this.updateVaultProgressCard?.();
                    window.BackgroundsModule?.renderSettingsUI?.();
                });
            }

            // 6. Tipografía Mediante Botones Interactivos (5 Opciones Estándar + Desbloqueables Bóveda)
            this.syncSettingsFontButtons();
            document.querySelectorAll('#settings-font-buttons-grid [data-font-btn]').forEach(btn => {
                btn.onclick = () => {
                    const font = btn.dataset.fontBtn;
                    Storage.setFontFamily(font);
                    this.applyFontFamily(font);
                    window.HapticsModule?.light();
                    const fontNames = {
                        calibri: 'Calibri',
                        times: 'Times New Roman',
                        montserrat: 'Montserrat',
                        lora: 'Lora',
                        poppins: 'Poppins',
                        readable: 'Lexend (Accesible)',
                        firacode: 'Fira Code (Hacker)',
                        playfair: 'Playfair Display (Imperial)',
                        caveat: 'Caveat (Cuaderno)',
                        orbitron: 'Orbitron (Cyber HUD)',
                        spacegrotesk: 'Space Grotesk',
                        fredoka: 'Fredoka',
                        dancingscript: 'Dancing Script',
                        pixelify: 'Pixelify Sans',
                        specialelite: 'Special Elite'
                    };
                    this.showToast(`Tipografía aplicada: ${fontNames[font] || font}`, 'success');
                    // La ventana de tipografías permanece abierta para poder probar varias fuentes seguidas.
                };
            });

            // 7. Interruptor de Vibración Háptica Global (Texto limpio sin "Web + Android")
            const hapticsToggle = document.getElementById('settings-haptics-toggle');
            const hapticsStatus = document.getElementById('settings-haptics-status');

            if (hapticsToggle) {
                const isEnabled = Storage.getHapticsEnabled();
                hapticsToggle.checked = isEnabled;
                if (hapticsStatus) {
                    hapticsStatus.textContent = isEnabled ? 'Activada' : 'Desactivada';
                    hapticsStatus.className = isEnabled 
                        ? 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                        : 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-500/10 text-slate-500 border border-slate-500/20';
                }

                hapticsToggle.onchange = (e) => {
                    const enabled = e.target.checked;
                    Storage.setHapticsEnabled(enabled);
                    if (hapticsStatus) {
                        hapticsStatus.textContent = enabled ? 'Activada' : 'Desactivada';
                        hapticsStatus.className = enabled 
                            ? 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                            : 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-500/10 text-slate-500 border border-slate-500/20';
                    }
                    if (enabled) {
                        window.HapticsModule?.double();
                    }
                    this.showToast(enabled ? 'Vibraciones hápticas activadas.' : 'Vibraciones desactivadas.', 'info');
                };
            }

            // 7b. Sonidos de Notificación (App | Sistema | Silencio)
            const notifSoundTrack = document.getElementById('settings-notif-sound-track');
            const notifSoundPill = document.getElementById('settings-notif-sound-pill');
            const syncNotifSoundUI = () => {
                const mode = Storage.getNotificationSoundMode?.() || 'app';
                const labels = { app: 'App', system: 'Sistema', silent: 'Silencio' };
                if (notifSoundPill) notifSoundPill.textContent = labels[mode] || 'App';
                if (notifSoundTrack) {
                    notifSoundTrack.querySelectorAll('[data-notif-sound-mode]').forEach(btn => {
                        const active = btn.dataset.notifSoundMode === mode;
                        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                        btn.classList.toggle('seg-btn-active', active);
                        btn.classList.toggle('seg-btn-inactive', !active);
                    });
                    window.SegmentedControl?.syncTrack?.(notifSoundTrack);
                }
            };
            this.syncNotifSoundUI = syncNotifSoundUI;
            if (notifSoundTrack) {
                syncNotifSoundUI();
                notifSoundTrack.querySelectorAll('[data-notif-sound-mode]').forEach(btn => {
                    btn.onclick = () => {
                        const mode = btn.dataset.notifSoundMode;
                        window.NotificationsModule?.setSoundMode?.(mode);
                        syncNotifSoundUI();
                        window.HapticsModule?.light?.();
                        const toastLabels = {
                            app: 'Tonos integrados de Organizador activados.',
                            system: 'Se usará el tono predeterminado del sistema.',
                            silent: 'Notificaciones configuradas en silencio.'
                        };
                        this.showToast(toastLabels[mode] || toastLabels.app, 'info');
                    };
                });
            }
            const notifSoundTestBtn = document.getElementById('settings-notif-sound-test-btn');
            if (notifSoundTestBtn) {
                notifSoundTestBtn.onclick = () => {
                    window.NotificationsModule?.testSound?.();
                };
            }

            // 7c. Edición por pulsación larga (botón estándar, sin switches)
            const longPressBtn = document.getElementById('settings-longpress-btn');
            const longPressStatus = document.getElementById('settings-longpress-status');
            const refreshLongPressUi = () => {
                const on = Storage.isLongPressEnabled();
                if (longPressBtn) {
                    longPressBtn.textContent = on ? 'Desactivar pulsación larga' : 'Activar pulsación larga';
                    longPressBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
                }
                if (longPressStatus) {
                    longPressStatus.textContent = on ? 'Activada' : 'Desactivada';
                    longPressStatus.className = on
                        ? 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                        : 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-500/10 text-slate-500 border border-slate-500/20';
                }
            };
            if (longPressBtn) {
                refreshLongPressUi();
                longPressBtn.onclick = () => {
                    const next = !Storage.isLongPressEnabled();
                    Storage.setLongPressEnabled(next);
                    window.CardContextMenu?.close?.();
                    refreshLongPressUi();
                    window.SubjectsModule?.render?.();
                    window.TasksModule?.render?.();
                    window.NotesModule?.render?.();
                    window.HapticsModule?.light?.();
                    this.showToast(next ? 'Pulsación larga activada: mantén presionado para editar o eliminar.' : 'Pulsación larga desactivada: los botones de editar y eliminar vuelven a estar visibles.', 'info');
                };
            }

            // 8. Selector de Atajo Rápido del Botón Central Inferior
            const bottomRadios = document.querySelectorAll('input[name="bottom-action-choice"]');
            const currentBottomAction = Storage.getBottomAction();
            bottomRadios.forEach(radio => {
                if (radio.value === currentBottomAction) {
                    radio.checked = true;
                }
                radio.onchange = (e) => {
                    if (e.target.checked) {
                        const newAction = e.target.value;
                        Storage.setBottomAction(newAction);
                        this.setupBottomActionButton();
                        window.HapticsModule?.light();
                        this.showToast('Atajo del botón central actualizado.', 'success');
                    }
                };
            });

            // 8b. Posición del botón Nueva materia (Automático >= 8 | Arriba | Abajo)
            const placementTrack = document.getElementById('settings-subjects-add-placement-track');
            if (placementTrack) {
                window.SubjectsModule?.syncPlacementSettingsUI?.();
                placementTrack.querySelectorAll('[data-subjects-add-placement]').forEach(btn => {
                    btn.onclick = () => {
                        const mode = btn.getAttribute('data-subjects-add-placement') || 'auto';
                        window.HapticsModule?.light?.();
                        window.SubjectsModule?.setAddButtonPlacement?.(mode, { animate: true });
                        const msgs = {
                            auto: 'Botón «Nueva materia» en modo Automático (abajo a partir de 8).',
                            top: 'Botón «Nueva materia» fijado siempre arriba.',
                            bottom: 'Botón «Nueva materia» fijado siempre abajo.'
                        };
                        this.showToast(msgs[mode] || msgs.auto, 'success');
                    };
                });
            }

            // 9. Depuración Automática de 60 Días para el Baúl
            const archivePurgeToggle = document.getElementById('settings-archive-purge-toggle');
            if (archivePurgeToggle) {
                archivePurgeToggle.checked = Storage.getAutoPurgeArchive?.() !== false;
                archivePurgeToggle.onchange = (e) => {
                    const enabled = e.target.checked;
                    Storage.setAutoPurgeArchive(enabled);
                    window.ArchiveModule?.render?.();
                    window.HapticsModule?.light();
                    this.showToast(enabled ? 'Depuración automática a los 60 días activada.' : 'Depuración desactivada (conservación permanente).', 'info');
                };
            }

            // 9. Acordeón: Tutorial / Ver tutorial otra vez
            const replayTourBtn = document.getElementById('settings-replay-tour-btn');
            if (replayTourBtn) {
                replayTourBtn.onclick = () => {
                    window.HapticsModule?.light?.();
                    window.TourModule?.start?.({ force: true });
                };
            }

            // 10. Opciones Avanzadas de Almacenamiento (Exportar, Importar, Limpiar)
            const exportBtn = document.getElementById('settings-export-btn') || document.getElementById('settings-export-json');
            if (exportBtn) {
                exportBtn.onclick = () => {
                    window.HapticsModule?.light();
                    const dataStr = Storage.exportJson();
                    const now = new Date();
                    const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
                    const filename = `organizador_respaldo_${stamp}.json`;

                    if (window.AndroidWidgetBridge && typeof window.AndroidWidgetBridge.saveTextFile === 'function') {
                        const saved = window.AndroidWidgetBridge.saveTextFile(filename, 'application/json', dataStr);
                        if (saved) {
                            this.showToast(`Respaldo guardado en Descargas (${filename}).`, 'success');
                        } else {
                            this.showToast('No se pudo guardar el respaldo en el dispositivo.', 'error');
                        }
                        return;
                    }

                    const blob = new Blob([dataStr], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = filename;
                    a.click();
                    URL.revokeObjectURL(url);
                    this.showToast('Respaldo descargado.', 'success');
                };
            }

            const importInput = document.getElementById('settings-import-input');
            const importBtn = document.getElementById('settings-import-btn');
            if (importBtn && importInput) {
                importBtn.onclick = () => {
                    window.HapticsModule?.warning?.();
                    const proceed = typeof confirm === 'function'
                        ? confirm('⚠️ Al restaurar un respaldo se borrarán y reemplazarán todos tus datos actuales (materias, tareas, notas y configuración). ¿Deseas continuar?')
                        : true;
                    if (!proceed) return;
                    importInput.click();
                };

                importInput.onchange = (e) => {
                    const file = e.target.files[0];
                    if (!file) return;

                    const reader = new FileReader();
                    reader.onload = (evt) => {
                        try {
                            Storage.importJson(evt.target.result);
                            Storage.cleanupLegacyKeys?.();
                            this.initFontFamily();
                            this.initGlassIntensity();
                            window.PerformanceModeModule?.syncProfileUI?.();
                            window.PerformanceModeModule?.syncUI?.();
                            window.BackgroundsModule?.applyBackground?.();
                            window.BackgroundsModule?.renderSettingsUI?.();
                            this.renderSettingsVaultThemes?.();
                            this.refreshSettingsProfileUI();
                            this.syncPeriodUI();
                            this.refreshAll();
                            window.SubjectsModule?.syncPlacementSettingsUI?.();
                            this.syncNotifSoundUI?.();
                            window.NotificationsModule?.setSoundMode?.(Storage.getNotificationSoundMode?.() || 'app');
                            window.NotificationsModule?.resyncAllScheduled?.();
                            window.WidgetSyncModule?.sync?.();
                            this.showToast('Respaldo restaurado con éxito.', 'success');
                            this.switchView('subjects');
                        } catch (err) {
                            this.showToast(err.message, 'error');
                        }
                        importInput.value = '';
                    };
                    reader.readAsText(file);
                };
            }

            document.getElementById('settings-clear-all')?.addEventListener('click', () => {
                window.HapticsModule?.warning();
                if (confirm('¿Estás seguro de eliminar todas las materias, tareas, notas y archivados? Esta acción no se puede deshacer.')) {
                    window.TasksModule?.cancelAllNotifications?.();
                    Storage.clearAll();
                    window.BackgroundsModule?.clearCustomPhoto?.();
                    this.refreshAll();
                    this.showToast('Todos los datos han sido eliminados.', 'info');
                    this.switchView('subjects');
                }
            });

            const copyDiagBtn = document.getElementById('settings-copy-diagnostics-btn');
            if (copyDiagBtn) {
                copyDiagBtn.onclick = async () => {
                    window.HapticsModule?.light?.();
                    const res = await DiagnosticsModule.copyReport();
                    this.showToast(
                        res.copied
                            ? 'Informe de diagnóstico copiado al portapapeles.'
                            : 'No se pudo copiar automáticamente; revisa el registro en consola.',
                        res.copied ? 'success' : 'warning'
                    );
                };
            }

            // 11. Novedades de Versión 1.5.8
            const changelogBtn = document.getElementById('settings-open-changelog-btn');
            const versionPill = document.getElementById('settings-version-pill');
            const openChangelog = () => {
                window.HapticsModule?.light();
                this.openChangelogModal();
            };
            if (changelogBtn) changelogBtn.onclick = openChangelog;
            if (versionPill) versionPill.onclick = openChangelog;

            // Cálculo inicial de métricas de almacenamiento y aplicación de tipografía
            this.updateStorageMetrics();
            this.applyFontFamily(Storage.getFontFamily?.() || 'calibri');
        }

        openChangelogModal() {
            const modal = document.getElementById('changelog-modal');
            const confirmBtn = document.getElementById('changelog-confirm-btn');
            const backdrop = document.getElementById('changelog-backdrop');
            if (!modal) return;

            const closeModal = () => {
                window.HapticsModule?.light();
                modal.classList.remove('active');
                setTimeout(() => {
                    modal.classList.add('hidden');
                    modal.classList.remove('flex');
                    document.body.classList.remove('overflow-hidden');
                }, 200);
                window.StorageModule.setLastSeenVersion('1.7.6');
                this.initApkDownloadBanner?.();
            };

            if (confirmBtn) confirmBtn.onclick = closeModal;
            if (backdrop) backdrop.onclick = closeModal;

            modal.style.display = '';
            const dialog = modal.querySelector('.modal-dialog');
            if (dialog) {
                dialog.classList.remove('hidden');
                dialog.style.display = '';
            }
            if (backdrop) {
                backdrop.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
                backdrop.style.display = '';
                backdrop.style.opacity = '';
            }
            const sheet = modal.querySelector('.mobile-bottom-sheet');
            if (sheet) {
                sheet.style.transform = '';
                sheet.style.transition = '';
                sheet.style.maxHeight = '';
            }
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            document.body.classList.add('overflow-hidden');
            requestAnimationFrame(() => {
                modal.classList.add('active');
            });
        }

        updateVaultProgressCard() {
            const tasksCountBadge = document.getElementById('vault-completed-tasks-badge');
            const progressBar = document.getElementById('vault-progress-bar');
            const nextUnlockText = document.getElementById('vault-next-unlock-text');
            const unlockedCountText = document.getElementById('vault-unlocked-count-text');
            if (!tasksCountBadge && !progressBar) return;

            const Storage = window.StorageModule;
            const completedCount = Storage.getCompletedTasksCount ? Storage.getCompletedTasksCount() : 0;
            const unlockedCodes = Storage.getUnlockedCodes ? Storage.getUnlockedCodes() : [];
            const AUTO_UNLOCK_POOL = Array.isArray(Storage.AUTO_UNLOCK_POOL)
                ? Storage.AUTO_UNLOCK_POOL
                : [
                    'APOLLO11', 'PINGUINO', 'RETRO80S', 'MATRIX99', 'ZENPEACE',
                    'COFFEE42', 'ARCADE90', 'STUDYMAX', 'READABLE',
                    'FIRACODE', 'PLAYFAIR', 'HANDNOTE', 'ORBITRON',
                    'GROTESK', 'FREDOKA', 'SCRIPTY', 'PIXEL88', 'TYPEWRIT'
                ];
            const unlockedFromPool = AUTO_UNLOCK_POOL.filter(id => unlockedCodes.includes(id)).length;

            if (tasksCountBadge) {
                tasksCountBadge.textContent = `${completedCount} tarea${completedCount === 1 ? '' : 's'}`;
            }

            if (unlockedCountText) {
                unlockedCountText.textContent = `${unlockedFromPool} / ${AUTO_UNLOCK_POOL.length}`;
            }

            const remainder = completedCount % 5;
            const needed = 5 - remainder;
            const pct = (remainder / 5) * 100;

            if (progressBar) {
                progressBar.style.width = `${pct}%`;
            }

            if (nextUnlockText) {
                if (unlockedFromPool >= AUTO_UNLOCK_POOL.length) {
                    nextUnlockText.textContent = '🎉 ¡Todos los códigos automáticos han sido desbloqueados!';
                } else if (remainder === 0 && completedCount > 0) {
                    nextUnlockText.textContent = '¡Código desbloqueado! Faltan 5 tareas para el siguiente.';
                } else {
                    nextUnlockText.textContent = `Faltan ${needed} tarea${needed === 1 ? '' : 's'} para el siguiente código`;
                }
            }
        }

        setupSecretVersionTrigger() {
            // Desactivado en v1.3.2 por solicitud: el modo secreto ahora se gestiona exclusivamente por la bóveda
        }

        setupSecretVault() {
            const openBtn = document.getElementById('open-secret-codes-btn');
            const backBtn = document.getElementById('vault-back-btn');
            const singleInput = document.getElementById('vault-code-input');
            const p1 = document.getElementById('vault-code-p1');
            const p2 = document.getElementById('vault-code-p2');
            const submitBtn = document.getElementById('vault-submit-btn');
            const statusMsg = document.getElementById('vault-status-message');
            const cardContainer = document.getElementById('vault-card-container');

            if (openBtn) {
                openBtn.onclick = () => {
                    window.HapticsModule?.medium?.();
                    this.switchView('secret-codes');
                    setTimeout(() => (singleInput || p1)?.focus(), 250);
                };
            }

            if (backBtn) {
                backBtn.onclick = () => {
                    window.HapticsModule?.light?.();
                    this.switchView('settings');
                };
            }

            if (singleInput) {
                singleInput.addEventListener('input', () => {
                    singleInput.value = singleInput.value.replace(/[^a-zA-Z0-9_\-\/]/g, '').toUpperCase();
                    if (p1 && p2) {
                        const clean = singleInput.value.replace(/[^a-zA-Z0-9]/g, '');
                        p1.value = clean.slice(0, 4);
                        p2.value = clean.slice(4, 8);
                    }
                });

                singleInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        verifyCode();
                    }
                });
            }

            if (p1 && p2) {
                // Paste Handler on p1: Splits clipboard text into p1 (0-4) and p2 (4-8)
                p1.addEventListener('paste', (e) => {
                    e.preventDefault();
                    const pasted = ((e.clipboardData || window.clipboardData)?.getData('text') || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
                    p1.value = pasted.slice(0, 4);
                    p2.value = pasted.slice(4, 8);
                    if (singleInput) singleInput.value = (p1.value + p2.value);
                    if (p2.value.length > 0) {
                        p2.focus();
                    } else {
                        p1.focus();
                    }
                });

                p2.addEventListener('paste', (e) => {
                    const pasted = ((e.clipboardData || window.clipboardData)?.getData('text') || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
                    if (!p1.value && pasted.length > 4) {
                        e.preventDefault();
                        p1.value = pasted.slice(0, 4);
                        p2.value = pasted.slice(4, 8);
                        if (singleInput) singleInput.value = (p1.value + p2.value);
                        p2.focus();
                    }
                });

                p1.addEventListener('input', () => {
                    p1.value = p1.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
                    if (singleInput) singleInput.value = (p1.value || '') + (p2.value || '');
                    if (p1.value.length >= 4) {
                        p2.focus();
                    }
                });

                p2.addEventListener('input', () => {
                    p2.value = p2.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
                    if (singleInput) singleInput.value = (p1.value || '') + (p2.value || '');
                });

                p2.addEventListener('keydown', (e) => {
                    if (e.key === 'Backspace' && p2.value.length === 0) {
                        p1.focus();
                    } else if (e.key === 'Enter') {
                        verifyCode();
                    }
                });

                p1.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        if (p1.value.length < 4) {
                            verifyCode();
                        } else {
                            p2.focus();
                        }
                    }
                });
            }

            const verifyCode = () => {
                const singleVal = singleInput?.value?.trim() || '';
                const splitVal = ((p1?.value || '') + (p2?.value || '')).trim();
                const raw = (singleVal || splitVal).toUpperCase();
                const cleaned = raw.replace(/[^A-Z0-9]/g, '');

                // Resolve alias or direct match
                const matchedId = VAULT_ALIASES[raw] || VAULT_ALIASES[cleaned] || (VAULT_CATALOG[raw] ? raw : (VAULT_CATALOG[cleaned] ? cleaned : null));
                const codeDef = matchedId ? VAULT_CATALOG[matchedId] : null;

                if (!codeDef) {
                    window.HapticsModule?.error?.();
                    if (cardContainer) {
                        cardContainer.classList.remove('vault-shake');
                        void cardContainer.offsetWidth; // Force reflow
                        cardContainer.classList.add('vault-shake');
                    }
                    if (statusMsg) {
                        statusMsg.className = 'min-h-[24px] text-xs font-mono font-bold text-rose-400 animate-pulse';
                        statusMsg.textContent = '⚠️ Acceso denegado: Código no reconocido o credencial inválida.';
                    }
                    setTimeout(() => {
                        if (singleInput) singleInput.value = '';
                        if (p1) p1.value = '';
                        if (p2) p2.value = '';
                        (singleInput || p1)?.focus();
                    }, 1500);
                    return;
                }

                // SUCCESS UNLOCK SEQUENCE
                if (codeDef.isMasterCode || codeDef.id === 'KRONOS99') {
                    Object.keys(VAULT_CATALOG).forEach(id => {
                        window.StorageModule.unlockCode(id);
                    });
                    window.StorageModule.unlockSecret?.();
                    this.applySecretFeaturesUI?.();
                } else {
                    window.StorageModule.unlockCode(codeDef.id);
                }
                window.HapticsModule?.double?.();

                const lockDiv = cardContainer?.querySelector('.text-3xl');
                if (lockDiv) {
                    lockDiv.classList.remove('animate-pulse');
                    lockDiv.classList.remove('vault-lock-unlocked');
                    lockDiv.classList.add('vault-lock-unlocking');
                    lockDiv.textContent = '🔓';
                }

                if (cardContainer) {
                    cardContainer.classList.remove('vault-shake');
                    cardContainer.classList.remove('vault-aura-burst');
                    void cardContainer.offsetWidth; // Reflow
                    cardContainer.classList.add('vault-aura-burst');
                }

                if (statusMsg) {
                    statusMsg.className = 'min-h-[24px] text-xs font-mono font-bold text-emerald-400';
                    statusMsg.textContent = '🔓 ¡ACCESO CONCEDIDO! Descifrando protocolo...';
                }

                setTimeout(() => {
                    if (lockDiv) {
                        lockDiv.classList.remove('vault-lock-unlocking');
                        lockDiv.classList.add('vault-lock-unlocked');
                    }
                    if (singleInput) singleInput.value = '';
                    if (p1) p1.value = '';
                    if (p2) p2.value = '';

                    this.openVaultRevealModal(codeDef);
                    this.renderVaultInventory();
                    this.renderSettingsVaultThemes?.();
                    window.dispatchEvent(new CustomEvent('vault-unlocked', { detail: { codeId: codeDef.id } }));
                    // Diferir actualizaciones secundarias fuera de la vista para mantener 60 FPS en el desbloqueo
                    setTimeout(() => {
                        window.BackgroundsModule?.renderSettingsUI?.();
                        if (codeDef.isMasterCode || codeDef.id === 'KRONOS99') {
                            this.syncSettingsFontButtons?.();
                        }
                    }, 60);
                }, 520);
            };

            if (submitBtn) {
                submitBtn.onclick = verifyCode;
            }
            const verifyBtn = document.getElementById('vault-verify-btn');
            if (verifyBtn) {
                verifyBtn.onclick = verifyCode;
            }

            this.renderVaultInventory();
        }

        openVaultRevealModal(codeDef) {
            const modal = document.getElementById('vault-reveal-modal');
            if (!modal || !codeDef) return;

            const iconEl = document.getElementById('vault-reveal-icon');
            const badgeEl = document.getElementById('vault-reveal-badge');
            const titleEl = document.getElementById('vault-reveal-title');
            const phraseEl = document.getElementById('vault-reveal-phrase');
            const descEl = document.getElementById('vault-reveal-desc');
            const actionBtn = document.getElementById('vault-reveal-action-btn');
            const dismissBtn = document.getElementById('vault-reveal-dismiss-btn');
            const closeBtn = document.getElementById('close-vault-reveal-modal');
            const backdrop = document.getElementById('vault-reveal-backdrop');

            if (iconEl) iconEl.textContent = codeDef.icon || '🗝️';
            if (badgeEl) {
                badgeEl.textContent = codeDef.category || 'PROTOCOLO CLASIFICADO';
                badgeEl.className = `text-[10px] font-mono font-extrabold uppercase tracking-widest px-3 py-1 rounded-full border ${codeDef.badgeClass || 'bg-purple-500/20 text-purple-300 border-purple-400/30'}`;
            }
            if (titleEl) titleEl.textContent = codeDef.name || codeDef.id;
            if (phraseEl) phraseEl.textContent = codeDef.phrase || '';
            if (descEl) descEl.textContent = codeDef.description || '';

            // Estilo conmemorativo especial para la dedicatoria 06062009
            if (codeDef.id === '06062009') {
                if (titleEl) titleEl.innerHTML = `✨ Starlight Tribute`;
                if (phraseEl) phraseEl.className = 'text-sm font-serif italic text-pink-100 leading-relaxed px-4 py-3 bg-pink-500/15 rounded-2xl border border-pink-400/30 shadow-lg shadow-pink-950/50 block text-center';
            } else {
                if (phraseEl) phraseEl.className = 'text-xs font-serif italic text-purple-200/90 leading-relaxed px-2';
            }

            const closeModal = () => {
                window.HapticsModule?.light?.();
                modal.classList.remove('active');
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            };

            if (actionBtn) {
                if (codeDef.isMasterCode || codeDef.id === 'KRONOS99') {
                    actionBtn.innerHTML = `<span>Explorar Bóveda Completa 🔓</span>`;
                    actionBtn.onclick = () => {
                        window.HapticsModule?.medium?.();
                        closeModal();
                        this.renderVaultInventory();
                        this.syncSettingsFontButtons?.();
                        this.showToast('✨ ¡Todos los 10 temas, modo monocromático y 5 fuentes han sido desbloqueados!', 'success');
                    };
                } else {
                    const isFont = (codeDef.type === 'font');
                    const isCurrentlyActive = isFont
                        ? false
                        : (codeDef.themeId && window.StorageModule.getActiveSpecialTheme() === codeDef.themeId);

                    actionBtn.innerHTML = `<span>${isCurrentlyActive ? 'Desactivar Tema' : (codeDef.actionLabel || 'Activar Recompensa')}</span>`;
                    actionBtn.onclick = () => {
                        window.HapticsModule?.medium?.();
                        if (isFont && codeDef.fontKey) {
                            window.StorageModule.setFontFamily(codeDef.fontKey);
                            this.applyFontFamily(codeDef.fontKey);
                            this.showToast(`✨ ¡${codeDef.name} aplicada con éxito!`, 'success');
                            this.syncSettingsFontButtons?.();
                        } else if (codeDef.themeId) {
                            this.toggleVaultTheme(codeDef.themeId, { forceActivate: !isCurrentlyActive, toastName: codeDef.name });
                        }
                        closeModal();
                        this.renderVaultInventory();
                    };
                }
            }

            if (closeBtn) closeBtn.onclick = closeModal;
            if (dismissBtn) dismissBtn.onclick = closeModal;
            if (backdrop) backdrop.onclick = closeModal;

            const handleEsc = (e) => {
                if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
                    closeModal();
                    window.removeEventListener('keydown', handleEsc);
                }
            };
            window.addEventListener('keydown', handleEsc);

            modal.style.display = '';
            const dialog = modal.querySelector('.modal-dialog');
            if (dialog) {
                dialog.classList.remove('hidden');
                dialog.style.display = '';
            }
            if (backdrop) {
                backdrop.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
                backdrop.style.display = '';
                backdrop.style.opacity = '';
            }
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            requestAnimationFrame(() => {
                modal.classList.add('active');
            });
        }

        renderVaultInventory() {
            this.updateVaultProgressCard();
            const grid = document.getElementById('vault-unlocked-grid');
            if (!grid) return;

            const unlocked = window.StorageModule.getUnlockedCodes();
            const showFeatures = window.StorageModule.isSecretUnlocked();

            if (unlocked.length === 0 && !showFeatures) {
                grid.innerHTML = `
                    <div class="vault-empty-state col-span-full py-7 px-5 rounded-2xl bg-purple-50/90 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-500/20 text-center shadow-xs transition-colors">
                        <span class="text-2xl mb-1 block opacity-60 select-none">🔒</span>
                        <p class="text-xs font-mono font-bold text-purple-950 dark:text-purple-300">Ningún protocolo descifrado aún</p>
                        <p class="text-[11px] text-purple-800/80 dark:text-purple-400/70 mt-1 font-medium">Ingresa códigos válidos en la terminal para desbloquear personalizaciones clasificadas.</p>
                    </div>
                `;
                return;
            }

            const currentSpecialTheme = window.StorageModule.getActiveSpecialTheme ? window.StorageModule.getActiveSpecialTheme() : 'default';
            const currentFont = window.StorageModule.getFontFamily ? window.StorageModule.getFontFamily() : 'calibri';

            const featureDefs = showFeatures ? [
                { key: 'gray', icon: '🔲', name: 'Modo Monocromático', category: 'FUNCIÓN', active: !!window.StorageModule.getGrayModeEnabled() }
            ] : [];
            const featureCardsHtml = featureDefs.map(f => `
                    <div class="vault-inventory-card p-3 rounded-2xl bg-slate-900/80 dark:bg-slate-950/80 border ${f.active ? 'border-emerald-400/60 shadow-lg shadow-emerald-950/40' : 'border-purple-500/20'} flex items-center justify-between gap-2.5 transition-all">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-400/20 flex items-center justify-center text-lg shrink-0">${f.icon}</span>
                            <div class="min-w-0 flex-1">
                                <h4 class="text-xs font-extrabold text-white min-w-0 flex-1 break-words leading-snug">${f.name}</h4>
                                <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                    <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase">${f.category}</span>
                                    ${f.active ? '<span class="text-[9px] font-bold text-emerald-400">● ACTIVO</span>' : ''}
                                </div>
                            </div>
                        </div>
                        <button type="button" data-vault-feature="${f.key}"
                            class="tap-effect shrink-0 px-2.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${f.active ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30' : 'bg-purple-600/30 text-purple-200 border border-purple-500/30 hover:bg-purple-600/50'}">
                            ${f.active ? 'Desactivar' : 'Activar'}
                        </button>
                    </div>`).join('');

            grid.innerHTML = unlocked.map(codeId => {
                const def = VAULT_CATALOG[codeId] || {
                    id: codeId,
                    name: `Protocolo ${codeId}`,
                    icon: '🗝️',
                    category: 'CLASIFICADO',
                    themeId: codeId.toLowerCase()
                };
                const isFont = (def.type === 'font');
                const isActive = isFont
                    ? (def.fontKey && currentFont === def.fontKey)
                    : (def.themeId && currentSpecialTheme === def.themeId);
                const buttonText = (def.id === '06062009') ? 'Ver' : (def.isMasterCode || def.id === 'KRONOS99' ? 'Ver Detalle' : (isFont ? (isActive ? 'Restaurar' : 'Activar') : (isActive ? 'Desactivar' : 'Activar')));

                return `
                    <div class="vault-inventory-card p-3 rounded-2xl bg-slate-900/80 dark:bg-slate-950/80 border ${isActive ? 'border-emerald-400/60 shadow-lg shadow-emerald-950/40' : 'border-purple-500/20'} flex items-center justify-between gap-2.5 transition-all">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-400/20 flex items-center justify-center text-lg shrink-0">
                                ${def.icon}
                            </span>
                            <div class="min-w-0 flex-1">
                                <h4 class="text-xs font-extrabold text-white dark:text-white min-w-0 flex-1 break-words leading-snug" title="${def.name}">
                                    ${def.name}
                                </h4>
                                <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                    <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase">
                                        ${def.category || 'SECRETO'}
                                    </span>
                                    ${isActive ? '<span class="text-[9px] font-bold text-emerald-400">● ACTIVO</span>' : ''}
                                </div>
                            </div>
                        </div>
                        <button type="button" data-vault-toggle="${def.id}"
                            class="tap-effect shrink-0 px-2.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${isActive ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30' : 'bg-purple-600/30 text-purple-200 border border-purple-500/30 hover:bg-purple-600/50'}">
                            ${buttonText}
                        </button>
                    </div>
                `;
            }).join('') + featureCardsHtml;

            // Función exclusiva de la bóveda (Modo Monocromático)
            grid.querySelectorAll('[data-vault-feature]').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    const Storage = window.StorageModule;
                    const key = btn.getAttribute('data-vault-feature');
                    window.HapticsModule?.light?.();
                    if (key === 'gray') {
                        const next = !Storage.getGrayModeEnabled();
                        this.applyGrayMode(next);
                        this.showToast(next ? 'Modo Monocromático activado.' : 'Modo Monocromático desactivado.', 'info');
                    }
                    this.renderVaultInventory();
                };
            });

            // Attach toggle listeners
            grid.querySelectorAll('[data-vault-toggle]').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    const codeId = btn.getAttribute('data-vault-toggle');
                    const def = VAULT_CATALOG[codeId];
                    if (!def) return;

                    if (def.isMasterCode || def.id === 'KRONOS99') {
                        this.openVaultRevealModal(def);
                        return;
                    }

                    if (def.id === '06062009') {
                        this.openVaultRevealModal(def);
                        return;
                    }

                    if (def.type === 'font' && def.fontKey) {
                        const isCurrentlyActive = (window.StorageModule.getFontFamily() === def.fontKey);
                        window.HapticsModule?.light?.();
                        if (isCurrentlyActive) {
                            window.StorageModule.setFontFamily('calibri');
                            this.applyFontFamily('calibri');
                            this.showToast('Fuente estándar Calibri restaurada', 'info');
                        } else {
                            window.StorageModule.setFontFamily(def.fontKey);
                            this.applyFontFamily(def.fontKey);
                            this.showToast(`✨ ${def.name} aplicada`, 'success');
                        }
                        this.syncSettingsFontButtons?.();
                        this.renderVaultInventory();
                        return;
                    }

                    if (!def.themeId) return;

                    window.HapticsModule?.light?.();
                    this.toggleVaultTheme(def.themeId, { toastName: def.name });
                };
            });
        }

        toggleVaultTheme(themeId, opts = {}) {
            const Storage = window.StorageModule;
            if (!Storage || !themeId) return;
            const specialClasses = ['theme-apollo', 'theme-eduardo-gold', 'theme-penguin', 'theme-synthwave', 'theme-matrix', 'theme-sakura', 'theme-coffee', 'theme-arcade', 'theme-hyperfocus', 'theme-starlight', 'theme-gray'];
            const current = Storage.getActiveSpecialTheme?.() || 'default';
            const def = Object.values(VAULT_CATALOG).find(c => c && c.themeId === themeId);
            const isCurrentlyActive = current === themeId;
            const shouldActivate = typeof opts.forceActivate === 'boolean' ? opts.forceActivate : !isCurrentlyActive;

            specialClasses.forEach(c => {
                if (c === 'theme-gray' && Storage.getGrayModeEnabled?.()) return;
                document.documentElement.classList.remove(c);
            });

            if (!shouldActivate) {
                Storage.setActiveSpecialTheme('default');
                Storage.setApolloRocketsEnabled?.(false);
                this.showToast('Modo estándar restaurado', 'info');
            } else {
                Storage.setActiveSpecialTheme(themeId);
                if (def?.themeClass) {
                    document.documentElement.classList.add(def.themeClass);
                }
                Storage.setApolloRocketsEnabled?.(Boolean(def?.supportsRockets));
                const label = opts.toastName || def?.name || themeId;
                this.showToast(`✨ ${label} activado`, 'success');
            }

            if (Storage.getGrayModeEnabled?.()) {
                document.documentElement.classList.add('theme-gray');
            }

            const currentMode = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
            this.updateApolloRockets();
            this.updateThemeUI(currentMode, !Storage.getTheme?.());
            window.BackgroundsModule?.onSpecialThemeChanged?.(shouldActivate ? themeId : 'default');
            this.renderSettingsVaultThemes();
            this.renderVaultInventory();
        }

        renderSettingsVaultThemes() {
            const section = document.getElementById('settings-vault-themes-section');
            const Storage = window.StorageModule;
            if (!section || !Storage) return;

            const unlockedThemes = Object.values(VAULT_CATALOG).filter(def =>
                def && def.themeId && def.themeClass && Storage.isCodeUnlocked?.(def.id)
            );

            if (unlockedThemes.length === 0) {
                section.innerHTML = '';
                section.classList.add('hidden');
                return;
            }

            const activeTheme = Storage.getActiveSpecialTheme?.() || 'default';
            section.classList.remove('hidden');
            section.innerHTML = `
                <div class="flex items-center justify-between gap-2 flex-wrap min-w-0">
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Temas desbloqueados (${unlockedThemes.length})
                    </label>
                    <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Compatibles con modo claro y oscuro</span>
                </div>
                <div id="settings-vault-themes-grid" class="grid grid-cols-2 sm:grid-cols-3 gap-2"></div>
            `;

            const grid = section.querySelector('#settings-vault-themes-grid');
            if (!grid) return;

            unlockedThemes.forEach(def => {
                const isActive = activeTheme === def.themeId;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.setAttribute('data-vault-theme-btn', def.themeId);
                btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                btn.className = isActive
                    ? 'tap-effect touch-target-44 px-3 py-2 rounded-xl border-2 border-indigo-500 bg-indigo-50/85 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 text-xs font-bold flex items-center gap-2 text-left transition-all shadow-xs'
                    : 'tap-effect touch-target-44 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-indigo-400 text-xs font-semibold flex items-center gap-2 text-left transition-all';
                btn.innerHTML = `<span class="text-base leading-none shrink-0">${def.icon || '✨'}</span><span class="truncate">${def.name}</span>`;
                btn.onclick = () => {
                    window.HapticsModule?.light?.();
                    this.toggleVaultTheme(def.themeId, { toastName: def.name });
                };
                grid.appendChild(btn);
            });
        }

        updateApolloRockets() {
            const Storage = window.StorageModule;
            const isApolloUnlocked = Storage?.isCodeUnlocked ? Storage.isCodeUnlocked('APOLLO11') : false;
            const rocketsEnabled = Storage?.getApolloRocketsEnabled ? Storage.getApolloRocketsEnabled() : false;
            const activeTheme = Storage?.getActiveSpecialTheme ? Storage.getActiveSpecialTheme() : 'default';
            const isApolloActive = (activeTheme === 'apollo' || activeTheme === 'theme_apollo' || activeTheme === 'theme-apollo');
            const useRockets = isApolloUnlocked && rocketsEnabled && isApolloActive;

            // Limpieza absoluta de todo cohete existente en cualquier elemento para evitar duplicados y residuos
            document.querySelectorAll('.apollo-rocket-badge').forEach(badge => badge.remove());

            if (useRockets) {
                // Solo colocar un cohete en el botón central inferior (bottom-main-action-btn) y en los botones de añadir
                const targets = [
                    document.getElementById('bottom-main-action-btn'),
                    document.getElementById('tablet-main-action-btn'),
                    document.getElementById('add-task-btn'),
                    document.getElementById('add-note-btn'),
                    document.getElementById('add-subject-btn')
                ];

                targets.forEach(btn => {
                    if (!btn) return;
                    btn.querySelectorAll('.apollo-rocket-badge').forEach(b => b.remove());
                    const badge = document.createElement('span');
                    badge.className = 'apollo-rocket-badge select-none';
                    badge.textContent = '🚀';
                    btn.style.position = 'relative';
                    btn.appendChild(badge);
                });
            }
        }

        applySpecialThemeFromStorage() {
            const Storage = window.StorageModule;
            if (!Storage?.getActiveSpecialTheme) return;
            let current = Storage.getActiveSpecialTheme();
            const specialClasses = ['theme-apollo', 'theme-eduardo-gold', 'theme-penguin', 'theme-synthwave', 'theme-matrix', 'theme-sakura', 'theme-coffee', 'theme-arcade', 'theme-hyperfocus', 'theme-starlight', 'theme-gray'];
            specialClasses.forEach(c => document.documentElement.classList.remove(c));

            if (current && current !== 'default') {
                if (Storage.isSpecialThemeUnlocked && !Storage.isSpecialThemeUnlocked(current)) {
                    current = 'default';
                    Storage.setActiveSpecialTheme?.('default');
                } else {
                    const found = Object.values(VAULT_CATALOG).find(c => c.themeId === current);
                    if (found && found.themeClass) {
                        document.documentElement.classList.add(found.themeClass);
                    }
                }
            }
            if (Storage?.getGrayModeEnabled?.()) {
                document.documentElement.classList.add('theme-gray');
                document.body?.classList.add('theme-gray');
            }
            this.updateApolloRockets();
            this.renderSettingsVaultThemes();
        }

        showToast(message, type = 'info') {
            const container = document.getElementById('toast-container');
            if (!container) return;

            const isMono = document.documentElement.classList.contains('theme-gray');
            const toneClass = isMono
                ? 'toast-glass-info shadow-slate-950/35'
                : (type === 'success' ? 'toast-glass-success shadow-emerald-950/30' :
                   type === 'warning' ? 'toast-glass-warning shadow-amber-950/30' :
                   type === 'error' ? 'toast-glass-error shadow-rose-950/30' :
                   'toast-glass-info shadow-slate-950/35');

            const toast = document.createElement('div');
            toast.className = `toast flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold transition-all duration-300 transform translate-y-3 opacity-0 pointer-events-none border ${toneClass}`;

            const iconSvg = type === 'success' ? `
                <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
            ` : type === 'warning' ? `
                <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            ` : type === 'error' ? `
                <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
            ` : `
                <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            `;

            toast.innerHTML = iconSvg;
            const msgSpan = document.createElement('span');
            msgSpan.className = 'flex-1';
            msgSpan.textContent = message;
            toast.appendChild(msgSpan);

            container.appendChild(toast);

            requestAnimationFrame(() => {
                toast.classList.remove('translate-y-3', 'opacity-0');
                toast.classList.add('translate-y-0', 'opacity-100');
            });

            setTimeout(() => {
                toast.classList.add('opacity-0', 'translate-x-full');
                setTimeout(() => toast.remove(), 300);
            }, 3500);
        }

        // =========================================================================
        // PWA & Service Worker Registration & Installation Manager
        // =========================================================================

        initPwa() {
            this.initPWA();
        }

        isNativeAndroidApp() {
            if (typeof document !== 'undefined' && document.documentElement?.dataset?.platform === 'android-apk') {
                return true;
            }
            if (typeof window !== 'undefined' && (window.__ORGANIZADOR_NATIVE_APK__ || window.AndroidWidgetBridge)) {
                return true;
            }
            return Boolean(typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.());
        }

        hideApkDownloadEntries() {
            const ids = ['apk-download-banner', 'apk-download-settings-card', 'drawer-apk-download-link'];
            ids.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.classList.add('hidden');
            });
        }

        initApkDownloadBanner() {
            const banner = document.getElementById('apk-download-banner');
            const dismissBtn = document.getElementById('apk-floating-dismiss-btn');

            if (this.isNativeAndroidApp()) {
                this.hideApkDownloadEntries();
                return;
            }
            if (!banner) return;

            if (dismissBtn && !dismissBtn._apkBound) {
                dismissBtn._apkBound = true;
                dismissBtn.addEventListener('click', () => {
                    banner.classList.add('hidden');
                    try {
                        localStorage.setItem('apk_banner_dismissed', Date.now().toString());
                    } catch (_) {}
                });
            }

            const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                                 window.navigator.standalone === true ||
                                 (typeof document.referrer === 'string' && document.referrer.includes('android-app://'));
            if (isStandalone) return;

            const dismissedAt = parseInt(localStorage.getItem('apk_banner_dismissed') || '0', 10);
            const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
            if (Date.now() - dismissedAt <= sevenDaysMs) return;

            const pwaBanner = document.getElementById('pwa-floating-banner');
            if (pwaBanner && !pwaBanner.classList.contains('hidden')) return;

            clearTimeout(this._apkBannerTimer);
            this._apkBannerTimer = setTimeout(() => {
                const pwaVisible = pwaBanner && !pwaBanner.classList.contains('hidden');
                const welcomeOpen = !document.getElementById('cycle-setup-modal')?.classList.contains('hidden');
                if (!pwaVisible && !welcomeOpen && !this.isNativeAndroidApp()) {
                    banner.classList.remove('hidden');
                }
            }, 1200);
        }

        initPWA() {
            window.deferredInstallPrompt = null;

            // En la app empaquetada (APK Android) se omite por completo SW y avisos PWA
            if (this.isNativeAndroidApp()) {
                this.hideApkDownloadEntries();
                ['pwa-floating-banner', 'pwa-settings-card', 'drawer-pwa-install-btn'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.classList.add('hidden');
                });
                return;
            }

            // 1. Guard Service Worker registration to secure contexts (HTTPS or localhost)
            // Under file://, navigator.serviceWorker.register throws a SecurityError, so skip gracefully
            const isSecureContext = (
                (window.isSecureContext || window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
                && window.location.protocol !== 'file:'
            );

            if ('serviceWorker' in navigator && isSecureContext) {
                const hadInitialController = Boolean(navigator.serviceWorker.controller);
                const registerSw = () => {
                    navigator.serviceWorker.register('./sw.js', { scope: './' })
                        .then(reg => {
                            console.log('[PWA] Service Worker registered with scope:', reg.scope);
                            reg.addEventListener('updatefound', () => {
                                const newWorker = reg.installing;
                                if (newWorker) {
                                    newWorker.addEventListener('statechange', () => {
                                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller && hadInitialController) {
                                            this.showUpdateToast(newWorker);
                                        }
                                    });
                                }
                            });
                        })
                        .catch(err => {
                            console.warn('[PWA] Service Worker registration failed:', err.message);
                        });
                };

                if (document.readyState === 'complete') {
                    registerSw();
                } else {
                    window.addEventListener('load', registerSw);
                }
            } else {
                console.log('[PWA] Service Worker registration skipped (running in local file:// or non-secure context).');
            }

            // 2. Check standalone display mode
            const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                                 window.navigator.standalone === true ||
                                 (typeof document.referrer === 'string' && document.referrer.includes('android-app://'));
            this.updatePWAStatusUI(isStandalone);

            // 3. Capture beforeinstallprompt event
            window.addEventListener('beforeinstallprompt', e => {
                e.preventDefault();
                window.deferredInstallPrompt = e;
                console.log('[PWA] beforeinstallprompt event captured and deferred.');

                if (!isStandalone) {
                    this.showPWAInstallTriggers();
                }
            });

            // 4. Handle successful installation
            window.addEventListener('appinstalled', () => {
                console.log('[PWA] Application successfully installed.');
                window.deferredInstallPrompt = null;
                this.updatePWAStatusUI(true);
                this.hidePwaFloatingBanner();
                this.showToast('¡Organizador de Tareas se instaló exitosamente en tu dispositivo! 🎉', 'success');
            });

            // 5. Attach click listeners to install triggers
            const installBtns = [
                document.getElementById('pwa-install-settings-btn'),
                document.getElementById('pwa-floating-install-btn'),
                document.getElementById('drawer-pwa-install-btn')
            ];

            installBtns.forEach(btn => {
                if (!btn) return;
                btn.addEventListener('click', () => {
                    this.promptPwaInstall();
                });
            });

            // 6. Floating banner dismissal handler
            const dismissBtn = document.getElementById('pwa-floating-dismiss-btn');
            if (dismissBtn) {
                dismissBtn.addEventListener('click', () => {
                    this.hidePwaFloatingBanner();
                    localStorage.setItem('pwa_prompt_dismissed', Date.now().toString());
                });
            }
        }

        async promptPwaInstall() {
            if (window.deferredInstallPrompt) {
                try {
                    window.deferredInstallPrompt.prompt();
                    const choice = await window.deferredInstallPrompt.userChoice;
                    console.log('[PWA] User install choice:', choice ? choice.outcome : 'unknown');
                    window.deferredInstallPrompt = null;
                    if (choice && choice.outcome === 'accepted') {
                        this.hidePwaFloatingBanner();
                    }
                    return choice;
                } catch (err) {
                    console.warn('[PWA] promptPwaInstall error:', err);
                    return null;
                }
            } else {
                this.showToast('Para instalar: usa la opción "Instalar app" o el menú de tu navegador.', 'info');
                return null;
            }
        }

        showPWAInstallTriggers() {
            const drawerBtn = document.getElementById('drawer-pwa-install-btn');
            if (drawerBtn) drawerBtn.classList.remove('hidden');

            const dismissedTime = parseInt(localStorage.getItem('pwa_prompt_dismissed') || '0', 10);
            const oneDayMs = 24 * 60 * 60 * 1000;
            if (Date.now() - dismissedTime > oneDayMs) {
                const floatingBanner = document.getElementById('pwa-floating-banner');
                if (floatingBanner) floatingBanner.classList.remove('hidden');
                const apkBanner = document.getElementById('apk-download-banner');
                if (apkBanner) apkBanner.classList.add('hidden');
            }
        }

        hidePwaFloatingBanner() {
            const floatingBanner = document.getElementById('pwa-floating-banner');
            if (floatingBanner) floatingBanner.classList.add('hidden');
        }

        updatePWAStatusUI(isInstalled) {
            const statusPill = document.getElementById('pwa-status-pill');
            const btnText = document.getElementById('pwa-install-btn-text');
            const settingsBtn = document.getElementById('pwa-install-settings-btn');
            const drawerBtn = document.getElementById('drawer-pwa-install-btn');

            if (isInstalled) {
                if (statusPill) {
                    statusPill.textContent = 'Instalada';
                    statusPill.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300';
                }
                if (btnText) btnText.textContent = '✓ Aplicación Instalada';
                if (settingsBtn) {
                    settingsBtn.classList.remove('bg-indigo-600', 'hover:bg-indigo-700');
                    settingsBtn.classList.add('bg-emerald-600', 'hover:bg-emerald-700', 'cursor-default');
                    settingsBtn.disabled = true;
                }
                if (drawerBtn) drawerBtn.classList.add('hidden');
                this.hidePwaFloatingBanner();
            }
        }

        showUpdateToast(worker) {
            this.showToast('Nueva versión de Organizador disponible. Pulsa para actualizar.', 'info');
            if (worker) {
                worker.postMessage({ type: 'SKIP_WAITING' });
            }
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        const app = new App();
        window.App = app;
        window.app = app;
        window.AppInstance = app;
        window.OrganizadorApp = app;
        app.init();
    });
})();
