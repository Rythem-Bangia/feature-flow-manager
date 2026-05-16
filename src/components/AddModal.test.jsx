import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AddModal } from "./AddModal.jsx";

describe("AddModal", () => {
  it("requires a title before allowing submit", () => {
    const onAdd = vi.fn();
    render(<AddModal onAdd={onAdd} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /add flow/i }));
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("submits a feature flow with parsed tags by default", () => {
    const onAdd = vi.fn();
    render(<AddModal onAdd={onAdd} onClose={() => {}} />);
    fireEvent.change(screen.getByPlaceholderText(/onboarding wizard/i), { target: { value: "Login flow" } });
    fireEvent.change(screen.getByPlaceholderText(/auth, api/i), { target: { value: "auth, regression" } });
    fireEvent.click(screen.getByRole("button", { name: /add flow/i }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd.mock.calls[0][0]).toMatchObject({
      title: "Login flow",
      type: "feature",
      status: "idea",
      priority: "medium",
      tags: ["auth", "regression"],
    });
  });

  it("switches the status options when type changes to bug, and renames PRIORITY to SEVERITY", () => {
    render(<AddModal onAdd={() => {}} onClose={() => {}} defaultType="feature" />);
    expect(screen.getByText("PRIORITY")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^bug$/i }));

    expect(screen.getByText("SEVERITY")).toBeInTheDocument();
    // Status dropdown should now contain bug-specific labels.
    expect(screen.getByText("To do")).toBeInTheDocument();
    expect(screen.getByText("Need to be discuss")).toBeInTheDocument();
  });

  it("close button fires onClose", () => {
    const onClose = vi.fn();
    render(<AddModal onAdd={() => {}} onClose={onClose} />);
    fireEvent.click(screen.getByText("×"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
