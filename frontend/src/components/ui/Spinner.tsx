export function Spinner({
  size = "md",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "h-4 w-4 border-2",
    md: "h-8 w-8 border-2",
    lg: "h-12 w-12 border-b-2",
  };
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`animate-spin rounded-full border-primary-600 border-t-transparent ${sizes[size]} ${className}`}
    />
  );
}
