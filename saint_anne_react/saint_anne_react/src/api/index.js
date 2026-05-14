const BASE = 'http://localhost:3000/api';

function getToken() { return localStorage.getItem('sa_token') || ''; }

export async function apiCall(path, method = 'GET', body = null) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json();
  if (res.status === 401) {
    localStorage.removeItem('sa_token');
    localStorage.removeItem('sa_user');
    window.location.reload();
  }
  return data;
}

export const authApi = {
  login:    (b) => apiCall('/auth/login',    'POST', b),
  register: (b) => apiCall('/auth/register', 'POST', b),
};

export const productsApi = {
  getAll:  ()     => apiCall('/products'),
  create:  (b)    => apiCall('/products',    'POST',   b),
  update:  (id,b) => apiCall(`/products/${id}`, 'PUT', b),
  remove:  (id)   => apiCall(`/products/${id}`, 'DELETE'),
};

export const stockInApi = {
  getAll:  ()     => apiCall('/stock-in'),
  create:  (b)    => apiCall('/stock-in',    'POST',   b),
  update:  (id,b) => apiCall(`/stock-in/${id}`, 'PUT', b),
  remove:  (id)   => apiCall(`/stock-in/${id}`, 'DELETE'),
};

export const stockOutApi = {
  getAll:   ()    => apiCall('/stock-out'),
  create:   (b)   => apiCall('/stock-out',   'POST',   b),
  update:   (id,b)=> apiCall(`/stock-out/${id}`, 'PUT', b),
  remove:   (id)  => apiCall(`/stock-out/${id}`, 'DELETE'),
  balance:  (pid) => apiCall(`/stock-out/balance/${pid}`),
};

export const reportsApi = {
  stockStatus:  (from, to) => apiCall(`/reports/stock-status?from=${from}&to=${to}`),
  transactions: (from, to) => apiCall(`/reports/transactions?from=${from}&to=${to}`),
};
