/*
 * Adds a "Copy" button to every code block.
 *
 * Works on highlighted blocks (<div class="highlight">) and on plain <pre>
 * blocks. Line numbers are left out of the copied text. Without JavaScript
 * the page simply shows no buttons.
 */
(function () {
  "use strict";

  var RESET_MS = 2000;

  function codeText(container) {
    // With table-style line numbers the code is in the last cell.
    var code = container.querySelector("td:last-child pre code") ||
               container.querySelector("pre code") ||
               container.querySelector("pre");
    if (!code) { return ""; }
    var copy = code.cloneNode(true);
    // Hugo wraps inline line numbers in .ln; drop them.
    copy.querySelectorAll(".ln, .lnt").forEach(function (n) { n.remove(); });
    return copy.textContent.replace(/\n$/, "");
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { /* ignore */ }
    document.body.removeChild(area);
    return ok ? Promise.resolve() : Promise.reject(new Error("copy failed"));
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return fallbackCopy(text);
  }

  function addButton(container) {
    var wrapper = document.createElement("div");
    wrapper.className = "code-block";
    container.parentNode.insertBefore(wrapper, container);
    wrapper.appendChild(container);

    var button = document.createElement("button");
    button.type = "button";
    button.className = "copy-code";
    button.textContent = "Copy";
    button.setAttribute("aria-label", "Copy code to clipboard");
    wrapper.appendChild(button);

    var timer;
    button.addEventListener("click", function () {
      copy(codeText(container)).then(function () {
        button.textContent = "Copied";
        button.classList.add("is-copied");
      }, function () {
        button.textContent = "Failed";
      }).then(function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          button.textContent = "Copy";
          button.classList.remove("is-copied");
        }, RESET_MS);
      });
    });
  }

  function init() {
    var seen = [];
    document.querySelectorAll(".content .highlight, .content pre").forEach(function (el) {
      // A <pre> inside a .highlight is handled by its container.
      if (el.tagName === "PRE" && el.closest(".highlight")) { return; }
      // Skip anything already handled (e.g. nested containers).
      if (seen.some(function (s) { return s.contains(el); })) { return; }
      seen.push(el);
      addButton(el);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
