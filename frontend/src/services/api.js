import axios from "axios";

const API_BASE_URL = "http://127.0.0.1:3001/mysql";

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const login = (credentials) => api.post("/login", credentials);
export const register = (userData) => api.post("/register", userData);

export const getUsers = () => api.get("/users");
export const createUser = (userData) => api.post("/users", userData);
export const updateUser = (id, userData) => api.put(`/users/${id}`, userData);
export const deleteUser = (id) => api.delete(`/users/${id}`);

export default api;
