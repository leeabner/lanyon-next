/*
 * Adds a copy button to every code block.
 *
 * Works on highlighted blocks (<div class="highlight">) and on plain <pre>
 * blocks. Line numbers are left out of the copied text. Without JavaScript
 * the page simply shows no buttons.
 */
(function () {
  "use strict";

  var RESET_MS = 2000;
  var LABEL = "Copy code";
  // Two overlapping squares, swapped for a check mark after copying.
  var ICONS =
    '<svg class="icon-copy" viewBox="0 0 16 16" width="16" height="16" fill="none" ' +
    'stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/>' +
    '<path d="M10.5 3.5v-.5a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5"/>' +
    '</svg>' +
    '<svg class="icon-check" viewBox="0 0 16 16" width="16" height="16" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 8.5l3.5 3.5L13 4.5"/></svg>';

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
    button.title = LABEL;
    button.setAttribute("aria-label", LABEL);
    button.innerHTML = ICONS;
    wrapper.appendChild(button);

    function setState(state, label) {
      button.classList.toggle("is-copied", state === "copied");
      button.classList.toggle("is-failed", state === "failed");
      button.title = label;
      button.setAttribute("aria-label", label);
    }

    var timer;
    button.addEventListener("click", function () {
      copy(codeText(container)).then(function () {
        setState("copied", "Copied");
      }, function () {
        setState("failed", "Copy failed");
      }).then(function () {
        clearTimeout(timer);
        timer = setTimeout(function () { setState("", LABEL); }, RESET_MS);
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
