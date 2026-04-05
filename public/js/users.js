const Users = {
  async load() {
    this.setupEvents();
    await this.fetch();
  },

  setupEvents() {
    if (this._eventsReady) return;
    this._eventsReady = true;

    document.getElementById('btn-add-user').addEventListener('click', () => this.openModal());
    document.getElementById('user-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.save();
    });
    document.getElementById('user-modal-close').addEventListener('click', () => this.closeModal());
    document.getElementById('user-modal-cancel').addEventListener('click', () => this.closeModal());
  },

  async fetch() {
    try {
      const data = await API.get('/users');
      this.render(data.users);
    } catch (err) {
      App.showAlert(document.getElementById('page-users'), err.message);
    }
  },

  render(users) {
    const tbody = document.getElementById('users-tbody');
    tbody.innerHTML = users.map(u => `
      <tr>
        <td>${u.id}</td>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td><span class="badge badge-${u.role}">${u.role}</span></td>
        <td><span class="badge badge-${u.is_active ? 'active' : 'inactive'}">${u.is_active ? 'Active' : 'Inactive'}</span></td>
        <td>${App.formatDate(u.created_at)}</td>
        <td>
          <button class="btn btn-sm btn-secondary" onclick="Users.openModal(${u.id})">Edit</button>
          ${u.id !== App.currentUser.id ? `
            <button class="btn btn-sm btn-danger" onclick="Users.remove(${u.id})">Delete</button>
          ` : ''}
        </td>
      </tr>
    `).join('');
  },

  openModal(id = null) {
    this.editingId = id;
    const modal = document.getElementById('user-modal');
    document.getElementById('user-modal-title').textContent = id ? 'Edit User' : 'Add User';

    const pwGroup = document.getElementById('user-pw-group');

    if (id) {
      // Fetch and populate
      API.get(`/users/${id}`).then(data => {
        const u = data.user;
        document.getElementById('usr-name').value = u.name;
        document.getElementById('usr-email').value = u.email;
        document.getElementById('usr-role').value = u.role;
        document.getElementById('usr-active').value = u.is_active ? 'true' : 'false';
      });
      pwGroup.querySelector('label').textContent = 'New Password (leave blank to keep)';
      document.getElementById('usr-password').required = false;
    } else {
      document.getElementById('user-form').reset();
      pwGroup.querySelector('label').textContent = 'Password';
      document.getElementById('usr-password').required = true;
    }

    modal.classList.add('active');
  },

  closeModal() {
    document.getElementById('user-modal').classList.remove('active');
    this.editingId = null;
  },

  async save() {
    try {
      if (this.editingId) {
        const body = {
          name: document.getElementById('usr-name').value,
          email: document.getElementById('usr-email').value,
          role: document.getElementById('usr-role').value,
          is_active: document.getElementById('usr-active').value === 'true',
        };
        const pw = document.getElementById('usr-password').value;
        if (pw) body.password = pw;

        await API.patch(`/users/${this.editingId}`, body);
      } else {
        await API.post('/auth/register', {
          name: document.getElementById('usr-name').value,
          email: document.getElementById('usr-email').value,
          password: document.getElementById('usr-password').value,
          role: document.getElementById('usr-role').value,
        });
      }
      this.closeModal();
      this.fetch();
      App.showAlert(document.getElementById('page-users'), 'User saved successfully', 'success');
    } catch (err) {
      App.showAlert(document.getElementById('page-users'), err.message);
    }
  },

  async remove(id) {
    if (!confirm('Are you sure you want to delete this user?')) return;
    try {
      await API.delete(`/users/${id}`);
      this.fetch();
      App.showAlert(document.getElementById('page-users'), 'User deleted', 'success');
    } catch (err) {
      App.showAlert(document.getElementById('page-users'), err.message);
    }
  },
};
