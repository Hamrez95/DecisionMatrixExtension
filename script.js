document.addEventListener('DOMContentLoaded', () => {

    // ===================================================================
    // 1. STATE MANAGEMENT & CORE LOGIC
    // ===================================================================
    let state = {
        criteria: [], // { id, name, weight }
        alternatives: [], // { id, name }
        scores: {}, // { 'altId-critId': score }
    };

    const dom = {
        criteriaList: document.getElementById('criteria-list'),
        alternativesList: document.getElementById('alternatives-list'),
        scoreMatrixContainer: document.getElementById('score-matrix-container'),
        resultsContainer: document.getElementById('results-container'),
        app: document.getElementById('app'),
    };

    const saveState = () => chrome.storage.local.set({ decisionMatrixState: state });
    const loadState = () => {
        chrome.storage.local.get('decisionMatrixState', (data) => {
            if (data.decisionMatrixState) {
                state = data.decisionMatrixState;
            }
            render();
        });
    };

    const calculateResults = () => {
        return state.alternatives.map(alt => {
            const totalScore = state.criteria.reduce((sum, crit) => {
                const score = state.scores[`${alt.id}-${crit.id}`] || 0;
                return sum + (score * (crit.weight || 0));
            }, 0);
            return {
                alternativeId: alt.id,
                alternativeName: alt.name,
                totalScore: totalScore
            };
        }).sort((a, b) => b.totalScore - a.totalScore);
    };

    // ===================================================================
    // 2. RENDERING FUNCTIONS (SMART & TARGETED)
    // ===================================================================
    const renderCriteria = () => {
        dom.criteriaList.innerHTML = state.criteria.map(c => `
            <div class="list-item" data-id="${c.id}">
                <input type="text" class="name-input" data-action="edit-criterion-name" value="${c.name}" placeholder="نام معیار...">
                <input type="number" class="weight-input" data-action="edit-criterion-weight" value="${c.weight}" min="1" max="10" title="وزن (۱ تا ۱۰)">
                <button class="delete-btn" data-action="delete-criterion" title="حذف معیار">&times;</button>
            </div>
        `).join('');
    };

    const renderAlternatives = () => {
        dom.alternativesList.innerHTML = state.alternatives.map(a => `
            <div class="list-item" data-id="${a.id}">
                <input type="text" class="name-input" data-action="edit-alternative-name" value="${a.name}" placeholder="نام گزینه...">
                <button class="delete-btn" data-action="delete-alternative" title="حذف گزینه">&times;</button>
            </div>
        `).join('');
    };

    const renderScoreMatrix = () => {
        if (state.criteria.length === 0 || state.alternatives.length === 0) {
            dom.scoreMatrixContainer.innerHTML = `<p class="placeholder">برای نمایش ماتریس، حداقل یک معیار و یک گزینه اضافه کنید.</p>`;
            return;
        }

        let html = '<table><thead><tr><th>گزینه / معیار</th>';
        html += state.criteria.map(c => `<th>${c.name} (w: ${c.weight})</th>`).join('');
        html += '</tr></thead><tbody>';

        html += state.alternatives.map(alt => `
            <tr>
                <td>${alt.name}</td>
                ${state.criteria.map(crit => `
                    <td>
                        <input type="number" class="score-input" min="1" max="10" 
                               value="${state.scores[`${alt.id}-${crit.id}`] || ''}"
                               data-action="edit-score"
                               data-alt-id="${alt.id}" 
                               data-crit-id="${crit.id}"
                               placeholder="۱-۱۰">
                    </td>
                `).join('')}
            </tr>
        `).join('');

        html += '</tbody></table>';
        dom.scoreMatrixContainer.innerHTML = html;
    };

    const renderResults = () => {
        if (state.alternatives.length === 0) {
             dom.resultsContainer.innerHTML = `<p class="placeholder">نتایج پس از امتیازدهی در اینجا نمایش داده می‌شوند.</p>`;
             return;
        }
        
        const finalResults = calculateResults();
        dom.resultsContainer.innerHTML = finalResults.map((res, index) => `
            <div class="result-item ${index === 0 && res.totalScore > 0 ? 'winner' : ''}">
                <span class="rank">#${index + 1}</span>
                <span class="name">${res.alternativeName}</span>
                <span class="score">${res.totalScore.toFixed(2)}</span>
            </div>
        `).join('');
    };

    const render = () => {
        renderCriteria();
        renderAlternatives();
        renderScoreMatrix();
        renderResults();
        saveState();
    };
    
    // Partial render for non-structural changes to prevent focus loss
    const partialRender = ({ matrix = false, results = false }) => {
        if (matrix) renderScoreMatrix();
        if (results) renderResults();
        saveState();
    };

    // ===================================================================
    // 3. EVENT HANDLING (USING EVENT DELEGATION)
    // ===================================================================
    dom.app.addEventListener('click', (e) => {
        const action = e.target.dataset.action || e.target.id;
        const id = e.target.closest('.list-item')?.dataset.id;

        switch (action) {
            case 'add-criteria':
                state.criteria.push({ id: `c_${Date.now()}`, name: 'معیار جدید', weight: 5 });
                render();
                break;
            case 'add-alternative':
                state.alternatives.push({ id: `a_${Date.now()}`, name: 'گزینه جدید' });
                render();
                break;
            case 'delete-criterion':
                state.criteria = state.criteria.filter(c => c.id !== id);
                render();
                break;
            case 'delete-alternative':
                state.alternatives = state.alternatives.filter(a => a.id !== id);
                render();
                break;
            case 'export-csv':
                handleExportCsv();
                break;
            case 'copy-results':
                handleCopyResults();
                break;
        }
    });

    dom.app.addEventListener('input', (e) => {
        const action = e.target.dataset.action;
        const id = e.target.closest('.list-item')?.dataset.id;

        switch (action) {
            case 'edit-criterion-name': {
                const criterion = state.criteria.find(c => c.id === id);
                if (criterion) criterion.name = e.target.value;
                partialRender({ matrix: true, results: true });
                break;
            }
            case 'edit-criterion-weight': {
                const criterion = state.criteria.find(c => c.id === id);
                if (criterion) criterion.weight = parseInt(e.target.value, 10) || 0;
                partialRender({ matrix: true, results: true });
                break;
            }
            case 'edit-alternative-name': {
                const alternative = state.alternatives.find(a => a.id === id);
                if (alternative) alternative.name = e.target.value;
                partialRender({ matrix: true, results: true });
                break;
            }
            case 'edit-score': {
                const { altId, critId } = e.target.dataset;
                const scoreKey = `${altId}-${critId}`;
                const value = parseInt(e.target.value, 10);
                if (!isNaN(value)) state.scores[scoreKey] = value;
                else delete state.scores[scoreKey];
                partialRender({ results: true }); // Only re-render results
                break;
            }
        }
    });

    // ===================================================================
    // 4. ACTION HANDLERS
    // ===================================================================
    const handleExportCsv = () => {
        const headers = ['گزینه', ...state.criteria.map(c => `${c.name} (w:${c.weight})`), 'امتیاز نهایی'];
        const rows = calculateResults().map(res => {
            const scores = state.criteria.map(c => state.scores[`${res.alternativeId}-${c.id}`] || 0);
            return [res.alternativeName, ...scores, res.totalScore.toFixed(2)].join(',');
        });
        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'decision-matrix-results.csv';
        link.click();
    };

    const handleCopyResults = () => {
        const text = calculateResults().map((res, i) => `#${i + 1}: ${res.alternativeName} - امتیاز: ${res.totalScore.toFixed(2)}`).join('\n');
        navigator.clipboard.writeText(text).then(() => {
           const btn = document.getElementById('copy-results');
           const originalText = btn.textContent;
           btn.textContent = 'کپی شد!';
           btn.style.backgroundColor = 'var(--success-color)';
           setTimeout(() => {
               btn.textContent = originalText;
               btn.style.backgroundColor = '';
           }, 1500);
        });
    };

    // ===================================================================
    // 5. INITIALIZATION
    // ===================================================================
    loadState();
});
