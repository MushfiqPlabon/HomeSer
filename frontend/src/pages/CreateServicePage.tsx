import { Link, useNavigate } from "react-router";
import { ServiceForm } from "../components/ServiceForm";
import { useToast } from "../context/ToastContext";
import { useCreateProviderServiceMutation } from "../store/api";
import { getErrorMessage } from "../utils/format";

export default function CreateServicePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [createService, { isLoading }] = useCreateProviderServiceMutation();

  const handleSubmit = async (formData: FormData) => {
    try {
      await createService(formData).unwrap();
      showToast("Service created successfully", "success");
      navigate("/dashboard?tab=services");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <div className="page-enter max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/dashboard?tab=services"
        className="text-sm text-primary-600 hover:underline"
      >
        &larr; Back to My Services
      </Link>
      <div className="card space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Create New Service</h1>
        <ServiceForm
          submitLabel="Create Service"
          isSubmitting={isLoading}
          onSubmit={handleSubmit}
          onCancel={() => navigate("/dashboard?tab=services")}
        />
      </div>
    </div>
  );
}
