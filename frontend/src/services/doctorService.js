import { api } from "./api.js";

export const doctorService = {
  async getMySlots() {
    const { data } = await api.get("/doctors/slots/me");
    return data.slots;
  },
  async createMySlot(slot) {
    const { data } = await api.post("/doctors/slots", slot);
    return data.slot;
  },
  async updateMySlot(id, updates) {
    const { data } = await api.patch(`/doctors/slots/${id}`, updates);
    return data.slot;
  },
  async getAppointments() {
    const { data } = await api.get("/doctors/appointments/me");
    return data.appointments;
  },
  async getProfile() {
    const { data } = await api.get("/doctors/profile/me");
    return data.doctor;
  },
  async updateProfile(profile) {
    const { data } = await api.patch("/doctors/profile/me", profile);
    return data.doctor;
  },
  async getLeaveRequests() {
    const { data } = await api.get("/doctors/leave/me");
    return data.leaves;
  },
  async requestLeave(request) {
    const { data } = await api.post("/doctors/leave", request);
    return data.leave;
  },
  async getDashboard() {
    const { data } = await api.get("/doctors/dashboard");
    return data.dashboard;
  },
  async getQueue(date) {
    const { data } = await api.get("/doctors/queue/me", { params: { date } });
    return data;
  },
  async updateAppointmentStatus(appointmentId, status) {
    const { data } = await api.patch(`/doctors/appointments/${appointmentId}/status`, { status });
    return data;
  },
};
