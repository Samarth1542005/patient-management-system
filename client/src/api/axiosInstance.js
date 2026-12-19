import axios from "axios";

const axiosInstance = axios.create({
  baseURL: import.meta.env.DEV ? "/api" : (import.meta.env.VITE_API_URL || "http://localhost:8000/api"),
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor — attach token automatically
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token && !config.publicAuth) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle token expiry
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // A failed sign-in must stay on the form. Permission denials on individual
    // resources also do not mean that the current session has expired.
    const token = localStorage.getItem("token");
    const sentToken = error.config?.headers?.Authorization;
    if (error.response?.status === 401 && token && sentToken === `Bearer ${token}`) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;