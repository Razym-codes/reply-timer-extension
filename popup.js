let selectedMinutes = 2;

function send(msg) {
  return chrome.runtime.sendMessage(msg);
}

function fmtTime(ms) {
  const s = Math.max(0, Math.floor((ms - Date.now()) / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

async function refresh() {
  const res = await send({ type: "GET_STATE" });
  const state = res.state;

  selectedMinutes = state.intervalMinutes ?? 2;

  // highlight selected
  document.querySelectorAll("#intervals button").forEach(b => {
    b.classList.toggle("selected", Number(b.dataset.min) === selectedMinutes);
  });

  const status = document.getElementById("status");
  if (!state.running || !state.nextRingAt) {
    status.textContent = "Not running";
  } else {
    status.textContent = `Running (${selectedMinutes}m) • Next in ${fmtTime(state.nextRingAt)}`;
  }
}

document.getElementById("intervals").addEventListener("click", async (e) => {
  if (e.target.tagName !== "BUTTON") return;
  const minutes = Number(e.target.dataset.min);
  selectedMinutes = minutes;
  await send({ type: "SET_INTERVAL", minutes });
  await refresh();
});

document.getElementById("start").addEventListener("click", async () => {
  await send({ type: "START", minutes: selectedMinutes ?? 2 });
  await refresh();
});

document.getElementById("snooze").addEventListener("click", async () => {
  await send({ type: "SNOOZE" });
  await refresh();
});

document.getElementById("stop").addEventListener("click", async () => {
  await send({ type: "STOP" });
  await refresh();
});

refresh();
setInterval(refresh, 1000); // update countdown in popup
