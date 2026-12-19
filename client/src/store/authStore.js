import { create } from "zustand";

function readSession() {
  const token = localStorage.getItem("token");
  let user;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    // A partially written session should allow a fresh sign-in.
  }
  if (token && ["DOCTOR", "PATIENT"].includes(user?.role)) {
    return { token, user, isAuthenticated: true };
  }
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  return { token: null, user: null, isAuthenticated: false };
}

const useAuthStore = create((set) => ({
  ...readSession(),

  setAuth: (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    set({ token, user, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    set({ token: null, user: null, isAuthenticated: false });
  },

  updateUser: (user) => {
    localStorage.setItem("user", JSON.stringify(user));
    set({ user });
  },
}));

export default useAuthStore;