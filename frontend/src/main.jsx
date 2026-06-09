import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./index.css";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Header from "./components/Header";
import NotificationToast from "./components/NotificationToast";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import HomePage from "./pages/HomePage";
import ThreadPage from "./pages/ThreadPage";
import PopularThreadsPage from "./pages/PopularThreadsPage";
import CategoryPage from "./pages/CategoryPage";
import NewThreadPage from "./pages/NewThreadPage";
import OnlineUsersPage from "./pages/OnlineUsersPage";

function AppLayout() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="app-shell">
      {isAuthenticated && <Header />}
      {isAuthenticated && <NotificationToast />}
      <div className="app-layout">
        <main className="content-panel">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <HomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/threads/:id"
              element={
                <ProtectedRoute>
                  <ThreadPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/threads/popular"
              element={
                <ProtectedRoute>
                  <PopularThreadsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/categories/:id"
              element={
                <ProtectedRoute>
                  <CategoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/threads/new"
              element={
                <ProtectedRoute>
                  <NewThreadPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users/online"
              element={
                <ProtectedRoute>
                  <OnlineUsersPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />} />
          </Routes>
        </main>
        <div className="sidebar-panel" />
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>
);
