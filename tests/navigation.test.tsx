// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NavBar } from "../src/components/layout/NavBar";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  create: vi.fn(),
  revert: vi.fn(),
}));

vi.mock("../src/lib/gsap", () => ({
  gsap: {
    context: (setup: () => void) => {
      setup();
      return { revert: mocks.revert };
    },
  },
  ScrollTrigger: { create: mocks.create },
}));
vi.mock("../src/lib/scrollToSection", () => ({
  NAV_SCROLL_OFFSET: 84,
  handleSectionLinkClick: (
    event: { preventDefault: () => void },
    href: string,
    options: { onNavigate?: () => void },
  ) => {
    event.preventDefault();
    mocks.navigate(href);
    options.onNavigate?.();
  },
}));

const destinations = [
  ["Home", "hero"],
  ["About", "about"],
  ["Experience", "experience"],
  ["Skills", "skills"],
  ["Projects", "projects"],
  ["Contact", "contact"],
] as const;

let sections: HTMLElement;
let scrollPosition = 0;
type Trigger = {
  onUpdate: (self: { progress: number }) => void;
  onRefresh: (self: { progress: number }) => void;
};
function trigger() {
  return mocks.create.mock.calls.at(-1)![0] as Trigger;
}
function dock() {
  return screen.getByRole("navigation", { name: "Mobile navigation" });
}

beforeEach(() => {
  mocks.navigate.mockReset();
  mocks.revert.mockReset();
  mocks.create.mockReset().mockImplementation((config: Trigger) => {
    config.onRefresh({ progress: 0 });
    return {};
  });
  scrollPosition = 0;
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    value: 800,
  });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
  sections = document.createElement("main");
  destinations.forEach(([, id], index) => {
    const section = document.createElement("section");
    section.id = id;
    section.getBoundingClientRect = () =>
      ({ top: index * 1000 - scrollPosition }) as DOMRect;
    sections.appendChild(section);
  });
  document.body.appendChild(sections);
});
afterEach(() => {
  cleanup();
  sections.remove();
  document.body.style.overflow = "";
  vi.restoreAllMocks();
});

describe("portfolio navigation dock", () => {
  it("provides six named icon links while preserving the logo, social links, and normal document scrolling", () => {
    document.body.style.overflow = "clip";
    const { unmount } = render(<NavBar />);
    expect(within(dock()).getAllByRole("link")).toHaveLength(6);
    for (const [name, id] of destinations) {
      const link = within(dock()).getByRole("link", { name });
      expect(link).toHaveAttribute("href", `#${id}`);
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      expect(link).toHaveTextContent("");
    }
    expect(
      screen
        .getByRole("link", { name: "Sean Michael Borje — Home" })
        .querySelector("img"),
    ).toHaveAttribute("src", "/favicon.svg");
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.getByRole("link", { name: "LinkedIn" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Open menu" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("clip");
    unmount();
    expect(document.body.style.overflow).toBe("clip");
    expect(mocks.revert).toHaveBeenCalledOnce();
  });

  it("navigates to every section on a single tap and shares the current destination with desktop navigation", async () => {
    const user = userEvent.setup();
    render(<NavBar />);
    for (const [name, id] of destinations) {
      const link = within(dock()).getByRole("link", { name });
      await user.pointer([
        { keys: "[TouchA>]", target: link },
        { keys: "[/TouchA]", target: link },
      ]);
      expect(mocks.navigate).toHaveBeenLastCalledWith(`#${id}`);
      expect(link).toHaveAttribute("aria-current", "location");
      expect(
        within(dock()).getAllByRole("link", { current: "location" }),
      ).toHaveLength(1);
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    }
    expect(mocks.navigate).toHaveBeenCalledTimes(destinations.length);
    expect(
      within(
        screen.getByRole("navigation", { name: "Primary navigation" }),
      ).getByRole("link", { name: "Contact" }),
    ).toHaveAttribute("aria-current", "location");
  });

  it("supports normal link keyboard navigation and dismisses its label without navigating on Escape", async () => {
    const user = userEvent.setup();
    render(<NavBar />);
    const home = within(dock()).getByRole("link", { name: "Home" });
    act(() => home.focus());
    expect(screen.getByRole("tooltip")).toHaveTextContent("Home");
    await user.tab();
    const about = within(dock()).getByRole("link", { name: "About" });
    expect(about).toHaveFocus();
    expect(screen.getByRole("tooltip")).toHaveTextContent("About");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(about).toHaveFocus();
    expect(mocks.navigate).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(mocks.navigate).toHaveBeenCalledOnce();
    expect(mocks.navigate).toHaveBeenLastCalledWith("#about");
  });

  it("updates the current section on initial deep position, scrolling backward, and viewport refresh even with reduced motion", () => {
    scrollPosition = 4000;
    render(<NavBar />);
    expect(
      within(dock()).getByRole("link", { name: "Projects" }),
    ).toHaveAttribute("aria-current", "location");
    scrollPosition = 1100;
    act(() => trigger().onUpdate({ progress: 0.2 }));
    expect(within(dock()).getByRole("link", { name: "About" })).toHaveAttribute(
      "aria-current",
      "location",
    );
    scrollPosition = 2600;
    act(() => trigger().onUpdate({ progress: 0.5 }));
    expect(
      within(dock()).getByRole("link", { name: "Experience" }),
    ).toHaveAttribute("aria-current", "location");
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 1200,
    });
    act(() => trigger().onRefresh({ progress: 0.5 }));
    expect(
      within(dock()).getByRole("link", { name: "Skills" }),
    ).toHaveAttribute("aria-current", "location");
    scrollPosition = 5200;
    act(() => trigger().onUpdate({ progress: 1 }));
    expect(
      within(dock()).getAllByRole("link", { current: "location" }),
    ).toHaveLength(1);
    expect(
      within(dock()).getByRole("link", { name: "Contact" }),
    ).toHaveAttribute("aria-current", "location");
  });

  it("keeps hovered labels readable and removes the Escape listener when unmounted", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<NavBar />);
    await user.hover(within(dock()).getByRole("link", { name: "Experience" }));
    const label = screen.getByRole("tooltip");
    expect(label).toHaveTextContent("Experience");
    await user.hover(label);
    expect(label).toBeVisible();
    await user.hover(screen.getByRole("link", { name: "GitHub" }));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await user.hover(within(dock()).getByRole("link", { name: "Skills" }));
    unmount();
    const listener = vi.fn();
    document.addEventListener("keydown", listener);
    await user.keyboard("{Escape}");
    expect(listener).toHaveBeenCalledOnce();
    document.removeEventListener("keydown", listener);
  });

  it("clears mobile labels on a switch to desktop and cleans up its breakpoint listener", () => {
    const mobile = {
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.mocked(window.matchMedia).mockReturnValue(
      mobile as unknown as MediaQueryList,
    );
    const { unmount } = render(<NavBar />);
    act(() => within(dock()).getByRole("link", { name: "Projects" }).focus());
    expect(screen.getByRole("tooltip")).toHaveTextContent("Projects");
    mobile.matches = false;
    act(() => mobile.addEventListener.mock.calls[0][1]());
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    unmount();
    expect(mobile.removeEventListener).toHaveBeenCalledWith(
      "change",
      mobile.addEventListener.mock.calls[0][1],
    );
  });
});
