import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  useCreateAdminUserMutation,
  useDeleteAdminUserMutation,
  useGetAdminUsersQuery,
  useUpdateAdminUserMutation,
} from "../../store/api";
import type { User, UserRole } from "../../types/api";
import { formatDate, getErrorMessage } from "../../utils/format";
import { type Column, DataTable } from "../ui/DataTable";
import { Modal } from "../ui/Modal";
import { Pagination } from "../ui/Pagination";

export function UsersPanel() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetAdminUsersQuery({ page });
  const [createUser, { isLoading: isCreating }] = useCreateAdminUserMutation();
  const [updateUser] = useUpdateAdminUserMutation();
  const [deleteUser] = useDeleteAdminUserMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    role: "customer" as UserRole,
    password: "",
  });

  const handleRoleChange = async (target: User, role: UserRole) => {
    try {
      await updateUser({ id: target.id, data: { role } }).unwrap();
      showToast(`Updated ${target.username} role to ${role}`, "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleToggleActive = async (target: User) => {
    try {
      await updateUser({
        id: target.id,
        data: { is_active: !target.is_active },
      }).unwrap();
      showToast(`Updated ${target.username} status`, "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDelete = async (target: User) => {
    if (!window.confirm(`Delete user ${target.email}?`)) return;
    try {
      await deleteUser(target.id).unwrap();
      showToast("User deleted", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUser(form).unwrap();
      showToast("User created", "success");
      setCreateOpen(false);
      setForm({
        username: "",
        email: "",
        first_name: "",
        last_name: "",
        role: "customer",
        password: "",
      });
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const columns: Column<User>[] = [
    {
      key: "user",
      header: "User",
      render: (u) => (
        <div>
          <p className="font-medium text-gray-900">
            {u.first_name} {u.last_name}
          </p>
          <p className="text-xs text-gray-500">{u.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (u) => (
        <select
          value={u.role}
          disabled={u.id === currentUser?.id}
          onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
          className="input-field py-1 px-2 text-xs w-32"
        >
          <option value="customer">Customer</option>
          <option value="provider">Provider</option>
          <option value="admin">Admin</option>
        </select>
      ),
    },
    {
      key: "active",
      header: "Status",
      render: (u) => (
        <button
          type="button"
          disabled={u.id === currentUser?.id}
          onClick={() => void handleToggleActive(u)}
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
            u.is_active
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {u.is_active ? "Active" : "Disabled"}
        </button>
      ),
    },
    {
      key: "joined",
      header: "Joined",
      render: (u) => formatDate(u.date_joined),
    },
    {
      key: "actions",
      header: "Actions",
      render: (u) => (
        <button
          type="button"
          disabled={u.id === currentUser?.id}
          onClick={() => void handleDelete(u)}
          className="text-xs text-red-600 hover:text-red-800 disabled:opacity-40"
        >
          Delete
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Manage Users</h2>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="btn-primary text-sm"
        >
          Add User
        </button>
      </div>

      <DataTable
        columns={columns}
        rows={data?.results ?? []}
        isLoading={isLoading}
      />
      <Pagination
        page={page}
        totalCount={data?.count ?? 0}
        onPageChange={setPage}
      />

      <Modal
        open={createOpen}
        title="Create User"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="First name"
              required
              value={form.first_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, first_name: e.target.value }))
              }
              className="input-field"
            />
            <input
              placeholder="Last name"
              required
              value={form.last_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, last_name: e.target.value }))
              }
              className="input-field"
            />
          </div>
          <input
            placeholder="Username"
            required
            value={form.username}
            onChange={(e) =>
              setForm((f) => ({ ...f, username: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="email"
            placeholder="Email"
            required
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            className="input-field"
          />
          <select
            value={form.role}
            onChange={(e) =>
              setForm((f) => ({ ...f, role: e.target.value as UserRole }))
            }
            className="input-field"
          >
            <option value="customer">Customer</option>
            <option value="provider">Provider</option>
            <option value="admin">Admin</option>
          </select>
          <input
            type="password"
            placeholder="Password (min 8 chars)"
            required
            minLength={8}
            value={form.password}
            onChange={(e) =>
              setForm((f) => ({ ...f, password: e.target.value }))
            }
            className="input-field"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={isCreating} className="btn-primary">
              {isCreating ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
