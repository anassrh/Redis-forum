import { apiRequest } from "./client";

export const postMessageApi = (token, threadId, payload) =>
  apiRequest(`/threads/${threadId}/messages`, { method: "POST", token, body: payload });
export const listMessagesApi = (token, threadId) => apiRequest(`/threads/${threadId}/messages`, { token });
export const likeMessageApi = (token, messageId) =>
  apiRequest(`/messages/${messageId}/like`, { method: "POST", token });
export const unlikeMessageApi = (token, messageId) =>
  apiRequest(`/messages/${messageId}/like`, { method: "DELETE", token });
