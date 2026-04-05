const Records = {
  page: 1,
  filters: {},

  async load() {
    this.page = 1;
    this.filters = {};
    this.setupEvents();
    await this.fetch();
  },

  setupEvents() {
    // Only set up once
    if (this._eventsReady) return;
    this._eventsReady = true;

    document.getElementById('btn-apply-filters').addEventListener('click', () => {
      this.page = 1;
      this.filters = {
        type: document.getElementById('filter-type').value,
        category: document.getElementById('filter-category').value,
        date_from: document.getElementById('filter-from').value,
        date_to: document.getElementById('filter-to').value,
        search: document.getElementById('filter-search').value,
      };
      this.fetch();
    });

    document.getElementById('btn-clear-filters').addEventListener('click', () => {
      document.getElementById('filter-type').value = '';
      document.getElementById('filter-category').value = '';
      document.getElementById('filter-from').value = '';
      document.getElementById('filter-to').value = '';
      document.getElementById('filter-search').value = '';
      this.filters = {};
      this.page = 1;
      this.fetch();
    });

    // Add record button (admin only)
    const addBtn = document.getElementById('btn-add-record');
    if (addBtn) {
      addBtn.addEventListener('click', () => this.openModal());
    }

    // Modal form
    document.getElementById('record-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.save();
    });

    document.getElementById('record-modal-close').addEventListener('click', () => this.closeModal());
    document.getElementById('record-modal-cancel').addEventListener('click', () => this.closeModal());
  },

  async fetch() {
    try {
      const params = new URLSearchParams({ page: this.page, limit: 15 });
      Object.entries(this.filters).forEach(([k, v]) => { if (v) params.set(k, v); });

      const data = await API.get(`/records?${params}`);
      this.renderTable(data.records);
      this.renderPagination(data.pagination);
    } catch (err) {
      App.showAlert(document.getElementById('page-records'), err.message);
    }
  },

  renderTable(records) {
    const tbody = document.getElementById('records-tbody');
    const isAdmin = App.currentUser.role === 'admin';

    // Show/hide add button
    const addBtn = document.getElementById('btn-add-record');
    if (addBtn) addBtn.classList.toggle('hidden', !isAdmin);

    if (!records.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted)">No records found</td></tr>';
      return;
    }

    tbody.innerHTML = records.map(r => `
      <tr>
        <td>${App.formatDate(r.date)}</td>
        <td><span class="badge badge-${r.type}">${r.type}</span></td>
        <td>${r.category}</td>
        <td style="font-weight:600;color:${r.type === 'income' ? 'var(--success)' : 'var(--danger)'}">
          ${r.type === 'income' ? '+' : '-'}${App.formatCurrency(r.amount)}
        </td>
        <td>${r.description || '-'}</td>
        <td>${r.created_by}</td>
        <td>
          ${isAdmin ? `
            <button class="btn btn-sm btn-secondary" onclick="Records.openModal(${r.id})">Edit</button>
            <button class="btn btn-sm btn-danger" onclick="Records.remove(${r.id})">Delete</button>
          ` : ''}
        </td>
      </tr>
    `).join('');
  },

  renderPagination(p) {
    const container = document.getElementById('records-pagination');
    if (p.pages <= 1) { container.innerHTML = ''; return; }

    let html = `<button ${p.page <= 1 ? 'disabled' : ''} onclick="Records.goTo(${p.page - 1})">&laquo; Prev</button>`;
    html += `<span>Page ${p.page} of ${p.pages} (${p.total} records)</span>`;
    html += `<button ${p.page >= p.pages ? 'disabled' : ''} onclick="Records.goTo(${p.page + 1})">Next &raquo;</button>`;
    container.innerHTML = html;
  },

  goTo(page) {
    this.page = page;
    this.fetch();
  },

  openModal(id = null) {
    this.editingId = id;
    const modal = document.getElementById('record-modal');
    document.getElementById('record-modal-title').textContent = id ? 'Edit Record' : 'Add Record';

    if (id) {
      // Fetch and populate
      API.get(`/records/${id}`).then(data => {
        const r = data.record;
        document.getElementById('rec-amount').value = r.amount;
        document.getElementById('rec-type').value = r.type;
        document.getElementById('rec-category').value = r.category;
        document.getElementById('rec-date').value = r.date.split('T')[0];
        document.getElementById('rec-description').value = r.description || '';
      });
    } else {
      document.getElementById('record-form').reset();
      document.getElementById('rec-date').value = new Date().toISOString().split('T')[0];
    }

    modal.classList.add('active');
  },

  closeModal() {
    document.getElementById('record-modal').classList.remove('active');
    this.editingId = null;
  },

  async save() {
    const body = {
      amount: parseFloat(document.getElementById('rec-amount').value),
      type: document.getElementById('rec-type').value,
      category: document.getElementById('rec-category').value,
      date: document.getElementById('rec-date').value,
      description: document.getElementById('rec-description').value || undefined,
    };

    try {
      if (this.editingId) {
        await API.put(`/records/${this.editingId}`, body);
      } else {
        await API.post('/records', body);
      }
      this.closeModal();
      this.fetch();
      App.showAlert(document.getElementById('page-records'), 'Record saved successfully', 'success');
    } catch (err) {
      App.showAlert(document.querySelector('#record-modal .modal'), err.message);
    }
  },

  async remove(id) {
    if (!confirm('Are you sure you want to delete this record?')) return;
    try {
      await API.delete(`/records/${id}`);
      this.fetch();
      App.showAlert(document.getElementById('page-records'), 'Record deleted', 'success');
    } catch (err) {
      App.showAlert(document.getElementById('page-records'), err.message);
    }
  },
};
