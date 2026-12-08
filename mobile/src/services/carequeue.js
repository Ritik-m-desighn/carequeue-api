import { api } from "./api";

export const authApi = {
  login: (email, password) =>
    api("/auth/login", { method: "POST", body: { email, password } }),
  register: (name, email, password) =>
    api("/auth/register", { method: "POST", body: { name, email, password } }),
  me: async () => (await api("/auth/me")).user,
  requestPasswordReset: (email) =>
    api("/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (token, password) =>
    api("/auth/reset-password", { method: "POST", body: { token, password } }),
};

export const customerApi = {
  doctors: async () => (await api("/doctors")).doctors || [],
  slots: async (doctorId) =>
    (await api(`/doctors/${doctorId}/slots`)).slots || [],
  book: async (doctorId, slotId) =>
    (
      await api(`/doctors/${doctorId}/book`, {
        method: "POST",
        body: { doctorId, slotId },
      })
    ).booking,
  appointments: async () => (await api("/bookings/my")).bookings || [],
  cancel: (bookingId) =>
    api(`/bookings/${bookingId}/cancel`, { method: "PATCH" }),
  queue: async (bookingId) => (await api(`/bookings/${bookingId}/queue`)).queue,
  reschedule: async (bookingId, slotId) =>
    (
      await api(`/bookings/${bookingId}/reschedule`, {
        method: "PATCH",
        body: { slotId },
      })
    ).booking,
};

export const doctorApi = {
  dashboard: async () => (await api("/doctors/dashboard")).dashboard,
  appointments: async () =>
    (await api("/doctors/appointments/me")).appointments || [],
  slots: async () => (await api("/doctors/slots/me")).slots || [],
  createSlot: async (slot) =>
    (await api("/doctors/slots", { method: "POST", body: slot })).slot,
  updateSlot: async (id, updates) =>
    (await api(`/doctors/slots/${id}`, { method: "PATCH", body: updates }))
      .slot,
  queue: (date) => api("/doctors/queue/me", { query: { date } }),
  updateAppointment: (id, status) =>
    api(`/doctors/appointments/${id}/status`, {
      method: "PATCH",
      body: { status },
    }),
  profile: async () => (await api("/doctors/profile/me")).doctor,
  updateProfile: async (profile) =>
    (await api("/doctors/profile/me", { method: "PATCH", body: profile }))
      .doctor,
  leaves: async () => (await api("/doctors/leave/me")).leaves || [],
  requestLeave: async (request) =>
    (await api("/doctors/leave", { method: "POST", body: request })).leave,
};

export const adminApi = {
  dashboard: async () => (await api("/admin/dashboard")).dashboard,
  doctors: async () => (await api("/admin/doctors")).doctors || [],
  createDoctor: async (doctor) =>
    (await api("/admin/doctors", { method: "POST", body: doctor })).doctor,
  updateDoctor: async (id, updates) =>
    (await api(`/admin/doctors/${id}`, { method: "PATCH", body: updates }))
      .doctor,
  setDoctorActive: (id, isActive) =>
    api(`/admin/doctors/${id}/status`, { method: "PATCH", body: { isActive } }),
  slots: async (filters) =>
    (await api("/admin/slots", { query: filters })).slots || [],
  bookings: async (filters) =>
    (await api("/admin/bookings", { query: filters })).bookings || [],
  cancelBooking: (id) =>
    api(`/admin/bookings/${id}/cancel`, { method: "PATCH" }),
  leaves: async () => (await api("/admin/leaves")).leaves || [],
  reviewLeave: (id, status) =>
    api(`/admin/leaves/${id}/review`, { method: "PATCH", body: { status } }),
};

export const notificationApi = {
  list: async () => api("/notifications"),
  markRead: async (id) => api(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: async () => api("/notifications/read-all", { method: "PATCH" }),
};
