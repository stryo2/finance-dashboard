// Central API client
const API = {
  token: localStorage.getItem('token'),

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  },

  async request(method, path, body = null) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (this.token) {
      opts.headers['Authorization'] = `Bearer ${this.token}`;
    }
    if (body) {
      opts.body = JSON.stringify(body);
    }

    const res = await fetch(`/api${path}`, opts);
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401) {
        this.setToken(null);
        window.location.reload();
      }
      throw new Error(data.error || data.message || 'Request failed');
    }
    return data;
  },

  get(path)        { return this.request('GET', path); },
  post(path, body) { return this.request('POST', path, body); },
  put(path, body)  { return this.request('PUT', path, body); },
  patch(path, body){ return this.request('PATCH', path, body); },
  delete(path)     { return this.request('DELETE', path); },
};
