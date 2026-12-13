import { Link, useNavigate, useParams } from "react-router";
import { ServiceForm } from "../components/ServiceForm";
import { Spinner } from "../components/ui/Spinner";
import { useToast } from "../context/ToastContext";
import {
  useGetProviderServiceQuery,
  useUpdateProviderServiceMutation,
} from "../store/api";
import { getErrorMessage } from "../utils/format";

export default function EditServicePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const { data: service, isLoading } = useGetProviderServiceQuery(id ?? "", {
    skip: !id,
  });
  const [updateService, { isLoading: isSaving }] =
    useUpdateProviderServiceMutation();

  const handleSubmit = async (formData: FormData) => {
    if (!id) return;
    try {
      await updateService({ id, body: formData }).unwrap();
      showToast("Service updated successfully", "success");
      navigate("/dashboard?tab=services");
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

  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Service not found</h1>
        <Link to="/dashboard?tab=services" className="btn-primary mt-4">
          Back to My Services
        </Link>
      </div>
    );
  }

  return (
    <div className="page-enter max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/dashboard?tab=services"
        className="text-sm text-primary-600 hover:underline"
      >
        &larr; Back to My Services
      </Link>
      <div className="card space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Edit Service</h1>
        <ServiceForm
          initialService={service}
          submitLabel="Save Changes"
          isSubmitting={isSaving}
          onSubmit={handleSubmit}
          onCancel={() => navigate("/dashboard?tab=services")}
        />
      </div>
    </div>
  );
}
