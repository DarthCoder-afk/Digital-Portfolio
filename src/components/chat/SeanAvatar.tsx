import { useState } from "react";

/** Registered pixel frames: smile/blink above, two mouth shapes below. */
export function SeanAvatar({
  variant = "launcher",
  speaking = false,
}: {
  variant?: "launcher" | "header";
  speaking?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={`sean-avatar sean-avatar--${variant}${speaking ? " sean-avatar--speaking" : ""}`}
      aria-hidden="true"
    >
      <span className="sean-avatar__halo" />
      <span className="sean-avatar__float">
        <span className="sean-avatar__frame">
          {failed ? (
            <span className="sean-avatar__fallback">SM</span>
          ) : (
            <img
              className="sean-avatar__image"
              src="/chat/sean-assistant-speaking-sprite.png"
              alt=""
              width={1254}
              height={1254}
              decoding="async"
              draggable={false}
              onError={() => setFailed(true)}
            />
          )}
        </span>
      </span>
    </span>
  );
}
