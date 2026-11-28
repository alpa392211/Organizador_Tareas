/**
 * Módulo de Almacenamiento Local (LocalStorage)
 * Gestiona la persistencia de materias, tareas, notas rápidas, ciclo escolar,
 * preferencias de botón principal inferior, respuesta háptica y perfil de usuario.
 * Inicia de forma completamente limpia (sin datos precargados).
 */

window.StorageModule = (() => {
    const KEYS = {
        ACADEMIC_PERIOD: 'org_escolar_period',
        ACADEMIC_CYCLE: 'org_escolar_cycle',
        SUBJECTS: 'org_escolar_subjects',
        TASKS: 'org_escolar_tasks',
        NOTES: 'agenda_cch_notes', // Clave oficial requerida para notas
        THEME: 'org_escolar_theme',
        BOTTOM_ACTION: 'org_escolar_bottom_action',
        HAPTICS: 'org_escolar_haptics',
        FONT_FAMILY: 'org_escolar_font',
        ARCHIVED_TASKS: 'org_escolar_archived_tasks',
        ARCHIVED_NOTES: 'org_escolar_archived_notes',
        AUTO_PURGE_ARCHIVE: 'org_escolar_auto_purge_archive',
        HEADER_THEME_BTN: 'org_escolar_header_theme_btn',
        CYCLE_CONFIGURED: 'org_escolar_cycle_configured_v1',
        SECRET_UNLOCKED: 'org_escolar_secret_unlocked_v1',
        GRAY_MODE: 'org_escolar_gray_mode_v1',
        INITIALIZED: 'org_escolar_initialized_v3',
        VAULT_UNLOCKED: 'org_escolar_vault_unlocked_codes_v2',
        ACTIVE_SPECIAL_THEME: 'org_escolar_active_special_theme_v1',
        APOLLO_ROCKETS_ENABLED: 'org_escolar_apollo_rockets_v1',
        USER_NAME: 'org_escolar_user_name',
        LAST_SEEN_VERSION: 'org_escolar_last_version',
        USER_PHOTO: 'org_escolar_user_photo',
        ACCOUNT_TYPE: 'org_escolar_account_type',
        LONG_PRESS: 'org_escolar_long_press_enabled_v1',
        GALLERY_PHOTOS: 'org_escolar_gallery_photos',
        GALLERY_IDB_INDEX: 'org_escolar_gallery_idb_index_v1',
        GLASS_INTENSITY: 'org_escolar_glass_intensity_v1',
        SURFACE_TRANSPARENCY: 'org_escolar_surface_transparency_v1',
        REDUCED_EFFECTS: 'org_escolar_reduced_effects_v1',
        BACKGROUND_PRESET: 'org_escolar_background_v1',
        BACKGROUND_ANIMATED: 'org_escolar_background_animated_v1',
        BACKGROUND_BLUR: 'org_escolar_background_blur_v1',
        BACKGROUND_SCRIM: 'org_escolar_background_scrim_v1',
        BACKGROUND_FOCAL: 'org_escolar_background_focal_v1',
        BG_QUALITY: 'org_escolar_bg_quality_v1',
        DEVICE_PROFILE: 'org_escolar_device_profile_v1',
        TOUR_COMPLETED: 'org_escolar_tour_completed_v1',
        NOTIF_SOUND_MODE: 'org_escolar_notif_sound_mode_v1',
        SUBJECTS_ADD_PLACEMENT: 'org_escolar_subjects_add_placement_v1'
    };

    const LEGACY_KEYS = [
        'org_escolar_institution',
        'org_escolar_logo_expand',
        'org_escolar_cats_enabled_v1',
        'org_escolar_custom_schools',
        'org_escolar_custom_institutions',
        'org_escolar_school_skipped_v1',
        'org_escolar_user_country',
        'org_escolar_country_locked',
        'org_escolar_dev_notice_144_seen'
    ];

    const MAX_SUBJECTS = 16;

    const MEDIA_DB_NAME = 'OrganizadorTareasMediaDB';
    const MEDIA_DB_VERSION = 2;
    const NOTES_PHOTOS_STORE = 'notes_photos';
    let galleryCache = [];
    let galleryCacheHydrated = false;
    let gallerySyncToken = null;

    function dataUrlToBlob(dataUrl) {
        try {
            const parts = String(dataUrl || '').split(',');
            if (parts.length < 2) return null;
            const mimeMatch = parts[0].match(/data:([^;]+);/i);
            const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
            const bin = atob(parts[1]);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            return new Blob([bytes], { type: mime });
        } catch (e) {
            return null;
        }
    }

    function openMediaDatabase() {
        return new Promise((resolve, reject) => {
            if (typeof indexedDB === 'undefined') {
                reject(new Error('IndexedDB unavailable'));
                return;
            }
            const req = indexedDB.open(MEDIA_DB_NAME, MEDIA_DB_VERSION);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('backgrounds')) {
                    db.createObjectStore('backgrounds', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains(NOTES_PHOTOS_STORE)) {
                    db.createObjectStore(NOTES_PHOTOS_STORE, { keyPath: 'id' });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
        });
    }

    async function idbPutNotePhoto(record) {
        const db = await openMediaDatabase();
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction(NOTES_PHOTOS_STORE, 'readwrite');
                tx.objectStore(NOTES_PHOTOS_STORE).put(record);
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('IDB write error'));
            });
            // Verificación de lectura posterior para migración/guardado seguro
            const readBack = await new Promise((resolve, reject) => {
                const tx = db.transaction(NOTES_PHOTOS_STORE, 'readonly');
                const req = tx.objectStore(NOTES_PHOTOS_STORE).get(record.id);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error || new Error('IDB readback error'));
            });
            return readBack;
        } finally {
            db.close();
        }
    }

    async function idbGetNotePhoto(id) {
        const db = await openMediaDatabase();
        try {
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(NOTES_PHOTOS_STORE, 'readonly');
                const req = tx.objectStore(NOTES_PHOTOS_STORE).get(String(id));
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error || new Error('IDB read error'));
            });
        } finally {
            db.close();
        }
    }

    async function idbGetAllNotePhotos() {
        const db = await openMediaDatabase();
        try {
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(NOTES_PHOTOS_STORE, 'readonly');
                const req = tx.objectStore(NOTES_PHOTOS_STORE).getAll();
                req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
                req.onerror = () => reject(req.error || new Error('IDB getAll error'));
            });
        } finally {
            db.close();
        }
    }

    async function idbDeleteNotePhoto(id) {
        const db = await openMediaDatabase();
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction(NOTES_PHOTOS_STORE, 'readwrite');
                tx.objectStore(NOTES_PHOTOS_STORE).delete(String(id));
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('IDB delete error'));
            });
        } finally {
            db.close();
        }
    }

    async function idbClearNotePhotos() {
        const db = await openMediaDatabase();
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction(NOTES_PHOTOS_STORE, 'readwrite');
                tx.objectStore(NOTES_PHOTOS_STORE).clear();
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('IDB clear error'));
            });
        } finally {
            db.close();
        }
    }

    function normalizeGalleryMeta(record) {
        if (!record) return null;
        return {
            id: String(record.id),
            name: record.name || record.fileName || 'Foto',
            fileName: record.fileName || record.name || 'foto.jpg',
            mimeType: record.mimeType || 'image/jpeg',
            byteLength: typeof record.byteLength === 'number' ? record.byteLength : 0,
            dataUrl: record.dataUrl || '',
            thumbUrl: record.thumbUrl || record.dataUrl || '',
            noteId: record.noteId ? String(record.noteId) : null,
            noteTitle: record.noteTitle || '',
            createdAt: Number(record.createdAt) || Date.now()
        };
    }

    function persistIdbIndexMarker(items) {
        try {
            const ids = items.map(p => String(p.id));
            if (ids.length > 0) {
                const payload = JSON.stringify({ ids, v: 2, t: Date.now() });
                localStorage.setItem(KEYS.GALLERY_IDB_INDEX, payload);
                gallerySyncToken = payload;
            } else {
                localStorage.removeItem(KEYS.GALLERY_IDB_INDEX);
                gallerySyncToken = null;
            }
        } catch (e) {}
    }

    /**
     * Calcula fechas por defecto sugeridas para el ciclo escolar actual
     */
    function getDefaultCycleDates() {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth(); // 0-11

        let start, end;
        if (month >= 6) {
            start = `${year}-08-10`;
            end = `${year}-12-18`;
        } else {
            start = `${year}-02-02`;
            end = `${year}-06-26`;
        }
        return { startDate: start, endDate: end };
    }

    const DEMO_DATA = {
        period: '4.º Semestre',
        subjects: [
            {
                id: 'sub_demo_1',
                name: 'Cálculo Diferencial e Integral',
                color: '#6366F1',
                days: ['lun', 'mie', 'vie'],
                startTime: '07:00',
                endTime: '09:00',
                professor: 'Dra. Carmen Morales',
                classroom: 'Edificio B - Aula 204'
            },
            {
                id: 'sub_demo_2',
                name: 'Física Clásica y Mecánica',
                color: '#06B6D4',
                days: ['mar', 'jue'],
                startTime: '09:00',
                endTime: '11:00',
                professor: 'Mtro. Roberto Peña',
                classroom: 'Laboratorio de Ciencias 1'
            },
            {
                id: 'sub_demo_3',
                name: 'Estructuras de Datos y Algoritmos',
                color: '#10B981',
                days: ['lun', 'mie'],
                startTime: '11:00',
                endTime: '13:00',
                professor: 'Ing. Alejandro Vega',
                classroom: 'Centro de Cómputo 3'
            }
        ],
        tasks: [
            {
                id: 'tsk_demo_1',
                subjectId: 'sub_demo_1',
                title: 'Ejercicios de Límites y Continuidad',
                dueDate: '',
                completed: false,
                priority: 'alta',
                notes: 'Resolver los problemas pares del capítulo 3 en hojas blancas numeradas.'
            },
            {
                id: 'tsk_demo_2',
                subjectId: 'sub_demo_2',
                title: 'Reporte de Práctica 1: Movimiento Rectilíneo',
                dueDate: '',
                completed: false,
                priority: 'media',
                notes: 'Incluir gráficas en papel milimétrico y conclusiones individuales.'
            }
        ],
        notes: [
            {
                id: 'note_demo_1',
                title: 'Idea de Proyecto Final de Programación',
                content: 'Desarrollar un sistema de gestión escolar modular con arquitectura offline-first y soporte para widgets Android.',
                type: 'idea',
                hasReminder: false,
                reminderDateTime: '',
                createdAt: Date.now() - 86400000,
                updatedAt: Date.now() - 86400000
            },
            {
                id: 'note_demo_2',
                title: 'Fórmulas Clave Primer Parcial Física',
                content: 'MRUA: v = v0 + at | x = v0*t + 0.5*a*t^2 | v^2 = v0^2 + 2*a*x. Recordar revisar unidades en el SI.',
                type: 'apunte',
                hasReminder: true,
                reminderDateTime: '',
                createdAt: Date.now() - 43200000,
                updatedAt: Date.now() - 43200000
            },
            {
                id: 'note_demo_3',
                title: 'Pedir credencial de biblioteca central',
                content: 'Llevar tira de materias vigente y 2 fotografías tamaño infantil en horario de 9:00 a 14:00.',
                type: 'pendiente',
                hasReminder: false,
                reminderDateTime: '',
                createdAt: Date.now() - 20000000,
                updatedAt: Date.now() - 20000000
            }
        ]
    };

    const Storage = {
        MAX_SUBJECTS,

        cleanupLegacyKeys() {
            LEGACY_KEYS.forEach(k => {
                try {
                    localStorage.removeItem(k);
                } catch (_) {}
            });

            try {
                const rawCodes = localStorage.getItem(KEYS.VAULT_UNLOCKED);
                if (rawCodes) {
                    const parsed = JSON.parse(rawCodes);
                    if (Array.isArray(parsed)) {
                        const cleaned = parsed.filter(c => typeof c === 'string' && c.trim().toUpperCase() !== 'GATITOS_');
                        if (cleaned.length !== parsed.length) {
                            localStorage.setItem(KEYS.VAULT_UNLOCKED, JSON.stringify(cleaned));
                        }
                    }
                }
            } catch (_) {}

            try {
                const special = localStorage.getItem(KEYS.ACTIVE_SPECIAL_THEME);
                if (special === 'theme_cats' || special === 'cats') {
                    localStorage.setItem(KEYS.ACTIVE_SPECIAL_THEME, 'default');
                }
            } catch (_) {}
        },

        // --- Grado / Periodo Lectivo (Texto Libre) ---
        getAcademicPeriod() {
            return (localStorage.getItem(KEYS.ACADEMIC_PERIOD) || '').trim();
        },
        setAcademicPeriod(period) {
            const clean = typeof period === 'string' ? period.trim() : '';
            if (clean) {
                localStorage.setItem(KEYS.ACADEMIC_PERIOD, clean);
            } else {
                localStorage.removeItem(KEYS.ACADEMIC_PERIOD);
            }
        },

        // --- Nombre de Usuario e Identidad Estudiantil ---
        getUserName() {
            return (localStorage.getItem(KEYS.USER_NAME) || '').trim();
        },
        setUserName(name) {
            if (typeof name === 'string') {
                localStorage.setItem(KEYS.USER_NAME, name.trim());
            }
        },

        // --- Tipo de Cuenta ---
        getAccountType() {
            return localStorage.getItem(KEYS.ACCOUNT_TYPE) || 'organizer';
        },
        setAccountType(type) {
            if (typeof type === 'string' && type.trim()) {
                localStorage.setItem(KEYS.ACCOUNT_TYPE, type.trim());
            }
        },

        // --- Foto de Perfil ---
        getUserPhoto() {
            return localStorage.getItem(KEYS.USER_PHOTO) || '';
        },
        setUserPhoto(dataUrl) {
            if (typeof dataUrl === 'string' && dataUrl.length > 0) {
                localStorage.setItem(KEYS.USER_PHOTO, dataUrl);
            } else {
                localStorage.removeItem(KEYS.USER_PHOTO);
            }
        },

        // --- Control de Versión y Changelog de Novedades ---
        APP_VERSION: '1.7.6',
        getLastSeenVersion() {
            return localStorage.getItem(KEYS.LAST_SEEN_VERSION) || null;
        },
        setLastSeenVersion(version) {
            localStorage.setItem(KEYS.LAST_SEEN_VERSION, version || '1.7.6');
        },

        // --- Conteo de Tareas y Desbloqueo Progresivo de Bóveda (1 cada 5 tareas) ---
        MANUAL_ONLY_CODES: Object.freeze(['EDUARDO', '06062009', 'KRONOS99']),
        AUTO_UNLOCK_POOL: Object.freeze([
            'APOLLO11', 'PINGUINO', 'RETRO80S', 'MATRIX99', 'ZENPEACE',
            'COFFEE42', 'ARCADE90', 'STUDYMAX', 'READABLE',
            'FIRACODE', 'PLAYFAIR', 'HANDNOTE', 'ORBITRON',
            'GROTESK', 'FREDOKA', 'SCRIPTY', 'PIXEL88', 'TYPEWRIT'
        ]),

        getCompletedTasksCount() {
            const activeTasks = this.getTasks() || [];
            const activeCompleted = activeTasks.filter(t => t.completed).length;
            const archivedTasks = this.getArchivedTasks() || [];
            const archivedCompleted = archivedTasks.filter(t => t.completed || t.type === 'task').length;
            return activeCompleted + archivedCompleted;
        },

        checkVaultAutoUnlockOnTaskCompleted() {
            // Pool de códigos auto-desbloqueables en orden progresivo
            // EXCLUSIÓN ESTRICTA: MANUAL_ONLY_CODES ('EDUARDO', '06062009', 'KRONOS99') NUNCA se auto-desbloquean
            const pool = this.AUTO_UNLOCK_POOL.filter(c => !this.MANUAL_ONLY_CODES.includes(c));

            const count = this.getCompletedTasksCount();
            const unlocksEarned = Math.floor(count / 5);
            if (unlocksEarned <= 0) return null;

            const currentUnlocked = this.getUnlockedCodes();
            const unlockedFromPool = pool.filter(id => currentUnlocked.includes(id));

            if (unlockedFromPool.length < unlocksEarned && unlockedFromPool.length < pool.length) {
                const nextCode = pool.find(id => !currentUnlocked.includes(id));
                if (nextCode && !this.MANUAL_ONLY_CODES.includes(nextCode)) {
                    this.unlockCode(nextCode);
                    try {
                        window.dispatchEvent(new CustomEvent('vault-unlocked', { detail: { codeId: nextCode, source: 'auto' } }));
                    } catch (_) {}
                    return nextCode;
                }
            }
            return null;
        },

        isOnboardingCompleted() {
            return localStorage.getItem('org_escolar_onboarding_v1') === 'true';
        },
        setOnboardingCompleted(completed) {
            localStorage.setItem('org_escolar_onboarding_v1', completed ? 'true' : 'false');
            if (!completed) {
                if (window.OrganizadorApp?.openCycleWelcomeModal) {
                    window.OrganizadorApp.openCycleWelcomeModal();
                } else if (window.app?.openCycleWelcomeModal) {
                    window.app.openCycleWelcomeModal();
                }
            }
        },

        // --- Ciclo Escolar (Fecha Inicio - Fecha Fin) y Verificación de Configuración ---
        isCycleConfigured() {
            const val = localStorage.getItem(KEYS.CYCLE_CONFIGURED);
            return val === 'true';
        },
        setCycleConfigured(configured) {
            localStorage.setItem(KEYS.CYCLE_CONFIGURED, configured ? 'true' : 'false');
        },
        isCycleProvisional() {
            try {
                const data = localStorage.getItem(KEYS.ACADEMIC_CYCLE);
                if (data) {
                    const parsed = JSON.parse(data);
                    return Boolean(parsed.isProvisional);
                }
            } catch (e) {}
            return !this.isCycleConfigured();
        },
        setProvisionalCycle() {
            const today = new Date();
            const y1 = today.getFullYear();
            const m1 = String(today.getMonth() + 1).padStart(2, '0');
            const d1 = String(today.getDate()).padStart(2, '0');
            const startDate = `${y1}-${m1}-${d1}`;

            const future = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
            const y2 = future.getFullYear();
            const m2 = String(future.getMonth() + 1).padStart(2, '0');
            const d2 = String(future.getDate()).padStart(2, '0');
            const endDate = `${y2}-${m2}-${d2}`;

            const cycle = {
                startDate,
                endDate,
                isProvisional: true,
                provisionalReason: 'Dato provisional (60 días adelantados) • Requiere actualizar'
            };
            localStorage.setItem(KEYS.ACADEMIC_CYCLE, JSON.stringify(cycle));
            localStorage.setItem(KEYS.CYCLE_CONFIGURED, 'false');
            return cycle;
        },
        getAcademicCycle() {
            try {
                const data = localStorage.getItem(KEYS.ACADEMIC_CYCLE);
                if (data) {
                    const parsed = JSON.parse(data);
                    if (parsed.startDate && parsed.endDate) {
                        return parsed;
                    }
                }
            } catch (e) {
                console.error('Error al leer ciclo escolar:', e);
            }
            // Si nunca se ha fijado, sugerir provisional
            return this.setProvisionalCycle();
        },
        setAcademicCycle(startDate, endDate) {
            if (startDate && typeof startDate === 'object' && !endDate) {
                endDate = startDate.endDate;
                startDate = startDate.startDate;
            }
            if (!startDate || !endDate) {
                throw new Error('Las fechas de inicio y fin del ciclo escolar son obligatorias.');
            }
            if (startDate > endDate) {
                throw new Error('La fecha de inicio de ciclo no puede ser posterior a la fecha de término.');
            }
            const cycle = { startDate, endDate, isProvisional: false };
            localStorage.setItem(KEYS.ACADEMIC_CYCLE, JSON.stringify(cycle));
            this.setCycleConfigured(true);
            return cycle;
        },

        isDateInAcademicCycle(dateInput) {
            const cycle = this.getAcademicCycle();
            if (!cycle || !cycle.startDate || !cycle.endDate) return true;

            let dateStr = '';
            if (dateInput instanceof Date) {
                const y = dateInput.getFullYear();
                const m = String(dateInput.getMonth() + 1).padStart(2, '0');
                const d = String(dateInput.getDate()).padStart(2, '0');
                dateStr = `${y}-${m}-${d}`;
            } else if (typeof dateInput === 'string') {
                dateStr = dateInput.split('T')[0];
            } else {
                return false;
            }

            return dateStr >= cycle.startDate && dateStr <= cycle.endDate;
        },

        // --- Materias (Límite 1 a 16) ---
        getSubjects() {
            try {
                const data = localStorage.getItem(KEYS.SUBJECTS);
                if (!data) return [];
                const parsed = JSON.parse(data);
                return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
            } catch (e) {
                console.error('Error al leer materias:', e);
                return [];
            }
        },
        saveSubjects(subjects) {
            if (!Array.isArray(subjects)) return false;
            if (subjects.length > MAX_SUBJECTS) {
                throw new Error(`No se pueden registrar más de ${MAX_SUBJECTS} materias.`);
            }
            localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(subjects));
            try { window.WidgetSyncModule?.sync?.(); } catch (_) {}
            return true;
        },
        addSubject(subject) {
            const subjects = this.getSubjects();
            if (subjects.length >= MAX_SUBJECTS) {
                throw new Error(`Límite alcanzado: Máximo ${MAX_SUBJECTS} materias permitidas.`);
            }
            const rawRem = Number(subject.reminderMinutes);
            const reminderMinutes = (rawRem === 15 || rawRem === 30 || rawRem === 45 || rawRem === 60) ? rawRem : null;
            const newSubject = {
                id: 'sub_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
                name: subject.name.trim(),
                color: subject.color || '#6366F1',
                days: Array.isArray(subject.days) ? subject.days : [],
                startTime: subject.startTime || '07:00',
                endTime: subject.endTime || '09:00',
                professor: subject.professor ? subject.professor.trim() : '',
                classroom: subject.classroom ? subject.classroom.trim() : '',
                reminderMinutes,
                createdAt: Date.now()
            };
            subjects.push(newSubject);
            this.saveSubjects(subjects);
            return newSubject;
        },
        updateSubject(id, updatedFields) {
            const subjects = this.getSubjects();
            const index = subjects.findIndex(s => String(s.id) === String(id));
            if (index === -1) return null;
            const patch = { ...updatedFields };
            if ('reminderMinutes' in patch) {
                const rawRem = Number(patch.reminderMinutes);
                patch.reminderMinutes = (rawRem === 15 || rawRem === 30 || rawRem === 45 || rawRem === 60) ? rawRem : null;
            }
            subjects[index] = {
                ...subjects[index],
                ...patch,
                id: subjects[index].id
            };
            this.saveSubjects(subjects);
            return subjects[index];
        },
        deleteSubject(id) {
            const subjects = this.getSubjects();
            const filtered = subjects.filter(s => String(s.id) !== String(id));
            this.saveSubjects(filtered);
            const tasks = this.getTasks();
            const updatedTasks = tasks.filter(t => String(t.subjectId) !== String(id));
            this.saveTasks(updatedTasks);
            return true;
        },

        // --- Tareas ---
        getTasks() {
            try {
                const data = localStorage.getItem(KEYS.TASKS);
                if (!data) return [];
                const parsed = JSON.parse(data);
                return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
            } catch (e) {
                console.error('Error al leer tareas:', e);
                return [];
            }
        },
        saveTasks(tasks) {
            if (!Array.isArray(tasks)) return false;
            localStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
            try { window.WidgetSyncModule?.sync?.(); } catch (_) {}
            return true;
        },
        addTask(task) {
            const tasks = this.getTasks();
            const newTask = {
                id: 'tsk_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
                subjectId: task.subjectId,
                title: task.title.trim(),
                dueDate: task.dueDate || '',
                completed: Boolean(task.completed),
                priority: task.priority || 'media',
                notes: task.notes ? task.notes.trim() : '',
                createdAt: Date.now()
            };
            tasks.push(newTask);
            this.saveTasks(tasks);
            return newTask;
        },
        updateTask(id, updatedFields) {
            const tasks = this.getTasks();
            const index = tasks.findIndex(t => String(t.id) === String(id));
            if (index === -1) return null;
            tasks[index] = {
                ...tasks[index],
                ...updatedFields,
                id: tasks[index].id
            };
            this.saveTasks(tasks);
            return tasks[index];
        },
        toggleTask(id) {
            const tasks = this.getTasks();
            const task = tasks.find(t => String(t.id) === String(id));
            if (task) {
                task.completed = !task.completed;
                this.saveTasks(tasks);
                return task;
            }
            return null;
        },
        deleteTask(id) {
            const tasks = this.getTasks();
            const filtered = tasks.filter(t => String(t.id) !== String(id));
            this.saveTasks(filtered);
            return true;
        },

        // --- Notas Rápidas (agenda_cch_notes) ---
        getNotes() {
            try {
                const data = localStorage.getItem(KEYS.NOTES);
                if (!data) return [];
                const parsed = JSON.parse(data);
                return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
            } catch (e) {
                console.error('Error al leer notas:', e);
                return [];
            }
        },
        saveNotes(notes) {
            if (!Array.isArray(notes)) return false;
            localStorage.setItem(KEYS.NOTES, JSON.stringify(notes));
            try { window.WidgetSyncModule?.sync?.(); } catch (_) {}
            return true;
        },
        addNote(note) {
            const notes = this.getNotes();
            const hasPassword = Boolean(note.hasPassword);
            const newNote = {
                id: 'note_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
                title: (note.title || '').trim(),
                content: (note.content || '').trim(),
                type: note.type || 'apunte', // idea, apunte, pendiente, importante, personal
                hasReminder: Boolean(note.hasReminder),
                reminderDateTime: note.hasReminder ? (note.reminderDateTime || '') : '',
                hasPassword,
                passwordHash: hasPassword ? String(note.passwordHash || '') : '',
                createdAt: Date.now(),
                updatedAt: Date.now()
            };
            notes.unshift(newNote); // La más reciente al inicio
            this.saveNotes(notes);
            return newNote;
        },
        updateNote(id, updatedFields) {
            const notes = this.getNotes();
            const index = notes.findIndex(n => String(n.id) === String(id));
            if (index === -1) return null;
            notes[index] = {
                ...notes[index],
                ...updatedFields,
                id: notes[index].id,
                updatedAt: Date.now()
            };
            this.saveNotes(notes);
            return notes[index];
        },
        saveNote(note) {
            if (!note || !note.id) return null;
            const notes = this.getNotes();
            const index = notes.findIndex(n => String(n.id) === String(note.id));
            if (index === -1) notes.unshift(note);
            else notes[index] = { ...notes[index], ...note };
            this.saveNotes(notes);
            return note;
        },

        // --- Pulsación larga (menú dinámico) activable/desactivable ---
        isLongPressEnabled() {
            return localStorage.getItem(KEYS.LONG_PRESS) !== 'false';
        },
        setLongPressEnabled(enabled) {
            const val = enabled === true;
            localStorage.setItem(KEYS.LONG_PRESS, val ? 'true' : 'false');
            return val;
        },

        // --- Galería de fotos (materiales / notas en IndexedDB v2 + compatibilidad localStorage) ---
        getGalleryPhotos() {
            let lsArr = null;
            const rawLs = localStorage.getItem(KEYS.GALLERY_PHOTOS);
            if (rawLs !== null) {
                try {
                    const parsed = JSON.parse(rawLs || '[]');
                    lsArr = Array.isArray(parsed) ? parsed.filter(Boolean).map(normalizeGalleryMeta).filter(Boolean) : [];
                } catch (e) {
                    lsArr = [];
                }
            }
            const hasIndex = localStorage.getItem(KEYS.GALLERY_IDB_INDEX) !== null;
            if (rawLs === '[]' && !hasIndex) {
                galleryCache = [];
                return [];
            }
            if (!hasIndex && rawLs === null && galleryCacheHydrated && galleryCache.length > 0) {
                // Respaldo borrado externamente (e.g. localStorage.clear)
                galleryCache = [];
                return [];
            }
            if (hasIndex && galleryCache.length > 0) {
                if (lsArr && lsArr.length > 0) {
                    const seen = new Set(galleryCache.map(p => String(p.id)));
                    return [...galleryCache, ...lsArr.filter(p => !seen.has(String(p.id)))];
                }
                return galleryCache.slice();
            }
            return lsArr ? lsArr : galleryCache.slice();
        },
        saveGalleryPhoto(photo) {
            if (!photo || !photo.dataUrl) return false;
            const photos = this.getGalleryPhotos();
            const entry = normalizeGalleryMeta({
                ...photo,
                id: photo.id || 'photo_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
                createdAt: photo.createdAt || Date.now()
            });
            const idx = photos.findIndex(p => String(p.id) === String(entry.id));
            if (idx === -1) photos.unshift(entry);
            else photos[idx] = entry;
            try {
                localStorage.setItem(KEYS.GALLERY_PHOTOS, JSON.stringify(photos));
            } catch (e) {
                return false;
            }
            galleryCache = photos.slice();
            galleryCacheHydrated = true;
            return entry;
        },
        async saveGalleryPhotoToIdb(photo, rawBlob) {
            if (!photo || !photo.dataUrl) return false;
            const id = String(photo.id || ('photo_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5)));
            const blob = rawBlob instanceof Blob ? rawBlob : dataUrlToBlob(photo.dataUrl);
            const record = {
                id,
                name: photo.name || photo.fileName || 'Foto',
                fileName: photo.fileName || photo.name || 'foto.jpg',
                mimeType: (blob && blob.type) || photo.mimeType || 'image/jpeg',
                byteLength: blob ? blob.size : 0,
                blob: blob || null,
                dataUrl: photo.dataUrl,
                thumbUrl: photo.thumbUrl || photo.dataUrl,
                noteId: photo.noteId ? String(photo.noteId) : null,
                noteTitle: photo.noteTitle || '',
                createdAt: Number(photo.createdAt) || Date.now()
            };
            try {
                const readBack = await idbPutNotePhoto(record);
                const expectedBytes = blob ? blob.size : 0;
                const readBackOk = Boolean(
                    readBack &&
                    String(readBack.id) === id &&
                    (!blob || (readBack.blob instanceof Blob && readBack.blob.size === expectedBytes))
                );
                if (!readBackOk) throw new Error('Read-back verification failed');

                const meta = normalizeGalleryMeta(record);
                const current = this.getGalleryPhotos().filter(p => String(p.id) !== id);
                current.unshift(meta);
                galleryCache = current;
                galleryCacheHydrated = true;
                persistIdbIndexMarker(galleryCache);
                return meta;
            } catch (e) {
                // Respaldo seguro en localStorage si IndexedDB no está disponible
                return this.saveGalleryPhoto({ ...record, id });
            }
        },
        async getGalleryPhotoBlobFromIdb(id) {
            const key = String(id || '');
            if (!key) return null;
            try {
                const rec = await idbGetNotePhoto(key);
                if (rec) {
                    if (rec.blob instanceof Blob) {
                        return { blob: rec.blob, record: rec };
                    }
                    if (rec.dataUrl) {
                        return { blob: dataUrlToBlob(rec.dataUrl), record: rec };
                    }
                }
            } catch (e) {}
            const meta = this.getGalleryPhotos().find(p => String(p.id) === key);
            if (meta && meta.dataUrl) {
                return { blob: dataUrlToBlob(meta.dataUrl), record: meta };
            }
            return null;
        },
        async hydrateAndMigrateGalleryIdb() {
            const rawLs = localStorage.getItem(KEYS.GALLERY_PHOTOS);
            let legacyList = [];
            if (rawLs) {
                try {
                    const parsed = JSON.parse(rawLs);
                    if (Array.isArray(parsed)) legacyList = parsed.filter(p => p && p.dataUrl);
                } catch (e) {
                    legacyList = [];
                }
            }

            let migrated = false;
            let keptLegacy = Boolean(legacyList.length > 0);
            try {
                if (legacyList.length > 0) {
                    let allVerified = true;
                    for (const item of legacyList) {
                        const id = String(item.id || ('photo_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5)));
                        const blob = dataUrlToBlob(item.dataUrl);
                        if (!blob || blob.size === 0) {
                            allVerified = false;
                            break;
                        }
                        const rec = {
                            id,
                            name: item.name || item.fileName || 'Foto',
                            fileName: item.fileName || item.name || 'foto.jpg',
                            mimeType: item.mimeType || blob.type || 'image/jpeg',
                            byteLength: blob.size,
                            blob,
                            dataUrl: item.dataUrl,
                            thumbUrl: item.thumbUrl || item.dataUrl,
                            noteId: item.noteId ? String(item.noteId) : null,
                            noteTitle: item.noteTitle || '',
                            createdAt: Number(item.createdAt) || Date.now()
                        };
                        const readBack = await idbPutNotePhoto(rec);
                        if (!readBack || !(readBack.blob instanceof Blob) || readBack.blob.size !== blob.size || readBack.byteLength !== blob.size) {
                            allVerified = false;
                            break;
                        }
                    }
                    if (allVerified) {
                        localStorage.removeItem(KEYS.GALLERY_PHOTOS);
                        migrated = true;
                        keptLegacy = false;
                    }
                }

                const allIdb = await idbGetAllNotePhotos();
                const normalized = allIdb
                    .map(normalizeGalleryMeta)
                    .filter(Boolean)
                    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                galleryCache = normalized;
                galleryCacheHydrated = true;
                persistIdbIndexMarker(galleryCache);
                return { ok: true, migrated, keptLegacy, count: galleryCache.length };
            } catch (e) {
                return { ok: false, migrated: false, keptLegacy: Boolean(rawLs), count: this.getGalleryPhotos().length };
            }
        },
        async clearGalleryPhotosIdb() {
            galleryCache = [];
            galleryCacheHydrated = true;
            try { localStorage.removeItem(KEYS.GALLERY_PHOTOS); } catch (e) {}
            try { localStorage.removeItem(KEYS.GALLERY_IDB_INDEX); } catch (e) {}
            try { await idbClearNotePhotos(); } catch (e) {}
        },
        deleteGalleryPhoto(id) {
            const targetId = String(id);
            const photos = this.getGalleryPhotos().filter(p => String(p.id) !== targetId);
            galleryCache = photos.slice();
            galleryCacheHydrated = true;
            if (localStorage.getItem(KEYS.GALLERY_PHOTOS) !== null) {
                try { localStorage.setItem(KEYS.GALLERY_PHOTOS, JSON.stringify(photos)); } catch (e) {}
            }
            persistIdbIndexMarker(photos);
            idbDeleteNotePhoto(targetId).catch(() => {});
            return true;
        },

        deleteNote(id) {
            const notes = this.getNotes();
            const filtered = notes.filter(n => String(n.id) !== String(id));
            this.saveNotes(filtered);
            return true;
        },

        // --- Personalización del Botón Inferior Principal ---
        // Valores permitidos: 'add_task' (default), 'notes', 'calendar'
        getBottomAction() {
            return localStorage.getItem(KEYS.BOTTOM_ACTION) || 'add_task';
        },
        setBottomAction(action) {
            const valid = ['add_task', 'notes', 'calendar'];
            const chosen = valid.includes(action) ? action : 'add_task';
            localStorage.setItem(KEYS.BOTTOM_ACTION, chosen);
            return chosen;
        },

        // --- Posición del botón "Nueva materia" ('auto' | 'top' | 'bottom') ---
        getSubjectsAddPlacement() {
            const val = (localStorage.getItem(KEYS.SUBJECTS_ADD_PLACEMENT) || '').trim().toLowerCase();
            return (val === 'top' || val === 'bottom' || val === 'auto') ? val : 'auto';
        },
        setSubjectsAddPlacement(placement) {
            const normalized = typeof placement === 'string' ? placement.trim().toLowerCase() : '';
            const chosen = (normalized === 'top' || normalized === 'bottom' || normalized === 'auto') ? normalized : 'auto';
            localStorage.setItem(KEYS.SUBJECTS_ADD_PLACEMENT, chosen);
            return chosen;
        },

        // --- Vibración Háptica ---
        getHapticsEnabled() {
            const val = localStorage.getItem(KEYS.HAPTICS);
            return val === null ? true : val === 'true';
        },
        setHapticsEnabled(enabled) {
            localStorage.setItem(KEYS.HAPTICS, Boolean(enabled) ? 'true' : 'false');
        },

        // --- Tema (Dark / Light) ---
        getTheme() {
            return localStorage.getItem(KEYS.THEME) || null;
        },
        setTheme(theme) {
            if (theme === 'dark' || theme === 'light') {
                localStorage.setItem(KEYS.THEME, theme);
            } else {
                localStorage.removeItem(KEYS.THEME);
            }
        },

        // --- Tutorial Interactivo ---
        isTourCompleted() {
            return localStorage.getItem(KEYS.TOUR_COMPLETED) === 'true';
        },
        setTourCompleted(done) {
            const val = done === true;
            localStorage.setItem(KEYS.TOUR_COMPLETED, val ? 'true' : 'false');
            return val;
        },

        // --- Modo de Sonido de Notificaciones ('app' | 'system' | 'silent') ---
        getNotificationSoundMode() {
            const val = (localStorage.getItem(KEYS.NOTIF_SOUND_MODE) || '').trim().toLowerCase();
            if (val === 'app' || val === 'system' || val === 'silent') return val;
            return 'app';
        },
        setNotificationSoundMode(mode) {
            const m = String(mode || '').trim().toLowerCase();
            const chosen = (m === 'app' || m === 'system' || m === 'silent') ? m : 'app';
            localStorage.setItem(KEYS.NOTIF_SOUND_MODE, chosen);
            return chosen;
        },

        // --- Tipografía ---
        getFontFamily() {
            return localStorage.getItem(KEYS.FONT_FAMILY) || 'calibri';
        },
        setFontFamily(font) {
            const chosen = (font && typeof font === 'string' && font.trim().length > 0) ? font.trim() : 'calibri';
            localStorage.setItem(KEYS.FONT_FAMILY, chosen);
            return chosen;
        },

        // --- Intensidad de los Efectos de Transparencia Avanzados (suave | normal | intenso) ---
        getDefaultGlassIntensity() {
            try {
                const cores = typeof navigator !== 'undefined' ? Number(navigator.hardwareConcurrency) : 0;
                const mem = typeof navigator !== 'undefined' ? Number(navigator.deviceMemory) : 0;
                if ((cores > 0 && cores <= 4) || (mem > 0 && mem <= 4)) {
                    return 'normal';
                }
            } catch (_) {}
            return 'intenso';
        },
        getGlassIntensity() {
            const val = (localStorage.getItem(KEYS.GLASS_INTENSITY) || '').trim().toLowerCase();
            if (val === 'suave' || val === 'normal' || val === 'intenso') {
                return val;
            }
            return this.getDefaultGlassIntensity();
        },
        setGlassIntensity(level) {
            const normalized = typeof level === 'string' ? level.trim().toLowerCase() : '';
            const chosen = (normalized === 'suave' || normalized === 'normal' || normalized === 'intenso')
                ? normalized
                : this.getDefaultGlassIntensity();
            localStorage.setItem(KEYS.GLASS_INTENSITY, chosen);
            return chosen;
        },

        // --- Nivel de Transparencia Configurable (0 = Sólido .. 100 = Muy transparente, default 50) ---
        getSurfaceTransparency() {
            const raw = localStorage.getItem(KEYS.SURFACE_TRANSPARENCY);
            if (raw === null || raw === '') return 50;
            const parsed = Number(raw);
            if (!Number.isFinite(parsed)) return 50;
            return Math.max(0, Math.min(100, Math.round(parsed)));
        },
        setSurfaceTransparency(value) {
            const parsed = Number(value);
            const clamped = Number.isFinite(parsed) ? Math.max(0, Math.min(100, Math.round(parsed))) : 50;
            localStorage.setItem(KEYS.SURFACE_TRANSPARENCY, String(clamped));
            return clamped;
        },

        // --- Modo Rendimiento / Reducir Efectos Visuales ---
        getReducedEffects() {
            return localStorage.getItem(KEYS.REDUCED_EFFECTS) === 'true';
        },
        setReducedEffects(enabled) {
            const val = enabled === true;
            localStorage.setItem(KEYS.REDUCED_EFFECTS, val ? 'true' : 'false');
            return val;
        },

        // --- Calidad del Fondo Animado ('low' | 'medium' | 'high') ---
        getBackgroundQuality() {
            const val = (localStorage.getItem(KEYS.BG_QUALITY) || '').trim().toLowerCase();
            if (val === 'low' || val === 'medium' || val === 'high') return val;
            return 'medium';
        },
        setBackgroundQuality(quality) {
            const q = String(quality || '').trim().toLowerCase();
            const chosen = (q === 'low' || q === 'medium' || q === 'high') ? q : 'medium';
            localStorage.setItem(KEYS.BG_QUALITY, chosen);
            return chosen;
        },

        // --- Perfil de Dispositivo ('low' | 'medium' | 'high') ---
        hasExplicitDeviceProfile() {
            const val = (localStorage.getItem(KEYS.DEVICE_PROFILE) || '').trim().toLowerCase();
            return val === 'low' || val === 'medium' || val === 'high';
        },
        getDeviceProfile() {
            const val = (localStorage.getItem(KEYS.DEVICE_PROFILE) || '').trim().toLowerCase();
            if (val === 'low' || val === 'medium' || val === 'high') return val;
            return 'medium';
        },
        setDeviceProfile(profile) {
            const p = String(profile || '').trim().toLowerCase();
            const chosen = (p === 'low' || p === 'medium' || p === 'high') ? p : 'medium';
            localStorage.setItem(KEYS.DEVICE_PROFILE, chosen);
            return chosen;
        },

        // --- Fondos y Preferencias Visuales (sin guardar bytes de imagen en localStorage) ---
        getBackgroundPreset() {
            const val = (localStorage.getItem(KEYS.BACKGROUND_PRESET) || '').trim();
            return val || 'default';
        },
        setBackgroundPreset(presetId) {
            const chosen = (typeof presetId === 'string' && presetId.trim()) ? presetId.trim() : 'default';
            localStorage.setItem(KEYS.BACKGROUND_PRESET, chosen);
            return chosen;
        },
        getBackgroundAnimated() {
            return localStorage.getItem(KEYS.BACKGROUND_ANIMATED) === 'true';
        },
        setBackgroundAnimated(enabled) {
            const val = enabled === true;
            localStorage.setItem(KEYS.BACKGROUND_ANIMATED, val ? 'true' : 'false');
            return val;
        },
        getBackgroundBlur() {
            const raw = localStorage.getItem(KEYS.BACKGROUND_BLUR);
            const num = raw !== null ? Number(raw) : 0;
            if (!Number.isFinite(num)) return 0;
            return Math.min(20, Math.max(0, Math.round(num)));
        },
        setBackgroundBlur(px) {
            const num = Number(px);
            const clamped = Number.isFinite(num) ? Math.min(20, Math.max(0, Math.round(num))) : 0;
            localStorage.setItem(KEYS.BACKGROUND_BLUR, String(clamped));
            return clamped;
        },
        getBackgroundScrim() {
            const raw = localStorage.getItem(KEYS.BACKGROUND_SCRIM);
            const num = raw !== null ? Number(raw) : 35;
            if (!Number.isFinite(num)) return 35;
            return Math.min(85, Math.max(-60, Math.round(num)));
        },
        setBackgroundScrim(val) {
            const num = Number(val);
            const clamped = Number.isFinite(num) ? Math.min(85, Math.max(-60, Math.round(num))) : 35;
            localStorage.setItem(KEYS.BACKGROUND_SCRIM, String(clamped));
            return clamped;
        },
        getBackgroundFocalPoint() {
            try {
                const raw = localStorage.getItem(KEYS.BACKGROUND_FOCAL);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    const x = Number(parsed?.x);
                    const y = Number(parsed?.y);
                    return {
                        x: Number.isFinite(x) ? Math.min(100, Math.max(0, Math.round(x * 10) / 10)) : 50,
                        y: Number.isFinite(y) ? Math.min(100, Math.max(0, Math.round(y * 10) / 10)) : 50
                    };
                }
            } catch (_) {}
            return { x: 50, y: 50 };
        },
        setBackgroundFocalPoint(pt) {
            const rawX = Number(pt?.x);
            const rawY = Number(pt?.y);
            const normX = Number.isFinite(rawX) ? (rawX <= 1 && rawX >= 0 && pt?._normalized ? rawX * 100 : rawX) : 50;
            const normY = Number.isFinite(rawY) ? (rawY <= 1 && rawY >= 0 && pt?._normalized ? rawY * 100 : rawY) : 50;
            const safe = {
                x: Math.min(100, Math.max(0, Math.round(normX * 10) / 10)),
                y: Math.min(100, Math.max(0, Math.round(normY * 10) / 10))
            };
            localStorage.setItem(KEYS.BACKGROUND_FOCAL, JSON.stringify(safe));
            return safe;
        },

        // --- Elementos Archivados (Baúl de Tareas y Notas) ---
        getArchivedTasks() {
            try {
                const data = localStorage.getItem(KEYS.ARCHIVED_TASKS);
                if (!data) return [];
                const parsed = JSON.parse(data);
                return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
            } catch (e) {
                return [];
            }
        },
        saveArchivedTasks(tasks) {
            if (!Array.isArray(tasks)) return false;
            localStorage.setItem(KEYS.ARCHIVED_TASKS, JSON.stringify(tasks));
            return true;
        },
        archiveTask(id) {
            if (!id && id !== 0) return null;
            const tasks = this.getTasks();
            const taskIndex = tasks.findIndex(t => String(t.id) === String(id));
            if (taskIndex === -1) return null;
            const task = tasks.splice(taskIndex, 1)[0];
            this.saveTasks(tasks);

            const archived = this.getArchivedTasks();
            task.archivedAt = Date.now();
            archived.unshift(task);
            this.saveArchivedTasks(archived);
            return task;
        },
        unarchiveTask(id) {
            if (!id && id !== 0) return null;
            const archived = this.getArchivedTasks();
            const index = archived.findIndex(t => String(t.id) === String(id));
            if (index === -1) return null;
            const task = archived.splice(index, 1)[0];
            delete task.archivedAt;
            // Reactivar como pendiente para visualización inmediata en lista de pendientes
            task.completed = false;
            this.saveArchivedTasks(archived);

            const tasks = this.getTasks();
            tasks.unshift(task);
            this.saveTasks(tasks);
            return task;
        },
        deleteArchivedTask(id) {
            if (!id && id !== 0) return false;
            const archived = this.getArchivedTasks();
            const filtered = archived.filter(t => String(t.id) !== String(id));
            this.saveArchivedTasks(filtered);
            return true;
        },

        getArchivedNotes() {
            try {
                const data = localStorage.getItem(KEYS.ARCHIVED_NOTES);
                if (!data) return [];
                const parsed = JSON.parse(data);
                return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
            } catch (e) {
                return [];
            }
        },
        saveArchivedNotes(notes) {
            if (!Array.isArray(notes)) return false;
            localStorage.setItem(KEYS.ARCHIVED_NOTES, JSON.stringify(notes));
            return true;
        },
        archiveNote(id) {
            if (!id && id !== 0) return null;
            const notes = this.getNotes();
            const noteIndex = notes.findIndex(n => String(n.id) === String(id));
            if (noteIndex === -1) return null;
            const note = notes.splice(noteIndex, 1)[0];
            this.saveNotes(notes);

            const archived = this.getArchivedNotes();
            note.archivedAt = Date.now();
            archived.unshift(note);
            this.saveArchivedNotes(archived);
            return note;
        },
        unarchiveNote(id) {
            if (!id && id !== 0) return null;
            const archived = this.getArchivedNotes();
            const index = archived.findIndex(n => String(n.id) === String(id));
            if (index === -1) return null;
            const note = archived.splice(index, 1)[0];
            delete note.archivedAt;
            this.saveArchivedNotes(archived);

            const notes = this.getNotes();
            notes.unshift(note);
            this.saveNotes(notes);
            return note;
        },
        deleteArchivedNote(id) {
            if (!id && id !== 0) return false;
            const archived = this.getArchivedNotes();
            const filtered = archived.filter(n => String(n.id) !== String(id));
            this.saveArchivedNotes(filtered);
            return true;
        },

        // --- Purga Automática de Archivados tras 60 días (Activable/Desactivable) ---
        getAutoPurgeArchive() {
            const val = localStorage.getItem(KEYS.AUTO_PURGE_ARCHIVE);
            return val === null ? true : val === 'true';
        },
        setAutoPurgeArchive(enabled) {
            localStorage.setItem(KEYS.AUTO_PURGE_ARCHIVE, enabled ? 'true' : 'false');
        },
        runArchivePurge() {
            if (!this.getAutoPurgeArchive()) return { purgedTasks: 0, purgedNotes: 0 };
            const maxAgeMs = 60 * 24 * 60 * 60 * 1000; // 60 días
            const now = Date.now();

            const archivedTasks = this.getArchivedTasks();
            const validTasks = archivedTasks.filter(t => {
                if (!t) return false;
                const archivedTime = typeof t.archivedAt === 'number'
                    ? t.archivedAt
                    : (t.archivedAt ? new Date(t.archivedAt).getTime() : now);
                const safeTime = isNaN(archivedTime) ? now : archivedTime;
                return (now - safeTime) <= maxAgeMs;
            });
            const purgedTasks = archivedTasks.length - validTasks.length;
            if (purgedTasks > 0) this.saveArchivedTasks(validTasks);

            const archivedNotes = this.getArchivedNotes();
            const validNotes = archivedNotes.filter(n => {
                if (!n) return false;
                const archivedTime = typeof n.archivedAt === 'number'
                    ? n.archivedAt
                    : (n.archivedAt ? new Date(n.archivedAt).getTime() : now);
                const safeTime = isNaN(archivedTime) ? now : archivedTime;
                return (now - safeTime) <= maxAgeMs;
            });
            const purgedNotes = archivedNotes.length - validNotes.length;
            if (purgedNotes > 0) this.saveArchivedNotes(validNotes);

            return { purgedTasks, purgedNotes };
        },

        // --- Archivado de tareas: Las tareas completadas NO se auto-archivan; el usuario decide subirlas manualmente ---
        checkAutoArchiveTasks() {
            // Requerimiento explícito: las actividades ya realizadas no se deben poner automáticamente en los archivados,
            // sino que el dueño las sube manualmente con el botón destacado que se agranda al completarse.
            return 0;
        },

        // --- Preferencia de visibilidad del botón de tema en Header (Ocultable) ---
        getHeaderThemeBtnEnabled() {
            const val = localStorage.getItem(KEYS.HEADER_THEME_BTN);
            return val === null ? true : val === 'true';
        },
        setHeaderThemeBtnEnabled(enabled) {
            localStorage.setItem(KEYS.HEADER_THEME_BTN, enabled ? 'true' : 'false');
        },

        // --- Función Secreta: Desbloqueo y Modo Monocromático ---
        isSecretUnlocked() {
            return localStorage.getItem(KEYS.SECRET_UNLOCKED) === 'true';
        },
        unlockSecret() {
            localStorage.setItem(KEYS.SECRET_UNLOCKED, 'true');
            return true;
        },
        getGrayModeEnabled() {
            return localStorage.getItem(KEYS.GRAY_MODE) === 'true';
        },
        setGrayModeEnabled(enabled) {
            localStorage.setItem(KEYS.GRAY_MODE, enabled ? 'true' : 'false');
        },

        // --- Bóveda de Códigos Secretos v2.0 (Milestone 2) ---
        getUnlockedCodes() {
            try {
                const data = localStorage.getItem(KEYS.VAULT_UNLOCKED);
                if (!data) return [];
                const parsed = JSON.parse(data);
                return Array.isArray(parsed)
                    ? parsed.filter(c => typeof c === 'string' && c.trim() && c.trim().toUpperCase() !== 'GATITOS_')
                    : [];
            } catch (e) {
                return [];
            }
        },

        unlockCode(codeId) {
            if (!codeId || typeof codeId !== 'string') return false;
            const normalized = codeId.trim().toUpperCase();
            if (normalized === 'GATITOS_') return false;
            const codes = this.getUnlockedCodes();
            if (!codes.includes(normalized)) {
                codes.push(normalized);
                localStorage.setItem(KEYS.VAULT_UNLOCKED, JSON.stringify(codes));
            }
            return true;
        },

        isCodeUnlocked(codeId) {
            if (!codeId || typeof codeId !== 'string') return false;
            const normalized = codeId.trim().toUpperCase();
            const codes = this.getUnlockedCodes();
            return codes.includes(normalized) || codes.includes('KRONOS99');
        },

        isSpecialThemeUnlocked(themeId) {
            if (!themeId || themeId === 'default') return true;
            const map = {
                'apollo': 'APOLLO11',
                'starlight': '06062009',
                'eduardo-gold': 'EDUARDO',
                'penguin': 'PINGUINO',
                'synthwave': 'RETRO80S',
                'matrix': 'MATRIX99',
                'sakura': 'ZENPEACE',
                'coffee': 'COFFEE42',
                'arcade': 'ARCADE90',
                'hyperfocus': 'STUDYMAX'
            };
            const codeId = map[themeId];
            return codeId ? this.isCodeUnlocked(codeId) : false;
        },

        isFontUnlocked(fontKey) {
            if (!fontKey || typeof fontKey !== 'string') return true;
            const map = {
                'readable': 'READABLE',
                'firacode': 'FIRACODE',
                'playfair': 'PLAYFAIR',
                'caveat': 'HANDNOTE',
                'orbitron': 'ORBITRON',
                'spacegrotesk': 'GROTESK',
                'fredoka': 'FREDOKA',
                'dancingscript': 'SCRIPTY',
                'pixelify': 'PIXEL88',
                'specialelite': 'TYPEWRIT'
            };
            const codeId = map[fontKey.trim().toLowerCase()];
            return codeId ? this.isCodeUnlocked(codeId) : true;
        },

        isBackgroundPresetUnlocked(presetId) {
            if (!presetId || typeof presetId !== 'string') return true;
            if (presetId === 'vault_auto') {
                return ['APOLLO11', '06062009', 'EDUARDO', 'PINGUINO', 'RETRO80S', 'MATRIX99', 'ZENPEACE', 'COFFEE42', 'ARCADE90', 'STUDYMAX'].some(c => this.isCodeUnlocked(c));
            }
            const map = {
                'theme_matrix': 'MATRIX99',
                'theme_sakura': 'ZENPEACE',
                'theme_synthwave': 'RETRO80S',
                'theme_starlight': '06062009',
                'theme_arcade': 'ARCADE90',
                'theme_coffee': 'COFFEE42',
                'theme_apollo': 'APOLLO11',
                'theme_eduardo-gold': 'EDUARDO',
                'theme_penguin': 'PINGUINO',
                'theme_hyperfocus': 'STUDYMAX'
            };
            const codeId = map[presetId];
            return codeId ? this.isCodeUnlocked(codeId) : true;
        },

        unlockVaultCode(codeId) {
            return this.unlockCode(codeId);
        },

        isVaultCodeUnlocked(codeId) {
            return this.isCodeUnlocked(codeId);
        },

        getVaultUnlockedCodes() {
            return this.getUnlockedCodes();
        },

        getActiveSpecialTheme() {
            const val = localStorage.getItem(KEYS.ACTIVE_SPECIAL_THEME) || 'default';
            return (val === 'theme_cats' || val === 'cats') ? 'default' : val;
        },

        setActiveSpecialTheme(themeId) {
            let val = (themeId && typeof themeId === 'string') ? themeId : 'default';
            if (val === 'theme_cats' || val === 'cats') val = 'default';
            localStorage.setItem(KEYS.ACTIVE_SPECIAL_THEME, val);
        },

        getApolloRocketsEnabled() {
            let val = localStorage.getItem(KEYS.APOLLO_ROCKETS_ENABLED);
            if (val === null) {
                val = localStorage.getItem('org_escolar_apollo_rockets');
            }
            return val === null ? true : val === 'true';
        },

        setApolloRocketsEnabled(enabled) {
            const val = enabled ? 'true' : 'false';
            localStorage.setItem(KEYS.APOLLO_ROCKETS_ENABLED, val);
            localStorage.setItem('org_escolar_apollo_rockets', val);
        },

        // --- Métricas de Almacenamiento Local ---
        getStorageMetrics() {
            let totalBytes = 0;
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                const val = localStorage.getItem(key) || '';
                totalBytes += (key.length + val.length) * 2; // UTF-16 approximate
            }

            const subjects = this.getSubjects();
            const tasks = this.getTasks();
            const notes = this.getNotes();

            // Límite habitual de LocalStorage en navegadores: ~5 MB (5 * 1024 * 1024 bytes)
            const quotaBytes = 5 * 1024 * 1024;
            const percentage = Math.min(100, Math.max(1, ((totalBytes / quotaBytes) * 100).toFixed(2)));
            const usedFormatted = (totalBytes / 1024).toFixed(1) + ' KB';

            return {
                totalBytes,
                usedFormatted,
                percentage,
                quotaBytes,
                subjectsCount: subjects.length,
                tasksCount: tasks.length,
                notesCount: notes.length
            };
        },

        async getFullStorageEstimate() {
            const syncMetrics = this.getStorageMetrics();
            const formatSize = (bytes) => {
                if (!bytes || bytes <= 0) return '0 KB';
                if (bytes >= 1024 * 1024 * 1024) return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
                if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
                return (bytes / 1024).toFixed(1) + ' KB';
            };

            try {
                if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.estimate === 'function') {
                    const est = await navigator.storage.estimate();
                    const quota = Number(est?.quota || 0);
                    const usage = Math.max(Number(est?.usage || 0), syncMetrics.totalBytes);
                    if (quota > 0) {
                        const rawPct = (usage / quota) * 100;
                        const percentage = rawPct > 0 && rawPct < 0.1 ? '< 0.1' : Math.min(100, rawPct).toFixed(1);
                        return {
                            ...syncMetrics,
                            totalBytes: usage,
                            quotaBytes: quota,
                            usedFormatted: formatSize(usage),
                            quotaFormatted: formatSize(quota),
                            percentage,
                            barPercent: Math.min(100, Math.max(2, rawPct))
                        };
                    }
                }
            } catch (_) {}

            return {
                ...syncMetrics,
                quotaFormatted: formatSize(syncMetrics.quotaBytes),
                barPercent: Math.min(100, Math.max(2, Number(syncMetrics.percentage) || 2))
            };
        },

        /**
         * Inicialización limpia: subjects: [], tasks: [], notes: []
         */
        initIfFirstTime() {
            this.cleanupLegacyKeys();
            const isInitialized = localStorage.getItem(KEYS.INITIALIZED);
            if (!isInitialized) {
                this.setAcademicPeriod('');
                this.getAcademicCycle();
                this.saveSubjects([]);
                this.saveTasks([]);
                this.saveNotes([]);
                this.setBottomAction('add_task');
                this.setHapticsEnabled(true);
                this.setFontFamily('calibri');
                localStorage.setItem(KEYS.INITIALIZED, 'true');
                return true;
            }
            return false;
        },

        loadDemo() {
            this.setAcademicPeriod(DEMO_DATA.period);
            const cycle = this.getAcademicCycle();

            const taskDemo = [...DEMO_DATA.tasks];
            if (cycle && cycle.startDate && cycle.endDate) {
                taskDemo[0].dueDate = `${cycle.startDate}T18:00`;
                taskDemo[1].dueDate = `${cycle.startDate}T20:00`;
            }

            const notesDemo = [...DEMO_DATA.notes];
            if (cycle && cycle.startDate) {
                notesDemo[1].reminderDateTime = `${cycle.startDate}T14:30`;
            }

            this.saveSubjects(DEMO_DATA.subjects);
            this.saveTasks(taskDemo);
            this.saveNotes(notesDemo);
        },

        clearAll() {
            this.saveSubjects([]);
            this.saveTasks([]);
            this.saveNotes([]);
            this.saveArchivedTasks([]);
            this.saveArchivedNotes([]);
            this.clearGalleryPhotosIdb();
        },

        exportJson() {
            const data = {
                version: '1.7.0',
                exportedAt: new Date().toISOString(),
                theme: this.getTheme(),
                fontFamily: this.getFontFamily(),
                glassIntensity: this.getGlassIntensity(),
                surfaceTransparency: this.getSurfaceTransparency(),
                reducedEffects: this.getReducedEffects(),
                deviceProfile: this.hasExplicitDeviceProfile() ? this.getDeviceProfile() : null,
                backgroundPreset: this.getBackgroundPreset(),
                backgroundAnimated: this.getBackgroundAnimated(),
                backgroundQuality: this.getBackgroundQuality(),
                tourCompleted: this.isTourCompleted(),
                notifSoundMode: this.getNotificationSoundMode(),
                backgroundBlur: this.getBackgroundBlur(),
                backgroundScrim: this.getBackgroundScrim(),
                backgroundFocal: this.getBackgroundFocalPoint(),
                academicPeriod: this.getAcademicPeriod(),
                academicCycle: this.getAcademicCycle(),
                isCycleConfigured: this.isCycleConfigured(),
                bottomAction: this.getBottomAction(),
                subjectsAddPlacement: this.getSubjectsAddPlacement(),
                hapticsEnabled: this.getHapticsEnabled(),
                autoPurgeArchive: this.getAutoPurgeArchive(),
                headerThemeBtnEnabled: this.getHeaderThemeBtnEnabled(),
                secretUnlocked: this.isSecretUnlocked(),
                grayMode: this.getGrayModeEnabled(),
                unlockedCodes: this.getUnlockedCodes(),
                activeSpecialTheme: this.getActiveSpecialTheme(),
                apolloRocketsEnabled: this.getApolloRocketsEnabled(),
                userName: this.getUserName(),
                accountType: this.getAccountType(),
                userPhoto: this.getUserPhoto(),
                longPressEnabled: this.isLongPressEnabled(),
                galleryPhotos: this.getGalleryPhotos(),
                subjects: this.getSubjects(),
                tasks: this.getTasks(),
                notes: this.getNotes(),
                archivedTasks: this.getArchivedTasks(),
                archivedNotes: this.getArchivedNotes()
            };
            return JSON.stringify(data, null, 2);
        },

        importJson(jsonString) {
            try {
                const data = JSON.parse(jsonString);
                if (!Array.isArray(data.subjects) || !Array.isArray(data.tasks)) {
                    throw new Error('Formato de archivo inválido: no contiene materias o tareas.');
                }
                if (data.subjects.length > MAX_SUBJECTS) {
                    throw new Error(`El archivo contiene más de ${MAX_SUBJECTS} materias.`);
                }
                if (data.theme) this.setTheme(data.theme);
                if (typeof data.glassIntensity === 'string') this.setGlassIntensity(data.glassIntensity);
                if (typeof data.surfaceTransparency === 'number') this.setSurfaceTransparency(data.surfaceTransparency);
                if (typeof data.deviceProfile === 'string') this.setDeviceProfile(data.deviceProfile);
                if (typeof data.reducedEffects === 'boolean') this.setReducedEffects(data.reducedEffects);

                // Restaurar primero claves secretas y bóveda antes de evaluar estilos desbloqueables
                if (typeof data.secretUnlocked === 'boolean' && data.secretUnlocked) {
                    this.unlockSecret();
                } else {
                    localStorage.removeItem(KEYS.SECRET_UNLOCKED);
                }
                if (Array.isArray(data.unlockedCodes)) {
                    const validCodes = data.unlockedCodes
                        .filter(c => typeof c === 'string' && c.trim() && c.trim().toUpperCase() !== 'GATITOS_')
                        .map(c => c.trim().toUpperCase());
                    localStorage.setItem(KEYS.VAULT_UNLOCKED, JSON.stringify([...new Set(validCodes)]));
                } else {
                    localStorage.setItem(KEYS.VAULT_UNLOCKED, JSON.stringify([]));
                }

                // Evaluar elementos desbloqueables bajo el estado real restaurado
                if (data.fontFamily) {
                    this.setFontFamily(this.isFontUnlocked(data.fontFamily) ? data.fontFamily : 'calibri');
                }
                if (typeof data.backgroundPreset === 'string') {
                    this.setBackgroundPreset(this.isBackgroundPresetUnlocked(data.backgroundPreset) ? data.backgroundPreset : 'default');
                }
                const canGray = this.isSecretUnlocked() || this.isCodeUnlocked('KRONOS99');
                if (typeof data.grayMode === 'boolean') {
                    this.setGrayModeEnabled(data.grayMode && canGray);
                } else if (!canGray && this.getGrayModeEnabled()) {
                    this.setGrayModeEnabled(false);
                }
                if (typeof data.activeSpecialTheme === 'string') {
                    this.setActiveSpecialTheme(this.isSpecialThemeUnlocked(data.activeSpecialTheme) ? data.activeSpecialTheme : 'default');
                }
                if (typeof data.backgroundAnimated === 'boolean') this.setBackgroundAnimated(data.backgroundAnimated);
                if (typeof data.backgroundQuality === 'string') this.setBackgroundQuality(data.backgroundQuality);
                if (typeof data.tourCompleted === 'boolean') this.setTourCompleted(data.tourCompleted);
                if (typeof data.notifSoundMode === 'string') this.setNotificationSoundMode(data.notifSoundMode);
                if (typeof data.backgroundBlur === 'number') this.setBackgroundBlur(data.backgroundBlur);
                if (typeof data.backgroundScrim === 'number') this.setBackgroundScrim(data.backgroundScrim);
                if (data.backgroundFocal && typeof data.backgroundFocal === 'object') this.setBackgroundFocalPoint(data.backgroundFocal);
                if (typeof data.academicPeriod === 'string') this.setAcademicPeriod(data.academicPeriod);
                if (data.academicCycle && data.academicCycle.startDate && data.academicCycle.endDate) {
                    this.setAcademicCycle(data.academicCycle.startDate, data.academicCycle.endDate);
                }
                if (typeof data.isCycleConfigured === 'boolean') {
                    this.setCycleConfigured(data.isCycleConfigured);
                }
                if (data.bottomAction) this.setBottomAction(data.bottomAction);
                if (typeof data.subjectsAddPlacement === 'string') this.setSubjectsAddPlacement(data.subjectsAddPlacement);
                if (typeof data.hapticsEnabled === 'boolean') this.setHapticsEnabled(data.hapticsEnabled);
                if (typeof data.autoPurgeArchive === 'boolean') this.setAutoPurgeArchive(data.autoPurgeArchive);
                if (typeof data.headerThemeBtnEnabled === 'boolean') this.setHeaderThemeBtnEnabled(data.headerThemeBtnEnabled);
                if (typeof data.apolloRocketsEnabled === 'boolean') {
                    this.setApolloRocketsEnabled(data.apolloRocketsEnabled);
                }
                if (typeof data.longPressEnabled === 'boolean') this.setLongPressEnabled(data.longPressEnabled);
                if (Array.isArray(data.galleryPhotos)) {
                    const normalizedPhotos = data.galleryPhotos
                        .filter(p => p && p.dataUrl)
                        .map(normalizeGalleryMeta)
                        .filter(Boolean);
                    galleryCache = normalizedPhotos.slice();
                    galleryCacheHydrated = true;
                    persistIdbIndexMarker(galleryCache);
                    try {
                        localStorage.setItem(KEYS.GALLERY_PHOTOS, JSON.stringify(normalizedPhotos));
                    } catch (e) {}
                    // Guardar y migrar a IndexedDB de forma segura sin perder respaldo inmediato
                    Promise.resolve().then(() => {
                        idbClearNotePhotos()
                            .then(() => this.hydrateAndMigrateGalleryIdb())
                            .then(() => window.NotesModule?.renderGallery?.())
                            .catch(() => {});
                    });
                }
                if (typeof data.userName === 'string') {
                    this.setUserName(data.userName);
                }
                if (typeof data.accountType === 'string') {
                    this.setAccountType(data.accountType);
                }
                if (typeof data.userPhoto === 'string') {
                    this.setUserPhoto(data.userPhoto);
                }

                this.saveSubjects(data.subjects);
                this.saveTasks(data.tasks);
                if (Array.isArray(data.notes)) {
                    this.saveNotes(data.notes);
                }
                if (Array.isArray(data.archivedTasks)) {
                    this.saveArchivedTasks(data.archivedTasks);
                }
                if (Array.isArray(data.archivedNotes)) {
                    this.saveArchivedNotes(data.archivedNotes);
                }
                this.cleanupLegacyKeys();
                return true;
            } catch (e) {
                throw new Error('Error al importar archivo: ' + e.message);
            }
        }
    };

    return Storage;
})();
