const STYLE = `
.gantry-nexus-bar{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;margin:12px 0;padding:10px;border:1px solid var(--border-color,rgba(140,160,190,.25));border-radius:16px;background:var(--panel-bg,rgba(20,35,55,.72))}
.gantry-nexus-brand{display:flex;align-items:center;gap:9px;min-width:0}.gantry-nexus-orb{width:34px;height:34px;border-radius:50%;background:radial-gradient(circle,#e8fbff 0 8%,#62cfff 12% 24%,#164b72 35%,#071522 68%);box-shadow:0 0 18px #3cb9ed66}
.gantry-nexus-brand strong{display:block;letter-spacing:.12em;font-size:.85rem}.gantry-nexus-brand small{display:block;color:var(--muted-color,#91a6bd);font-size:.68rem}
.gantry-nexus-command{display:flex;gap:8px;min-width:0}.gantry-nexus-command input{flex:1;min-width:0;margin:0}.gantry-nexus-launch{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.gantry-nexus-launch button{min-height:36px;padding:7px 10px;font-size:.78rem}
.gantry-nexus-dock{display:flex;gap:6px;align-items:center;overflow-x:auto;padding:5px 1px 10px;scrollbar-width:thin}.gantry-nexus-dock button{flex:none;min-width:76px;display:grid;gap:3px;justify-items:center;padding:8px 10px;font-size:.72rem}.gantry-nexus-dock button span{font-size:1.15rem}.gantry-nexus-dock button.active{outline:2px solid var(--accent-color,#6b9cff)}
.gantry-shell .gantry-tabs,.gantry-shell .gantry-bottom-nav{display:none!important}
.gantry-shell .gantry-layout{grid-template-columns:minmax(0,1fr);gap:0}
.gantry-shell .gantry-sidebar{display:none!important;max-height:70vh;overflow:auto}
.gantry-shell.nexus-tools-open .gantry-layout{grid-template-columns:minmax(230px,290px) minmax(0,1fr);gap:14px}
.gantry-shell.nexus-tools-open .gantry-sidebar{display:block!important}
.gantry-nexus-status{font-size:.75rem;color:var(--muted-color,#91a6bd);padding:0 3px 8px}
.gantry-nexus-categories{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin:12px 0}
.gantry-nexus-category{display:flex;align-items:center;gap:9px;text-align:left;padding:12px;min-height:58px}
.gantry-nexus-category span{font-size:1.2rem}.gantry-nexus-category strong{display:block;font-size:.82rem}.gantry-nexus-category small{display:block;color:var(--muted-color,#91a6bd);font-size:.68rem}
@media(max-width:760px){.gantry-nexus-bar{grid-template-columns:minmax(0,1fr) auto}.gantry-nexus-command{grid-column:1/-1;grid-row:2}.gantry-nexus-launch{grid-column:2;grid-row:1}.gantry-shell.nexus-tools-open .gantry-layout{grid-template-columns:minmax(0,1fr)}.gantry-shell.nexus-tools-open .gantry-sidebar{max-height:55vh}}
`;
const ITEMS = [
  ["chat","◉","Assistant"],["saved","▣","My Work"],["office","▤","Office"],
  ["studio","▻","Creative"],["timer","◷","Timer"],["bluetooth","⌁","Devices"],
  ["world","◎","AI World"],["workshops","⚒","Workshops"]
];
function install(shell){
  if(shell.querySelector(".gantry-nexus-bar"))return;
  if(!document.querySelector("#gantryNexusStyle")){const style=document.createElement("style");style.id="gantryNexusStyle";style.textContent=STYLE;document.head.append(style);}
  const bar=document.createElement("section");bar.className="gantry-nexus-bar";bar.setAttribute("aria-label","GANTRY NEXUS command environment");
  bar.innerHTML=`
    <div class="gantry-nexus-brand"><span class="gantry-nexus-orb" aria-hidden="true"></span><div><strong>GANTRY NEXUS</strong><small>INTELLIGENT WORKSPACE</small></div></div>
    <form class="gantry-nexus-command" id="gantryNexusCommand"><input id="gantryNexusInput" maxlength="4000" autocomplete="off" placeholder="Tell GANTRY what you want done…"><button type="submit">Run</button></form>
    <div class="gantry-nexus-launch"><button type="button" id="gantryNexusTools">☷ Tools</button><button type="button" id="gantryNexusPermissions">⚙ Permissions</button><button type="button" id="gantryNexusHome">⌂ Home</button></div>`;
  const header=shell.querySelector(".gantry-header");header.insertAdjacentElement("afterend",bar);
  const dock=document.createElement("nav");dock.className="gantry-nexus-dock";dock.setAttribute("aria-label","NEXUS workspaces");
  ITEMS.forEach(([id,icon,label])=>{const b=document.createElement("button");b.type="button";b.dataset.nexusTab=id;b.innerHTML="<span aria-hidden='true'>"+icon+"</span><strong>"+label+"</strong>";b.addEventListener("click",()=>{const target=shell.querySelector('[data-gantry-tab="'+id+'"]');target?.click();dock.querySelectorAll("button").forEach(x=>x.classList.toggle("active",x===b));if(id!=="chat")shell.classList.remove("nexus-tools-open");});dock.append(b);});
  bar.insertAdjacentElement("afterend",dock);
  const status=document.createElement("div");status.className="gantry-nexus-status";status.textContent="One command environment · Your files and projects stay in your private GANTRY account.";dock.insertAdjacentElement("afterend",status);
  const permissions=document.createElement("section");
  permissions.className="gantry-panel";
  permissions.hidden=true;
  permissions.innerHTML="<h3>GANTRY NEXUS · Permissions</h3><p class='gantry-small'>Capabilities are disabled by default. Enabling permission does not mean a tool is connected. High-impact actions always require separate confirmation.</p><div id='gantryNexusCapabilities' class='gantry-small'>Loading capability controls…</div>";
  status.insertAdjacentElement("afterend",permissions);
  const capabilityHost=permissions.querySelector("#gantryNexusCapabilities");
  async function loadCapabilities(){
    try{
      const sessionToken=localStorage.getItem("gv_session_token");
      const response=await fetch("/api/nexus/capabilities",{headers:{Authorization:"Bearer "+sessionToken}});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Could not load permissions.");
      capabilityHost.replaceChildren();
      result.capabilities.forEach(item=>{
        const row=document.createElement("div");row.className="gantry-panel";
        const title=document.createElement("strong");title.textContent=item.name+" · "+item.risk.toUpperCase();
        const description=document.createElement("p");description.textContent=item.description;
        const state=document.createElement("p");state.className="gantry-small";state.textContent=item.available?"Connected runtime available":"Not connected · "+item.availability;
        const label=document.createElement("label");label.className="gantry-small";
        const toggle=document.createElement("input");toggle.type="checkbox";toggle.checked=item.enabled;toggle.disabled=item.risk==="critical"||!item.available;
        toggle.addEventListener("change",async()=>{
          const wanted=toggle.checked;toggle.disabled=true;
          try{
            const saved=await fetch("/api/nexus/permissions/"+encodeURIComponent(item.id),{method:"PUT",headers:{"Authorization":"Bearer "+sessionToken,"Content-Type":"application/json"},body:JSON.stringify({enabled:wanted})});
            const data=await saved.json();if(!saved.ok)throw new Error(data.error||"Permission update failed.");
            state.textContent="Permission "+(data.enabled?"enabled":"disabled")+" · runtime connection still required";
          }catch(error){toggle.checked=!wanted;state.textContent=error.message;}
          finally{toggle.disabled=!item.available||item.risk==="critical";}
        });
        label.append(toggle,document.createTextNode(" Allow this capability"));
        row.append(title,description,state,label);capabilityHost.append(row);
      });
    }catch(error){capabilityHost.textContent=error.message;}
  }
  bar.querySelector("#gantryNexusPermissions").addEventListener("click",()=>{
    permissions.hidden=!permissions.hidden;
    if(!permissions.hidden)loadCapabilities();
  });
  bar.querySelector("#gantryNexusTools").addEventListener("click",()=>{shell.classList.toggle("nexus-tools-open");});
  bar.querySelector("#gantryNexusHome").addEventListener("click",()=>{shell.querySelector('[data-gantry-tab="chat"]')?.click();shell.classList.remove("nexus-tools-open");});
  bar.querySelector("#gantryNexusCommand").addEventListener("submit",e=>{e.preventDefault();const value=bar.querySelector("#gantryNexusInput").value.trim();if(!value)return;const input=shell.querySelector("#gantryMessageInput");const form=shell.querySelector("#gantryChatForm");if(input&&form){input.value=value;form.requestSubmit();shell.querySelector('[data-gantry-tab="chat"]')?.click();bar.querySelector("#gantryNexusInput").value="";}});
  shell.querySelectorAll("[data-gantry-tab]").forEach(button=>button.addEventListener("click",()=>{dock.querySelectorAll("button").forEach(x=>x.classList.toggle("active",x.dataset.nexusTab===button.dataset.gantryTab));if(button.dataset.gantryTab==="tools")shell.classList.add("nexus-tools-open");}));
  shell.querySelector("#gantryMode")?.addEventListener("change",e=>{if(e.target.value==="nexus")e.target.value="default";});
  const heading=shell.querySelector(".gantry-chat-heading h2");if(heading&&heading.textContent.includes("Talk to"))heading.textContent="GANTRY NEXUS · Assistant";
}
function boot(){document.querySelectorAll(".gantry-shell").forEach(install);}
new MutationObserver(boot).observe(document.documentElement,{childList:true,subtree:true});
boot();
