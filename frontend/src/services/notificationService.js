import { api } from "./api.js";

export const notificationService = {
  async getMine() {
    const { data } = await api.get("/notifications");
    return data;
  },
  async markRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data.notification;
  },
  async markAllRead() {
    const { data } = await api.patch("/notifications/read-all");
    return data;
  },
};
