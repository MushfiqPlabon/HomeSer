import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTable } from "../components/ui/DataTable";
import { Pagination } from "../components/ui/Pagination";
import { StarRating } from "../components/ui/StarRating";
import { StatusBadge } from "../components/ui/StatusBadge";

describe("UI primitives", () => {
  it("renders StatusBadge and StarRating", () => {
    render(
      <div>
        <StatusBadge status="completed" />
        <StarRating rating={4} />
      </div>,
    );
    expect(screen.getByText("completed")).toBeInTheDocument();
    expect(screen.getByLabelText("Rated 4 out of 5")).toBeInTheDocument();
  });

  it("renders DataTable rows and Pagination controls", () => {
    render(
      <div>
        <DataTable
          columns={[{ key: "name", header: "Name", render: (r) => r.name }]}
          rows={[{ id: 1, name: "Home Deep Cleaning" }]}
        />
        <Pagination
          page={1}
          totalCount={40}
          pageSize={20}
          onPageChange={() => {}}
        />
      </div>,
    );
    expect(screen.getByText("Home Deep Cleaning")).toBeInTheDocument();
    expect(screen.getByText(/Page 1 of 2/i)).toBeInTheDocument();
  });
});
