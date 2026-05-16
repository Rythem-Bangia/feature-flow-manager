import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FlowCard } from "./FlowCard.jsx";

const baseFlow = {
  id: "FL-TEST1",
  createdAt: Date.now(),
  type: "feature",
  status: "idea",
  priority: "medium",
  title: "Onboarding wizard",
  description: "Step 3 fails on Safari",
  tags: ["onboarding", "ios"],
  recordings: [],
};

describe("FlowCard", () => {
  it("renders the title, id, and tags", () => {
    render(<FlowCard flow={baseFlow} onStatusChange={() => {}} />);
    expect(screen.getByText("Onboarding wizard")).toBeInTheDocument();
    expect(screen.getByText("FL-TEST1")).toBeInTheDocument();
    expect(screen.getByText("onboarding")).toBeInTheDocument();
  });

  it("renders the FEAT chip for feature flows and shows recording count", () => {
    render(<FlowCard flow={{ ...baseFlow, recordings: [{ id: "r1" }, { id: "r2" }] }} onStatusChange={() => {}} />);
    expect(screen.getByText("FEAT")).toBeInTheDocument();
    expect(screen.getByText(/⏺ 2/)).toBeInTheDocument();
  });

  it("renders BUG chip and bug-specific status when type=bug", () => {
    render(<FlowCard flow={{ ...baseFlow, type: "bug", status: "in_dev" }} onStatusChange={() => {}} />);
    expect(screen.getByText("BUG")).toBeInTheDocument();
    expect(screen.getByText("In dev")).toBeInTheDocument();
  });

  it("clicking the status chip advances to the next status in the type's set", () => {
    const onStatusChange = vi.fn();
    render(<FlowCard flow={baseFlow} onStatusChange={onStatusChange} />);
    fireEvent.click(screen.getByText("Idea"));
    expect(onStatusChange).toHaveBeenCalledWith("in_progress");
  });

  it("clicking the card fires onClick", () => {
    const onClick = vi.fn();
    render(<FlowCard flow={baseFlow} onClick={onClick} onStatusChange={() => {}} />);
    fireEvent.click(screen.getByText("Onboarding wizard"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
