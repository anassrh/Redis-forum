import { apiRequest } from "./client";

export const createThreadApi = (token, payload) => apiRequest("/threads", { method: "POST", token, body: payload });
export const listThreadsByCategoryApi = (token, categoryId) => apiRequest(`/threads?categoryId=${categoryId}`, { token });
export const getThreadApi = (token, threadId) => apiRequest(`/threads/${threadId}`, { token });
export const getThreadFullApi = (token, threadId) => apiRequest(`/threads/${threadId}/full`, { token });
export const getPopularThreadsApi = (token) => apiRequest("/threads/popular", { token });
export const getRecentThreadsApi = (token) => apiRequest("/threads/recent", { token });
export const followThreadApi = (token, threadId) =>
  apiRequest(`/threads/${threadId}/follow`, { method: "POST", token });
export const unfollowThreadApi = (token, threadId) =>
  apiRequest(`/threads/${threadId}/follow`, { method: "DELETE", token });
export const threadFollowStatusApi = (token, threadId) =>
  apiRequest(`/threads/${threadId}/follow-status`, { token });
export const deleteThreadApi = (token, threadId) =>
  apiRequest(`/threads/${threadId}`, { method: "DELETE", token });
