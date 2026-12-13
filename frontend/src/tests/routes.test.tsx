import { screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { ProtectedRoute } from "../components/ProtectedRoute";
import * as AuthModule from "../context/AuthContext";
import { renderWithProviders } from "./testUtils";

describe("ProtectedRoute RBAC enforcement", () => {
  it("redirects unauthenticated user to /login", async () => {
    renderWithProviders(
      <Routes>
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <div>Admin Secret</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login Screen</div>} />
      </Routes>,
      ["/admin-dashboard"],
    );

    await waitFor(() => {
      expect(screen.getByText("Login Screen")).toBeInTheDocument();
    });
  });

  it("blocks non-admin user from admin route", async () => {
    vi.spyOn(AuthModule, "useAuth").mockReturnValue({
      user: {
        id: 1,
        username: "cust",
        email: "cust@example.com",
        first_name: "Cust",
        last_name: "User",
        role: "customer",
        is_active: true,
        date_joined: "2026-01-01T00:00:00Z",
      },
      isAuthenticated: true,
      isLoading: false,
      isAdmin: false,
      isProvider: false,
      hasRole: (r) => r === "customer",
      login: async () => ({ success: false }),
      register: async () => ({ success: false }),
      logout: async () => {},
      refreshUser: async () => {},
    });

    renderWithProviders(
      <Routes>
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <div>Admin Secret</div>
            </ProtectedRoute>
          }
        />
        <Route path="/unauthorized" element={<div>Unauthorized Screen</div>} />
      </Routes>,
      ["/admin-dashboard"],
    );

    await waitFor(() => {
      expect(screen.getByText("Unauthorized Screen")).toBeInTheDocument();
    });
    vi.restoreAllMocks();
  });
});
