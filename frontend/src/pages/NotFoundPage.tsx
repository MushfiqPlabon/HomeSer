import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <div className="page-enter min-h-[65vh] flex items-center justify-center px-4">
      <div className="card max-w-md text-center space-y-4">
        <img
          src="/images/error_page_illustration.png"
          alt="Page not found"
          className="h-40 mx-auto object-contain"
        />
        <h1 className="text-2xl font-bold text-gray-900">Page Not Found</h1>
        <p className="text-sm text-gray-600">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to="/" className="btn-primary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
