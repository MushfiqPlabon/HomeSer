import { useState } from "react";
import { useToast } from "../../context/ToastContext";
import {
  useCreateAdminServiceMutation,
  useDeleteAdminServiceMutation,
  useGetAdminServicesQuery,
  useUpdateAdminServiceMutation,
} from "../../store/api";
import type { Service } from "../../types/api";
import { formatCurrency, getErrorMessage } from "../../utils/format";
import { ServiceForm } from "../ServiceForm";
import { type Column, DataTable } from "../ui/DataTable";
import { Modal } from "../ui/Modal";
import { Pagination } from "../ui/Pagination";

export function ServicesPanel() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetAdminServicesQuery({ page });
  const [createService, { isLoading: isCreating }] =
    useCreateAdminServiceMutation();
  const [updateService, { isLoading: isUpdating }] =
    useUpdateAdminServiceMutation();
  const [deleteService] = useDeleteAdminServiceMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | undefined>(undefined);

  const handleSave = async (formData: FormData) => {
    try {
      if (editing) {
        await updateService({ id: editing.id, body: formData }).unwrap();
        showToast("Service updated", "success");
      } else {
        await createService(formData).unwrap();
        showToast("Service created", "success");
      }
      setModalOpen(false);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDelete = async (svc: Service) => {
    if (!window.confirm(`Delete service "${svc.name}"?`)) return;
    try {
      await deleteService(svc.id).unwrap();
      showToast("Service deleted", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const columns: Column<Service>[] = [
    {
      key: "name",
      header: "Service",
      render: (s) => (
        <div>
          <p className="font-medium text-gray-900">{s.name}</p>
          <p className="text-xs text-gray-500">{s.category.name}</p>
        </div>
      ),
    },
    { key: "owner", header: "Provider", render: (s) => s.owner_name },
    { key: "price", header: "Price", render: (s) => formatCurrency(s.price) },
    {
      key: "status",
      header: "Active",
      render: (s) => (
        <span
          className={`text-xs font-semibold ${s.is_active ? "text-green-700" : "text-gray-500"}`}
        >
          {s.is_active ? "Active" : "Hidden"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (s) => (
        <div className="flex gap-3 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setEditing(s);
              setModalOpen(true);
            }}
            className="text-primary-600 hover:text-primary-800"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => void handleDelete(s)}
            className="text-red-600 hover:text-red-800"
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Manage Services</h2>
        <button
          type="button"
          onClick={() => {
            setEditing(undefined);
            setModalOpen(true);
          }}
          className="btn-primary text-sm"
        >
          Add Service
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
        open={modalOpen}
        title={editing ? `Edit ${editing.name}` : "Create Service"}
        onClose={() => setModalOpen(false)}
      >
        <ServiceForm
          key={editing?.id ?? "new"}
          initialService={editing}
          submitLabel={editing ? "Save Changes" : "Create Service"}
          isSubmitting={isCreating || isUpdating}
          onSubmit={handleSave}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
