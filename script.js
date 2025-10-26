document.addEventListener('DOMContentLoaded', () => {

    // ===================================================================
    // 1. STATE MANAGEMENT & CORE LOGIC
    // ===================================================================
    const getInitialSession = () => ({
        decisionTitle: 'تصمیم‌گیری جدید',
        criteria: [],
        alternatives: [],
        scores: {},
    });

    let appData = {
        currentSession: getInitialSession(),
        history: [], // [{ id, decisionTitle, ...full_state }]
    };

    const dom = {
        app: document.getElementById('app'),
        decisionTitleInput: document.getElementById('decision-title-input'),
        criteriaList: document.getElementById('criteria-list'),
        alternativesList: document.getElementById('alternatives-list'),
        scoreMatrixContainer: document.getElementById('score-matrix-container'),
        resultsContainer: document.getElementById('results-container'),
        historyList: document.getElementById('history-list'),
    };

    const saveState = () => chrome.storage.local.set({ decisionMatrixAppData: appData });

    const loadState = () => {
        chrome.storage.local.get('decisionMatrixAppData', (data) => {
            if (data.decisionMatrixAppData) {
                appData = data.decisionMatrixAppData;
                // Ensure there's always a valid current session
                if (!appData.currentSession) {
                    appData.currentSession = getInitialSession();
                }
            }
            render();
        });
    };

    const calculateResults = () => {
        const session = appData.currentSession;
        return session.alternatives.map(alt => {
            const totalScore = session.criteria.reduce((sum, crit) => {
                const score = session.scores[`${alt.id}-${crit.id}`] || 0;
                return sum + (score * (crit.weight || 0));
            }, 0);
            return { alternativeId: alt.id, alternativeName: alt.name, totalScore };
        }).sort((a, b) => b.totalScore - a.totalScore);
    };
    
    // ===================================================================
    // 2. RENDERING FUNCTIONS (SMART & TARGETED)
    // ===================================================================
    const renderTitle = () => dom.decisionTitleInput.value = appData.currentSession.decisionTitle;
    const renderCriteria = () => {
        dom.criteriaList.innerHTML = appData.currentSession.criteria.map(c => `
            <div class="list-item" data-id="${c.id}">
                <input type="text" class="name-input" data-action="edit-criterion-name" value="${c.name}" placeholder="نام معیار...">
                <input type="number" class="weight-input" data-action="edit-criterion-weight" value="${c.weight}" min="1" max="10">
                <button class="delete-btn" data-action="delete-criterion">&times;</button>
            </div>`).join('');
    };
    const renderAlternatives = () => {
        dom.alternativesList.innerHTML = appData.currentSession.alternatives.map(a => `
            <div class="list-item" data-id="${a.id}">
                <input type="text" class="name-input" data-action="edit-alternative-name" value="${a.name}" placeholder="نام گزینه...">
                <button class="delete-btn" data-action="delete-alternative">&times;</button>
            </div>`).join('');
    };
    const renderScoreMatrix = () => {
        const { criteria, alternatives, scores } = appData.currentSession;
        if (criteria.length === 0 || alternatives.length === 0) {
            dom.scoreMatrixContainer.innerHTML = `<p class="placeholder">برای نمایش ماتریس، حداقل یک معیار و یک گزینه اضافه کنید.</p>`;
            return;
        }
        let html = '<table><thead><tr><th>گزینه / معیار</th>' + criteria.map(c => `<th>${c.name} (w:${c.weight})</th>`).join('') + '</tr></thead><tbody>';
        html += alternatives.map(alt => `<tr><td>${alt.name}</td>` + criteria.map(crit => `<td><input type="number" class="score-input" min="1" max="10" value="${scores[`${alt.id}-${crit.id}`] || ''}" data-action="edit-score" data-alt-id="${alt.id}" data-crit-id="${crit.id}"></td>`).join('') + '</tr>').join('');
        dom.scoreMatrixContainer.innerHTML = html + '</tbody></table>';
    };
    const renderResults = () => {
        if (appData.currentSession.alternatives.length === 0) {
            dom.resultsContainer.innerHTML = `<p class="placeholder">نتایج در اینجا نمایش داده می‌شوند.</p>`; return;
        }
        const finalResults = calculateResults();
        dom.resultsContainer.innerHTML = finalResults.map((res, index) => `<div class="result-item ${index === 0 && res.totalScore > 0 ? 'winner' : ''}"><span class="rank">#${index + 1}</span><span class="name">${res.alternativeName}</span><span class="score">${res.totalScore.toFixed(2)}</span></div>`).join('');
    };
    const renderHistory = () => {
        if (appData.history.length === 0) {
            dom.historyList.innerHTML = `<p class="placeholder">تصمیمات ذخیره شده در اینجا نمایش داده می‌شوند.</p>`; return;
        }
        dom.historyList.innerHTML = appData.history.map(item => `
            <div class="history-item" data-id="${item.id}">
                <span class="history-item-title">${item.decisionTitle}</span>
                <div class="history-item-actions">
                    <button data-action="load-history">بارگذاری</button>
                    <button data-action="delete-history">حذف</button>
                </div>
            </div>`).join('');
    };

    const render = () => {
        renderTitle();
        renderCriteria();
        renderAlternatives();
        renderScoreMatrix();
        renderResults();
        renderHistory();
        saveState();
    };
    const partialRender = ({ matrix = false, results = false }) => {
        if (matrix) renderScoreMatrix();
        if (results) renderResults();
        saveState();
    };

    // ===================================================================
    // 3. EVENT HANDLING
    // ===================================================================
    dom.app.addEventListener('click', (e) => {
        const action = e.target.dataset.action || e.target.id;
        const listItem = e.target.closest('.list-item');
        const historyItem = e.target.closest('.history-item');
        const id = listItem?.dataset.id || historyItem?.dataset.id;
        const session = appData.currentSession;

        switch (action) {
            case 'add-criteria': session.criteria.push({ id: `c_${Date.now()}`, name: 'معیار جدید', weight: 5 }); render(); break;
            case 'add-alternative': session.alternatives.push({ id: `a_${Date.now()}`, name: 'گزینه جدید' }); render(); break;
            case 'delete-criterion': session.criteria = session.criteria.filter(c => c.id !== id); render(); break;
            case 'delete-alternative': session.alternatives = session.alternatives.filter(a => a.id !== id); render(); break;
            case 'reset-all': handleReset(); break;
            case 'save-to-history': handleSaveToHistory(); break;
            case 'load-history': handleLoadHistory(id); break;
            case 'delete-history': handleDeleteHistory(id); break;
            case 'export-csv': handleExportCsv(); break;
            case 'copy-results': handleCopyResults(); break;
        }
    });

    dom.app.addEventListener('input', (e) => {
        const action = e.target.dataset.action || e.target.id;
        const id = e.target.closest('.list-item')?.dataset.id;
        const session = appData.currentSession;
        let crit, alt;

        switch (action) {
            case 'decision-title-input': session.decisionTitle = e.target.value; saveState(); break;
            case 'edit-criterion-name': crit = session.criteria.find(c => c.id === id); if (crit) crit.name = e.target.value; partialRender({ matrix: true, results: true }); break;
            case 'edit-criterion-weight': crit = session.criteria.find(c => c.id === id); if (crit) crit.weight = parseInt(e.target.value, 10) || 0; partialRender({ matrix: true, results: true }); break;
            case 'edit-alternative-name': alt = session.alternatives.find(a => a.id === id); if (alt) alt.name = e.target.value; partialRender({ matrix: true, results: true }); break;
            case 'edit-score': const { altId, critId } = e.target.dataset; const scoreKey = `${altId}-${critId}`; const value = parseInt(e.target.value, 10); if (!isNaN(value)) session.scores[scoreKey] = value; else delete session.scores[scoreKey]; partialRender({ results: true }); break;
        }
    });
    
    // ===================================================================
    // 4. ACTION HANDLERS
    // ===================================================================
    const handleReset = () => {
        if (confirm('آیا از پاک کردن تمام اطلاعات فعلی و شروع مجدد مطمئن هستید؟')) {
            appData.currentSession = getInitialSession();
            render();
        }
    };
    const handleSaveToHistory = () => {
        const sessionToSave = JSON.parse(JSON.stringify(appData.currentSession));
        if (!sessionToSave.decisionTitle.trim()) {
            alert('لطفاً قبل از ذخیره، یک عنوان برای تصمیم خود انتخاب کنید.'); return;
        }
        const existingIndex = appData.history.findIndex(item => item.id === sessionToSave.id);
        if (existingIndex > -1) { // Update existing history item
            appData.history[existingIndex] = sessionToSave;
        } else { // Add new
            sessionToSave.id = `s_${Date.now()}`;
            appData.history.unshift(sessionToSave);
        }
        renderHistory();
        saveState();
        alert(`تصمیم "${sessionToSave.decisionTitle}" در تاریخچه ذخیره شد.`);
    };
    const handleLoadHistory = (id) => {
        const sessionToLoad = appData.history.find(item => item.id === id);
        if (sessionToLoad) {
            appData.currentSession = JSON.parse(JSON.stringify(sessionToLoad));
            render();
        }
    };
    const handleDeleteHistory = (id) => {
        const itemToDelete = appData.history.find(item => item.id === id);
        if (itemToDelete && confirm(`آیا از حذف "${itemToDelete.decisionTitle}" از تاریخچه مطمئن هستید؟`)) {
            appData.history = appData.history.filter(item => item.id !== id);
            renderHistory();
            saveState();
        }
    };
    const handleExportCsv = () => {
        const sanitizeFilename = (name) => name.replace(/[^a-z0-9_.-]/gi, '_').toLowerCase();
        const filename = sanitizeFilename(appData.currentSession.decisionTitle) + '.csv';
        const headers = ['گزینه', ...appData.currentSession.criteria.map(c => `${c.name} (w:${c.weight})`), 'امتیاز نهایی'];
        const rows = calculateResults().map(res => [res.alternativeName, ...appData.currentSession.criteria.map(c => appData.currentSession.scores[`${res.alternativeId}-${c.id}`] || 0), res.totalScore.toFixed(2)].join(','));
        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
    };
    const handleCopyResults = () => {
        const text = calculateResults().map((res, i) => `#${i + 1}: ${res.alternativeName} - امتیاز: ${res.totalScore.toFixed(2)}`).join('\n');
        navigator.clipboard.writeText(text).then(() => { const btn = document.getElementById('copy-results'); btn.textContent = 'کپی شد!'; setTimeout(() => { btn.textContent = 'Copy'; }, 1500); });
    };

    // ===================================================================
    // 5. INITIALIZATION
    // ===================================================================
    loadState();
});
