import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { ChatLauncher } from "./ChatLauncher";
import "../../styles/chat.css";

// Load the FAQ/Markdown UI only when the visitor opens the assistant.
const Chat = lazy(() =>
  import("./PortfolioChat").then(({ PortfolioChat }) => ({
    default: PortfolioChat,
  })),
);

class ChatLoadBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed)
      return (
        <div className="portfolio-chat">
          <div className="portfolio-chat__load-error" role="alert">
            <p>
              The portfolio assistant couldn’t load. Refresh the page to try
              again.
            </p>
            <button type="button" onClick={() => window.location.reload()}>
              Refresh page
            </button>
          </div>
        </div>
      );
    return this.props.children;
  }
}

function Launcher({
  onClick,
  loading = false,
}: {
  onClick?: () => void;
  loading?: boolean;
}) {
  return (
    <div className="portfolio-chat">
      <ChatLauncher onClick={onClick} loading={loading} />
    </div>
  );
}

export function PortfolioAssistant() {
  const [activated, setActivated] = useState(false);
  return activated ? (
    <ChatLoadBoundary>
      <Suspense fallback={<Launcher loading />}>
        <Chat initialOpen />
      </Suspense>
    </ChatLoadBoundary>
  ) : (
    <Launcher onClick={() => setActivated(true)} />
  );
}
