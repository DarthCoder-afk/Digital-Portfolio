// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PortfolioChat } from "../src/components/chat/PortfolioChat";
import { PortfolioAssistant } from "../src/components/chat/PortfolioAssistant";
import { MAX_CHAT_MESSAGES } from "../src/lib/chat-contract";

const navigation = vi.hoisted(() => vi.fn());
const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("framer-motion")>()),
  useReducedMotion: () => motionPreference.reduced,
}));
vi.mock("../src/lib/scrollToSection", () => ({
  handleSectionLinkClick: (
    event: { preventDefault(): void },
    href: string,
    options: { onNavigate?: () => void } = {},
  ) => {
    event.preventDefault();
    navigation(href);
    options.onNavigate?.();
  },
}));

beforeEach(() => {
  motionPreference.reduced = true;
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn(() => ({
      matches: true,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(() => {
      throw new Error("Chat must not use the network");
    }),
  );
});
afterEach(() => {
  expect(fetch).not.toHaveBeenCalled();
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function openChat() {
  const user = userEvent.setup();
  render(<PortfolioChat />);
  await user.click(screen.getByRole("button", { name: "Questions about me?" }));
  return user;
}

describe("portfolio FAQ chat", () => {
  it("uses Sean’s pixel character in the launcher and dialog without adding to their accessible names", async () => {
    await openChat();
    const launcher = screen.getByRole("button", {
      name: "Questions about me?",
    });
    const dialog = screen.getByRole("dialog", { name: "Ask about Sean" });
    expect(launcher.querySelector("img")).toHaveAttribute(
      "src",
      "/chat/sean-assistant-speaking-sprite.png",
    );
    expect(dialog.querySelector(".sean-avatar--header img")).toHaveAttribute(
      "src",
      "/chat/sean-assistant-speaking-sprite.png",
    );
    expect(launcher.querySelector(".sean-avatar")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(
      launcher.querySelector(".portfolio-chat__launcher-bubble"),
    ).toHaveTextContent("Questions about me?");
    expect(screen.queryByText("Portfolio guide")).not.toBeInTheDocument();
  });

  it("keeps the assistant usable if the portrait cannot load", async () => {
    const user = userEvent.setup();
    render(<PortfolioChat />);
    const launcher = screen.getByRole("button", {
      name: "Questions about me?",
    });
    fireEvent.error(launcher.querySelector("img")!);
    expect(within(launcher).getByText("SM")).toBeInTheDocument();
    await user.click(launcher);
    expect(
      screen.getByRole("dialog", { name: "Ask about Sean" }),
    ).toHaveFocus();
    await user.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    expect(
      screen.getByRole("list", { name: "Conversation" }),
    ).toHaveTextContent("ApplyFlow");
  });

  it("opens by keyboard and restores focus on Escape", async () => {
    const user = userEvent.setup();
    render(<PortfolioChat />);
    const launcher = screen.getByRole("button", {
      name: "Questions about me?",
    });
    launcher.focus();
    await user.keyboard("{Enter}");
    expect(
      screen.getByRole("dialog", { name: "Ask about Sean" }),
    ).toBeVisible();
    expect(
      screen.getByRole("dialog", { name: "Ask about Sean" }),
    ).toHaveFocus();
    expect(
      screen.getByText("Prepared answers from Sean’s portfolio."),
    ).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(launcher).toHaveFocus();
  });

  it("opens the lazy-loaded assistant and reopens it without focusing the text field", async () => {
    const user = userEvent.setup();
    render(<PortfolioAssistant />);
    await user.click(
      screen.getByRole("button", { name: "Questions about me?" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Ask about Sean",
    });
    expect(dialog).toHaveFocus();
    expect(screen.getByRole("textbox")).not.toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await user.click(
      screen.getByRole("button", { name: "Questions about me?" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Ask about Sean" }),
    ).toHaveFocus();
    expect(screen.getByRole("textbox")).not.toHaveFocus();
  });

  it("only focuses the composer when the visitor chooses to type", async () => {
    const user = await openChat();
    const input = screen.getByRole("textbox", {
      name: "Your question about Sean",
    });
    expect(input).not.toHaveFocus();
    await user.type(input, "React{Enter}");
    expect(input).toHaveFocus();
    expect(
      screen.getByRole("list", { name: "Conversation" }),
    ).toHaveTextContent("React in Sean’s portfolio");
    await user.click(screen.getByRole("button", { name: "Start new chat" }));
    expect(input).not.toHaveFocus();
    expect(
      screen.getByRole("dialog", { name: "Ask about Sean" }),
    ).toHaveFocus();
  });

  it("keeps helper notes in tooltips while preserving the input descriptions and visible character count", async () => {
    const user = await openChat();
    const input = screen.getByRole("textbox");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(input).toHaveAccessibleDescription(
      "Enter to send · Shift + Enter for a new line Answers are looked up on this device. Questions stay in this tab and clear on refresh.",
    );
    expect(screen.getByText("0/1000")).toBeVisible();
    await user.type(input, "React");
    expect(screen.getByText("5/1000")).toBeVisible();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("lets visitors hover the tip itself and dismiss it with Escape before closing chat", async () => {
    const user = await openChat();
    await user.hover(screen.getByRole("button", { name: "Typing tips" }));
    const tip = screen.getByRole("tooltip");
    expect(tip).toHaveTextContent("Shift + Enter");
    await user.hover(tip);
    expect(tip).toBeVisible();
    await user.hover(screen.getByRole("heading", { name: "Ask about Sean" }));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await user.hover(screen.getByRole("button", { name: "Privacy" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("reveals tips by keyboard focus and moves between them without focusing the composer", async () => {
    const user = await openChat();
    const typing = screen.getByRole("button", { name: "Typing tips" });
    const privacy = screen.getByRole("button", { name: "Privacy" });
    act(() => typing.focus());
    expect(typing).toHaveAccessibleDescription(
      "Enter to send · Shift + Enter for a new line",
    );
    expect(screen.getByRole("tooltip")).toHaveTextContent("Shift + Enter");
    await user.tab();
    expect(privacy).toHaveFocus();
    expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Questions stay in this tab",
    );
    await user.keyboard("{Escape}");
    expect(privacy).toHaveFocus();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).not.toHaveFocus();
  });

  it("toggles and switches tips by touch and dismisses them on outside interaction", async () => {
    const user = await openChat();
    const typing = screen.getByRole("button", { name: "Typing tips" });
    const privacy = screen.getByRole("button", { name: "Privacy" });
    async function tap(target: HTMLElement) {
      await user.pointer([
        { keys: "[TouchA>]", target },
        { keys: "[/TouchA]", target },
      ]);
    }
    await tap(typing);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Shift + Enter");
    expect(screen.getByRole("textbox")).not.toHaveFocus();
    await tap(typing);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await tap(typing);
    await tap(privacy);
    expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Questions stay in this tab",
    );
    await tap(screen.getByRole("heading", { name: "Ask about Sean" }));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeVisible();
    await tap(privacy);
    await user.click(
      screen.getByRole("button", { name: "Close portfolio assistant" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await user.click(
      screen.getByRole("button", { name: "Questions about me?" }),
    );
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).not.toHaveFocus();
  });

  it("answers recruiter suggestions locally and clears the conversation on reset", async () => {
    const user = await openChat();
    await user.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    const conversation = screen.getByRole("list", { name: "Conversation" });
    expect(
      within(conversation).getByRole("link", {
        name: "ApplyFlow: Job Application Tracker",
      }),
    ).toHaveAttribute("href", "#project-1");
    expect(screen.getByLabelText("Follow-up questions")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start new chat" }));
    expect(conversation.children).toHaveLength(0);
    expect(
      screen.getByRole("dialog", { name: "Ask about Sean" }),
    ).toHaveFocus();
  });

  it("answers while offline and keeps unknown questions honest", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const user = await openChat();
    await user.type(screen.getByRole("textbox"), "What is his salary?{Enter}");
    expect(
      screen.getByRole("list", { name: "Conversation" }),
    ).toHaveTextContent("isn’t specified");
    expect(
      screen.getByRole("link", { name: "Contact Sean directly" }),
    ).toBeVisible();
    expect(screen.getByRole("textbox")).toBeEnabled();
  });

  it("brings the start of each new answer into view instead of scrolling past it to the follow-ups", async () => {
    const user = await openChat();
    const scroller = screen.getByRole("list", {
      name: "Conversation",
    }).parentElement!;
    scroller.style.paddingTop = "24px";
    Object.defineProperty(scroller, "scrollHeight", {
      configurable: true,
      value: 1800,
    });
    Object.defineProperty(scroller, "clientHeight", {
      configurable: true,
      value: 300,
    });
    let answerTop = 480;
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.classList.contains("portfolio-chat__message--assistant")
          ? answerTop
          : 0;
      },
    );
    await user.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    expect(scroller.scrollTop).toBe(456);
    answerTop = 1100;
    await user.click(
      within(screen.getByLabelText("Follow-up questions")).getAllByRole(
        "button",
      )[0],
    );
    expect(scroller.scrollTop).toBe(1076);
    expect(
      screen.getByRole("dialog", { name: "Ask about Sean" }),
    ).toHaveFocus();
  });

  it("returns to the newest answer from older history without overshooting to the suggestions", async () => {
    const user = await openChat();
    const scroller = screen.getByRole("list", {
      name: "Conversation",
    }).parentElement!;
    scroller.style.paddingTop = "24px";
    Object.defineProperty(scroller, "clientHeight", {
      configurable: true,
      value: 300,
    });
    Object.defineProperty(scroller, "scrollHeight", {
      configurable: true,
      value: 1800,
    });
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(900);
    await user.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    fireEvent.scroll(scroller);
    expect(
      screen.queryByRole("button", { name: "Latest answer" }),
    ).not.toBeInTheDocument();
    scroller.scrollTop = 100;
    fireEvent.scroll(scroller);
    await user.click(screen.getByRole("button", { name: "Latest answer" }));
    expect(scroller.scrollTop).toBe(876);
    expect(
      screen.queryByRole("button", { name: "Latest answer" }),
    ).not.toBeInTheDocument();
  });

  it("leaves the reader's scroll position alone while an answer finishes animating", async () => {
    motionPreference.reduced = false;
    await openChat();
    const scroller = screen.getByRole("list", {
      name: "Conversation",
    }).parentElement!;
    Object.defineProperty(scroller, "clientHeight", {
      configurable: true,
      value: 300,
    });
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(900);
    vi.useFakeTimers();
    fireEvent.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    scroller.scrollTop = 960;
    fireEvent.scroll(scroller);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Next question" },
    });
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(scroller.scrollTop).toBe(960);
    expect(
      screen.queryByRole("button", { name: "Latest answer" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Show full answer" }),
    ).not.toBeInTheDocument();
  });

  it("shows actual project details and supports a demo follow-up", async () => {
    const user = await openChat();
    const input = screen.getByRole("textbox");
    await user.type(input, "Tell me about ApplyFlow{Enter}");
    expect(screen.getByRole("link", { name: "Live demo" })).toHaveAttribute(
      "href",
      "https://apply-flow-lime.vercel.app/",
    );
    await user.type(input, "Show me the demo{Enter}");
    expect(
      screen.getByRole("link", {
        name: "live demo for ApplyFlow: Job Application Tracker",
      }),
    ).toHaveAttribute("href", "https://apply-flow-lime.vercel.app/");
  });

  it("uses the existing section navigation and closes the panel", async () => {
    const user = await openChat();
    await user.type(screen.getByRole("textbox"), "ApplyFlow{Enter}");
    await user.click(screen.getByRole("link", { name: "View project" }));
    expect(navigation).toHaveBeenCalledWith("#project-1");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: "Questions about me?" }),
    ).toHaveFocus();
  });

  it("renders visitor text as text and does not turn HTML or URLs into executable content", async () => {
    const user = await openChat();
    const input = screen.getByRole("textbox");
    fireEvent.change(input, {
      target: {
        value:
          '<img src=x onerror="alert(1)"> [Click](https://attacker.example)',
      },
    });
    await user.click(screen.getByRole("button", { name: "Send question" }));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Click" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "Conversation" }),
    ).toHaveTextContent("<img");
  });

  it("supports Shift+Enter and does not submit during IME composition", async () => {
    const user = await openChat();
    const input = screen.getByRole("textbox");
    await user.type(input, "React");
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(
      screen.getByRole("list", { name: "Conversation" }).children,
    ).toHaveLength(0);
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    expect(input).toHaveValue("React\n");
    await user.keyboard("{Enter}");
    expect(
      screen.getByRole("list", { name: "Conversation" }),
    ).toHaveTextContent("React in Sean’s portfolio");
  });

  it("bounds local history instead of retaining an unlimited transcript", async () => {
    await openChat();
    const input = screen.getByRole("textbox");
    for (let i = 0; i < 25; i++) {
      fireEvent.change(input, {
        target: { value: "Is Sean available for work?" },
      });
      fireEvent.submit(input.closest("form")!);
    }
    expect(
      screen.getByRole("list", { name: "Conversation" }).children,
    ).toHaveLength(MAX_CHAT_MESSAGES);
  });

  it("animates a reply with talking frames, preserves Markdown links, and can show the full answer immediately", async () => {
    motionPreference.reduced = false;
    const user = await openChat();
    await user.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector(".sean-avatar--speaking")).toBeInTheDocument();
    expect(
      screen
        .getByRole("button", { name: "Questions about me?" })
        .querySelector(".sean-avatar--speaking"),
    ).toBeInTheDocument();
    expect(
      dialog.querySelectorAll(".portfolio-chat__word").length,
    ).toBeGreaterThan(10);
    expect(screen.getByRole("status")).toHaveTextContent("ApplyFlow");
    expect(
      screen.getByRole("link", { name: "ApplyFlow: Job Application Tracker" }),
    ).toHaveAttribute("href", "#project-1");
    await user.click(screen.getByRole("button", { name: "Show full answer" }));
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).not.toBeInTheDocument();
    expect(
      dialog.querySelector(".portfolio-chat__word"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Ask about Sean" }),
    ).toHaveFocus();
  });

  it("finishes talking after the reveal and does not replay old answers", async () => {
    motionPreference.reduced = false;
    await openChat();
    vi.useFakeTimers();
    fireEvent.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    const firstWords = document.querySelectorAll(".portfolio-chat__word");
    expect(firstWords.length).toBeGreaterThan(0);
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Show full answer" }),
    ).not.toBeInTheDocument();
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "React" } });
    fireEvent.submit(input.closest("form")!);
    const replies = document.querySelectorAll(
      ".portfolio-chat__message--assistant",
    );
    expect(
      replies[0].querySelector(".portfolio-chat__word"),
    ).not.toBeInTheDocument();
    expect(
      replies[1].querySelector(".portfolio-chat__word"),
    ).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).not.toBeInTheDocument();
  });

  it("restarts the reveal for a new question and cancels it on reset and close", async () => {
    motionPreference.reduced = false;
    const user = await openChat();
    await user.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    await user.type(screen.getByRole("textbox"), "React{Enter}");
    const replies = document.querySelectorAll(
      ".portfolio-chat__message--assistant",
    );
    expect(
      replies[0].querySelector(".portfolio-chat__word"),
    ).not.toBeInTheDocument();
    expect(
      replies[1].querySelector(".portfolio-chat__word"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start new chat" }));
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Close portfolio assistant" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Questions about me?" }),
    );
    expect(
      document.querySelector(".portfolio-chat__word"),
    ).not.toBeInTheDocument();
  });

  it("reveals all text when a reader focuses a reply link", async () => {
    motionPreference.reduced = false;
    const user = await openChat();
    await user.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    act(() =>
      screen
        .getByRole("link", { name: "ApplyFlow: Job Application Tracker" })
        .focus(),
    );
    expect(
      document.querySelector(".portfolio-chat__word"),
    ).not.toBeInTheDocument();
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).not.toBeInTheDocument();
  });

  it("keeps the newest answer animating when an older answer would have finished", async () => {
    motionPreference.reduced = false;
    await openChat();
    vi.useFakeTimers();
    fireEvent.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "React" } });
    fireEvent.submit(input.closest("form")!);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).not.toBeInTheDocument();
  });

  it("stops an active reveal if reduced motion is enabled", () => {
    motionPreference.reduced = false;
    const view = render(<PortfolioChat initialOpen />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).toBeInTheDocument();
    motionPreference.reduced = true;
    view.rerender(<PortfolioChat initialOpen />);
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).not.toBeInTheDocument();
    expect(
      document.querySelector(".portfolio-chat__word"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("ApplyFlow");
  });

  it("shows complete answers immediately with reduced motion", async () => {
    const user = await openChat();
    await user.click(
      screen.getByRole("button", {
        name: "What full-stack projects has Sean built?",
      }),
    );
    expect(
      document.querySelector(".portfolio-chat__word"),
    ).not.toBeInTheDocument();
    expect(
      document.querySelector(".sean-avatar--speaking"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Show full answer" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("ApplyFlow");
  });
});
