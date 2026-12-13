import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Spinner } from "../components/ui/Spinner";
import { useToast } from "../context/ToastContext";
import {
  useConfirmPasswordResetMutation,
  useValidateResetTokenMutation,
} from "../store/api";
import { getErrorMessage } from "../utils/format";

export default function ResetPasswordPage() {
  const { uidb64 = "", token = "" } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [validateToken, { isLoading: validating }] =
    useValidateResetTokenMutation();
  const [confirmReset, { isLoading: resetting }] =
    useConfirmPasswordResetMutation();

  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    const check = async () => {
      try {
        const res = await validateToken({ uidb64, token }).unwrap();
        setIsValid(res.valid);
      } catch {
        setIsValid(false);
      }
    };
    if (uidb64 && token) void check();
    else setIsValid(false);
  }, [uidb64, token, validateToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }
    try {
      await confirmReset({
        uidb64,
        token,
        new_password: newPassword,
        confirm_password: confirmPassword,
      }).unwrap();
      showToast("Password reset! Please sign in.", "success");
      navigate("/login", { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  if (validating || isValid === null) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isValid) {
    return (
      <div className="page-enter max-w-md mx-auto px-4 py-14 text-center">
        <div className="card space-y-4">
          <h1 className="text-xl font-bold text-gray-900">
            Invalid or Expired Link
          </h1>
          <p className="text-sm text-gray-600">
            Request a new password reset link to continue.
          </p>
          <Link to="/forgot-password" className="btn-primary">
            Request New Link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="card max-w-md w-full space-y-5">
        <h1 className="text-2xl font-bold text-gray-900">Set New Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            required
            minLength={8}
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="input-field"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="input-field"
          />
          <button
            type="submit"
            disabled={resetting}
            className="btn-primary w-full"
          >
            {resetting ? "Updating..." : "Reset Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
