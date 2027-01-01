export function mountRecordingStudio(root) {
  if (!root || root.dataset.mounted === "true") return;
  root.dataset.mounted = "true";
  root.innerHTML = `
    <section class="gantry-recording-studio">
      <header class="gantry-chat-heading">
        <h2>GANTRY Recording Studio</h2>
        <p>Record voice, music, and camera video. Review your takes and export the original media.</p>
      </header>
      <div class="gantry-studio-mode" role="group" aria-label="Recording mode">
        <button type="button" data-mode="audio" class="active">🎙 Audio</button>
        <button type="button" data-mode="video">🎥 Video</button>
      </div>
      <section class="gantry-studio-console">
        <div class="gantry-studio-preview">
          <video id="gantryStudioPreview" autoplay muted playsinline hidden></video>
          <div id="gantryStudioAudioVisual" class="gantry-studio-audio-visual"><span>◉</span><strong>Audio recording</strong><small>Microphone input</small></div>
        </div>
        <div class="gantry-studio-controls">
          <label>Take name <input id="gantryStudioName" maxlength="100" value="My recording"></label>
          <div class="gantry-studio-buttons">
            <button type="button" id="gantryStudioStart">● Record</button>
            <button type="button" id="gantryStudioPause" disabled>Ⅱ Pause</button>
            <button type="button" id="gantryStudioStop" disabled>■ Stop</button>
          </div>
          <p id="gantryStudioStatus" role="status" aria-live="polite">Ready. Choose Audio or Video and press Record.</p>
          <p class="gantry-small">Your browser or Android app will ask for microphone or camera permission. Recording starts only when you press Record.</p>
        </div>
      </section>
      <section class="gantry-studio-library">
        <div class="gantry-studio-library-heading"><h3>Your takes</h3><label class="gantry-studio-import">Import audio/video <input id="gantryStudioImport" type="file" accept="audio/*,video/*"></label></div>
        <div id="gantryStudioTakes"><p class="gantry-small">No recordings yet.</p></div>
      </section>
      <div id="gantryStudioEditor"></div>
    </section>`;
  let mode = "audio";
  let stream = null;
  let recorder = null;
  let chunks = [];
  let startedAt = 0;
  let timer = null;
  let elapsed = 0;
  let activeUrl = null;
  const takes = [];
  const preview = root.querySelector("#gantryStudioPreview");
  const visual = root.querySelector("#gantryStudioAudioVisual");
  const status = root.querySelector("#gantryStudioStatus");
  const start = root.querySelector("#gantryStudioStart");
  const pause = root.querySelector("#gantryStudioPause");
  const stop = root.querySelector("#gantryStudioStop");
  const name = root.querySelector("#gantryStudioName");
  const library = root.querySelector("#gantryStudioTakes");

  function releaseStream() {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    preview.srcObject = null;
  }
  function formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    return String(Math.floor(seconds / 60)).padStart(2,"0") + ":" + String(seconds % 60).padStart(2,"0");
  }
  function renderTakes() {
    library.replaceChildren();
    if (!takes.length) {
      const empty = document.createElement("p");
      empty.className = "gantry-small";
      empty.textContent = "No recordings yet.";
      library.appendChild(empty);
      return;
    }
    takes.forEach(take => {
      const card = document.createElement("article");
      card.className = "gantry-studio-take";
      const heading = document.createElement("strong");
      heading.textContent = take.name;
      const meta = document.createElement("p");
      meta.className = "gantry-small";
      meta.textContent = take.kind.toUpperCase() + " · " + formatTime(take.duration) + " · " + (take.file.size / 1024 / 1024).toFixed(2) + " MB";
      const media = document.createElement(take.kind === "video" ? "video" : "audio");
      media.controls = true;
      media.playsInline = true;
      media.src = take.url;
      if (take.kind === "video") media.className = "gantry-studio-playback";
      const actions = document.createElement("div");
      actions.className = "gantry-studio-buttons";
      const download = document.createElement("button");
      download.type = "button";
      download.textContent = "Download";
      download.addEventListener("click", () => {
        const link = document.createElement("a");
        link.href = take.url;
        link.download = take.filename;
        link.click();
      });
      const addToEdit = document.createElement("button");
      addToEdit.type = "button";
      addToEdit.textContent = "Add to editing timeline";
      addToEdit.addEventListener("click", () => {
        window.dispatchEvent(new CustomEvent("gantry-studio-add-media", { detail: { file: take.file, name: take.name } }));
        status.textContent = "Added " + take.name + " to the editing timeline.";
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Delete";
      remove.addEventListener("click", () => {
        URL.revokeObjectURL(take.url);
        takes.splice(takes.indexOf(take), 1);
        renderTakes();
      });
      actions.append(download, addToEdit, remove);
      card.append(heading, meta, media, actions);
      library.appendChild(card);
    });
  }
  function preferredMime() {
    const options = mode === "video"
      ? ["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"]
      : ["audio/webm;codecs=opus","audio/webm","audio/mp4"];
    return options.find(type => window.MediaRecorder && MediaRecorder.isTypeSupported(type)) || "";
  }
  async function begin() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      status.textContent = "Recording is not supported in this browser or device.";
      return;
    }
    try {
      releaseStream();
      stream = await navigator.mediaDevices.getUserMedia(mode === "video"
        ? { audio: true, video: { facingMode: "user" } }
        : { audio: { echoCancellation: true, noiseSuppression: true }, video: false });
      if (mode === "video") {
        preview.hidden = false;
        visual.hidden = true;
        preview.srcObject = stream;
      } else {
        preview.hidden = true;
        visual.hidden = false;
      }
      chunks = [];
      const mimeType = preferredMime();
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
      recorder.onerror = () => { status.textContent = "The recording encountered an error."; releaseStream(); };
      recorder.onstop = () => {
        clearInterval(timer);
        const blob = new Blob(chunks, { type: recorder.mimeType || (mode === "video" ? "video/webm" : "audio/webm") });
        if (blob.size) {
          const url = URL.createObjectURL(blob);
          const ext = blob.type.includes("mp4") ? "mp4" : "webm";
          const safe = (name.value.trim() || "GANTRY recording").replace(/[^a-z0-9-_]+/gi,"-");
          takes.unshift({ name: name.value.trim() || "GANTRY recording", kind: mode, file: blob, url, duration: elapsed, filename: safe + "." + ext });
          renderTakes();
          status.textContent = "Recording saved in this studio session. Download it to keep a permanent copy.";
        } else {
          status.textContent = "No media was captured. Please try recording again.";
        }
        releaseStream();
        start.disabled = false; pause.disabled = true; stop.disabled = true;
        pause.textContent = "Ⅱ Pause";
      };
      recorder.start(500);
      startedAt = Date.now();
      elapsed = 0;
      timer = setInterval(() => {
        const seconds = formatTime(Date.now() - startedAt);
        status.textContent = "Recording · " + seconds;
      }, 500);
      start.disabled = true; pause.disabled = false; stop.disabled = false;
      status.textContent = "Recording · 00:00";
    } catch (error) {
      releaseStream();
      status.textContent = error.name === "NotAllowedError"
        ? "Permission was denied. Allow microphone or camera access and try again."
        : "Could not start recording: " + error.message;
    }
  }
  start.addEventListener("click", begin);
  pause.addEventListener("click", () => {
    if (!recorder || recorder.state === "inactive") return;
    if (recorder.state === "recording") {
      elapsed += Date.now() - startedAt;
      recorder.pause(); clearInterval(timer);
      pause.textContent = "▶ Resume";
      status.textContent = "Recording paused.";
    } else {
      recorder.resume(); startedAt = Date.now();
      timer = setInterval(() => { status.textContent = "Recording · " + formatTime(elapsed + Date.now()-startedAt); },500);
      pause.textContent = "Ⅱ Pause";
      status.textContent = "Recording resumed.";
    }
  });
  stop.addEventListener("click", () => {
    if (recorder && recorder.state !== "inactive") {
      if (recorder.state === "recording") elapsed += Date.now() - startedAt;
      recorder.stop();
    }
  });
  root.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => {
    if (recorder && recorder.state !== "inactive") return;
    mode = button.dataset.mode;
    root.querySelectorAll("[data-mode]").forEach(item => item.classList.toggle("active", item === button));
    preview.hidden = true; visual.hidden = mode !== "audio";
    status.textContent = mode === "video" ? "Video mode ready. Camera and microphone will start when you press Record." : "Audio mode ready. Microphone will start when you press Record.";
  }));
  root.querySelector("#gantryStudioImport").addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const kind = file.type.startsWith("video/") ? "video" : "audio";
    const url = URL.createObjectURL(file);
    takes.unshift({ name: file.name, kind, file, url, duration: 0, filename: file.name });
    window.dispatchEvent(new CustomEvent("gantry-studio-add-media", { detail: { file, name: file.name } }));
    renderTakes();
    status.textContent = "Imported for playback. Download remains available.";
    event.target.value = "";
  });
  window.addEventListener("beforeunload", () => {
    releaseStream();
    takes.forEach(take => URL.revokeObjectURL(take.url));
    if (activeUrl) URL.revokeObjectURL(activeUrl);
  }, { once: true });
}
