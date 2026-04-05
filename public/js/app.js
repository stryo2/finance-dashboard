// Main application controller
const App = {
  currentUser: null,
  currentPage: 'dashboard',

  async init() {
    if (!API.token) {
      this.showLogin();
      return;
    }
    try {
      const data = await API.get('/users/me');
      this.currentUser = data.user;
      this.showApp();
    } catch {
      this.showLogin();
    }
  },

  showLogin() {
    document.getElementById('login-page').classList.remove('hidden');
    document.getElementById('app-page').classList.add('hidden');
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('login-error');
      errEl.classList.add('hidden');
      try {
        const data = await API.post('/auth/login', {
          email: document.getElementById('login-email').value,
          password: document.getElementById('login-password').value,
        });
        API.setToken(data.token);
        this.currentUser = data.user;
        this.showApp();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    });
  },

  showApp() {
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('app-page').classList.remove('hidden');

    // Set user info
    document.getElementById('user-name').textContent = this.currentUser.name;
    document.getElementById('user-role').textContent = this.currentUser.role;

    // Configure nav based on role
    this.setupNav();
    this.navigate('dashboard');
  },

  setupNav() {
    const role = this.currentUser.role;

    // Show/hide nav items based on role
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      const page = item.dataset.page;
      if (page === 'users' && role !== 'admin') {
        item.classList.add('hidden');
      } else if (page === 'dashboard' && role === 'viewer') {
        // Viewers can't access analytics dashboard
        item.classList.add('hidden');
      } else {
        item.classList.remove('hidden');
      }
    });

    // Nav click handlers
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.addEventListener('click', () => this.navigate(item.dataset.page));
    });

    // Logout
    document.getElementById('btn-logout').addEventListener('click', () => {
      API.setToken(null);
      window.location.reload();
    });
  },

  navigate(page) {
    // For viewers, default to records since they can't see dashboard analytics
    if (page === 'dashboard' && this.currentUser.role === 'viewer') {
      page = 'records';
    }

    this.currentPage = page;
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });

    // Hide all pages, show target
    document.querySelectorAll('.page-content').forEach(el => el.classList.add('hidden'));
    document.getElementById(`page-${page}`).classList.remove('hidden');

    // Load page data
    if (page === 'dashboard') Dashboard.load();
    else if (page === 'records') Records.load();
    else if (page === 'users') Users.load();
  },

  showAlert(container, message, type = 'error') {
    const el = document.createElement('div');
    el.className = `alert alert-${type}`;
    el.textContent = message;
    container.prepend(el);
    setTimeout(() => el.remove(), 4000);
  },

  formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  },

  formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  },
};

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
