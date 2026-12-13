import { useState } from "react";
import { useToast } from "../../context/ToastContext";
import {
  useCreateAdminCategoryMutation,
  useDeleteAdminCategoryMutation,
  useGetAdminCategoriesQuery,
  useUpdateAdminCategoryMutation,
} from "../../store/api";
import type { Category } from "../../types/api";
import { getErrorMessage } from "../../utils/format";
import { type Column, DataTable } from "../ui/DataTable";
import { Modal } from "../ui/Modal";

export function CategoriesPanel() {
  const { showToast } = useToast();
  const { data: categories = [], isLoading } = useGetAdminCategoriesQuery();
  const [createCategory, { isLoading: isCreating }] =
    useCreateAdminCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] =
    useUpdateAdminCategoryMutation();
  const [deleteCategory] = useDeleteAdminCategoryMutation();

  const [editing, setEditing] = useState<Category | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateCategory({
          id: editing.id,
          data: { name, description },
        }).unwrap();
        showToast("Category updated", "success");
      } else {
        await createCategory({ name, description }).unwrap();
        showToast("Category created", "success");
      }
      setModalOpen(false);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.id).unwrap();
      showToast("Category deleted", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const columns: Column<Category>[] = [
    {
      key: "name",
      header: "Name",
      render: (c) => <span className="font-medium">{c.name}</span>,
    },
    {
      key: "slug",
      header: "Slug",
      render: (c) => <span className="text-gray-500">{c.slug}</span>,
    },
    { key: "count", header: "Services", render: (c) => c.service_count },
    {
      key: "actions",
      header: "Actions",
      render: (c) => (
        <div className="flex gap-3 text-xs font-medium">
          <button
            type="button"
            onClick={() => openEdit(c)}
            className="text-primary-600 hover:text-primary-800"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => void handleDelete(c)}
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
        <h2 className="text-lg font-semibold text-gray-900">
          Manage Categories
        </h2>
        <button
          type="button"
          onClick={openCreate}
          className="btn-primary text-sm"
        >
          Add Category
        </button>
      </div>

      <DataTable columns={columns} rows={categories} isLoading={isLoading} />

      <Modal
        open={modalOpen}
        title={editing ? "Edit Category" : "New Category"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label
              htmlFor="cat-name"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Name
            </label>
            <input
              id="cat-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label
              htmlFor="cat-desc"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Description
            </label>
            <textarea
              id="cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating || isUpdating}
              className="btn-primary"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
