const STYLE = `
.jarvis-console{margin:18px 0 20px;padding:18px;border:1px solid #27647b;border-radius:18px;background:radial-gradient(circle at 50% 0%,#15364a 0,#0a1b2b 42%,#06111d 100%);box-shadow:0 18px 50px #0006;overflow:hidden}
.jarvis-head{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.jarvis-identity{display:flex;align-items:center;gap:13px}
.jarvis-reactor{width:62px;height:62px;flex:none;border-radius:50%;display:grid;place-items:center;position:relative;background:radial-gradient(circle,#d8fbff 0 8%,#46d9ff 10% 18%,#0a5274 22% 36%,#061725 40%);box-shadow:0 0 18px #2acbff99,inset 0 0 12px #4bdcff88;animation:jarvis-pulse 3s ease-in-out infinite}
.jarvis-reactor:before,.jarvis-reactor:after{content:"";position:absolute;inset:4px;border:1px solid #69ddff99;border-radius:50%}
.jarvis-reactor:after{inset:-5px;border-style:dashed;animation:jarvis-spin 18s linear infinite}
@keyframes jarvis-pulse{50%{box-shadow:0 0 30px #2acbffcc,inset 0 0 20px #4bdcff}}
@keyframes jarvis-spin{to{transform:rotate(360deg)}}
.jarvis-kicker{font-size:10px;letter-spacing:.2em;color:#8ac9df}.jarvis-title{margin:3px 0;color:#e8faff;font-size:21px;letter-spacing:.08em}.jarvis-sub{margin:3px 0;color:#9bb9c8;font-size:12px}
.jarvis-state{font-size:11px;color:#7fe5c4;border:1px solid #347c70;border-radius:20px;padding:7px 10px}
.jarvis-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:17px 0}
.jarvis-metric{padding:11px;border:1px solid #1e4357;border-radius:11px;background:#071522aa;min-width:0}
.jarvis-metric b{display:block;color:#dff7ff;font-size:12px}.jarvis-metric span{display:block;margin-top:5px;color:#83a9bb;font-size:10px}
.jarvis-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.jarvis-actions button{font-size:11px;min-height:42px;padding:9px;background:#0d2a3d;border-color:#28627c}
.jarvis-actions button:active{transform:translateY(1px);background:#15506b}
.jarvis-input{display:flex;gap:8px;margin-top:12px}
.jarvis-input input{min-width:0;flex:1;margin:0;background:#06121e;border-color:#27647b}
.jarvis-input button{width:auto;white-space:nowrap;background:#b9f1ff;color:#062031;border:0}
.jarvis-foot{font-size:10px;color:#7594a6;margin:10px 0 0;line-height:1.5}
@media(max-width:560px){.jarvis-console{padding:13px}.jarvis-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.jarvis-metric{padding:8px}.jarvis-metric b{font-size:10px}.jarvis-metric span{font-size:9px}.jarvis-actions{grid-template-columns:repeat(2,minmax(0,1fr))}.jarvis-reactor{width:52px;height:52px}}
`;

function install(shell){
  if(shell.querySelector(".jarvis-console"))return;
  const style=document.createElement("style");style.textContent=STYLE;document.head.append(style);
  const panel=document.createElement("section");panel.className="jarvis-console";panel.setAttribute("aria-label","GANTRY JARVIS command interface");
  panel.innerHTML=`
    <div class="jarvis-head">
      <div class="jarvis-identity"><div class="jarvis-reactor" aria-hidden="true"></div><div><div class="jarvis-kicker">PERSONAL INTELLIGENCE SYSTEM</div><h2 class="jarvis-title">JARVIS MODE</h2><p class="jarvis-sub">Your voice-first command companion</p></div></div>
      <span class="jarvis-state" id="jarvisState">● ASSISTANT READY</span>
    </div>
    <div class="jarvis-grid">
      <div class="jarvis-metric"><b>CONVERSATION</b><span>Context-aware AI chat</span></div>
      <div class="jarvis-metric"><b>VOICE</b><span id="jarvisVoiceState">Press-to-talk available</span></div>
      <div class="jarvis-metric"><b>PRIVACY</b><span>Permission before device actions</span></div>
    </div>
    <div class="jarvis-actions">
      <button type="button" data-jarvis="briefing">Daily briefing</button>
      <button type="button" data-jarvis="research">Research assistant</button>
      <button type="button" data-jarvis="plan">Plan my day</button>
      <button type="button" data-jarvis="systems">System capabilities</button>
      <button type="button" data-jarvis="world">Open AI World</button>
      <button type="button" data-jarvis="voice">Activate voice input</button>
      <button type="button" data-jarvis="world-pause">Pause world</button>
      <button type="button" data-jarvis="world-resume">Resume world</button>
      <button type="button" data-jarvis="world-faster">Speed up world</button>
      <button type="button" data-jarvis="world-slower">Slow down world</button>
    </div>
    <form class="jarvis-input" id="jarvisCommandForm"><input id="jarvisCommand" maxlength="4000" autocomplete="off" placeholder="Ask GANTRY to do something…"><button type="submit">EXECUTE</button></form>
    <p class="jarvis-foot">JARVIS Mode uses your existing authenticated GANTRY AI, memory and voice features. Connected-device control, background wake listening and external actions remain subject to platform permissions and integrations.</p>`;
  const header=shell.querySelector(".gantry-header");header.insertAdjacentElement("afterend",panel);
  const input=panel.querySelector("#jarvisCommand");
  function send(text){
    const chatInput=shell.querySelector("#gantryMessageInput");
    const form=shell.querySelector("#gantryChatForm");
    if(!chatInput||!form)return;
    chatInput.value=text;
    form.requestSubmit();
    shell.querySelector('[data-gantry-tab="chat"]')?.click();
    panel.querySelector("#jarvisState").textContent="● PROCESSING REQUEST";
  }
  panel.querySelector("#jarvisCommandForm").addEventListener("submit",e=>{e.preventDefault();const value=input.value.trim();if(!value)return;send(value);input.value="";});
  const prompts={
    briefing:"Give me a concise daily briefing. Separate what you know from anything you need me to provide.",
    research:"Act as my research assistant. Help me investigate a topic and clearly identify sources and uncertainty.",
    plan:"Help me plan my day. Ask for any schedule details you need and organize my priorities.",
    systems:"Explain which GANTRY Personal AI capabilities are currently available, which integrations are connected, and which require setup.",
  };
  function sendWorldOrder(order){
    const orderInput=shell.querySelector("#gantryWorldCommandInput");
    const orderForm=shell.querySelector("#gantryWorldCommandForm");
    if(!orderInput||!orderForm){
      panel.querySelector("#jarvisState").textContent="● WORLD CONTROLS UNAVAILABLE";
      return;
    }
    orderInput.value=order;
    orderForm.requestSubmit();
    panel.querySelector("#jarvisState").textContent="● WORLD ORDER SENT";
  }
  const worldOrders={
    "world-pause":"pause movement",
    "world-resume":"resume movement",
    "world-faster":"speed up",
    "world-slower":"slow down"
  };
  panel.querySelectorAll("[data-jarvis]").forEach(button=>button.addEventListener("click",()=>{
    const action=button.dataset.jarvis;
    if(prompts[action])send(prompts[action]);
    if(action==="world")shell.querySelector("#enterAIWorld")?.click();
    if(action==="voice")shell.querySelector("#gantrySpeak")?.click();
    if(worldOrders[action])sendWorldOrder(worldOrders[action]);
  }));
  const wake=shell.querySelector("#gantryWakeToggle");
  const voice=shell.querySelector("#gantryVoiceToggle");
  function refresh(){
    const enabled=wake?.textContent.includes("Disable");
    panel.querySelector("#jarvisVoiceState").textContent=enabled?"Wake phrase enabled while app is open":"Press-to-talk available";
    panel.querySelector("#jarvisState").textContent=enabled?"● VOICE WAKE ENABLED":"● ASSISTANT READY";
  }
  wake?.addEventListener("click",()=>setTimeout(refresh,300));
  voice?.addEventListener("click",()=>setTimeout(refresh,100));
  refresh();
  const status=shell.querySelector("#gantryConnectionStatus");
  if(status)new MutationObserver(refresh).observe(status,{childList:true,subtree:true});
}
function boot(){
  document.querySelectorAll(".gantry-shell").forEach(install);
}
new MutationObserver(boot).observe(document.documentElement,{childList:true,subtree:true});
boot();
