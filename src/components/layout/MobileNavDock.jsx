import { useEffect, useId, useState } from "react";

export function MobileNavDock({ items, activeHref, onNavigate }) {
  const [tip, setTip] = useState(null);
  const labelPrefix = useId();

  useEffect(() => {
    const mobile = window.matchMedia("(width < 768px)");
    const onBreakpointChange = () => {
      if (!mobile.matches) setTip(null);
    };
    mobile.addEventListener("change", onBreakpointChange);
    return () => mobile.removeEventListener("change", onBreakpointChange);
  }, []);

  useEffect(() => {
    if (!tip) return;
    const dismiss = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setTip(null);
    };
    document.addEventListener("keydown", dismiss, true);
    return () => document.removeEventListener("keydown", dismiss, true);
  }, [tip]);

  return (
    <nav className="mobile-dock" aria-label="Mobile navigation">
      <ul className="mobile-dock__items">
        {items.map(({ name, href, icon }) => {
          const Icon = icon;
          const labelId = `${labelPrefix}-${href.slice(1)}`;
          return (
            <li
              key={href}
              className="mobile-dock__item"
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") setTip(href);
              }}
              onPointerLeave={(event) => {
                if (!event.currentTarget.contains(document.activeElement))
                  setTip((current) => (current === href ? null : current));
              }}
            >
              <a
                className="mobile-dock__link"
                href={href}
                aria-label={name}
                aria-describedby={tip === href ? labelId : undefined}
                aria-current={activeHref === href ? "location" : undefined}
                onFocus={() => setTip(href)}
                onBlur={() => setTip(null)}
                onClick={(event) => {
                  setTip(null);
                  onNavigate(event, href);
                }}
              >
                <Icon size={21} strokeWidth={1.75} aria-hidden="true" />
              </a>
              <span
                id={labelId}
                role="tooltip"
                className="mobile-dock__tooltip"
                hidden={tip !== href}
              >
                <span>{name}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
