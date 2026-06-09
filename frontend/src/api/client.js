const API_BASE_URL = "http://localhost:3001/api";

export async function apiRequest(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Backend unavailable on http://localhost:3001.");
  }

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text || "Unknown API error." };
  }

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent("redisforum:auth-expired"));
    }
    throw new Error(data.message || "API request failed.");
  }

  return data;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}
