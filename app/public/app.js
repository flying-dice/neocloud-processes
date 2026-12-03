/* global Framework7 */
"use strict";

new Framework7({ el: "#app", theme: "ios", darkMode: "auto" });
let route = "processes";
const title = document.querySelector("#availability");
const detail = document.querySelector("#availability-detail");
const retry = document.querySelector("#retry");
let current = 0;

async function refresh() {
  const requestId = ++current;
  retry.disabled = true;
  title.textContent = "Reading the Machine…";
  detail.textContent = "";
  try {
    const response = await fetch(new URL("api/" + route, location.href), { cache: "no-store" });
    const body = await response.json();
    if (requestId !== current) return;
    if (body.code !== "process-provider-unavailable") throw new Error("Availability is unknown.");
    title.textContent = "This machine could not be measured";
    detail.textContent = body.error;
  } catch {
    if (requestId !== current) return;
    title.textContent = "Couldn’t Check Availability";
    detail.textContent = "Check your NeoCloud connection and try again.";
  } finally {
    if (requestId === current) retry.disabled = false;
  }
}

for (const control of document.querySelectorAll("[data-reading]")) {
  control.addEventListener("click", () => {
    route = control.dataset.reading;
    for (const choice of document.querySelectorAll("[data-reading]")) {
      choice.classList.toggle("button-active", control === choice);
      choice.setAttribute("aria-pressed", String(control === choice));
    }
    refresh();
  });
}

retry.addEventListener("click", refresh);
refresh();
