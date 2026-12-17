  import axios from 'axios';

  const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  api.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('token');
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
    (error) => Promise.reject(error)
  );

  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        const currentToken = localStorage.getItem('token');
        const requestHeaders = error.config?.headers;
        const requestAuthorization = requestHeaders?.get
          ? requestHeaders.get('Authorization')
          : requestHeaders?.Authorization || requestHeaders?.authorization;

        if (currentToken && requestAuthorization === `Bearer ${currentToken}`) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.dispatchEvent(new Event('staffsync:auth-expired'));
        }
      }
      return Promise.reject(error);
    }
  );

  export default api;
