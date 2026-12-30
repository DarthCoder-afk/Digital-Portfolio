// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { ResumePreview } from "../src/components/resume/ResumePreview";

const mocks = vi.hoisted(() => ({
  paused: vi.fn(() => false),
  navigate: vi.fn(),
}));
vi.mock("../src/lib/gsap", () => ({
  ScrollSmoother: { get: () => ({ paused: mocks.paused }) },
}));
vi.mock("../src/lib/scrollToSection", () => ({
  handleSectionLinkClick: mocks.navigate,
}));

beforeEach(() => {
  mocks.paused.mockReset().mockReturnValue(false);
  mocks.navigate.mockReset();
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    }),
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    }),
  });
});
afterEach(() => {
  cleanup();
  document.body.style.overflow = "";
  vi.restoreAllMocks();
});

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>View Resume</button>
      <section id="contact">
        <input aria-label="Contact name" />
      </section>
      {open && <ResumePreview onClose={() => setOpen(false)} />}
    </>
  );
}

async function openPreview() {
  const user = userEvent.setup();
  render(<Harness />);
  await user.click(screen.getByRole("button", { name: "View Resume" }));
  return user;
}

describe("redacted résumé preview", () => {
  it("opens an accessible native modal without sending the original PDF or exposing download controls", async () => {
    await openPreview();
    const dialog = screen.getByRole("dialog", { name: "Résumé preview" });
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce();
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription(
      /Personal address and contact details are hidden/,
    );
    expect(
      dialog.querySelector("iframe, embed, object, a[download]"),
    ).toBeNull();
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "/resume/preview-page-1.webp",
    );
    expect(dialog.textContent).not.toMatch(
      /drive\.google\.com|linkedin\.com|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i,
    );
    expect(
      screen.getByRole("button", { name: "Close résumé preview" }),
    ).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    expect(mocks.paused).toHaveBeenCalledWith(true);
  });

  it("cycles keyboard focus within the modal and restores the trigger on close", async () => {
    const user = await openPreview();
    await user.tab({ shift: true });
    expect(
      screen.getByRole("link", { name: "Request full résumé" }),
    ).toHaveFocus();
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Close résumé preview" }),
    ).toHaveFocus();
    await user.click(
      screen.getByRole("button", { name: "Close résumé preview" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View Resume" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
    expect(mocks.paused).toHaveBeenLastCalledWith(false);
  });

  it("handles the native Escape cancellation and backdrop dismissal", async () => {
    const user = await openPreview();
    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "View Resume" }));
    await user.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("limits zoom and keeps the redacted text alternative available", async () => {
    const user = await openPreview();
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeDisabled();
    for (let i = 0; i < 4; i++)
      await user.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(screen.getByLabelText("Preview zoom")).toHaveTextContent("200%");
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(screen.getByLabelText("Preview zoom")).toHaveTextContent("175%");
    await user.click(screen.getByText("Read résumé as text"));
    expect(screen.getByText(/SEAN MICHAEL ARRIOLA BORJE/)).toBeVisible();
    expect(fireEvent.contextMenu(screen.getByRole("img"))).toBe(false);
  });

  it("provides a contact action and readable fallback when an image cannot load", async () => {
    const user = await openPreview();
    fireEvent.error(screen.getByRole("img"));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "text version below is still available",
    );
    await user.click(screen.getByRole("link", { name: "Request full résumé" }));
    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith(
        expect.anything(),
        "#contact",
      ),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Contact name" })).toHaveFocus();
  });

  it("restores an existing scroll lock and previously paused smoother", async () => {
    document.body.style.overflow = "clip";
    mocks.paused.mockReturnValue(true);
    const user = await openPreview();
    await user.click(
      screen.getByRole("button", { name: "Close résumé preview" }),
    );
    expect(document.body.style.overflow).toBe("clip");
    expect(mocks.paused).toHaveBeenLastCalledWith(true);
  });
});
