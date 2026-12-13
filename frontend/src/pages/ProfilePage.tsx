import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Spinner } from "../components/ui/Spinner";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  useChangePasswordMutation,
  useGetProfileQuery,
  useUpdateProfileMutation,
} from "../store/api";
import { getErrorMessage } from "../utils/format";

export default function ProfilePage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const { data: profile, isLoading } = useGetProfileQuery();
  const [updateProfile, { isLoading: savingProfile }] =
    useUpdateProfileMutation();
  const [changePassword, { isLoading: savingPassword }] =
    useChangePasswordMutation();

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    address: "",
    bio: "",
  });

  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  useEffect(() => {
    if (profile) {
      setForm({
        first_name: profile.user.first_name,
        last_name: profile.user.last_name,
        phone: profile.phone,
        address: profile.address,
        bio: profile.bio,
      });
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile(form).unwrap();
      await refreshUser();
      showToast("Profile updated", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm_password) {
      showToast("Passwords do not match.", "error");
      return;
    }
    try {
      await changePassword(passwords).unwrap();
      setPasswords({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
      showToast("Password changed successfully", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="page-enter max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/dashboard"
        className="text-sm text-primary-600 hover:underline"
      >
        &larr; Back to Dashboard
      </Link>
      <h1 className="text-3xl font-bold text-gray-900">
        Profile &amp; Security
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleSaveProfile} className="card space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Personal Details</h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="First name"
              value={form.first_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, first_name: e.target.value }))
              }
              className="input-field"
            />
            <input
              placeholder="Last name"
              value={form.last_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, last_name: e.target.value }))
              }
              className="input-field"
            />
          </div>
          <input
            placeholder="Phone number"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            className="input-field"
          />
          <textarea
            rows={2}
            placeholder="Address"
            value={form.address}
            onChange={(e) =>
              setForm((f) => ({ ...f, address: e.target.value }))
            }
            className="input-field"
          />
          <textarea
            rows={3}
            placeholder="Bio"
            value={form.bio}
            onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            className="input-field"
          />
          <button
            type="submit"
            disabled={savingProfile}
            className="btn-primary"
          >
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="card space-y-4 h-fit">
          <h2 className="text-lg font-bold text-gray-900">Change Password</h2>
          <input
            type="password"
            required
            placeholder="Current password"
            value={passwords.current_password}
            onChange={(e) =>
              setPasswords((p) => ({ ...p, current_password: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="New password"
            value={passwords.new_password}
            onChange={(e) =>
              setPasswords((p) => ({ ...p, new_password: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Confirm new password"
            value={passwords.confirm_password}
            onChange={(e) =>
              setPasswords((p) => ({ ...p, confirm_password: e.target.value }))
            }
            className="input-field"
          />
          <button
            type="submit"
            disabled={savingPassword}
            className="btn-primary"
          >
            {savingPassword ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
