const ALARM_NAME = "reply_timer_alarm";

async function getState() {
  const state = await chrome.storage.local.get(["running", "intervalMinutes", "nextRingAt"]);
  return {
    running: state.running ?? false,
    intervalMinutes: state.intervalMinutes ?? 2,
    nextRingAt: state.nextRingAt ?? null
  };
}

async function ensureOffscreen() {
    const offscreenUrl = chrome.runtime.getURL("offscreen.html");
  
    // Check if already exists
    const existing = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [offscreenUrl]
    });
  
    if (existing.length > 0) {
      console.log("Offscreen already exists");
      return true;
    }
  
    try {
      console.log("Creating offscreen...");
      await chrome.offscreen.createDocument({
        url: "offscreen.html",
        reasons: ["AUDIO_PLAYBACK"],
        justification: "Play beep sound on timer"
      });
      console.log("Offscreen created ✅");
      return true;
    } catch (e) {
      console.error("Failed to create offscreen ❌", e);
      return false;
    }
  }
  
  async function playSound() {
    const ok = await ensureOffscreen();
    if (!ok) return;
  
    try {
      const res = await chrome.runtime.sendMessage({ type: "PLAY_SOUND" });
      console.log("PLAY_SOUND response:", res);
    } catch (e) {
      console.error("Failed to send PLAY_SOUND message ❌", e);
    }
  }
  

async function setState(partial) {
  await chrome.storage.local.set(partial);
}

async function scheduleNext(minutes) {
  const delayMinutes = minutes;
  const nextRingAt = Date.now() + delayMinutes * 60 * 1000;

  await chrome.alarms.clear(ALARM_NAME);
  chrome.alarms.create(ALARM_NAME, { delayInMinutes: delayMinutes });

  await setState({ running: true, intervalMinutes: minutes, nextRingAt });
}

async function stopTimer() {
  await chrome.alarms.clear(ALARM_NAME);
  await setState({ running: false, nextRingAt: null });
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM_NAME) return;

  const { running, intervalMinutes } = await getState();
  if (!running) return;

  chrome.notifications.create({
    type: "basic",
    iconUrl: "icon.png", // add any 128x128 icon
    title: "Reply check-in",
    message: `Time to send an update. Snooze = +${intervalMinutes} min.`
  });

  await playSound();

  // IMPORTANT: Do NOT auto-reschedule unless you want repeating rings.
  // Your flow sounds like: ring -> user snoozes or restarts manually.
});
  
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg.type === "START") {
      await scheduleNext(msg.minutes ?? 2);
      await playSound(); 
      sendResponse({ ok: true });
    } else if (msg.type === "SNOOZE") {
      const { intervalMinutes } = await getState();
      await scheduleNext(intervalMinutes); // snooze uses selected interval
      sendResponse({ ok: true });
    } else if (msg.type === "SET_INTERVAL") {
      await setState({ intervalMinutes: msg.minutes });
      sendResponse({ ok: true });
    } else if (msg.type === "STOP") {
      await stopTimer();
      sendResponse({ ok: true });
    } else if (msg.type === "GET_STATE") {
      const state = await getState();
      sendResponse({ ok: true, state });
    } else {
      sendResponse({ ok: false });
    }
  })();
  return true;
});
