document.addEventListener('DOMContentLoaded', () => {

    // گرفتن المان‌های اصلی از DOM
    const addCriterionBtn = document.getElementById('add-criterion-btn');
    const addAlternativeBtn = document.getElementById('add-alternative-btn');
    const generateTableBtn = document.getElementById('generate-table-btn');
    const criteriaContainer = document.getElementById('criteria-container');
    const alternativesContainer = document.getElementById('alternatives-container');
    const matrixContainer = document.getElementById('matrix-container');
    const resultsContainer = document.getElementById('results-container');

    // افزودن یک معیار جدید
    addCriterionBtn.addEventListener('click', () => {
        const newCriterion = document.createElement('div');
        newCriterion.className = 'criterion-item';
        newCriterion.innerHTML = `
            <input type="text" placeholder="نام معیار" class="criterion-name">
            <input type="number" placeholder="وزن (۱-۱۰)" class="criterion-weight" min="1" max="10">
        `;
        criteriaContainer.appendChild(newCriterion);
    });

    // افزودن یک گزینه جدید
    addAlternativeBtn.addEventListener('click', () => {
        const newAlternative = document.createElement('div');
        newAlternative.className = 'alternative-item';
        newAlternative.innerHTML = `
            <input type="text" placeholder="نام گزینه" class="alternative-name">
        `;
        alternativesContainer.appendChild(newAlternative);
    });

    // ساخت جدول و انجام محاسبات
    generateTableBtn.addEventListener('click', () => {
        const criteria = Array.from(document.querySelectorAll('.criterion-item')).map(c => ({
            name: c.querySelector('.criterion-name').value,
            weight: parseInt(c.querySelector('.criterion-weight').value)
        }));

        const alternatives = Array.from(document.querySelectorAll('.alternative-item')).map(a => 
            a.querySelector('.alternative-name').value
        );

        // اعتبارسنجی ورودی‌ها
        if (criteria.some(c => !c.name || isNaN(c.weight)) || alternatives.some(a => !a)) {
            alert('لطفاً تمام نام‌ها و وزن‌ها را به درستی وارد کنید.');
            return;
        }

        // ساخت HTML جدول
        let tableHTML = `
            <table>
                <thead>
                    <tr>
                        <th>معیار</th>
                        <th>وزن</th>
                        ${alternatives.map(alt => `<th>${alt}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
        `;

        criteria.forEach((criterion, cIndex) => {
            tableHTML += `
                <tr>
                    <td>${criterion.name}</td>
                    <td>${criterion.weight}</td>
                    ${alternatives.map((alt, aIndex) => `
                        <td>
                            <input type="number" class="score-input" min="1" max="10" data-criterion="${cIndex}" data-alternative="${aIndex}">
                        </td>
                    `).join('')}
                </tr>
            `;
        });

        tableHTML += `
                </tbody>
            </table>
            <button id="calculate-btn" class="btn-primary" style="margin-top: 15px;">محاسبه نتایج</button>
        `;
        matrixContainer.innerHTML = tableHTML;
        resultsContainer.innerHTML = ''; // پاک کردن نتایج قبلی

        // افزودن event listener برای دکمه محاسبه که به تازگی ساخته شده
        document.getElementById('calculate-btn').addEventListener('click', () => {
            calculateResults(criteria, alternatives);
        });
    });

    // فانکشن اصلی محاسبه نتایج
    function calculateResults(criteria, alternatives) {
        const scores = Array.from(document.querySelectorAll('.score-input'));
        const results = alternatives.map((alt, aIndex) => {
            let totalScore = 0;
            criteria.forEach((criterion, cIndex) => {
                const scoreInput = scores.find(s => 
                    s.dataset.criterion == cIndex && s.dataset.alternative == aIndex
                );
                const score = scoreInput ? parseInt(scoreInput.value) : 0;
                if (!isNaN(score) && !isNaN(criterion.weight)) {
                    totalScore += score * criterion.weight;
                }
            });
            return { name: alt, score: totalScore };
        });

        // مرتب‌سازی نتایج از بیشترین امتیاز به کمترین
        results.sort((a, b) => b.score - a.score);

        // نمایش نتایج
        let resultsHTML = '<h2>نتایج نهایی</h2>';
        results.forEach((result, index) => {
            resultsHTML += `
                <div class="result-item">
                    <span class="rank">رتبه ${index + 1}: ${result.name}</span>
                    <span class="score">امتیاز: ${result.score}</span>
                </div>
            `;
        });
        resultsContainer.innerHTML = resultsHTML;
    }
});
