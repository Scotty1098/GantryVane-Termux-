const crypto = require("node:crypto");
const CREDIT_PACKAGES = [
 {code:"starter",name:"Starter",credits:500,priceCents:499,description:"Everyday conversations, short writing, basic research and translation."},
 {code:"standard",name:"Standard",credits:2000,priceCents:1499,description:"Regular use, longer conversations, documents and productivity."},
 {code:"advanced",name:"Advanced",credits:5000,priceCents:4999,description:"Advanced research, programming, debugging and complex tasks."},
 {code:"professional",name:"Professional",credits:12000,priceCents:9999,description:"Heavy professional use, large projects and extended collaboration."},
 {code:"ultimate",name:"Ultimate",credits:30000,priceCents:14999,description:"Intensive development, research and high-volume AI work."},
 {code:"black_label",name:"Black Label",credits:100000,priceCents:40000,description:"Premium high-volume AI usage and priority support eligibility."}
];
const WEEK_MS=7*24*60*60*1000;
function ensureCreditSchema(db,save){
 db.run(`CREATE TABLE IF NOT EXISTS credit_wallets(user_id INTEGER PRIMARY KEY,purchased_balance INTEGER NOT NULL DEFAULT 0,weekly_balance INTEGER NOT NULL DEFAULT 0,weekly_granted_at TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id));
 CREATE TABLE IF NOT EXISTS credit_ledger(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,amount INTEGER NOT NULL,bucket TEXT NOT NULL,event_type TEXT NOT NULL,reference TEXT,description TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id));
 CREATE UNIQUE INDEX IF NOT EXISTS idx_credit_ledger_reference ON credit_ledger(reference) WHERE reference IS NOT NULL;
 CREATE TABLE IF NOT EXISTS credit_checkout_sessions(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,package_code TEXT NOT NULL,stripe_session_id TEXT NOT NULL UNIQUE,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id));`);
 save();
}
function getWallet(db,user,save,now=Date.now()){
 if(user.role==="founder")return{founder:true,unlimited:true,purchasedCredits:null,weeklyCredits:null,totalCredits:null,nextWeeklyGrantAt:null};
 const weekly=Math.max(0,Math.min(100000,Number(process.env.GANTRY_WEEKLY_FREE_CREDITS)||500));
 const s=db.prepare("SELECT * FROM credit_wallets WHERE user_id=?");let row;
 try{s.bind([user.id]);row=s.step()?s.getAsObject():null;}finally{s.free();}
 if(!row){const at=new Date(now).toISOString();db.run("INSERT INTO credit_wallets(user_id,purchased_balance,weekly_balance,weekly_granted_at) VALUES(?,0,?,?)",[user.id,weekly,at]);db.run("INSERT INTO credit_ledger(user_id,amount,bucket,event_type,description) VALUES(?,?,'weekly','weekly_grant','Initial weekly free credits')",[user.id,weekly]);save();row={purchased_balance:0,weekly_balance:weekly,weekly_granted_at:at};}
 else if(now-new Date(row.weekly_granted_at||0).getTime()>=WEEK_MS){const at=new Date(now).toISOString();db.run("UPDATE credit_wallets SET weekly_balance=?,weekly_granted_at=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?",[weekly,at,user.id]);db.run("INSERT INTO credit_ledger(user_id,amount,bucket,event_type,description) VALUES(?,?,'weekly','weekly_grant','Weekly free credits renewed')",[user.id,weekly]);save();row={...row,weekly_balance:weekly,weekly_granted_at:at};}
 const purchased=Number(row.purchased_balance)||0,free=Number(row.weekly_balance)||0;
 return{founder:false,unlimited:false,purchasedCredits:purchased,weeklyCredits:free,totalCredits:purchased+free,nextWeeklyGrantAt:new Date(new Date(row.weekly_granted_at).getTime()+WEEK_MS).toISOString()};
}
function spendCredits(db,user,amount,save){
 if(user.role==="founder")return{ok:true,charged:0};
 const wallet=getWallet(db,user,save);if(wallet.totalCredits<amount)return{ok:false,error:"Insufficient credits",wallet};
 const free=Math.min(wallet.weeklyCredits,amount),paid=amount-free;
 db.run("UPDATE credit_wallets SET weekly_balance=weekly_balance-?,purchased_balance=purchased_balance-?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?",[free,paid,user.id]);
 db.run("INSERT INTO credit_ledger(user_id,amount,bucket,event_type,description) VALUES(?,?,'mixed','usage','Personal AI conversation')",[user.id,-amount]);save();
 return{ok:true,charged:amount};
}
function refundCredits(db,user,amount,save){
 if(user.role==="founder"||!amount)return;
 db.run("UPDATE credit_wallets SET purchased_balance=purchased_balance+?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?",[amount,user.id]);
 db.run("INSERT INTO credit_ledger(user_id,amount,bucket,event_type,description) VALUES(?,?,'purchased','refund','Failed AI request refund')",[user.id,amount]);save();
}
function grantPurchasedCredits(db,userId,pack,reference,save){
 const q=db.prepare("SELECT id FROM credit_ledger WHERE reference=?");try{q.bind([reference]);if(q.step())return false;}finally{q.free();}
 db.run("INSERT INTO credit_wallets(user_id,purchased_balance) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET purchased_balance=purchased_balance+excluded.purchased_balance,updated_at=CURRENT_TIMESTAMP",[userId,pack.credits]);
 db.run("INSERT INTO credit_ledger(user_id,amount,bucket,event_type,reference,description) VALUES(?,?,'purchased','purchase',?,?)",[userId,pack.credits,reference,"Purchased "+pack.name+" package"]);save();return true;
}
module.exports={CREDIT_PACKAGES,ensureCreditSchema,getWallet,spendCredits,refundCredits,grantPurchasedCredits};
