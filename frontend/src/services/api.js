import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("carequeue_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("carequeue_token");
      localStorage.removeItem("carequeue_user");
    }
    return Promise.reject(error);
  },
);

export const getApiError = (error) =>
  error.response?.data?.message ||
  (error.request
    ? "Unable to reach the server. Check that the backend is running."
    : "Something went wrong. Please try again.");
