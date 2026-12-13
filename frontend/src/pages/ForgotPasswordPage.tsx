import { useState } from "react";
import { Link } from "react-router";
import { useToast } from "../context/ToastContext";
import { useRequestPasswordResetMutation } from "../store/api";
import { getErrorMessage } from "../utils/format";

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [requestReset, { isLoading }] = useRequestPasswordResetMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await requestReset({ email }).unwrap();
      setSent(true);
      showToast("Check your inbox for a reset link.", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <div className="page-enter min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="card max-w-md w-full space-y-5">
        <h1 className="text-2xl font-bold text-gray-900">Forgot Password</h1>
        {sent ? (
          <div className="space-y-4 text-sm text-gray-600">
            <p>
              If an account exists for <strong>{email}</strong>, we have sent
              password reset instructions.
            </p>
            <Link to="/login" className="btn-primary w-full">
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-gray-600">
              Enter your account email and we will send you a password reset
              link.
            </p>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full"
            >
              {isLoading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
