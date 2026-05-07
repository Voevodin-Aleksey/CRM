// chart.js - Графики для CRM

async function createSalesChart() {
    const ctx = document.getElementById('salesChart');
    if (!ctx) return;
    
    try {
        const response = await fetch('http://localhost:3001/api/stats/sales');
        const data = await response.json();
        
        // Убедимся, что data - это массив
        let chartData = Array.isArray(data) ? data : [];
        
        if (chartData.length === 0) {
            chartData = [
                { month: 'Янв', total: 150000 },
                { month: 'Фев', total: 200000 },
                { month: 'Мар', total: 300000 },
                { month: 'Апр', total: 250000 }
            ];
        }
        
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: chartData.map(d => d.month),
                datasets: [{
                    label: 'Продажи (₽)',
                    data: chartData.map(d => d.total),
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#fff',
                    pointRadius: 5,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { 
                    legend: { labels: { color: '#fff' } },
                    tooltip: { 
                        callbacks: { 
                            label: function(context) { 
                                return context.raw.toLocaleString() + ' ₽'; 
                            } 
                        } 
                    }
                },
                scales: {
                    y: { 
                        grid: { color: 'rgba(255,255,255,0.1)' }, 
                        ticks: { color: '#fff', callback: function(value) { return value.toLocaleString() + ' ₽'; } }
                    },
                    x: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#fff' } }
                }
            }
        });
    } catch (error) {
        console.error('Ошибка загрузки данных для графика:', error);
        // Показываем демо-данные при ошибке
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Янв', 'Фев', 'Мар', 'Апр'],
                datasets: [{
                    label: 'Продажи (₽)',
                    data: [150000, 200000, 300000, 250000],
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#fff' } } },
                scales: { y: { ticks: { color: '#fff' } }, x: { ticks: { color: '#fff' } } }
            }
        });
    }
}

// chart.js - исправленная версия

async function createReportCharts() {
    console.log('createReportCharts вызвана');
    
    // 1. График динамики продаж
    const trendCtx = document.getElementById('salesTrendChart');
    if (trendCtx) {
        try {
            const response = await fetch('http://localhost:3001/api/stats/sales');
            const data = await response.json();
            let chartData = Array.isArray(data) ? data : [];
            if (chartData.length === 0) {
                chartData = [{ month: 'Янв', total: 150000 }, { month: 'Фев', total: 200000 }, { month: 'Мар', total: 300000 }, { month: 'Апр', total: 250000 }];
            }
            new Chart(trendCtx, {
                type: 'line',
                data: { labels: chartData.map(d => d.month), datasets: [{ label: 'Выручка (₽)', data: chartData.map(d => d.total), borderColor: '#667eea', backgroundColor: 'rgba(102, 126, 234, 0.1)', borderWidth: 3, fill: true, tension: 0.4 }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#fff' } } }, scales: { y: { ticks: { color: '#fff' } }, x: { ticks: { color: '#fff' } } } }
            });
        } catch (error) {
            console.error('Ошибка динамики продаж:', error);
        }
    }
    
    // 2. Воронка продаж
    const funnelCtx = document.getElementById('funnelChart');
    if (funnelCtx) {
        try {
            const response = await fetch('http://localhost:3001/api/stats/funnel');
            const data = await response.json();
            new Chart(funnelCtx, {
                type: 'bar',
                data: {
                    labels: ['Новые лиды', 'Квалификация', 'Переговоры', 'Сделка'],
                    datasets: [{
                        label: 'Количество',
                        data: [data.new || 0, data.qualification || 0, data.negotiation || 0, data.closed || 0],
                        backgroundColor: ['#3498db', '#9b59b6', '#e67e22', '#2ecc71'],
                        borderRadius: 8
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { labels: { color: '#fff' } } },
                    scales: { y: { ticks: { color: '#fff', stepSize: 1 } }, x: { ticks: { color: '#fff' } } }
                }
            });
            console.log('Воронка продаж создана');
        } catch (error) {
            console.error('Ошибка воронки:', error);
        }
    }
    
    // 3. Распределение выручки по менеджерам
    const managerCtx = document.getElementById('managerChart');
    if (managerCtx) {
        try {
            const response = await fetch('http://localhost:3001/api/stats/managers');
            const data = await response.json();
            new Chart(managerCtx, {
                type: 'doughnut',
                data: {
                    labels: data.map(m => m.name),
                    datasets: [{
                        data: data.map(m => parseFloat(m.total)),
                        backgroundColor: ['#667eea', '#f093fb', '#fa709a', '#4facfe', '#43e97b'],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom', labels: { color: '#fff' } },
                        tooltip: { callbacks: { label: function(context) { return context.label + ': ' + context.raw.toLocaleString() + ' ₽'; } } }
                    }
                }
            });
            console.log('График менеджеров создан');
        } catch (error) {
            console.error('Ошибка менеджеров:', error);
        }
    }
    
    // 4. Рейтинг менеджеров
    await loadManagerRating();
    
    // 5. Топ клиентов
    await loadTopClients();
    
    // 6. Отчет по конверсии
    await loadConversionReport();
}

// Рейтинг менеджеров
async function loadManagerRating() {
    const ratingContainer = document.getElementById('managerRating');
    if (!ratingContainer) {
        console.log('managerRating не найден');
        return;
    }
    
    try {
        const response = await fetch('http://localhost:3001/api/stats/managers');
        const managers = await response.json();
        
        if (!managers || managers.length === 0) {
            ratingContainer.innerHTML = '<div class="empty-data">Нет данных</div>';
            return;
        }
        
        const maxTotal = Math.max(...managers.map(m => parseFloat(m.total) || 0));
        
        ratingContainer.innerHTML = '';
        
        managers.forEach(manager => {
            const total = parseFloat(manager.total) || 0;
            const percent = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
            
            const ratingItem = document.createElement('div');
            ratingItem.className = 'rating-item';
            ratingItem.innerHTML = `
                <div class="rating-name">${manager.name}</div>
                <div class="rating-bar">
                    <div class="rating-fill" style="width: ${percent}%">${(total / 1000).toFixed(0)}K</div>
                </div>
                <div class="rating-value">${total.toLocaleString()} ₽</div>
            `;
            ratingContainer.appendChild(ratingItem);
        });
        console.log('Рейтинг менеджеров загружен');
    } catch (error) {
        console.error('Ошибка рейтинга менеджеров:', error);
        ratingContainer.innerHTML = '<div class="empty-data">Ошибка загрузки</div>';
    }
}

// Топ клиентов
async function loadTopClients() {
    const topClientsTable = document.getElementById('topClientsTable');
    if (!topClientsTable) {
        console.log('topClientsTable не найден');
        return;
    }
    
    try {
        const dealsResponse = await fetch('http://localhost:3001/api/deals');
        const deals = await dealsResponse.json();
        
        const companyTotals = {};
        deals.forEach(deal => {
            const companyName = deal.company_name;
            if (companyName && companyName !== 'null' && companyName !== 'undefined') {
                if (!companyTotals[companyName]) companyTotals[companyName] = 0;
                companyTotals[companyName] += parseFloat(deal.amount) || 0;
            }
        });
        
        const totalAmount = Object.values(companyTotals).reduce((a, b) => a + b, 0);
        const topCompanies = Object.entries(companyTotals)
            .map(([name, total]) => ({ name, total }))
            .sort((a, b) => b.total - a.total)
            .slice(0, 5);
        
        if (topCompanies.length === 0) {
            topClientsTable.innerHTML = '<tr><td colspan="3" class="empty-data">Нет данных о сделках</td></tr>';
            return;
        }
        
        topClientsTable.innerHTML = '';
        topCompanies.forEach(company => {
            const percent = totalAmount > 0 ? ((company.total / totalAmount) * 100).toFixed(1) : 0;
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${company.name}</strong></td>
                <td>${company.total.toLocaleString()} ₽</td>
                <td>${percent}%</td>
            `;
            topClientsTable.appendChild(row);
        });
        console.log('Топ клиентов загружен');
    } catch (error) {
        console.error('Ошибка топ клиентов:', error);
        topClientsTable.innerHTML = '<tr><td colspan="3" class="empty-data">Ошибка загрузки</td></tr>';
    }
}

// Отчет по конверсии
async function loadConversionReport() {
    const conversionContainer = document.getElementById('conversionStats');
    if (!conversionContainer) {
        console.log('conversionStats не найден');
        return;
    }
    
    try {
        const response = await fetch('http://localhost:3001/api/stats/funnel');
        const data = await response.json();
        
        const stages = [
            { name: 'Лиды → Квалификация', from: data.new || 0, to: data.qualification || 0, color: '#3498db' },
            { name: 'Квалификация → Переговоры', from: data.qualification || 0, to: data.negotiation || 0, color: '#9b59b6' },
            { name: 'Переговоры → Сделка', from: data.negotiation || 0, to: data.closed || 0, color: '#e67e22' },
            { name: 'Общая конверсия', from: data.new || 0, to: data.closed || 0, color: 'linear-gradient(90deg, #667eea, #764ba2)' }
        ];
        
        conversionContainer.innerHTML = '';
        
        stages.forEach(stage => {
            const percent = stage.from > 0 ? ((stage.to / stage.from) * 100).toFixed(1) : 0;
            const conversionItem = document.createElement('div');
            conversionItem.className = 'conversion-item';
            conversionItem.innerHTML = `
                <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                    <span>${stage.name}</span>
                    <span style="font-weight: 600;">${stage.from} → ${stage.to} (${percent}%)</span>
                </div>
                <div class="stage-bar">
                    <div class="stage-fill" style="width: ${percent}%; background: ${stage.color};">${percent}%</div>
                </div>
            `;
            conversionContainer.appendChild(conversionItem);
        });
        console.log('Отчет по конверсии загружен');
    } catch (error) {
        console.error('Ошибка конверсии:', error);
        conversionContainer.innerHTML = '<div class="error-message">Ошибка загрузки данных</div>';
    }
}

// Экспортируем функции
window.createReportCharts = createReportCharts;
window.loadManagerRating = loadManagerRating;
window.loadTopClients = loadTopClients;
window.loadConversionReport = loadConversionReport;