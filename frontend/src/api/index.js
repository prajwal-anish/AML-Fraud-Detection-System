import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:8000' });

api.interceptors.request.use(cfg => {
  const tok = localStorage.getItem('aml_tok');
  if (tok) cfg.headers.Authorization = `Bearer ${tok}`;
  return cfg;
});

api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) {
    localStorage.clear();
    window.location.href = '/login';
  }
  return Promise.reject(err);
});

export const authAPI = {
  login: (u, p) => {
    const fd = new URLSearchParams();
    fd.append('username', u); fd.append('password', p);
    return api.post('/auth/login', fd, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
  }
};

export const dashAPI   = { kpis: () => api.get('/dashboard/kpis'), charts: () => api.get('/dashboard/charts') };
export const txnAPI    = { list: (p, l, r) => api.get('/transactions', { params: { page:p, limit:l, risk_level:r } }), predict: t => api.post('/predict', t) };
export const netAPI    = { graph: () => api.get('/network-graph') };
export const alertsAPI = { list: () => api.get('/alerts') };
export const shapAPI   = { explain: id => api.get(`/shap/${id}`) };

export default api;