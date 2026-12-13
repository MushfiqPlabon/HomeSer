import {
  Bars3Icon,
  ShoppingCartIcon,
  UserCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useGetCartQuery } from "../store/api";

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const { data: cart } = useGetCartQuery(undefined, { skip: !isAuthenticated });
  const cartCount = cart?.total_items ?? 0;

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-gray-200/70 shadow-xs">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-2 text-xl font-bold text-primary-600"
        >
          HomeSer
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-700">
          <Link to="/" className="hover:text-primary-600 transition-colors">
            Home
          </Link>
          <Link
            to="/services"
            className="hover:text-primary-600 transition-colors"
          >
            Services
          </Link>
          {isAuthenticated && (
            <>
              <Link
                to="/dashboard"
                className="hover:text-primary-600 transition-colors"
              >
                Dashboard
              </Link>
              {isAdmin && (
                <Link
                  to="/admin-dashboard"
                  className="hover:text-primary-600 transition-colors"
                >
                  Admin
                </Link>
              )}
              <Link
                to="/cart"
                className="relative inline-flex items-center gap-1 hover:text-primary-600 transition-colors"
                aria-label="Cart"
              >
                <ShoppingCartIcon className="h-5 w-5" />
                <span>Cart</span>
                {cartCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 text-xs font-bold rounded-full bg-primary-600 text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            </>
          )}
        </div>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard/profile"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-700 hover:text-primary-600"
              >
                <UserCircleIcon className="h-5 w-5" />
                <span>{user?.first_name || user?.username}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary text-sm py-1.5 px-3"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary text-sm py-1.5 px-3">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary text-sm py-1.5 px-3">
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? (
            <XMarkIcon className="h-6 w-6" />
          ) : (
            <Bars3Icon className="h-6 w-6" />
          )}
        </button>
      </nav>

      {menuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white px-4 py-3 space-y-2 text-sm">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-gray-700"
          >
            Home
          </Link>
          <Link
            to="/services"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-gray-700"
          >
            Services
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-gray-700"
              >
                Dashboard
              </Link>
              {isAdmin && (
                <Link
                  to="/admin-dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="block py-1.5 text-gray-700"
                >
                  Admin
                </Link>
              )}
              <Link
                to="/cart"
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-gray-700"
              >
                Cart ({cartCount})
              </Link>
              <Link
                to="/dashboard/profile"
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-gray-700"
              >
                Profile
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left py-1.5 text-red-600 font-medium"
              >
                Logout
              </button>
            </>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="btn-secondary flex-1 text-center"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="btn-primary flex-1 text-center"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
