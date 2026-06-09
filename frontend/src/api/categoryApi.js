import { apiRequest } from "./client";

export const listCategoriesApi = (token) => apiRequest("/categories", { token });
export const createCategoryApi = (token, payload) =>
  apiRequest("/categories", { method: "POST", token, body: payload });
export const followCategoryApi = (token, categoryId) =>
  apiRequest(`/categories/${categoryId}/follow`, { method: "POST", token });
export const unfollowCategoryApi = (token, categoryId) =>
  apiRequest(`/categories/${categoryId}/follow`, { method: "DELETE", token });
export const categoryThreadsApi = (token, categoryId) =>
  apiRequest(`/categories/${categoryId}/threads`, { token });
export const deleteCategoryApi = (token, categoryId) =>
  apiRequest(`/categories/${categoryId}`, { method: "DELETE", token });
