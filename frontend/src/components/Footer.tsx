import { Link } from "react-router";

export function Footer() {
  return (
    <footer className="bg-white/80 border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-600">
        <div>
          <span className="font-bold text-gray-900">HomeSer</span> — Trusted
          home service marketplace.
        </div>
        <div className="flex items-center gap-6">
          <Link to="/" className="hover:text-primary-600">
            Home
          </Link>
          <Link to="/services" className="hover:text-primary-600">
            Services
          </Link>
          <Link to="/dashboard" className="hover:text-primary-600">
            Dashboard
          </Link>
          <Link to="/cart" className="hover:text-primary-600">
            Cart
          </Link>
        </div>
        <p className="text-xs text-gray-500">
          &copy; {new Date().getFullYear()} HomeSer. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
