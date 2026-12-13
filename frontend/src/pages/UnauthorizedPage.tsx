import { ShieldExclamationIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router";

export default function UnauthorizedPage() {
  return (
    <div className="page-enter min-h-[65vh] flex items-center justify-center px-4">
      <div className="card max-w-md text-center space-y-4">
        <ShieldExclamationIcon className="h-12 w-12 text-red-600 mx-auto" />
        <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
        <p className="text-sm text-gray-600">
          You do not have permission to view this page.
        </p>
        <Link to="/" className="btn-primary">
          Return Home
        </Link>
      </div>
    </div>
  );
}
