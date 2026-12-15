import { useEffect } from "react";

const KEYBOARD_MIN_HEIGHT = 120;
const ZOOMED_SCALE = 1.01;

function isTextField(element: Element | null): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false;
  return (
    element.tagName === "INPUT" ||
    element.tagName === "TEXTAREA" ||
    element.isContentEditable
  );
}

function revealFocusedField() {
  const element = document.activeElement;
  if (isTextField(element)) element.scrollIntoView({ block: "center" });
}

export function WebKeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    let open = false;

    const update = () => {
      if (viewport.scale > ZOOMED_SCALE) return;
      const covered = window.innerHeight - viewport.height;
      const keyboardUp =
        covered > KEYBOARD_MIN_HEIGHT && isTextField(document.activeElement);
      if (keyboardUp) {
        root.style.height = `${Math.round(viewport.height)}px`;
        if (window.scrollY !== 0 || viewport.offsetTop !== 0) {
          window.scrollTo(0, 0);
        }
        if (!open) requestAnimationFrame(revealFocusedField);
        open = true;
      } else if (open) {
        root.style.height = "";
        open = false;
      }
    };

    const onFocusIn = () => {
      if (open) requestAnimationFrame(revealFocusedField);
    };

    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      document.removeEventListener("focusin", onFocusIn);
      root.style.height = "";
    };
  }, []);

  return null;
}
