export function mountStudioEditor(root) {
  if (!root || root.dataset.mounted === "true") return;
  root.dataset.mounted = "true";
  const tracks = [];
  let sequence = 0;
  root.innerHTML = `
    <section class="gantry-edit-desk">
      <header><h3>Production &amp; Editing Desk</h3><p>Build a sequence from video, voice, music, and title cards. Each media item has its own trim and volume controls.</p></header>
      <div class="gantry-edit-toolbar">
        <label class="gantry-studio-import">＋ Add media <input id="gantryEditImport" type="file" accept="audio/*,video/*" multiple></label>
        <label>Project title <input id="gantryEditProjectName" maxlength="100" value="My GANTRY production"></label>
        <label>Canvas <select id="gantryEditRatio"><option value="16:9">16:9 Landscape</option><option value="9:16">9:16 Vertical</option><option value="1:1">1:1 Square</option></select></label>
        <button id="gantryEditExport" type="button">Export finished video</button>
      </div>
      <div class="gantry-edit-preview-wrap">
        <canvas id="gantryEditCanvas" width="1280" height="720" aria-label="Video composition preview"></canvas>
        <p id="gantryEditPreviewLabel" class="gantry-small">Preview updates while exporting. Export runs in real time in this browser.</p>
      </div>
      <div class="gantry-edit-track-head"><h4>Timeline tracks</h4><button id="gantryEditAddTitle" type="button">＋ Add title card</button></div>
      <div id="gantryEditTracks"><p class="gantry-small">Add or import media to start your timeline.</p></div>
      <p id="gantryEditStatus" class="gantry-small" role="status" aria-live="polite">Ready to edit.</p>
      <div class="gantry-edit-capabilities"><strong>Included editing controls</strong><span>Trim in/out · reorder tracks · audio gain · title overlays · transition style · landscape/vertical/square canvas · WebM video export</span></div>
    </section>`;
  const canvas = root.querySelector("#gantryEditCanvas");
  const ctx = canvas.getContext("2d");
  const tracksHost = root.querySelector("#gantryEditTracks");
  const status = root.querySelector("#gantryEditStatus");
  const ratio = root.querySelector("#gantryEditRatio");
  const titleInput = root.querySelector("#gantryEditProjectName");
  const exportButton = root.querySelector("#gantryEditExport");
  const mediaCache = new Map();

  function safeDuration(track) {
    return Math.max(0.25, (Number(track.end) || track.duration || 1) - (Number(track.start) || 0));
  }
  function totalDuration() {
    return tracks.reduce((sum, track) => sum + safeDuration(track), 0);
  }
  function addFile(file, label = file.name) {
    if (!file || (!file.type.startsWith("audio/") && !file.type.startsWith("video/"))) return;
    const url = URL.createObjectURL(file);
    const track = { id: ++sequence, file, url, name: label || "Media " + sequence, kind: file.type.startsWith("video/") ? "video" : "audio", start: 0, end: 0, duration: 0, volume: 1, transition: "cut", title: "" };
    tracks.push(track);
    const media = document.createElement(track.kind === "video" ? "video" : "audio");
    media.preload = "metadata";
    media.src = url;
    media.playsInline = true;
    mediaCache.set(track.id, media);
    media.addEventListener("loadedmetadata", () => {
      track.duration = Number.isFinite(media.duration) ? media.duration : 30;
      track.end = track.duration;
      render();
    }, { once: true });
    media.addEventListener("error", () => { status.textContent = "Could not read " + track.name + ". Try a browser-supported MP4, WebM, MP3, or WAV file."; }, { once: true });
    render();
  }
  function render() {
    tracksHost.replaceChildren();
    if (!tracks.length) {
      const empty = document.createElement("p");
      empty.className = "gantry-small";
      empty.textContent = "Add or import media to start your timeline.";
      tracksHost.appendChild(empty);
      return;
    }
    tracks.forEach((track, index) => {
      const card = document.createElement("article");
      card.className = "gantry-edit-track";
      const heading = document.createElement("div");
      heading.className = "gantry-edit-track-title";
      const label = document.createElement("strong");
      label.textContent = (index + 1) + ". " + track.name + " · " + track.kind;
      const controls = document.createElement("div");
      controls.className = "gantry-studio-buttons";
      const up = makeButton("↑", () => move(index, -1), index === 0);
      const down = makeButton("↓", () => move(index, 1), index === tracks.length - 1);
      const remove = makeButton("Remove", () => {
        URL.revokeObjectURL(track.url);
        tracks.splice(index, 1);
        mediaCache.delete(track.id);
        render();
      });
      controls.append(up, down, remove);
      heading.append(label, controls);
      const fields = document.createElement("div");
      fields.className = "gantry-edit-fields";
      fields.append(
        makeNumber("Trim in (sec)", track.start, 0, Math.max(0, track.duration - 0.25), value => { track.start = Math.min(value, track.end - 0.25); render(); }),
        makeNumber("Trim out (sec)", track.end, 0.25, Math.max(.25, track.duration), value => { track.end = Math.max(value, track.start + .25); render(); }),
        makeNumber("Volume", track.volume, 0, 2, value => { track.volume = value; }, .05)
      );
      const transition = document.createElement("label");
      transition.textContent = "Transition to next";
      const select = document.createElement("select");
      [["cut","Cut"],["fade","Crossfade video"],["dip","Dip to black"]].forEach(([value,text]) => {
        const option = document.createElement("option"); option.value = value; option.textContent = text; select.appendChild(option);
      });
      select.value = track.transition;
      select.addEventListener("change", () => track.transition = select.value);
      transition.appendChild(select);
      fields.appendChild(transition);
      const titleLabel = document.createElement("label");
      titleLabel.textContent = "On-screen title";
      const title = document.createElement("input");
      title.maxLength = 140; title.placeholder = "Optional title overlay"; title.value = track.title;
      title.addEventListener("input", () => track.title = title.value);
      titleLabel.appendChild(title); fields.appendChild(titleLabel);
      const bar = document.createElement("div");
      bar.className = "gantry-edit-clip-bar";
      bar.style.width = Math.max(12, safeDuration(track) / Math.max(1,totalDuration()) * 100) + "%";
      bar.textContent = track.kind === "video" ? "▰ VIDEO" : "♫ AUDIO";
      card.append(heading, fields, bar);
      tracksHost.appendChild(card);
    });
  }
  function makeButton(text, action, disabled = false) {
    const button = document.createElement("button"); button.type = "button"; button.textContent = text; button.disabled = disabled; button.addEventListener("click", action); return button;
  }
  function makeNumber(labelText, value, min, max, change, step = .1) {
    const label = document.createElement("label"); label.textContent = labelText;
    const input = document.createElement("input"); input.type = "number"; input.min = min; input.max = max; input.step = step; input.value = Number(value).toFixed(2);
    input.addEventListener("change", () => change(Math.min(max,Math.max(min,Number(input.value)||0))));
    label.appendChild(input); return label;
  }
  function move(index, delta) {
    const next = index + delta;
    if (next < 0 || next >= tracks.length) return;
    [tracks[index],tracks[next]] = [tracks[next],tracks[index]];
    render();
  }
  root.querySelector("#gantryEditImport").addEventListener("change", event => {
    [...(event.target.files || [])].forEach(file => addFile(file));
    event.target.value = "";
  });
  root.querySelector("#gantryEditAddTitle").addEventListener("click", () => {
    const id = ++sequence;
    tracks.push({ id, file: null, url: "", name: "Title card " + id, kind: "title", start: 0, end: 5, duration: 5, volume: 0, transition: "fade", title: "Your title here" });
    render();
  });
    ratio.addEventListener("change", () => {
    const [w,h] = ratio.value.split(":").map(Number);
    const width = 1280; canvas.width = width; canvas.height = Math.round(width*h/w);
    drawFrame(0);
  });
  function drawFrame(time, activeTrack = null, alpha = 1) {
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = "#101827"; ctx.fillRect(0,0,w,h);
    let cursor = 0;
    let selected = activeTrack;
    if (!selected) {
      for (const track of tracks) {
        const duration = safeDuration(track);
        if (time >= cursor && time < cursor + duration) { selected = track; break; }
        cursor += duration;
      }
    } else {
      cursor = time;
    }
    if (selected) {
      const media = mediaCache.get(selected.id);
      if (selected.kind === "video" && media && media.readyState >= 2) {
        const scale = Math.min(w/media.videoWidth,h/media.videoHeight);
        const dw = media.videoWidth*scale, dh = media.videoHeight*scale;
        ctx.globalAlpha = alpha;
        ctx.drawImage(media,(w-dw)/2,(h-dh)/2,dw,dh);
        ctx.globalAlpha = 1;
      } else if (selected.kind === "title" || selected.kind === "audio") {
        ctx.fillStyle = "#172b49"; ctx.fillRect(0,0,w,h);
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold " + Math.max(28,Math.round(w*.045)) + "px system-ui";
        wrapText(ctx,selected.title || selected.name,w/2,h/2,w*.82,Math.round(w*.055));
      }
      if (selected.title && selected.kind !== "title") {
        ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0,h*.78,w,h*.22);
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold " + Math.max(24,Math.round(w*.035)) + "px system-ui";
        wrapText(ctx,selected.title,w/2,h*.89,w*.88,Math.round(w*.045));
      }
    }
  }
  function wrapText(context, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(/\s+/); let line = ""; const lines = [];
    for (const word of words) {
      const test = line ? line + " " + word : word;
      if (context.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test;
    }
    if (line) lines.push(line);
    const startY = y - ((lines.length - 1)*lineHeight)/2;
    lines.forEach((item,i) => context.fillText(item,x,startY+i*lineHeight));
  }
  function wait(ms) { return new Promise(resolve => setTimeout(resolve,ms)); }
  async function exportProject() {
    if (!tracks.length) { status.textContent = "Add media before exporting."; return; }
    if (!window.MediaRecorder || !canvas.captureStream) { status.textContent = "Video export is not supported in this browser. Try a recent Chrome browser."; return; }
    const duration = totalDuration();
    if (!duration) return;
    exportButton.disabled = true;
    status.textContent = "Preparing the export. Keep GANTRY open until it finishes.";
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    let audioContext, destination, canvasStream, recorder, raf, stopped = false;
    const chunks = [];
    const started = performance.now();
    try {
      audioContext = AudioContextClass ? new AudioContextClass() : null;
      destination = audioContext ? audioContext.createMediaStreamDestination() : null;
      if (audioContext) await audioContext.resume();
      const sources = [];
      const exportMedia = new Map();
      for (const track of tracks) {
        if (track.kind === "title") continue;
        const original = mediaCache.get(track.id);
        if (!original) continue;
        const media = document.createElement(track.kind === "video" ? "video" : "audio");
        media.src = track.url; media.preload = "auto"; media.playsInline = true;
        await new Promise(resolve => { if (media.readyState >= 1) resolve(); else { media.addEventListener("loadedmetadata",resolve,{once:true}); media.addEventListener("error",resolve,{once:true}); } });
        exportMedia.set(track.id,media);
        if (audioContext) {
          const source = audioContext.createMediaElementSource(media);
          const gain = audioContext.createGain(); gain.gain.value = track.volume;
          source.connect(gain); gain.connect(destination);
          sources.push({track,media,source,gain});
        }
      }
      const videoStream = canvas.captureStream(30);
      const combined = new MediaStream([...videoStream.getVideoTracks(), ...(destination ? destination.stream.getAudioTracks() : [])]);
      const mime = ["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(value => MediaRecorder.isTypeSupported(value)) || "";
      recorder = new MediaRecorder(combined,mime ? {mimeType:mime} : undefined);
      recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
      const finished = new Promise(resolve => { recorder.onstop = resolve; });
      recorder.start(500);
      let position = 0;
      let activeIndex = -1;
      let activeStart = 0;
      let activeTrack = null;
      function frame() {
        if (stopped) return;
        const elapsed = (performance.now()-started)/1000;
        let cursor = 0, found = null, foundIndex = -1;
        for (let i=0;i<tracks.length;i++) {
          const track = tracks[i], length = safeDuration(track);
          if (elapsed >= cursor && elapsed < cursor+length) { found=track; foundIndex=i; position=elapsed-cursor; break; }
          cursor += length;
        }
        if (found && foundIndex !== activeIndex) {
          if (activeTrack) { const previous=exportMedia.get(activeTrack.id); if(previous) previous.pause(); }
          activeIndex=foundIndex; activeTrack=found; activeStart=elapsed;
          const media=exportMedia.get(found.id);
          if(media && found.kind!=="title") { media.currentTime=Math.min(found.duration,found.start); media.play().catch(()=>{}); }
        }
        const media=found ? exportMedia.get(found.id) : null;
        if (media && found.kind==="video" && media.readyState>=2) {
          const w=canvas.width,h=canvas.height,scale=Math.min(w/media.videoWidth,h/media.videoHeight),dw=media.videoWidth*scale,dh=media.videoHeight*scale;
          ctx.fillStyle="#101827";ctx.fillRect(0,0,w,h);ctx.drawImage(media,(w-dw)/2,(h-dh)/2,dw,dh);
        } else drawFrame(elapsed,found);
        if (found?.title && found.kind!=="title") {
          ctx.fillStyle="rgba(0,0,0,.58)";ctx.fillRect(0,canvas.height*.78,canvas.width,canvas.height*.22);
          ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="bold "+Math.max(24,Math.round(canvas.width*.035))+"px system-ui";
          wrapText(ctx,found.title,canvas.width/2,canvas.height*.89,canvas.width*.88,Math.round(canvas.width*.045));
        }
        if (found && found.transition !== "cut") {
          const remaining = safeDuration(found) - position;
          const fadeLength = Math.min(0.8, safeDuration(found) / 3);
          if (remaining < fadeLength) {
            const opacity = found.transition === "dip" ? 1 - Math.max(0, remaining / fadeLength) : Math.max(0, 1 - remaining / fadeLength);
            ctx.fillStyle = "rgba(0,0,0," + opacity.toFixed(3) + ")";
            ctx.fillRect(0,0,canvas.width,canvas.height);
          }
        }
        if (elapsed >= duration) { stopped=true; recorder.stop(); return; }
        raf=requestAnimationFrame(frame);
      }
      for (const track of tracks) {
        const media=mediaCache.get(track.id);
        if (!media || track.kind==="title" || !audioContext) continue;
        const gainNode = sources.find(item=>item.track===track)?.gain;
        if (gainNode) gainNode.gain.value=track.volume;
      }
      frame();
      const safety = setTimeout(()=>{ if(!stopped){stopped=true;recorder.stop();} },(duration+5)*1000);
      await finished; clearTimeout(safety); cancelAnimationFrame(raf);
      exportMedia.forEach(media=>media.pause());
      const blob=new Blob(chunks,{type:recorder.mimeType||"video/webm"});
      if(!blob.size) throw new Error("The browser produced an empty export.");
      const url=URL.createObjectURL(blob);
      const filename=(titleInput.value.trim()||"GANTRY production").replace(/[^a-z0-9-_]+/gi,"-")+".webm";
      const link=document.createElement("a");link.href=url;link.download=filename;link.click();
      status.textContent="Export complete: "+filename+". The video was rendered in real time.";
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    } catch (error) {
      status.textContent="Export failed: "+error.message;
    } finally {
      stopped=true;cancelAnimationFrame(raf);
      tracks.forEach(track=>{const media=mediaCache.get(track.id);if(media)media.pause();});
      if(audioContext) await audioContext.close().catch(()=>{});
      exportButton.disabled=false;
    }
  }
  exportButton.addEventListener("click",exportProject);
  window.addEventListener("gantry-studio-add-media", event => {
    const detail=event.detail;
    if(detail?.file) addFile(detail.file,detail.name);
  });
  window.addEventListener("beforeunload",()=>tracks.forEach(track=>URL.revokeObjectURL(track.url)),{once:true});
  drawFrame(0);
}
