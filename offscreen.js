chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    (async () => {
      if (msg.type !== "PLAY_SOUND") return;
  
      try {
        const audio = document.getElementById("beep");
        if (!audio) throw new Error("No <audio id='beep'> found");
  
        audio.currentTime = 0;
  
        const p = audio.play();
        if (p && typeof p.then === "function") await p;
  
        console.log("Audio played ✅");
        sendResponse({ ok: true });
      } catch (e) {
        console.error("Audio play failed ❌", e);
        sendResponse({ ok: false, error: String(e) });
      }
    })();
  
    return true;
  });
  