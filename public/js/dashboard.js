const Dashboard = {
  async load() {
    try {
      const [summary, breakdown, trends, recent] = await Promise.all([
        API.get('/dashboard/summary'),
        API.get('/dashboard/category-breakdown'),
        API.get('/dashboard/monthly-trends?months=6'),
        API.get('/dashboard/recent-activity?limit=5'),
      ]);

      this.renderSummary(summary);
      this.renderCategoryBreakdown(breakdown.breakdown);
      this.renderMonthlyTrends(trends.trends);
      this.renderRecentActivity(recent.records);
    } catch (err) {
      App.showAlert(document.getElementById('page-dashboard'), err.message);
    }
  },

  renderSummary(s) {
    document.getElementById('stat-income').textContent = App.formatCurrency(s.total_income);
    document.getElementById('stat-expenses').textContent = App.formatCurrency(s.total_expenses);
    document.getElementById('stat-balance').textContent = App.formatCurrency(s.net_balance);
    document.getElementById('stat-records').textContent = s.total_records;
  },

  renderCategoryBreakdown(data) {
    const container = document.getElementById('category-chart');
    if (!data.length) {
      container.innerHTML = '<p style="color:var(--text-muted)">No data</p>';
      return;
    }

    const max = Math.max(...data.map(d => parseFloat(d.total)));
    container.innerHTML = data.map(d => {
      const pct = max > 0 ? (parseFloat(d.total) / max * 100) : 0;
      return `
        <div class="chart-bar-row">
          <span class="chart-bar-label">${d.category}</span>
          <div class="chart-bar-track">
            <div class="chart-bar-fill ${d.type}" style="width:${Math.max(pct, 8)}%">
              ${App.formatCurrency(d.total)}
            </div>
          </div>
          <span class="badge badge-${d.type}">${d.type}</span>
        </div>`;
    }).join('');
  },

  renderMonthlyTrends(data) {
    const container = document.getElementById('trends-chart');
    if (!data.length) {
      container.innerHTML = '<p style="color:var(--text-muted)">No data</p>';
      return;
    }

    const max = Math.max(...data.flatMap(d => [d.income, d.expenses]));
    container.innerHTML = data.map(d => `
      <div style="margin-bottom:1rem">
        <div style="font-weight:600;font-size:0.85rem;margin-bottom:0.35rem">${d.month}</div>
        <div class="chart-bar-row">
          <span class="chart-bar-label">Income</span>
          <div class="chart-bar-track">
            <div class="chart-bar-fill income" style="width:${max > 0 ? Math.max(d.income/max*100,5) : 0}%">
              ${App.formatCurrency(d.income)}
            </div>
          </div>
        </div>
        <div class="chart-bar-row" style="margin-top:0.25rem">
          <span class="chart-bar-label">Expenses</span>
          <div class="chart-bar-track">
            <div class="chart-bar-fill expense" style="width:${max > 0 ? Math.max(d.expenses/max*100,5) : 0}%">
              ${App.formatCurrency(d.expenses)}
            </div>
          </div>
        </div>
      </div>
    `).join('');
  },

  renderRecentActivity(records) {
    const tbody = document.getElementById('recent-tbody');
    if (!records.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No records</td></tr>';
      return;
    }
    tbody.innerHTML = records.map(r => `
      <tr>
        <td>${App.formatDate(r.date)}</td>
        <td>${r.category}</td>
        <td><span class="badge badge-${r.type}">${r.type}</span></td>
        <td style="font-weight:600;color:${r.type === 'income' ? 'var(--success)' : 'var(--danger)'}">
          ${r.type === 'income' ? '+' : '-'}${App.formatCurrency(r.amount)}
        </td>
        <td>${r.description || '-'}</td>
      </tr>
    `).join('');
  },
};
