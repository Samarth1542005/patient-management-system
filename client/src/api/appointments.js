import axiosInstance from "./axiosInstance";

export const getAvailability = (doctorId, start, signal) =>
  axiosInstance.get("/appointments/availability", { params: { doctorId, start }, signal });
export const bookAppointment = (data) => axiosInstance.post("/appointments", data);
export const getMyAppointments = () => axiosInstance.get("/appointments/my");
export const getDoctorAppointments = (params) => axiosInstance.get("/appointments", { params });
export const updateAppointmentStatus = (id, data) => axiosInstance.patch(`/appointments/${id}/status`, data);
export const cancelAppointment = (id) => axiosInstance.patch(`/appointments/${id}/cancel`);
export const suggestSlots = (id, data) => axiosInstance.post(`/appointments/${id}/suggest-slots`, data);
export const acceptSlot = (id, date) => axiosInstance.patch(`/appointments/${id}/accept-slot`, { date });
export const resendSuggestions = id => axiosInstance.post(`/appointments/${id}/resend-suggestions`);
