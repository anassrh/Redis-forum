import { apiRequest, getApiBaseUrl } from "./client";

export const onlineUsersApi = (token) => apiRequest("/users/online", { token });

export function notificationsStreamUrl(token) {
  return `${getApiBaseUrl()}/notifications/stream?token=${encodeURIComponent(token)}`;
}
