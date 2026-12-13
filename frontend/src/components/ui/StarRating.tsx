import { StarIcon as StarOutline } from "@heroicons/react/24/outline";
import { StarIcon as StarSolid } from "@heroicons/react/24/solid";

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: "sm" | "md";
  onChange?: (rating: number) => void;
}

export function StarRating({
  rating,
  max = 5,
  size = "sm",
  onChange,
}: StarRatingProps) {
  const cls = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <div
      role="img"
      className="inline-flex items-center gap-0.5"
      aria-label={`Rated ${rating} out of ${max}`}
    >
      {Array.from({ length: max }, (_, idx) => {
        const starVal = idx + 1;
        const filled = starVal <= Math.round(rating);
        if (onChange) {
          return (
            <button
              key={starVal}
              type="button"
              onClick={() => onChange(starVal)}
              className="text-amber-400 hover:scale-110 transition-transform cursor-pointer"
              aria-label={`Rate ${starVal} stars`}
            >
              {filled ? (
                <StarSolid className={cls} />
              ) : (
                <StarOutline className={cls} />
              )}
            </button>
          );
        }
        return filled ? (
          <StarSolid key={starVal} className={`${cls} text-amber-400`} />
        ) : (
          <StarOutline key={starVal} className={`${cls} text-gray-300`} />
        );
      })}
    </div>
  );
}
