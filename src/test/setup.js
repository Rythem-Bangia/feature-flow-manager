import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// RTL auto-cleans between tests under Jest but Vitest needs an explicit
// afterEach. Without this, previous test renders leak into the next test
// and break getByText assertions with "found multiple elements".
afterEach(() => cleanup());
