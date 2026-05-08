document.addEventListener('DOMContentLoaded', function() {
    // ---------------------------------------------------------
    // 1. DATA: DEFINICIÓN DE TAREAS
    // ---------------------------------------------------------
    const predefinedTasks = [
        { id: "env_setup", name: "Environment setup / reading Overview", category: "AC Tasks: AC Auditor: Other", logTemplate: "Test environment setup/reading Overview" },
        { id: "listing", name: "Listing", category: "AC Tasks: AC Expert: Listing Issues", logTemplate: "# of unique bugs listed: [number]\n# of other occurrences: [number]\n# of bugs validated: [number]\nDescription: [leave empty if none]" },
        { id: "issues_reporting", name: "Issues reporting", category: "AC Tasks: AC Auditor: A11y Testing", logTemplate: "# of unique bugs reported: [number]\n# of other occurrences: [number]\n# of bugs updated: [number]\nDescription: [leave empty if none]" },
        { id: "triage", name: "Triage", category: "AC Tasks: AC Expert: Triage", logTemplate: "# of bugs triaged: [number]\n# of bugs info requested: [number]\n# of bugs triaged after info requests: [number]\nDescription: [leave empty if none]" },
        { id: "ir_response", name: "IR - Response", category: "General", logTemplate: "Reply to issues: [qty]" },
        { id: "bfv", name: "BFV", category: "General", logTemplate: "Cycle ID: \n# of BFVs completed: " },
        { id: "deliverable_request", name: "Deliverable reports - Request", category: "A11y Reports", logTemplate: "Reports requested" },
        { id: "deliverable_review", name: "Deliverable reports - Review", category: "A11y Reports", logTemplate: "Reports Review" },
        { id: "custom_report", name: "Custom Report (Starbucks)", category: "General", logTemplate: "Time X (AC Tasks: AC Expert: A11y Reports)\nDescription: Custom Report creation" },
        { id: "int_ext_comm", name: "Internal External Communication", category: "AC Tasks: AC Expert: Other", logTemplate: "Chat, Emails and Meetings with the customer" },
        { id: "client_questions", name: "Respond to client questions", category: "General", logTemplate: "Respond to client questions" },
        { id: "pdf_remediation", name: "PDF Remediation", category: "General", logTemplate: "Documents / Pages fixed :" },
        { id: "mentoring", name: "Mentoring", category: "General", logTemplate: "Time spend mentoring [tester]" },
        { id: "vpat", name: "VPAT", category: "General", logTemplate: "VPAT Creation/Review/Update" },
        { id: "training_sessions", name: "Training Sessions", category: "General", logTemplate: "Training program including sessions with the client" },
        { id: "reported_issues_update", name: "Reported issues update", category: "General", logTemplate: "Reported issues updated:" },
        { id: "reported_issues_review", name: "Reported issues review", category: "General", logTemplate: "Reported issues reviewed:" },
        { id: "videos_recording", name: "Videos recording", category: "General", logTemplate: "Videos recorded:" },
        { id: "listing_review", name: "Listing review", category: "General", logTemplate: "Review of the listed issues (Validation)" },
        { id: "daily_meeting", name: "Daily meeting", category: "General", logTemplate: "Daily meeting" },
        { id: "estimation_task", name: "Estimation Task", category: "General", logTemplate: "Scoping projects" }
    ];

    let currentSelectedTask = null;

    // ---------------------------------------------------------
    // 2. REFERENCIAS Y TABS
    // ---------------------------------------------------------
    const taskInput = document.getElementById('task-input');
    const taskOptions = document.getElementById('task-options');
    const cycleInput = document.getElementById('cycle-input');
    const addBtn = document.getElementById('add-task-btn');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const successMsg = document.getElementById('success-msg');
    const typeInput = document.getElementById('type-input');
    const copyAllBtn = document.getElementById('copy-all-btn');
    const deleteAllBtn = document.getElementById('delete-all-btn');
    const dayGroupsContainer = document.getElementById('day-groups');
    const taskSearchInput = document.getElementById('task-search-input');
    const taskSearchEmpty = document.getElementById('task-search-empty');
    const tabs = document.querySelectorAll('.tab');
    const contents = document.querySelectorAll('.tab-content');
    const expandedDayGroups = {};
    const UTEST_AUTO_DELETE_DAYS = 27;
    const DAY_GROUPS_VISIBLE_LIMIT = 5;
    const DAY_GROUPS_MAX_DAYS = 10;
    let dayHistoryExpanded = localStorage.getItem('dayHistoryExpanded') === 'true';

    const savedTabId = localStorage.getItem('lastActiveTab');
    if (savedTabId) {
        tabs.forEach(t => t.classList.remove('active'));
        contents.forEach(c => c.classList.remove('active'));
        const tabToActivate = document.querySelector(`.tab[data-target="${savedTabId}"]`);
        const contentToActivate = document.getElementById(savedTabId);
        if (tabToActivate && contentToActivate) {
            tabToActivate.classList.add('active');
            contentToActivate.classList.add('active');
        } else if (tabs[0] && contents[0]) {
            tabs[0].classList.add('active');
            contents[0].classList.add('active');
        }
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            const targetId = tab.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
            localStorage.setItem('lastActiveTab', targetId);
        });
    });

    predefinedTasks.forEach(task => {
        const option = document.createElement('option');
        option.value = task.name;
        if (taskOptions) taskOptions.appendChild(option);
    });

    // ---------------------------------------------------------
    // 3. HELPERS DE FECHA, TIEMPO E HISTORIAL DIARIO
    // ---------------------------------------------------------
    function getDateKey(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function dateKeyToLocalDate(dateKey) {
        const [year, month, day] = String(dateKey || getDateKey()).split('-').map(Number);
        return new Date(year, (month || 1) - 1, day || 1);
    }

    function getStartOfDay(date = new Date()) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    }

    function getOldestEntryDateKey(taskData) {
        const dates = Object.keys(taskData.dailyEntries || {}).sort((a, b) => new Date(a) - new Date(b));
        return dates[0] || getDateKey();
    }

    function getTaskAgeInDays(taskData) {
        const createdAt = Number(taskData.createdAt || Date.now());
        const createdDate = Number.isNaN(createdAt) ? dateKeyToLocalDate(getOldestEntryDateKey(taskData)) : new Date(createdAt);
        return Math.floor((getStartOfDay(new Date()) - getStartOfDay(createdDate)) / 86400000);
    }

    function isExpiredUTestTask(taskData) {
        const type = String(taskData.type || '').trim().toLowerCase();
        return type === 'utest' && getTaskAgeInDays(taskData) >= UTEST_AUTO_DELETE_DAYS;
    }

    function parseStoredDateToKey(dateValue) {
        if (!dateValue) return getDateKey();
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return dateValue;

        const parts = String(dateValue).split(/[\/\-.]/).map(part => part.trim());
        if (parts.length === 3) {
            let day, month, year;

            if (parts[0].length === 4) {
                [year, month, day] = parts;
            } else {
                [day, month, year] = parts;
            }

            if (year && month && day) {
                return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            }
        }

        const parsed = new Date(dateValue);
        return Number.isNaN(parsed.getTime()) ? getDateKey() : getDateKey(parsed);
    }

    function formatDateForDisplay(dateKey) {
        const [year, month, day] = dateKey.split('-');
        return `${day}/${month}/${year}`;
    }

    function formatDateForClipboard(dateKey) {
        return formatDateForDisplay(dateKey);
    }

    function formatTime(totalSeconds) {
        totalSeconds = Math.max(0, Math.floor(totalSeconds || 0));
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;
        return [hours, minutes, secs].map(v => v.toString().padStart(2, '0')).join(':');
    }

    function parseTimeToSeconds(timeString) {
        const parts = String(timeString).split(':');
        if (parts.length !== 3 || parts.some(part => part.trim() === '' || Number.isNaN(Number(part)))) {
            return null;
        }

        const [hours, minutes, seconds] = parts.map(part => parseInt(part, 10));
        if (minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59 || hours < 0) {
            return null;
        }

        return (hours * 3600) + (minutes * 60) + seconds;
    }

    function escapeHTML(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function normalizeTaskData(data) {
        const todayKey = getDateKey();

        if (!data.dailyEntries) {
            const legacyDateKey = parseStoredDateToKey(data.date || data.dateKey);
            data.dailyEntries = {
                [legacyDateKey]: {
                    accumulatedSeconds: data.accumulatedSeconds || 0,
                    lastStartTime: data.lastStartTime || 0,
                    isRunning: Boolean(data.isRunning),
                    isCompleted: Boolean(data.isCompleted),
                    logContent: data.logContent || data.template || ''
                }
            };
        }

        Object.keys(data.dailyEntries).forEach(dateKey => {
            const entry = data.dailyEntries[dateKey] || {};
            entry.accumulatedSeconds = Math.max(0, Math.floor(entry.accumulatedSeconds || 0));
            entry.lastStartTime = entry.lastStartTime || 0;
            entry.isRunning = Boolean(entry.isRunning);
            entry.isCompleted = Boolean(entry.isCompleted);
            entry.isLogCollapsed = Boolean(entry.isLogCollapsed);
            entry.logContent = entry.logContent ?? data.template ?? '';

            // Si una tarea quedó corriendo en un día anterior, la cerramos para que no siga contaminando el día actual.
            if (entry.isRunning && dateKey !== todayKey) {
                const sessionSeconds = Math.floor((Date.now() - entry.lastStartTime) / 1000);
                entry.accumulatedSeconds += Math.max(0, sessionSeconds);
                entry.isRunning = false;
                entry.lastStartTime = 0;
            }

            data.dailyEntries[dateKey] = entry;
        });

        if (!data.createdAt) {
            data.createdAt = dateKeyToLocalDate(getOldestEntryDateKey(data)).getTime();
        }
        data.createdDateKey = getDateKey(new Date(data.createdAt));
        data.lastInteraction = data.lastInteraction || Date.now();
        return data;
    }

    function getDailyEntry(taskData, dateKey, createIfMissing = true) {
        if (!taskData.dailyEntries) taskData.dailyEntries = {};

        if (!taskData.dailyEntries[dateKey] && createIfMissing) {
            taskData.dailyEntries[dateKey] = {
                accumulatedSeconds: 0,
                lastStartTime: 0,
                isRunning: false,
                isCompleted: false,
                isLogCollapsed: false,
                logContent: taskData.template || ''
            };
        }

        return taskData.dailyEntries[dateKey] || null;
    }

    function getTodayEntry(taskData) {
        return getDailyEntry(taskData, getDateKey(), true);
    }

    function getEntryElapsedSeconds(taskData, dateKey) {
        const entry = getDailyEntry(taskData, dateKey, false);
        if (!entry) return 0;

        let total = entry.accumulatedSeconds || 0;
        if (entry.isRunning && entry.lastStartTime) {
            total += Math.floor((Date.now() - entry.lastStartTime) / 1000);
        }

        return Math.max(0, total);
    }

    function getHistoricalTotalSeconds(taskData) {
        return Object.keys(taskData.dailyEntries || {}).reduce((total, dateKey) => {
            return total + getEntryElapsedSeconds(taskData, dateKey);
        }, 0);
    }

    function stopOtherRunningEntries(taskData, allowedDateKey) {
        Object.keys(taskData.dailyEntries || {}).forEach(dateKey => {
            if (dateKey === allowedDateKey) return;

            const entry = taskData.dailyEntries[dateKey];
            if (entry && entry.isRunning && entry.lastStartTime) {
                entry.accumulatedSeconds += Math.max(0, Math.floor((Date.now() - entry.lastStartTime) / 1000));
                entry.isRunning = false;
                entry.lastStartTime = 0;
            }
        });
    }

    function cleanEmptyEntries(taskData) {
        Object.keys(taskData.dailyEntries || {}).forEach(dateKey => {
            const entry = taskData.dailyEntries[dateKey];
            if (!entry) return;

            const isEmpty = !entry.isRunning && !entry.isCompleted && !entry.accumulatedSeconds && !(entry.logContent || '').trim();
            if (isEmpty && dateKey !== getDateKey()) {
                delete taskData.dailyEntries[dateKey];
            }
        });
    }

    function getCopyRowText(taskData, dateKey) {
        const entry = getDailyEntry(taskData, dateKey, false);
        if (!entry) return '';

        const timeString = formatTime(getEntryElapsedSeconds(taskData, dateKey));
        let logContent = entry.logContent || taskData.template || '';

        if (taskData.template && taskData.template.includes('Time X')) {
            logContent = logContent.replace(/Time\s+(X|\d{2}:\d{2}:\d{2})/, `Time ${timeString}`);
        }

        const cleanDescription = logContent.replace(/(\r\n|\n|\r)/gm, ' | ');
        const typeValue = taskData.type || 'UTest';
        const combinedCycle = `${typeValue} - ${taskData.cycle || 'General'}`;
        const taskCategory = taskData.category || '';

        return `${formatDateForClipboard(dateKey)}\t${combinedCycle}\t${taskData.text}\t${timeString}\t${cleanDescription}\t${taskCategory}`;
    }

    function getDateGroupLabel(dateKey) {
        const today = getDateKey();
        const yesterdayDate = new Date();
        yesterdayDate.setDate(yesterdayDate.getDate() - 1);
        const yesterday = getDateKey(yesterdayDate);

        if (dateKey === today) return 'Hoy';
        if (dateKey === yesterday) return 'Ayer';
        return formatDateForDisplay(dateKey);
    }

    function isDayGroupExpanded(dateKey) {
        if (Object.prototype.hasOwnProperty.call(expandedDayGroups, dateKey)) {
            return expandedDayGroups[dateKey];
        }

        return dateKey === getDateKey();
    }

    function entryHasActivity(taskData, dateKey) {
        const entry = getDailyEntry(taskData, dateKey, false);
        if (!entry) return false;

        const seconds = getEntryElapsedSeconds(taskData, dateKey);
        const logContent = (entry.logContent || '').trim();
        const template = (taskData.template || '').trim();
        const hasCustomLog = Boolean(logContent && logContent !== template);

        return seconds > 0 || entry.isRunning || entry.isCompleted || hasCustomLog;
    }

    function findTaskDataById(taskId) {
        const listItems = document.querySelectorAll('.task-item');
        for (const li of listItems) {
            if (li.taskData && String(li.taskData.id) === String(taskId)) {
                return li.taskData;
            }
        }
        return null;
    }

    function getCopyRowsForDate(dateKey) {
        const rows = [];
        const listItems = document.querySelectorAll('.task-item');

        listItems.forEach(li => {
            if (!li.taskData) return;
            if (!entryHasActivity(li.taskData, dateKey)) return;
            rows.push(getCopyRowText(li.taskData, dateKey));
        });

        return rows;
    }

    function copyEntriesForDate(dateKey, button, successText) {
        const rows = getCopyRowsForDate(dateKey);

        if (rows.length === 0) {
            const label = dateKey === getDateKey() ? 'hoy' : `el ${formatDateForDisplay(dateKey)}`;
            alert(`No hay entradas con tiempo registrado para ${label}.`);
            return;
        }

        navigator.clipboard.writeText(rows.join('\n')).then(() => {
            showCopiedState(button, successText || 'Copiado');
        });
    }

    function renderDayGroups() {
        if (!dayGroupsContainer) return;

        const groups = {};
        const listItems = document.querySelectorAll('.task-item');

        listItems.forEach(li => {
            if (!li.taskData) return;

            Object.keys(li.taskData.dailyEntries || {}).forEach(dateKey => {
                if (!entryHasActivity(li.taskData, dateKey)) return;

                if (!groups[dateKey]) {
                    groups[dateKey] = {
                        totalSeconds: 0,
                        entries: []
                    };
                }

                const seconds = getEntryElapsedSeconds(li.taskData, dateKey);
                groups[dateKey].totalSeconds += seconds;
                groups[dateKey].entries.push({
                    taskId: li.taskData.id,
                    text: li.taskData.text || '',
                    type: li.taskData.type || 'UTest',
                    cycle: li.taskData.cycle || 'General',
                    seconds
                });
            });
        });

        const sortedDates = Object.keys(groups).sort((dateA, dateB) => new Date(dateB) - new Date(dateA));
        const lastDates = sortedDates.slice(0, DAY_GROUPS_MAX_DAYS);
        const visibleDates = dayHistoryExpanded ? lastDates : lastDates.slice(0, DAY_GROUPS_VISIBLE_LIMIT);

        if (lastDates.length === 0) {
            dayGroupsContainer.innerHTML = '';
            return;
        }

        const groupsHTML = visibleDates.map(dateKey => {
            const group = groups[dateKey];
            const isToday = dateKey === getDateKey();
            const isExpanded = isDayGroupExpanded(dateKey);
            const bodyId = `day-group-body-${dateKey}`;
            const buttonLabel = isToday ? `Hoy - ${formatDateForDisplay(dateKey)}` : formatDateForDisplay(dateKey);
            const entriesHTML = group.entries.map(entry => `
                <div class="day-task-row">
                    <div class="day-task-info">
                        <span class="day-task-name">${escapeHTML(entry.text)}</span>
                        <span class="day-task-meta">${escapeHTML(entry.type)} - ${escapeHTML(entry.cycle)}</span>
                    </div>
                    <span class="day-task-time">${formatTime(entry.seconds)}</span>
                    <button class="btn-copy-day-row" type="button" data-task-id="${entry.taskId}" data-date="${dateKey}" title="Copiar esta entrada" aria-label="Copiar ${escapeHTML(entry.text)} del ${formatDateForDisplay(dateKey)}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                    </button>
                </div>
            `).join('');

            return `
                <section class="day-group ${isToday ? 'today' : ''} ${isExpanded ? 'expanded' : 'collapsed'}" data-date="${dateKey}">
                    <button class="day-group-toggle" type="button" data-date="${dateKey}" aria-expanded="${isExpanded}" aria-controls="${bodyId}">
                        <span class="day-group-title-block">
                            <span class="day-group-date">${escapeHTML(buttonLabel)}</span>
                        </span>
                        <span class="day-group-chevron" aria-hidden="true">▾</span>
                    </button>
                    <div id="${bodyId}" class="day-group-body" role="region" aria-label="Tareas del ${formatDateForDisplay(dateKey)}" ${isExpanded ? '' : 'hidden'}>
                        <div class="day-group-toolbar">
                            <span class="day-group-total" aria-label="Tiempo total del ${formatDateForDisplay(dateKey)}">${formatTime(group.totalSeconds)}</span>
                            <button class="btn-copy-day-group" type="button" data-date="${dateKey}" title="Copiar todas las tareas de este día" aria-label="Copiar todas las tareas del ${formatDateForDisplay(dateKey)}">
                                Copiar día
                            </button>
                        </div>
                        <div class="day-group-entries">
                            ${entriesHTML}
                        </div>
                    </div>
                </section>
            `;
        }).join('');

        const toggleButtonHTML = lastDates.length > DAY_GROUPS_VISIBLE_LIMIT ? `
            <button class="btn-toggle-day-history" type="button" aria-expanded="${dayHistoryExpanded}">
                ${dayHistoryExpanded ? 'Mostrar menos' : `Ver ${lastDates.length - DAY_GROUPS_VISIBLE_LIMIT} día(s) más`}
            </button>
        ` : '';

        dayGroupsContainer.innerHTML = `
            <div class="day-groups-header">
                <div class="day-groups-title">Tareas agrupadas por día</div>
                <span class="day-groups-range">Últimos ${lastDates.length} de ${Math.min(sortedDates.length, DAY_GROUPS_MAX_DAYS)} días</span>
            </div>
            <div class="day-groups-scroll ${dayHistoryExpanded ? 'expanded' : 'collapsed'}" tabindex="0" aria-label="Últimos días con tareas registradas">
                ${groupsHTML}
            </div>
            ${toggleButtonHTML}
        `;

        dayGroupsContainer.querySelectorAll('.day-group-toggle').forEach(button => {
            button.addEventListener('click', () => {
                const dateKey = button.dataset.date;
                expandedDayGroups[dateKey] = !isDayGroupExpanded(dateKey);
                renderDayGroups();
            });
        });

        const toggleHistoryBtn = dayGroupsContainer.querySelector('.btn-toggle-day-history');
        if (toggleHistoryBtn) {
            toggleHistoryBtn.addEventListener('click', () => {
                dayHistoryExpanded = !dayHistoryExpanded;
                localStorage.setItem('dayHistoryExpanded', String(dayHistoryExpanded));
                renderDayGroups();
            });
        }

        dayGroupsContainer.querySelectorAll('.btn-copy-day-group').forEach(button => {
            button.addEventListener('click', () => {
                const dateKey = button.dataset.date;
                const successText = dateKey === getDateKey() ? '¡Hoy copiado!' : '¡Día copiado!';
                copyEntriesForDate(dateKey, button, successText);
            });
        });

        dayGroupsContainer.querySelectorAll('.btn-copy-day-row').forEach(button => {
            button.addEventListener('click', () => {
                const taskData = findTaskDataById(button.dataset.taskId);
                if (!taskData) return;

                const clipboardText = getCopyRowText(taskData, button.dataset.date);
                if (!clipboardText) return;

                navigator.clipboard.writeText(clipboardText).then(() => {
                    showCopiedState(button);
                });
            });
        });
    }

    function showCopiedState(button, successText) {
        if (!button) return;
        const originalHTML = button.innerHTML;
        button.innerHTML = successText || '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        button.classList.add('copied');

        setTimeout(() => {
            button.innerHTML = originalHTML;
            button.classList.remove('copied');
        }, 1500);
    }

    // ---------------------------------------------------------
    // 4. STORAGE
    // ---------------------------------------------------------
    loadTasksFromStorage();

    function saveTasksToStorage() {
        const tasksData = [];
        const listItems = taskList.querySelectorAll('.task-item');

        listItems.forEach(li => {
            if (!li.taskData) return;
            li.taskData = normalizeTaskData(li.taskData);
            if (isExpiredUTestTask(li.taskData)) {
                li.remove();
                return;
            }

            const textarea = li.querySelector('.log-textarea');
            if (textarea) {
                const todayEntry = getTodayEntry(li.taskData);
                todayEntry.logContent = textarea.value;
            }

            cleanEmptyEntries(li.taskData);
            tasksData.push(li.taskData);
        });

        localStorage.setItem('myTasks', JSON.stringify(tasksData));
        checkEmptyState();
        updateTotalTimeUI();
        renderDayGroups();
    }

    function loadTasksFromStorage() {
        const storedData = localStorage.getItem('myTasks');
        if (storedData) {
            try {
                const tasks = JSON.parse(storedData);
                const activeTasks = [];

                tasks.forEach(taskData => {
                    const normalizedTask = normalizeTaskData(taskData);
                    if (!isExpiredUTestTask(normalizedTask)) {
                        activeTasks.push(normalizedTask);
                    }
                });

                if (activeTasks.length !== tasks.length) {
                    localStorage.setItem('myTasks', JSON.stringify(activeTasks));
                }

                activeTasks.reverse().forEach(taskData => {
                    createTaskElementFromData(taskData);
                });
            } catch (error) {
                console.error('No se pudieron cargar las tareas guardadas:', error);
            }
        }

        sortTasksList();
        checkEmptyState();
        updateTotalTimeUI();
        renderDayGroups();
    }

    // ---------------------------------------------------------
    // 5. AGREGAR NUEVA TAREA
    // ---------------------------------------------------------
    function handleAddTask() {
        const taskText = taskInput.value.trim();
        const cycleText = cycleInput.value.trim() || 'General';
        const typeText = typeInput ? typeInput.value : 'UTest';

        if (!taskText) return;

        const foundTask = predefinedTasks.find(t => t.name === taskText);
        const templateToUse = foundTask ? foundTask.logTemplate : '';
        const categoryToUse = foundTask ? foundTask.category : '';
        const todayKey = getDateKey();

        const newTaskData = {
            id: Date.now(),
            type: typeText,
            category: categoryToUse,
            text: taskText,
            cycle: cycleText,
            template: templateToUse,
            createdAt: Date.now(),
            createdDateKey: todayKey,
            lastInteraction: Date.now(),
            dailyEntries: {
                [todayKey]: {
                    accumulatedSeconds: 0,
                    lastStartTime: 0,
                    isRunning: false,
                    isCompleted: false,
                    isLogCollapsed: false,
                    logContent: templateToUse
                }
            }
        };

        createTaskElementFromData(newTaskData);
        saveTasksToStorage();
        sortTasksList();
        updateTotalTimeUI();

        taskInput.value = '';
        currentSelectedTask = null;
        taskInput.focus();

        if (successMsg) {
            successMsg.style.display = 'block';
            setTimeout(() => { successMsg.style.display = 'none'; }, 2000);
        }
    }

    // ---------------------------------------------------------
    // 6. CREAR ELEMENTO VISUAL
    // ---------------------------------------------------------
    function createTaskElementFromData(data) {
        const li = document.createElement('li');
        li.className = 'task-item';
        li.taskData = normalizeTaskData(data);

        const todayKey = getDateKey();
        const todayEntry = getTodayEntry(li.taskData);
        const initialTimeDisplay = formatTime(getEntryElapsedSeconds(li.taskData, todayKey));
        const logIsVisible = todayEntry.isCompleted && !todayEntry.isLogCollapsed;
        const displayStyle = logIsVisible ? 'block' : 'none';
        const toggleDisplayStyle = todayEntry.isCompleted ? 'flex' : 'none';
        const toggleExpanded = String(logIsVisible);
        const toggleIcon = logIsVisible ? '⌃' : '⌄';
        const toggleTitle = logIsVisible ? 'Ocultar reporte de hoy' : 'Mostrar reporte de hoy';

        if (todayEntry.isCompleted) li.classList.add('completed');
        if (todayEntry.isRunning) li.classList.add('running');

        let badgeClass = 'badge-utest';
        if (li.taskData.type === 'Company Client') badgeClass = 'badge-client';
        else if (li.taskData.type === 'A11y Team') badgeClass = 'badge-a11y';

        li.innerHTML = `
            <div class="drag-handle" title="Arrastrar para ordenar">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="5" r="1"></circle><circle cx="9" cy="19" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="5" r="1"></circle><circle cx="15" cy="19" r="1"></circle></svg>
            </div>
            <span class="task-badge ${badgeClass}">${escapeHTML(li.taskData.type)}</span>
            <div class="task-header-row">
                <div class="task-info">
                    <span class="task-text">${escapeHTML(li.taskData.text)}</span>
                    <span class="task-cycle">${escapeHTML(li.taskData.cycle)}</span>
                </div>
            </div>

            <div class="task-controls-bottom">
                <div class="task-time-box">
                    <div class="task-timer" title="Clic para editar el tiempo de hoy manualmente">${initialTimeDisplay}</div>
                </div>
                <div class="task-actions">
                    <button class="btn-action btn-play" title="Iniciar o pausar">${todayEntry.isRunning ? '⏸' : '▶'}</button>
                    <button class="btn-action btn-check" title="Completar entrada de hoy">✔</button>
                    <button class="btn-action btn-delete" title="Borrar tarea completa">🗑</button>
                </div>
            </div>

            <button class="btn-log-toggle" type="button" style="display: ${toggleDisplayStyle};" aria-expanded="${toggleExpanded}" title="${toggleTitle}" aria-label="${toggleTitle}">
                <span class="btn-log-toggle-icon" aria-hidden="true">${toggleIcon}</span>
            </button>

            <div class="task-log-container" style="display: ${displayStyle};">
                <label class="log-label">Time Log / Reporte de hoy:</label>
                <div class="log-copy-wrapper">
                    <textarea class="log-textarea" placeholder="Escribe los detalles aquí...">${escapeHTML(todayEntry.logContent || li.taskData.template || '')}</textarea>
                    <button class="btn-copy-log" type="button" title="Copiar reporte de hoy" aria-label="Copiar reporte de hoy al portapapeles">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                    </button>
                </div>
            </div>
        `;

        const timerDisplay = li.querySelector('.task-timer');
        const playBtn = li.querySelector('.btn-play');
        const checkBtn = li.querySelector('.btn-check');
        const deleteBtn = li.querySelector('.btn-delete');
        const logContainer = li.querySelector('.task-log-container');
        const logToggleBtn = li.querySelector('.btn-log-toggle');
        const textarea = li.querySelector('.log-textarea');
        const copyLogBtn = li.querySelector('.btn-copy-log');
        const dragHandle = li.querySelector('.drag-handle');
        let timerInterval = null;

        function refreshTaskUI() {
            const today = getDateKey();
            const entry = getTodayEntry(li.taskData);
            const todaySeconds = getEntryElapsedSeconds(li.taskData, today);

            timerDisplay.textContent = formatTime(todaySeconds);
            playBtn.textContent = entry.isRunning ? '⏸' : '▶';
            playBtn.classList.toggle('active', entry.isRunning);
            li.classList.toggle('running', entry.isRunning);
            li.classList.toggle('completed', entry.isCompleted);

            const shouldShowLog = entry.isCompleted && !entry.isLogCollapsed;
            logContainer.style.display = shouldShowLog ? 'block' : 'none';
            logToggleBtn.style.display = entry.isCompleted ? 'flex' : 'none';
            logToggleBtn.setAttribute('aria-expanded', String(shouldShowLog));
            logToggleBtn.setAttribute('title', shouldShowLog ? 'Ocultar reporte de hoy' : 'Mostrar reporte de hoy');
            logToggleBtn.setAttribute('aria-label', shouldShowLog ? 'Ocultar reporte de hoy' : 'Mostrar reporte de hoy');
            const toggleIcon = logToggleBtn.querySelector('.btn-log-toggle-icon');
            if (toggleIcon) toggleIcon.textContent = shouldShowLog ? '⌃' : '⌄';

            updateTotalTimeUI();
            renderDayGroups();
        }

        function syncTodayLogFromTextarea() {
            const todayEntry = getTodayEntry(li.taskData);
            todayEntry.logContent = textarea.value;
        }

        function startVisualTimer() {
            clearInterval(timerInterval);
            timerInterval = setInterval(() => {
                refreshTaskUI();
            }, 1000);
        }

        function stopVisualTimer() {
            clearInterval(timerInterval);
            timerInterval = null;
        }

        function copyDailyEntry(taskData, dateKey, button) {
            const clipboardText = getCopyRowText(taskData, dateKey);
            if (!clipboardText) return;

            navigator.clipboard.writeText(clipboardText).then(() => {
                showCopiedState(button);
            });
        }

        dragHandle.addEventListener('mousedown', () => {
            li.setAttribute('draggable', 'true');
        });

        dragHandle.addEventListener('mouseup', () => {
            li.setAttribute('draggable', 'false');
        });

        li.addEventListener('dragstart', e => {
            li.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
        });

        li.addEventListener('dragend', () => {
            li.classList.remove('dragging');
            li.setAttribute('draggable', 'false');
            updateOrderFromDOM();
        });

        timerDisplay.addEventListener('click', () => {
            const today = getDateKey();
            const entry = getTodayEntry(li.taskData);
            const currentFormatted = formatTime(getEntryElapsedSeconds(li.taskData, today));
            const newTimeStr = prompt('Edita el tiempo de hoy (Formato HH:MM:SS):', currentFormatted);

            if (!newTimeStr || newTimeStr === currentFormatted) return;

            const newTotalSeconds = parseTimeToSeconds(newTimeStr);
            if (newTotalSeconds === null) {
                alert('⚠️ Formato inválido. Por favor, utiliza el formato HH:MM:SS (ejemplo: 01:30:00).');
                return;
            }

            entry.accumulatedSeconds = newTotalSeconds;
            if (entry.isRunning) entry.lastStartTime = Date.now();

            refreshTaskUI();
            saveTasksToStorage();
        });

        playBtn.addEventListener('click', () => {
            const today = getDateKey();
            const entry = getTodayEntry(li.taskData);
            const isRunningNow = !entry.isRunning;

            if (isRunningNow) {
                stopOtherRunningEntries(li.taskData, today);
                entry.isRunning = true;
                entry.lastStartTime = Date.now();
                li.taskData.lastInteraction = Date.now();
                startVisualTimer();
            } else {
                entry.accumulatedSeconds = getEntryElapsedSeconds(li.taskData, today);
                entry.isRunning = false;
                entry.lastStartTime = 0;
                stopVisualTimer();
            }

            refreshTaskUI();
            saveTasksToStorage();
            sortTasksList();
        });

        logToggleBtn.addEventListener('click', () => {
            const entry = getTodayEntry(li.taskData);
            if (!entry.isCompleted) return;

            entry.isLogCollapsed = !entry.isLogCollapsed;
            refreshTaskUI();
            saveTasksToStorage();
        });

        checkBtn.addEventListener('click', () => {
            const entry = getTodayEntry(li.taskData);
            entry.isCompleted = !entry.isCompleted;

            if (entry.isCompleted) {
                if (entry.isRunning) playBtn.click();
                entry.isLogCollapsed = false;
                updateTimeInLogTemplate(li, textarea, getDateKey());
                setTimeout(() => textarea.focus(), 100);
            } else {
                entry.isLogCollapsed = false;
            }

            refreshTaskUI();
            saveTasksToStorage();
        });

        textarea.addEventListener('input', () => {
            syncTodayLogFromTextarea();
            saveTasksToStorage();
        });

        copyLogBtn.addEventListener('click', () => {
            syncTodayLogFromTextarea();
            const logText = textarea.value || getTodayEntry(li.taskData).logContent || li.taskData.template || '';

            navigator.clipboard.writeText(logText).then(() => {
                showCopiedState(copyLogBtn, `
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                `);
            });
        });

        deleteBtn.addEventListener('click', () => {
            if (confirm('¿Eliminar esta tarea completa, incluyendo todas sus entradas por día?')) {
                stopVisualTimer();
                li.remove();
                updateTotalTimeUI();
                checkEmptyState();
                saveTasksToStorage();
            }
        });

        if (todayEntry.isRunning) startVisualTimer();
        taskList.prepend(li);
    }

    function updateTimeInLogTemplate(li, textarea, dateKey) {
        if (!li.taskData.template || !li.taskData.template.includes('Time X')) return;

        const finalTime = formatTime(getEntryElapsedSeconds(li.taskData, dateKey));
        const entry = getDailyEntry(li.taskData, dateKey, true);
        const currentLog = textarea.value || entry.logContent || li.taskData.template;
        const updatedLog = currentLog.replace(/Time\s+(X|\d{2}:\d{2}:\d{2})/, `Time ${finalTime}`);

        textarea.value = updatedLog;
        entry.logContent = updatedLog;
    }

    function getSearchableTaskText(taskData) {
        const entryLogs = Object.values(taskData.dailyEntries || {})
            .map(entry => entry.logContent || '')
            .join(' ');

        return [
            taskData.text,
            taskData.cycle,
            taskData.type,
            taskData.category,
            taskData.template,
            entryLogs
        ].join(' ').toLowerCase();
    }

    function filterTaskList() {
        if (!taskList) return;

        const query = (taskSearchInput?.value || '').trim().toLowerCase();
        let visibleTasks = 0;

        taskList.querySelectorAll('.task-item').forEach(li => {
            const matches = !query || getSearchableTaskText(li.taskData || {}).includes(query);
            li.hidden = !matches;
            if (matches) visibleTasks += 1;
        });

        if (taskSearchEmpty) {
            taskSearchEmpty.style.display = query && visibleTasks === 0 ? 'block' : 'none';
        }
    }

    function checkEmptyState() {
        if (!emptyState) return;
        const tasksCount = taskList.querySelectorAll('.task-item').length;
        emptyState.style.display = tasksCount === 0 ? 'block' : 'none';
        filterTaskList();
    }

    function sortTasksList() {
        const tasks = Array.from(taskList.children).filter(child => child.classList.contains('task-item'));
        tasks.sort((a, b) => {
            const timeA = a.taskData ? a.taskData.lastInteraction : 0;
            const timeB = b.taskData ? b.taskData.lastInteraction : 0;
            return timeB - timeA;
        });
        tasks.forEach(li => taskList.appendChild(li));
        filterTaskList();
    }

    function updateTotalTimeUI() {
        const display = document.getElementById('total-time-display');
        if (!display) return;

        const today = getDateKey();
        let totalSeconds = 0;
        const listItems = document.querySelectorAll('.task-item');

        listItems.forEach(li => {
            if (li.taskData) {
                totalSeconds += getEntryElapsedSeconds(li.taskData, today);
            }
        });

        display.textContent = formatTime(totalSeconds);
    }

    // ---------------------------------------------------------
    // 7. COPIAR TODAS LAS ENTRADAS DE HOY
    // ---------------------------------------------------------
    if (copyAllBtn) {
        copyAllBtn.title = 'Copiar todas las tareas de hoy';
        copyAllBtn.setAttribute('aria-label', 'Copiar todas las tareas de hoy');

        copyAllBtn.addEventListener('click', () => {
            copyEntriesForDate(getDateKey(), copyAllBtn, `
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                ¡Hoy copiado!
            `);
        });
    }

    if (deleteAllBtn) {
        deleteAllBtn.addEventListener('click', () => {
            const tasksCount = taskList ? taskList.querySelectorAll('.task-item').length : 0;
            if (tasksCount === 0) {
                alert('La lista ya está vacía.');
                return;
            }

            const confirmacion = confirm('⚠️ ¿Estás seguro de que deseas ELIMINAR TODAS las tareas?\n\nEsta acción no se puede deshacer.');
            if (!confirmacion) return;

            localStorage.setItem('myTasks', JSON.stringify([]));
            if (taskList) taskList.innerHTML = '';
            updateTotalTimeUI();
            checkEmptyState();
            renderDayGroups();
        });
    }

    if (taskSearchInput) {
        taskSearchInput.addEventListener('input', filterTaskList);
    }

    if (addBtn) addBtn.addEventListener('click', handleAddTask);
    if (taskInput) {
        taskInput.addEventListener('keypress', e => {
            if (e.key === 'Enter') handleAddTask();
        });
    }

    // ---------------------------------------------------------
    // 8. DRAG & DROP
    // ---------------------------------------------------------
    const taskListContainer = document.getElementById('task-list');

    taskListContainer.addEventListener('dragover', e => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';

        const draggable = document.querySelector('.dragging');
        if (!draggable) return;

        const afterElement = getDragAfterElement(taskListContainer, e.clientY);
        if (afterElement == null) {
            taskListContainer.appendChild(draggable);
        } else {
            taskListContainer.insertBefore(draggable, afterElement);
        }
    });

    function getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.task-item:not(.dragging)')];
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            }
            return closest;
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    function updateOrderFromDOM() {
        const tasks = Array.from(taskListContainer.querySelectorAll('.task-item'));
        const baseTime = Date.now();

        tasks.forEach((task, index) => {
            if (task.taskData) {
                task.taskData.lastInteraction = baseTime - (index * 1000);
            }
        });

        saveTasksToStorage();
        sortTasksList();
    }

    updateTotalTimeUI();
    renderDayGroups();
    filterTaskList();
});
