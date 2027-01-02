const crypto=require("node:crypto");
const {CREDIT_PACKAGES,getWallet,grantPurchasedCredits}=require("./credit-wallet");
function validSignature(raw,header,secret){
 if(!Buffer.isBuffer(raw)||!header||!secret)return false;
 const p=Object.fromEntries(header.split(",").map(v=>v.split("=",2)));
 const t=Number(p.t);if(!Number.isFinite(t)||Math.abs(Date.now()/1000-t)>300||!p.v1)return false;
 const expected=crypto.createHmac("sha256",secret).update(String(t)+".").update(raw).digest("hex");
 const a=Buffer.from(expected,"hex"),b=Buffer.from(p.v1,"hex");return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
function registerCreditPaymentRoutes(app,{db,save,authenticate}){
 app.get("/api/credits/packages",(req,res)=>res.json({success:true,currency:"USD",packages:CREDIT_PACKAGES}));
 app.get("/api/credits/wallet",authenticate,(req,res)=>res.json({success:true,wallet:getWallet(db,req.user,save)}));
 app.get("/api/credits/ledger",authenticate,(req,res)=>{
  if(req.user.role==="founder")return res.json({success:true,unlimited:true,entries:[]});
  const q=db.prepare("SELECT amount,bucket,event_type,description,created_at FROM credit_ledger WHERE user_id=? ORDER BY id DESC LIMIT 50"),entries=[];
  try{q.bind([req.user.id]);while(q.step())entries.push(q.getAsObject());}finally{q.free();}
  res.json({success:true,entries});
 });
 app.post("/api/credits/checkout",authenticate,async(req,res)=>{
  const pack=CREDIT_PACKAGES.find(p=>p.code===req.body.packageCode);
  if(!pack)return res.status(400).json({success:false,error:"Choose a valid credit package"});
  if(req.user.role==="founder")return res.status(403).json({success:false,error:"Founder accounts do not need to purchase credits"});
  const secret=process.env.STRIPE_SECRET_KEY,base=String(process.env.PUBLIC_BASE_URL||"").replace(/\/$/,"");
  if(!secret||!base)return res.status(503).json({success:false,error:"Credit checkout is not configured yet"});
  const body=new URLSearchParams({mode:"payment",success_url:base+"/?credits=success",cancel_url:base+"/?credits=cancelled","line_items[0][quantity]":"1","line_items[0][price_data][currency]":"usd","line_items[0][price_data][unit_amount]":String(pack.priceCents),"line_items[0][price_data][product_data][name]":"GANTRY "+pack.name+" Credits","line_items[0][price_data][product_data][description]":pack.credits+" credits","metadata[user_id]":String(req.user.id),"metadata[package_code]":pack.code});
  try{const r=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/x-www-form-urlencoded"},body});const s=await r.json();if(!r.ok||!s.id||!s.url)return res.status(502).json({success:false,error:"Could not create secure checkout session"});db.run("INSERT INTO credit_checkout_sessions(user_id,package_code,stripe_session_id) VALUES(?,?,?)",[req.user.id,pack.code,s.id]);save();res.status(201).json({success:true,checkoutUrl:s.url,package:pack});}catch{return res.status(502).json({success:false,error:"Payment checkout is temporarily unavailable"});}
 });
 app.post("/api/credits/stripe/webhook",(req,res)=>{
  if(!validSignature(req.rawBody,req.headers["stripe-signature"],process.env.STRIPE_WEBHOOK_SECRET))return res.status(400).json({success:false,error:"Invalid payment webhook signature"});
  let event;try{event=JSON.parse(req.rawBody.toString("utf8"));}catch{return res.status(400).json({success:false,error:"Invalid webhook payload"});}
  if(event.type!=="checkout.session.completed")return res.json({received:true,ignored:true});
  const s=event.data?.object,uid=Number(s?.metadata?.user_id),pack=CREDIT_PACKAGES.find(p=>p.code===s?.metadata?.package_code);
  if(!s||s.payment_status!=="paid"||s.mode!=="payment"||!Number.isSafeInteger(uid)||!pack)return res.status(400).json({success:false,error:"Invalid completed checkout"});
  const q=db.prepare("SELECT user_id,package_code,status FROM credit_checkout_sessions WHERE stripe_session_id=?");let row;try{q.bind([s.id]);row=q.step()?q.getAsObject():null;}finally{q.free();}
  if(!row||row.user_id!==uid||row.package_code!==pack.code)return res.status(400).json({success:false,error:"Checkout session not recognized"});
  if(row.status==="completed")return res.json({received:true,duplicate:true});
  grantPurchasedCredits(db,uid,pack,"stripe:"+s.id,save);db.run("UPDATE credit_checkout_sessions SET status='completed' WHERE stripe_session_id=?",[s.id]);save();return res.json({received:true,granted:pack.credits});
 });
}
module.exports={registerCreditPaymentRoutes,validSignature};
