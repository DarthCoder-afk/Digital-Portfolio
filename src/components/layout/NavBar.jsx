import { useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  CodeXml,
  FolderKanban,
  Github,
  House,
  Linkedin,
  Send,
  UserRound,
} from "lucide-react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import {
  handleSectionLinkClick,
  NAV_SCROLL_OFFSET,
} from "@/lib/scrollToSection";
import { MobileNavDock } from "./MobileNavDock";

const navItems = [
  { name: "Home", href: "#hero", icon: House },
  { name: "About", href: "#about", icon: UserRound },
  { name: "Experience", href: "#experience", icon: BriefcaseBusiness },
  { name: "Skills", href: "#skills", icon: CodeXml },
  { name: "Projects", href: "#projects", icon: FolderKanban },
  { name: "Contact", href: "#contact", icon: Send },
];

const socialLinks = [
  { href: "https://github.com/DarthCoder-afk", icon: Github, label: "GitHub" },
  {
    href: "https://www.linkedin.com/in/seanmichaelarriolaborje",
    icon: Linkedin,
    label: "LinkedIn",
  },
];

export const NavBar = () => {
  const [activeHref, setActiveHref] = useState("#hero");
  const progressRef = useRef(null);

  useEffect(() => {
    const sections = navItems
      .map(({ href }) => document.getElementById(href.slice(1)))
      .filter(Boolean);

    const updateNavigation = (self) => {
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${self.progress})`;
      }
      const readingLine = Math.max(
        NAV_SCROLL_OFFSET,
        window.innerHeight * 0.35,
      );
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= readingLine)
          current = section;
      }
      if (current) setActiveHref(`#${current.id}`);
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: updateNavigation,
        onRefresh: updateNavigation,
      });
    });

    return () => ctx.revert();
  }, []);

  const onNavClick = (event, href) => {
    handleSectionLinkClick(event, href, {
      onNavigate: () => setActiveHref(href),
    });
  };

  return (
    <>
      <header className="nav-bar fixed inset-x-0 top-0 z-[120]">
        <div className="container flex items-center justify-between py-5 md:py-6">
          <a
            href="#hero"
            onClick={(event) => onNavClick(event, "#hero")}
            aria-label="Sean Michael Borje — Home"
            aria-current={activeHref === "#hero" ? "location" : undefined}
            className="nav-bar__brand relative inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center transition-opacity before:absolute before:-inset-1.5 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground active:opacity-50"
          >
            <img
              src="/favicon.svg"
              alt=""
              width={32}
              height={32}
              className="block h-8 w-8"
            />
          </a>

          <div className="flex items-center gap-6 md:gap-8">
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-6 md:flex"
            >
              {navItems.slice(1).map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  onClick={(event) => onNavClick(event, item.href)}
                  aria-current={
                    activeHref === item.href ? "location" : undefined
                  }
                  className="text-label text-muted-foreground transition-colors hover:text-foreground aria-[current=location]:text-foreground"
                >
                  {item.name}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-4">
              {socialLinks.map((link) => {
                const SocialIcon = link.icon;
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={link.label}
                    className="flex h-10 w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground md:h-8 md:w-8"
                  >
                    <SocialIcon size={16} strokeWidth={1.5} />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        <div className="nav-bar__progress-track h-px w-full">
          <div ref={progressRef} className="scroll-progress h-full w-full" />
        </div>
      </header>

      <MobileNavDock
        items={navItems}
        activeHref={activeHref}
        onNavigate={onNavClick}
      />
    </>
  );
};
