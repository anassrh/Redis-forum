import { apiRequest } from "./client";

export const registerApi = (payload) => apiRequest("/auth/register", { method: "POST", body: payload });
export const loginApi = (payload) => apiRequest("/auth/login", { method: "POST", body: payload });
export const logoutApi = (token) => apiRequest("/auth/logout", { method: "POST", token });
export const meApi = (token) => apiRequest("/auth/me", { token });
