import { api } from "./api.js";

export const adminService = {
  async getDashboard() {
    const { data } = await api.get("/admin/dashboard");
    return data.dashboard;
  },
  async getDoctors() {
    const { data } = await api.get("/admin/doctors");
    return data.doctors;
  },
  async createDoctor(doctor) {
    const { data } = await api.post("/admin/doctors", doctor);
    return data.doctor;
  },
  async updateDoctor(id, updates) {
    const { data } = await api.patch(`/admin/doctors/${id}`, updates);
    return data.doctor;
  },
  async setDoctorAccountActive(id, isActive) {
    const { data } = await api.patch(`/admin/doctors/${id}/status`, { isActive });
    return data.user;
  },
  async getSlots(filters = {}) {
    const { data } = await api.get("/admin/slots", { params: filters });
    return data.slots;
  },
  async getBookings(filters = {}) {
    const { data } = await api.get("/admin/bookings", { params: filters });
    return data.bookings;
  },
  async cancelBooking(id) {
    const { data } = await api.patch(`/admin/bookings/${id}/cancel`);
    return data.booking;
  },
  async getLeaveRequests() {
    const { data } = await api.get("/admin/leaves");
    return data.leaves;
  },
  async reviewLeaveRequest(id, status) {
    const { data } = await api.patch(`/admin/leaves/${id}/review`, { status });
    return data;
  },
};
