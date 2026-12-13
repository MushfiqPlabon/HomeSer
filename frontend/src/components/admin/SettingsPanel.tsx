import { useEffect, useState } from "react";
import { useToast } from "../../context/ToastContext";
import {
  useClearAdminCacheMutation,
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} from "../../store/api";
import { getErrorMessage } from "../../utils/format";
import { Spinner } from "../ui/Spinner";

export function SettingsPanel() {
  const { showToast } = useToast();
  const { data: settings, isLoading } = useGetAdminSettingsQuery();
  const [updateSettings, { isLoading: isSaving }] =
    useUpdateAdminSettingsMutation();
  const [clearCache, { isLoading: isClearing }] = useClearAdminCacheMutation();

  const [form, setForm] = useState({
    site_name: "",
    site_description: "",
    contact_email: "",
    currency: "BDT",
    tax_rate: "5.00",
    maintenance_mode: false,
  });

  useEffect(() => {
    if (settings) {
      setForm({
        site_name: settings.site_name,
        site_description: settings.site_description,
        contact_email: settings.contact_email,
        currency: settings.currency,
        tax_rate: settings.tax_rate,
        maintenance_mode: settings.maintenance_mode,
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSettings(form).unwrap();
      showToast("Settings saved", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleClearCache = async () => {
    try {
      await clearCache().unwrap();
      showToast("Server cache cleared", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Site Settings</h2>
        <button
          type="button"
          onClick={() => void handleClearCache()}
          disabled={isClearing}
          className="btn-secondary text-sm"
        >
          {isClearing ? "Clearing..." : "Clear Server Cache"}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
        <div>
          <label
            htmlFor="set-name"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Site Name
          </label>
          <input
            id="set-name"
            value={form.site_name}
            onChange={(e) =>
              setForm((f) => ({ ...f, site_name: e.target.value }))
            }
            className="input-field"
          />
        </div>
        <div>
          <label
            htmlFor="set-desc"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Site Description
          </label>
          <textarea
            id="set-desc"
            rows={2}
            value={form.site_description}
            onChange={(e) =>
              setForm((f) => ({ ...f, site_description: e.target.value }))
            }
            className="input-field"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="set-email"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Contact Email
            </label>
            <input
              id="set-email"
              type="email"
              value={form.contact_email}
              onChange={(e) =>
                setForm((f) => ({ ...f, contact_email: e.target.value }))
              }
              className="input-field"
            />
          </div>
          <div>
            <label
              htmlFor="set-currency"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Currency
            </label>
            <input
              id="set-currency"
              value={form.currency}
              onChange={(e) =>
                setForm((f) => ({ ...f, currency: e.target.value }))
              }
              className="input-field"
            />
          </div>
          <div>
            <label
              htmlFor="set-tax"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Tax Rate (%)
            </label>
            <input
              id="set-tax"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.tax_rate}
              onChange={(e) =>
                setForm((f) => ({ ...f, tax_rate: e.target.value }))
              }
              className="input-field"
            />
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={form.maintenance_mode}
            onChange={(e) =>
              setForm((f) => ({ ...f, maintenance_mode: e.target.checked }))
            }
          />
          <span>Maintenance Mode</span>
        </label>
        <div>
          <button type="submit" disabled={isSaving} className="btn-primary">
            {isSaving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
