import React from "react";
import { createRoot } from "react-dom/client";
import { PublicWidget } from "./public";
import css from "./directory/style.scoped.css?inline";
function mount(host) {
  const match = host.dataset.aadWidget?.match(/^\/w\/([0-9a-f-]{36})$/i);
  if (!match || host.shadowRoot) return;
  const root = host.attachShadow({ mode: "open" }),
    style = document.createElement("style"),
    box = document.createElement("div");
  style.textContent = css;
  root.append(style, box);
  createRoot(box).render(<PublicWidget wid={match[1]} />);
}
document.querySelectorAll("[data-aad-widget]").forEach(mount);
new MutationObserver((changes) =>
  changes.forEach((change) =>
    change.addedNodes.forEach((node) => {
      if (node.nodeType === 1) {
        if (node.matches("[data-aad-widget]")) mount(node);
        node.querySelectorAll("[data-aad-widget]").forEach(mount);
      }
    }),
  ),
).observe(document.documentElement, { childList: true, subtree: true });
