import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useGetCategoriesQuery } from "../store/api";
import type { Service } from "../types/api";

const serviceSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters").max(200),
  category_id: z.coerce.number().int().positive("Please select a category"),
  short_desc: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters")
    .max(300),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters"),
  price: z.coerce.number().positive("Price must be greater than 0"),
  is_active: z.boolean(),
});

type ServiceFormValues = z.infer<typeof serviceSchema>;

interface ServiceFormProps {
  initialService?: Service;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (payload: FormData) => Promise<void>;
  onCancel?: () => void;
}

export function ServiceForm({
  initialService,
  submitLabel,
  isSubmitting,
  onSubmit,
  onCancel,
}: ServiceFormProps) {
  const { data: categories = [] } = useGetCategoriesQuery();
  const [imageFile, setImageFile] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof serviceSchema>, unknown, ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: initialService?.name ?? "",
      category_id: initialService?.category.id ?? (categories[0]?.id || 0),
      short_desc: initialService?.short_desc ?? "",
      description: initialService?.description ?? "",
      price: initialService ? Number(initialService.price) : 500,
      is_active: initialService?.is_active ?? true,
    },
  });

  const handleFormSubmit = async (values: ServiceFormValues) => {
    const formData = new FormData();
    formData.append("name", values.name);
    formData.append("category_id", String(values.category_id));
    formData.append("short_desc", values.short_desc);
    formData.append("description", values.description);
    formData.append("price", values.price.toFixed(2));
    formData.append("is_active", String(values.is_active));
    if (imageFile) {
      formData.append("image", imageFile);
    }
    await onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div>
        <label
          htmlFor="svc-name"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Service Name
        </label>
        <input
          id="svc-name"
          type="text"
          {...register("name")}
          className="input-field"
        />
        {errors.name && (
          <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="svc-category"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Category
          </label>
          <select
            id="svc-category"
            {...register("category_id")}
            className="input-field"
          >
            <option value={0}>Select a category...</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          {errors.category_id && (
            <p className="text-xs text-red-600 mt-1">
              {errors.category_id.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="svc-price"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Price (BDT)
          </label>
          <input
            id="svc-price"
            type="number"
            step="0.01"
            min="1"
            {...register("price")}
            className="input-field"
          />
          {errors.price && (
            <p className="text-xs text-red-600 mt-1">{errors.price.message}</p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="svc-short"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Short Description
        </label>
        <input
          id="svc-short"
          type="text"
          {...register("short_desc")}
          className="input-field"
        />
        {errors.short_desc && (
          <p className="text-xs text-red-600 mt-1">
            {errors.short_desc.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="svc-desc"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Full Description
        </label>
        <textarea
          id="svc-desc"
          rows={4}
          {...register("description")}
          className="input-field"
        />
        {errors.description && (
          <p className="text-xs text-red-600 mt-1">
            {errors.description.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="svc-image"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Service Image (optional)
        </label>
        <input
          id="svc-image"
          type="file"
          accept="image/*"
          onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
        />
      </div>

      <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
        <input
          type="checkbox"
          {...register("is_active")}
          className="rounded border-gray-300"
        />
        <span>Active and visible in marketplace</span>
      </label>

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancel
          </button>
        )}
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
