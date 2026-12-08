import { api } from "./api.js";

export const authService = {
  async login(credentials) {
    const { data } = await api.post("/auth/login", credentials);
    return data;
  },
  async register(customer) {
    const { data } = await api.post("/auth/register", customer);
    return data;
  },
  async me() {
    const { data } = await api.get("/auth/me");
    return data.user;
  },
  async requestPasswordReset(email) {
    const { data } = await api.post("/auth/forgot-password", { email });
    return data;
  },
  async resetPassword(token, password) {
    const { data } = await api.post("/auth/reset-password", { token, password });
    return data;
  },
};
