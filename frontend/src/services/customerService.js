import { api } from "./api.js";

export const customerService = {
  async getMyBookings() {
    const { data } = await api.get("/bookings/my");
    return data.bookings;
  },
  async getBooking(bookingId) {
    const { data } = await api.get(`/bookings/${bookingId}`);
    return data.booking;
  },
  async rescheduleBooking(bookingId, slotId) {
    const { data } = await api.patch(`/bookings/${bookingId}/reschedule`, { slotId });
    return data.booking;
  },
  async getQueueStatus(bookingId) {
    const { data } = await api.get(`/bookings/${bookingId}/queue`);
    return data.queue;
  },
  async cancelBooking(bookingId) {
    const { data } = await api.patch(`/bookings/${bookingId}/cancel`);
    return data;
  },
  async getDoctors() {
    const { data } = await api.get("/doctors");
    return data.doctors;
  },
  async getAvailableSlots(doctorId) {
    const { data } = await api.get(`/doctors/${doctorId}/slots`);
    return data.slots;
  },
  async bookAppointment(doctorId, slotId) {
    const { data } = await api.post(`/doctors/${doctorId}/book`, { doctorId, slotId });
    return data.booking;
  },
};
