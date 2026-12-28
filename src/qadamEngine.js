import { cloudEnabled, cloudGetSession, cloudSignUp, cloudSignIn, cloudVerifySignupCode, cloudResendSignupCode, cloudSignOut, cloudResetPassword, cloudUpdatePassword, cloudLogConsent, cloudLoadUserData, cloudSaveSnapshot, cloudDeleteUserData, cloudSubscribe, cloudUnsubscribe, cloudLatestStamp, setLastCloudStamp, cloudSavePushSub, cloudRemovePushSub, cloudDeleteRecord } from "./cloudAdapter.js";
export function startQadam() {
"use strict";
/* ===== 1. Small helpers ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const newId=()=>{try{if(globalThis.crypto&&crypto.randomUUID)return crypto.randomUUID().replace(/-/g,"").slice(0,16)}catch(e){}return Date.now().toString(36)+Math.random().toString(36).slice(2,8)};
const newSalt=()=>{try{if(globalThis.crypto&&crypto.getRandomValues)return hex(crypto.getRandomValues(new Uint8Array(16)))}catch(e){}return newId()+newId()};
const arr=x=>Array.isArray(x)?x:[];
const CURSYM={INR:"₹",AED:"AED ",SAR:"SAR ",USD:"$",GBP:"£",EUR:"€"};
const moneySym=()=>{try{return CURSYM[(me&&ans("currency"))||"INR"]||"₹"}catch(e){return"₹"}};
const money=n=>{const c=(me&&ans("currency"))||"INR";return(n<0?"−":"")+moneySym()+Math.abs(Math.round(n)).toLocaleString(c==="INR"?"en-IN":"en-US")};
const plural=(n,w)=>n+" "+w+(n===1?"":"s");
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"]; // 0 = Monday
const wd=d=>(d.getDay()+6)%7;
const key=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const parse=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||"");if(!m)return null;const d=new Date(+m[1],m[2]-1,+m[3]);return key(d)===s?d:null};
const plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const gap=(a,b)=>Math.round((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/864e5);
const nowDay=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const monday=d=>plus(d,-wd(d));
const show=(d,o)=>d.toLocaleDateString("en-GB",o||{weekday:"short",day:"numeric",month:"short",year:"numeric"});
const mins=t=>{const m=/^(\d\d?):(\d\d)$/.exec(t||"");return m?+m[1]*60+ +m[2]:null};
const clock=n=>{n=((Math.round(n)%1440)+1440)%1440;return((Math.floor(n/60)+11)%12+1)+":"+String(n%60).padStart(2,"0")+(n<720?" am":" pm")};

/* ===== 2. Starting lists. The owner can change all of these inside the app ===== */
const STARTERS={
 areas:["Career and learning | A","Money | A","Marriage | A","Family support | A","Protection | A","Health and fitness | B","Mind and wellbeing | B","Documents and legal | B","Side income | B","Home | C","Investments and retirement | C","Children and family planning | C","Parents' care | C","Vehicle | D","Personal life | D"],
 practice:["Namaz: Fajr, Zohar, Asr, Maghrib, Isha","Puja: Morning puja, Evening aarti","Nitnem: Japji Sahib, Rehras Sahib, Kirtan Sohila","Bible and prayer: Bible reading, Prayer","Meditation: Meditation"],
 fasting:["Ramazan","Ekadashi","Navratri","Lent","Fixed weekdays","Intermittent"],
 challenges:["75 Hard","30-day challenge"],
 workouts:["Indoor workout","Outdoor run","Walk","Yoga"],
 meals:["Sehri","Iftari","Breakfast","Lunch","Dinner","No oily food","No sugar"],
 blocks:["Get ready","Cook","Meal","Exercise","Study","Quran reading","Family time","Plan tomorrow"],
 habits:["Drink water","Read 10 pages","Professional skill","Personal skill","Note expenses","Family time","Sleep on time","Progress photo"]};
const PHASES={A:"Foundation",B:"Stability",C:"Build",D:"Lifestyle"};
const STEPS=["Account","Your plan","About you","Life areas","Your day","Prayer, fasting and challenges","Health and habits","Money","Reminders and reviews"];
const TYPES={text:"Text",number:"Number",date:"Date",time:"Time",yesno:"Yes or no",select:"Dropdown",multi:"Several choices"};
const MONTHDAY=["Last day",...Array.from({length:28},(_,i)=>String(i+1))];
const HLAG=["Same as Saudi Arabia","One day after Saudi Arabia","Two days after Saudi Arabia"];
const QUESTIONS=[
 {id:"name",step:0,text:"Full name",type:"text",req:1,lock:1},
 {id:"email",step:0,text:"Email",type:"email",req:1,lock:1},
 {id:"password",step:0,text:"Password",type:"password",req:1,lock:1,help:"At least 8 characters. Do not use your Gmail password."},
 {id:"adult",step:0,text:"I am 18 or older",type:"check",req:1,lock:1},
 {id:"start",step:1,text:"When do you want to start?",type:"date",req:1,lock:1,def:"2027-01-01"},
 {id:"years",step:1,text:"For how many years?",type:"select",choices:["1","2","3","4","5","6","7","8","9","10"],req:1,lock:1,def:"5"},
 {id:"goals",step:1,text:"Add your overall goals for the years planned",type:"goals",help:"Choose how many to start with, then name each one. You can add or remove goals anytime."},
 {id:"agegroup",step:2,text:"Age group",type:"select",choices:["18-24","25-34","35-44","45-54","55-64","65+","Prefer not to say"]},
 {id:"role",step:2,text:"Job role",type:"text"},
 {id:"city",step:2,text:"City",type:"city",help:"Used for prayer times."},
 {id:"height",step:2,text:"Height (cm)",type:"number",min:50,max:250},
 {id:"weight",step:2,text:"Weight (kg)",type:"number",min:20,max:300},
 {id:"dependents",step:2,text:"Who depends on you?",type:"multi",choices:["Parents","Spouse","Children","Brother or sister","Someone else","No one"]},
 {id:"areas",step:3,text:"Your life areas",type:"areas",help:"Rename, remove or add. Star up to 5 for the menu."},
 {id:"workdays",step:4,text:"Working days",type:"multi",choices:DAYS},
 {id:"officestart",step:4,text:"Work starts at",type:"time"},
 {id:"officeend",step:4,text:"Work ends at",type:"time"},
 {id:"travel",step:4,text:"Travel time, one way (minutes)",type:"number",min:0,max:300},
 {id:"wake",step:4,text:"Wake-up time",type:"time"},
 {id:"sleep",step:4,text:"Hours of sleep you want",type:"number",min:4,max:12,stepv:.5},
 {id:"practice",step:5,text:"Do you want to track prayer or spiritual practice?",type:"practice",help:"Choose any, then edit names, times and days."},
 {id:"method",step:5,text:"Prayer time method",type:"select",choices:["University of Karachi","Muslim World League","ISNA","Egyptian Authority"],def:"University of Karachi",when:{q:"practice",has:"Namaz"},help:"Compare with your local masjid."},
 {id:"asr",step:5,text:"Asr time",type:"select",choices:["Hanafi","Standard (Shafi, Maliki, Hanbali)"],def:"Hanafi",when:{q:"practice",has:"Namaz"}},
 {id:"jumuah",step:5,text:"Jumu'ah time on Fridays",type:"time",when:{q:"practice",has:"Namaz"}},
 {id:"fasting",step:5,text:"Do you fast?",type:"multi",from:"fasting",none:1,own:1,help:"If you have a health condition, ask your doctor first."},
 {id:"fastdays",step:5,text:"Which weekdays do you fast?",type:"multi",choices:DAYS,when:{q:"fasting",has:"Fixed weekdays"}},
 {id:"fastdates",step:5,text:"Fasting dates",type:"periods",when:{q:"fasting",any:1},help:"Enter dates when they are confirmed. Leave empty if not known yet."},
 {id:"challenges",step:5,text:"Challenges",type:"challenges",help:"For example 75 Hard. A challenge you remove is kept in Unfinished."},
 {id:"workouts",step:6,text:"Workouts to track each day",type:"habits",group:"Workout",from:"workouts"},
 {id:"restday",step:6,text:"Weekly rest day from workouts",type:"select",choices:["No rest day",...DAYS]},
 {id:"habits",step:6,text:"Daily habits to track",type:"habits",group:"Habits",from:"habits"},
 {id:"income",step:7,text:"Monthly take-home (₹)",type:"number",min:0},
 {id:"payday",step:7,text:"Salary date",type:"select",choices:MONTHDAY},
 {id:"essentials",step:7,text:"Monthly essential expenses (₹)",type:"number",min:0},
 {id:"family",step:7,text:"Regular payments to family",type:"payments",group:"Family"},
 {id:"essin",step:7,text:"Are your essential expenses already inside a family payment?",type:"yesno",when:{q:"family",rows:1}},
 {id:"loans",step:7,text:"Loans and EMIs, monthly",type:"payments",group:"Loan"},
 {id:"savings",step:7,text:"SIP and other monthly savings",type:"payments",group:"Saving"},
 {id:"saved",step:7,text:"Savings today (₹)",type:"number",min:0},
 {id:"remdaily",step:8,text:"Daily reminder time",type:"time",help:"Phone alerts begin with the Google version."},
 {id:"remweekly",step:8,text:"Weekly reminder day",type:"select",choices:DAYS},
 {id:"remmonthly",step:8,text:"Monthly reminder date",type:"select",choices:MONTHDAY},
 {id:"revweekly",step:8,text:"Weekly review day",type:"select",choices:DAYS},
 {id:"revmonthly",step:8,text:"Monthly review date",type:"select",choices:MONTHDAY},
 {id:"revquarterly",step:8,text:"Quarterly review day",type:"select",choices:["First day of the quarter","Last day of the quarter"]},
 {id:"revyearly",step:8,text:"Yearly review day",type:"select",choices:["1 January","31 December"]},
 {id:"meals",step:6,order:29.5,text:"Food to track each day",type:"habits",group:"Food",from:"meals",help:"Meals, or a rule such as No oily food."},
 {id:"hijri",step:5,order:22.6,text:"Hijri date",type:"select",choices:HLAG,def:"One day after Saudi Arabia",when:{q:"practice",has:"Namaz"},help:"India is usually one day after. Change it when the moon is sighted."},
 {id:"adjust",step:5,order:22.5,text:"Match your local masjid (minutes)",type:"adjust",when:{q:"practice",has:"Namaz"},help:"Use 3 to move a prayer later, or -3 to move it earlier."},
 {id:"water",step:6,order:30.5,text:"Daily water goal (litres)",type:"number",min:.5,max:10,stepv:.1},
 {id:"waterlimit",step:6,order:30.6,text:"Warn me above this pace (litres an hour)",type:"number",min:.2,max:1,stepv:.1,def:.7,help:"0.7 is a careful limit. This is general guidance, not medical advice."}
].map((q,i)=>({by:"all",active:true,order:i,...q}));
const CITY={Zirakpur:[30.6425,76.8173],Chandigarh:[30.7333,76.7794],Mohali:[30.7046,76.7179],Panchkula:[30.6942,76.8606],Delhi:[28.6139,77.209],Mumbai:[19.076,72.8777],Pune:[18.5204,73.8567],Bengaluru:[12.9716,77.5946],Hyderabad:[17.385,78.4867],Chennai:[13.0827,80.2707],Kolkata:[22.5726,88.3639],Ahmedabad:[23.0225,72.5714],Surat:[21.1702,72.8311],Jaipur:[26.9124,75.7873],Lucknow:[26.8467,80.9462],Kanpur:[26.4499,80.3319],Agra:[27.1767,78.0081],Varanasi:[25.3176,82.9739],Patna:[25.5941,85.1376],Ranchi:[23.3441,85.3096],Bhopal:[23.2599,77.4126],Indore:[22.7196,75.8577],Nagpur:[21.1458,79.0882],Srinagar:[34.0837,74.7973],Jammu:[32.7266,74.857],Amritsar:[31.634,74.8723],Ludhiana:[30.901,75.8573],Dehradun:[30.3165,78.0322],Gurugram:[28.4595,77.0266],Noida:[28.5355,77.391],Meerut:[28.9845,77.7064],Aligarh:[27.8974,78.088],Kochi:[9.9312,76.2673],Thiruvananthapuram:[8.5241,76.9366],Coimbatore:[11.0168,76.9558],Visakhapatnam:[17.6868,83.2185],Bhubaneswar:[20.2961,85.8245],Guwahati:[26.1445,91.7362],Raipur:[21.2514,81.6296]};
// Cities outside India carry their time zone, so prayer times come out in local time
Object.assign(CITY,{Makkah:[21.4225,39.8262,"Asia/Riyadh"],Madinah:[24.4672,39.6111,"Asia/Riyadh"],Jeddah:[21.4858,39.1925,"Asia/Riyadh"],Riyadh:[24.7136,46.6753,"Asia/Riyadh"],Dubai:[25.2048,55.2708,"Asia/Dubai"],"Abu Dhabi":[24.4539,54.3773,"Asia/Dubai"],Doha:[25.2854,51.531,"Asia/Qatar"],"Kuwait City":[29.3759,47.9774,"Asia/Kuwait"],Muscat:[23.588,58.3829,"Asia/Muscat"],Manama:[26.2285,50.586,"Asia/Bahrain"],Istanbul:[41.0082,28.9784,"Europe/Istanbul"],Singapore:[1.3521,103.8198,"Asia/Singapore"],"Kuala Lumpur":[3.139,101.6869,"Asia/Kuala_Lumpur"],Bangkok:[13.7563,100.5018,"Asia/Bangkok"],Dhaka:[23.8103,90.4125,"Asia/Dhaka"],Kathmandu:[27.7172,85.324,"Asia/Kathmandu"],London:[51.5074,-.1278,"Europe/London"],"New York":[40.7128,-74.006,"America/New_York"],Toronto:[43.6532,-79.3832,"America/Toronto"]});
Object.values(CITY).forEach(c=>{if(!c[2])c[2]="Asia/Kolkata"});
const zones={};
function zoneHours(z,d){const at=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),9),k=z+at;if(zones[k]!==undefined)return zones[k];if(z==="Asia/Kolkata")return 5.5;try{const f=zones[z]=zones[z]||new Intl.DateTimeFormat("en-US",{timeZone:z,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"}),p=Object.fromEntries(f.formatToParts(at).map(x=>[x.type,+x.value]));return zones[k]=(Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-at)/36e5}catch(e){return null}}
const cityAt=n=>{const k=Object.keys(CITY).find(c=>c.toLowerCase()===String(n||"").trim().toLowerCase());return k?CITY[k]:null};

/* ===== 3. Store: the only place that loads or saves. Swap "adapter" for Google Apps Script later ===== */
const TABLES=["areas","goals","milestones","tasks","habits","challenges","payments","periods","reviews","timelog","unfinished","routines","blocks","special","entries","funds","lists","listrows","checkins","tight","qada","body"];
// Brings data saved by an earlier version up to date
function tidy(db){
 TABLES.forEach(t=>db.rows[t]=arr(db.rows[t]));Object.keys(STARTERS).forEach(k=>{if(!arr(db.starters[k]).length)db.starters[k]=[...STARTERS[k]]});
 db.rows.periods.forEach(p=>db.rows.special.push({...p,type:/rama/i.test(p.name)?"Ramazan":"Fasting",fasting:"Yes"}));db.rows.periods=[];
 // Income and essentials become dated money items, so a later salary change leaves earlier months alone
 Object.entries(db.answers).forEach(([u,a])=>[["income","Income","Take-home"],["essentials","Essentials","Essentials"]].forEach(([k,g,n])=>{if(+a[k]&&!db.rows.payments.some(p=>p.user===u&&p.slot===k)){const t=new Date().toISOString();db.rows.payments.push({id:newId(),user:u,created:t,updated:t,name:n,group:g,slot:k,amount:+a[k]})}delete a[k]}));
 // Deleted items stay in the bin for 30 days. Stopped habits and challenges stay, because past days use them
 const old=new Date(Date.now()-30*864e5).toISOString();TABLES.forEach(t=>db.rows[t]=db.rows[t].filter(r=>!r.deleted||r.ended||r.deleted>old))}
const adapter={
 async load(){const s=localStorage.getItem("theapp");return s?JSON.parse(s):null},
 async save(db){localStorage.setItem("theapp",JSON.stringify(db))}};
const Store={
 db:null,state:"saved",timer:0,
 blank(){return{v:1,users:[],questions:JSON.parse(JSON.stringify(QUESTIONS)),starters:JSON.parse(JSON.stringify(STARTERS)),rows:Object.fromEntries(TABLES.map(t=>[t,[]])),answers:{},log:{},errors:[]}},
 async open(){
  let d=null;
  try{d=await adapter.load()}catch(e){try{localStorage.setItem("theapp.damaged",localStorage.getItem("theapp"))}catch(x){}toast("Saved data could not be read. A copy was kept.")}
  this.db=d&&d.v===1?d:this.blank();this.rev++;
  tidy(this.db);
  QUESTIONS.forEach(q=>{if(!this.db.questions.some(x=>x.id===q.id))this.db.questions.push({...q})})},
 rev:0,
 save(){this.rev++;this.state="saving";stateText();clearTimeout(this.timer);this.timer=setTimeout(()=>this.flush(),150)},
 async flush(){clearTimeout(this.timer);if(this.state==="saved")return;try{await adapter.save(this.db);if(cloudEnabled()&&me&&me.cloud){await cloudSaveSnapshot(me.id,this.db,me);const st=await cloudLatestStamp(me.id);setLastCloudStamp(st)}this.state="saved"}catch(e){this.state=cloudEnabled()&&me&&me.cloud?"offline":"failed"}stateText()},
 rows(t){return this.db.rows[t].filter(r=>r.user===me.id&&!r.deleted)},
 get(t,id){return this.db.rows[t].find(r=>r.id===id&&r.user===me.id)},
 add(t,o){const n=new Date().toISOString(),r={id:newId(),user:me.id,created:n,updated:n,name:"",...o};this.db.rows[t].push(r);this.save();return r},
 set(t,id,o){const r=this.get(t,id);if(r){keepOld(t,r,o);Object.assign(r,o,{updated:new Date().toISOString()});this.save()}return r},
 del(t,id){const r=this.get(t,id);if(!r)return;if(!r.name){this.db.rows[t]=this.db.rows[t].filter(x=>x!==r);if(cloudEnabled()&&me&&me.cloud)cloudDeleteRecord(me.id,t,id).catch(()=>{})}else r.deleted=new Date().toISOString();this.save()}};
// Settings that decide what is due keep their old value for the days before the change
const HIST={habits:["days"],challenges:["rest"]},HANS=["restday","fasting","fastdays"];
const settled=()=>me&&me.setup&&live()&&start()<nowDay();
const J=v=>JSON.stringify(v??"");
const pushOld=(l,f,v)=>{const t=key(nowDay());l=arr(l);return l.some(x=>x.startsWith(f+"|"+t+"|"))?l:[...l,f+"|"+t+"|"+J(v)]};
function keepOld(t,r,o){(HIST[t]||[]).forEach(f=>{if(f in o&&J(o[f])!==J(r[f])&&settled()&&(!r.start||r.start<key(nowDay())))r.was=pushOld(r.was,f,r[f])})}
const oldVal=(l,f,k,now)=>{if(!l||!l.length)return now;let b=null;l.forEach(x=>{if(x.startsWith(f+"|")){const d=x.substr(f.length+1,10);if(d>k&&(!b||d<b[0]))b=[d,x.slice(f.length+12)]}});if(!b)return now;try{return JSON.parse(b[1])}catch(e){return now}};
const ansOn=(f,k)=>{const a=Store.db.answers[me.id]||{};return oldVal(a.was,f,k,a[f])};
// New habits and challenges count from the day they are added, once the plan is running
const fromNow=()=>settled()?{start:key(nowDay())}:{};
// Rows with a name; half-filled rows are ignored everywhere except in their own form
const T=t=>Store.rows(t).filter(r=>String(r.name||"").trim());
const slotNow=k=>Store.rows("payments").filter(p=>p.slot===k&&(p.from||"")<=key(nowDay()>start()?nowDay():start())).sort((a,b)=>(a.from||"")<(b.from||"")?1:-1)[0];
const SLOT={income:["Income","Take-home"],essentials:["Essentials","Essentials"]};
const ans=k=>{if(SLOT[k]){const r=slotNow(k);return r?r.amount:undefined}return(Store.db.answers[me.id]||{})[k]};
const setAns=(k,v)=>{if(SLOT[k]){const r=slotNow(k);if(r)Store.set("payments",r.id,{amount:v});else if(v!=="")Store.add("payments",{name:SLOT[k][1],group:SLOT[k][0],slot:k,amount:v});return}const A=Store.db.answers[me.id]=Store.db.answers[me.id]||{};if(HANS.includes(k)&&J(A[k])!==J(v)&&settled())A.was=pushOld(A.was,k,A[k]);A[k]=v;Store.save()};
const starters=k=>arr(Store.db.starters[k]);

/* ===== 4. Accounts. In this preview the login shows the design; it does not protect the data ===== */
let me=null;
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
async function scramble(pw,salt){
 if(!(globalThis.crypto&&crypto.subtle))throw Error("This browser cannot protect a password here. Open the file in Chrome.");
 const e=new TextEncoder(),k=await crypto.subtle.importKey("raw",e.encode(pw),"PBKDF2",false,["deriveBits"]);
 return hex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:e.encode(salt),iterations:150000},k,256))}
const mail=s=>String(s||"").trim().toLowerCase(),okMail=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const findUser=e=>Store.db.users.find(u=>u.email===mail(e));
const session={
 get(){try{return sessionStorage.getItem("theapp.user")||localStorage.getItem("theapp.user")}catch(e){return null}},
 set(id,keep){try{this.clear();(keep?localStorage:sessionStorage).setItem("theapp.user",id)}catch(e){}},
 clear(){try{sessionStorage.removeItem("theapp.user");localStorage.removeItem("theapp.user")}catch(e){}}};
async function createUser(name,email,pw){
 const salt=newSalt(),u={id:newId(),name:name.trim(),email:mail(email),salt,pass:await scramble(pw,salt),adult:true,role:Store.db.users.length?"user":"owner",step:1,stepsDone:[0],setup:false,hidden:[],created:new Date().toISOString()};
 Store.db.users.push(u);return u}
function firstData(){
 Store.db.questions.forEach(q=>{if(q.def!==undefined&&q.by==="all")setAns(q.id,q.def)});baseRoutines();
 starters("areas").forEach((l,i)=>{const[n,p]=l.split("|").map(x=>x.trim());if(n)Store.add("areas",{name:n,phase:PHASES[p]?p:"B",order:i,pinned:false})})}

const baseRoutines=()=>[["work","Working day"],["off","Day off"]].forEach(([k,n])=>{if(!Store.rows("routines").some(r=>r.kind===k))Store.add("routines",{name:n,kind:k})});

/* ===== 5. Plan rules ===== */
const planStart=()=>parse(ans("start"))||parse("2027-01-01");
// Test access: for these accounts the app is open from the day the account was made (or the first recorded day). Empty this list before the real launch
const TESTERS=String(import.meta.env.VITE_TESTERS||"trix4rk@example.com").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean);
const tester=()=>!!me&&TESTERS.includes(me.email);
let openMemo={};
function openDay(){if(openMemo.rev===Store.rev&&openMemo.id===me.id)return openMemo.d;const c=new Date(me.created),k=[isNaN(c)?key(nowDay()):key(c),...Object.entries(Store.db.log[me.id]||{}).filter(([d,l])=>parse(d)&&Object.keys(l).length).map(x=>x[0])].sort()[0];openMemo={rev:Store.rev,id:me.id,d:parse(k)};return openMemo.d}
const start=()=>{const s=planStart();if(!tester())return s;const o=openDay();return o<s?o:s};
const years=()=>Math.min(10,Math.max(1,parseInt(ans("years"))||5));
const end=()=>{const s=planStart();return plus(new Date(s.getFullYear()+years(),s.getMonth(),s.getDate()),-1)};
const planYears=()=>{const a=[];for(let y=planStart().getFullYear();y<=end().getFullYear();y++)a.push(y);return a};
const live=()=>nowDay()>=start();
const today=()=>{const n=nowDay();return n<start()?start():n>end()?end():n};
const areas=()=>T("areas").sort((a,b)=>a.order-b.order);
// While testing before the plan begins, a challenge set for a later day runs from the first open day
const chStart=c=>{const s=parse(c.start);return s&&tester()&&nowDay()<planStart()&&s>=planStart()?start():s};
const chDay=(c,d)=>{const s=chStart(c);if(!s)return 0;const n=gap(s,d)+1;return n>=1&&n<=(+c.days||0)?n:0};
const chDone=(c,upto)=>Object.entries(Store.db.log[me.id]||{}).filter(([k,v])=>k>=(chStart(c)?key(chStart(c)):"")&&(!upto||k<=upto)&&v["c"+c.id]).length;
const GROUPS=["Prayer","Fasting","Food","Workout","Habits","Challenges"];
// All habits ever, so that days before one was stopped keep their record
const allHabits=()=>Store.db.rows.habits.filter(h=>h.user===me.id&&String(h.name||"").trim()&&(!h.deleted||h.ended));
const tightOn=d=>{const k=key(d);return Store.db.rows.tight.find(x=>x.user===me.id&&!x.deleted&&x.date===k)};
function due(g,d){const t=tightOn(d),l=dueAll(g,d);return t&&g!=="Prayer"&&g!=="Fasting"?l.filter(x=>arr(t.keep).includes(x.id)):l}
function dueAll(g,d){
 const k=key(d);if(d<start()||d>end()||pausedOn(g,d))return[];if(g==="Fasting")return fastOn(d)?[{id:"fast",name:"Fast"}]:[];
 if(g==="Challenges")return Store.db.rows.challenges.filter(c=>c.user===me.id&&c.name&&(!c.deleted||c.ended)&&(!c.ended||k<c.ended)&&chDay(c,d)&&oldVal(c.was,"rest",k,c.rest)!==DAYS[wd(d)]).map(c=>({id:"c"+c.id,name:c.name,note:"Day "+chDay(c,d)+" of "+c.days}));
 if(g==="Workout"&&ansOn("restday",k)===DAYS[wd(d)])return[];
 return allHabits().filter(h=>h.group===g&&(!h.ended||k<h.ended)&&(!h.start||k>=h.start)&&(l=>!l.length||l.includes(wd(d)))(arr(oldVal(h.was,"days",k,h.days))))}
const logAt=d=>(Store.db.log[me.id]||{})[key(d)]||{};
const doneIn=(g,d)=>{const l=logAt(d);return due(g,d).filter(x=>l[x.id]).length};
const usedGroups=()=>GROUPS.filter(g=>g==="Challenges"?T("challenges").length:g==="Fasting"?arr(ans("fasting")).some(x=>x!=="None")||T("special").some(s=>s.fasting==="Yes"):T("habits").some(h=>h.group===g));
const canTick=d=>live()&&d<=nowDay()&&gap(d,nowDay())<=7;
const totals=d=>GROUPS.reduce(([a,b],g)=>[a+doneIn(g,d),b+due(g,d).length],[0,0]);
function streak(gs){let n=0,d=nowDay();for(let i=0;i<3700&&d>=start();i++,d=plus(d,-1)){let a=0,b=0;gs.forEach(g=>{a+=doneIn(g,d);b+=due(g,d).length});if(!b)continue;if(a===b)n++;else if(i)break}return n}
function rate(g){let a=0,b=0;for(let i=0;i<30;i++){const d=plus(nowDay(),-i);if(d<start())break;a+=doneIn(g,d);b+=due(g,d).length}return b?Math.round(100*a/b):null}
// A goal moves by its number if it has one, otherwise by its milestones
const hasNum=g=>g.target!==""&&g.target!==undefined&&Number.isFinite(+g.target)&&+g.target!==(+g.base||0);
const goalPct=g=>{if(g.done)return 100;if(hasNum(g)){const b=+g.base||0;return Math.round(100*Math.min(1,Math.max(0,((g.now===""||g.now===undefined?b:+g.now)-b)/(+g.target-b))))}const m=T("milestones").filter(x=>x.goal===g.id);return m.length?Math.round(100*m.filter(x=>x.done).length/m.length):0};
const areaPct=a=>{const g=T("goals").filter(x=>x.area===a.id);return g.length?Math.round(g.reduce((s,x)=>s+goalPct(x),0)/g.length):null};
const lastOf=(y,m)=>new Date(y,m+1,0).getDate();
const isMonthday=(v,d)=>v==="Last day"?d.getDate()===lastOf(d.getFullYear(),d.getMonth()):v&&+v===d.getDate();
function reviewsOn(d){const r=[],m=d.getMonth(),l=d.getDate()===lastOf(d.getFullYear(),m);
 if(ans("revweekly")===DAYS[wd(d)])r.push("Weekly");if(isMonthday(ans("revmonthly"),d))r.push("Monthly");
 const q=ans("revquarterly");if(q&&(q[0]==="F"?m%3===0&&d.getDate()===1:m%3===2&&l))r.push("Quarterly");
 const y=ans("revyearly");if(y&&(y[0]==="1"?m===0&&d.getDate()===1:m===11&&l))r.push("Yearly");return r}
/* Tasks: one record each. Repeating tasks keep a tick for each date */
const REPEAT=["Does not repeat","Every day","Weekdays","Every week","Every month","Every year"];
function repeatOn(t,d){
 const s=parse(t.date);if(!s||d<s||(parse(t.until)&&key(d)>t.until))return false;const l=lastOf(d.getFullYear(),d.getMonth());
 return{"Every day":true,"Weekdays":wd(d)<5,"Every week":wd(d)===wd(s),"Every month":d.getDate()===Math.min(s.getDate(),l),"Every year":d.getMonth()===s.getMonth()&&d.getDate()===Math.min(s.getDate(),l)}[t.repeat]||false}
const repeats=t=>!!t.repeat&&t.repeat!==REPEAT[0]&&t.level==="day";
const taskDone=(t,d)=>repeats(t)?!!logAt(d)["t"+t.id]:!!t.done;
const tasksOn=d=>T("tasks").filter(t=>t.level==="day"&&(repeats(t)?repeatOn(t,d):t.date===key(d)));
/* Progress: everything dated inside the period (habits, tasks, targets, milestones), and how much of it is done */
let memo={rev:-1,day:{}};
function freshMemo(){const n=key(nowDay());if(memo.rev===Store.rev&&memo.now===n)return;const by={};T("tasks").forEach(x=>{if(x.level==="day"&&!repeats(x))(by[x.date]=by[x.date]||[]).push(x)});memo={rev:Store.rev,now:n,day:{},by,rep:T("tasks").filter(repeats),out:{}}}
// Done and planned on one day. On a tight day only the key task counts, besides what was kept
function dayCount(x){
 freshMemo();const k=key(x);if(memo.day[k])return memo.day[k];const[p,r]=totals(x),t=tightOn(x),l=[...(memo.by[k]||[]),...memo.rep.filter(i=>repeatOn(i,x))].filter(i=>!t||i.id===t.task);
 return memo.day[k]=[p+l.filter(i=>taskDone(i,x)).length,r+l.length]}
function progress(kind,d){
 const y=d.getFullYear(),m=d.getMonth(),q=Math.floor(m/3)*3,w=monday(d);let[a,b]={Day:[d,d],Week:[w,plus(w,6)],Month:[new Date(y,m,1),new Date(y,m+1,0)],Quarter:[new Date(y,q,1),new Date(y,q+3,0)],Year:[new Date(y,0,1),new Date(y,11,31)]}[kind];
 const n0=nowDay(),t=a.getTime()+"-"+b.getTime();if(a<start())a=start();if(b>end())b=end();
 freshMemo();
 if(memo.out[t])return memo.out[t];let done=0,all=0;
 for(let x=a;x<=b;x=plus(x,1)){const c=dayCount(x);done+=c[0];all+=c[1]}
 const A=key(a),B=key(b),more=T("tasks").filter(x=>x.level==="week"&&kind!=="Day"&&x.date>=(kind==="Week"?key(w):A)&&x.date<=B||x.level==="month"&&/^[MQY]/.test(kind)&&x.date>=A.slice(0,7)&&x.date<=B.slice(0,7)).concat(T("milestones").filter(x=>x.due>=A&&x.due<=B));
 done+=more.filter(x=>x.done).length;all+=more.length;const len=gap(a,b)+1;
 return memo.out[t]={done,all,pct:all?100*done/all:0,gone:Math.min(100,Math.max(0,100*(gap(a,n0)+(kind==="Day"?0:1))/len))}}
const qKey=d=>d.getFullYear()+"-Q"+(Math.floor(d.getMonth()/3)+1);

/* Money: items have a start and an end, so every month is worked out from what was true then */
const MGROUPS=["Income","Essentials","Family","Loan","Saving","Insurance","Other"],EVERY=["Monthly","Quarterly","Yearly","Once"];
const monthKey=d=>key(d).slice(0,7),monthGap=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+ +b.slice(5,7)- +a.slice(5,7);
const monthAdd=(m,n)=>{const x=+m.slice(0,4)*12+ +m.slice(5,7)-1+n;return Math.floor(x/12)+"-"+String(x%12+1).padStart(2,"0")};
const monthName=m=>MON[+m.slice(5,7)-1]+" "+m.slice(0,4);
const monthLast=m=>m+"-"+String(lastOf(+m.slice(0,4),+m.slice(5,7)-1)).padStart(2,"0");
function inMonth$(p,m){
 const f=(p.from||key(start())).slice(0,7),t=(p.to||"9999-12").slice(0,7);if(m<f||m>t)return 0;const n=monthGap(f,m),a=+p.amount||0;
 return{Quarterly:n%3?0:a,Yearly:n%12?0:a,Once:n?0:a}[p.every]??a}
function cash(m=monthKey(today())){
 const P=T("payments"),fam=P.some(p=>p.group==="Family"&&inMonth$(p,m)),L=[];let income=0;
 P.forEach(p=>{const v=inMonth$(p,m);if(!v)return;if(p.group==="Income")income+=v;else if(p.inside!=="Inside another payment"&&!(p.group==="Essentials"&&ans("essin")==="Yes"&&fam))L.push([p.name,v,p])});
 L.sort((a,b)=>MGROUPS.indexOf(a[2].group)-MGROUPS.indexOf(b[2].group));
 return{income,L,left:income-L.reduce((s,x)=>s+x[1],0)}}
const rootOf=p=>p.root||p.id;
const entriesIn=m=>T("entries").filter(e=>String(e.date||"").slice(0,7)===m);
const fundSaved=f=>(+f.opening||0)+T("entries").filter(e=>e.fund===f.id).reduce((s,e)=>s+(e.kind==="Spent"?-1:1)*(+e.amount||0),0);
function fundPlan(f){
 const m=monthKey(today()),saved=fundSaved(f),target=+f.target||0,by=parse(f.by)?f.by.slice(0,7):null,n=by?Math.max(0,monthGap(m,by)):0;let plan=0;
 const each=x=>T("payments").filter(p=>p.fund===f.id).reduce((s,p)=>s+inMonth$(p,x),0);for(let i=0;i<n;i++)plan+=each(monthAdd(m,i));
 const rest=Math.max(0,target-saved);return{saved,target,n,plan,rest,need:n?rest/n:rest,short:Math.max(0,rest-plan),now:each(m),by}}
// Uses only what was entered. No interest, no price rises. Each fund is spent in its month; a shortage comes out of cash
function forecast(){
 const z=monthKey(end()),F=T("funds").map(f=>({f,b:fundSaved(f)})),Y=[],P=T("payments");let c=+ans("saved")||0,inv=0,low=null;
 for(let m=monthKey(today());m<=z;m=monthAdd(m,1)){
  const k=cash(m);let y=Y.find(x=>x.y===m.slice(0,4));if(!y)Y.push(y={y:m.slice(0,4),income:0,out:0,fund:0});y.income+=k.income;y.out+=k.income-k.left;c+=k.left;
  P.forEach(p=>{const v=p.inside==="Inside another payment"||p.group==="Income"?0:inMonth$(p,m);if(!v)return;const x=F.find(q=>q.f.id===p.fund);if(x)x.b+=v;else if(p.group==="Saving")inv+=v});
  F.forEach(x=>{if(parse(x.f.by)&&x.f.by.slice(0,7)===m){const t=+x.f.target||0,s=Math.max(0,t-x.b);c-=s;y.fund+=s;x.b=Math.max(0,x.b-t)}});
  if(c<0&&!low)low=m;y.cash=c;y.inv=inv;y.funds=F.reduce((s,x)=>s+x.b,0)}
 return{Y,low}}

/* Lists: tables the user designs. "due" columns raise a reminder, "money" columns are added up */
const COLT={text:"Text",money:"Amount (₹)",number:"Number",date:"Date",due:"Due date (reminds you)"};
const LISTS={
 "Budget":["Item|text","Planned|money","Paid|money"],"Vendors":["Vendor|text","For|text","Quote|money","Advance paid|money","Balance due on|due"],"Guests":["Name|text","Side|text","Number|number","Invited|text"],
 "Policies":["Policy|text","Company|text","Cover|money","Premium|money","Renewal date|due"],"Documents":["Document|text","Where it is kept|text","Expiry date|due"],"Courses":["Course|text","Provider|text","Cost|money","Finish by|due"],
 "Measurements":["Date|date","Weight (kg)|number","Waist (cm)|number","Note|text"],"Compare options":["Option|text","Price|money","Good|text","Not good|text"],"Meals":["Day|text","Meal|text","Food|text","Cost|money"]};
const colName=c=>c.split("|")[0],colType=c=>c.split("|")[1]||"text";
const listDues=()=>T("lists").flatMap(l=>arr(l.cols).flatMap((c,i)=>colType(c)!=="due"?[]:Store.rows("listrows").filter(r=>r.list===l.id&&parse(arr(r.v)[i])).map(r=>({l,r,d:parse(r.v[i]),t:String(arr(r.v)[0]||l.name),c:colName(c)}))));
// Prayer times: angles by method, minutes after midnight, then the user's own adjustment
const has2=(a,b)=>a!==""&&b!==""&&a!=null&&b!=null&&Number.isFinite(+a)&&Number.isFinite(+b);
const placeOf=r=>cityAt(r.city)||(has2(r.lat,r.lng)?[+r.lat,+r.lng]:null);
// On travel dates with a known place, times are for that place and the home masjid minutes are not added
const awayOn=d=>specialOn(d).find(s=>s.type==="Travel"&&placeOf(s));
function prayers(day,raw){
 const away=awayOn(day),at=away?placeOf(away):cityAt(ans("city"))||(has2(ans("lat"),ans("lng"))?[+ans("lat"),+ans("lng")]:null);if(!at)return null;
 const[LAT,LNG,ZONE]=at,[fa,ia]={"Muslim World League":[18,17],ISNA:[15,15],"Egyptian Authority":[19.5,17.5]}[ans("method")]||[18,18];
 const TZ=(ZONE?zoneHours(ZONE,day):null)??-new Date(day.getFullYear(),day.getMonth(),day.getDate(),12).getTimezoneOffset()/60,R=Math.PI/180,D=Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/864e5+2440588-LNG/360-2451545;
 const g=R*((357.529+.98560028*D)%360),q=(280.459+.98564736*D)%360,L=R*((q+1.915*Math.sin(g)+.02*Math.sin(2*g))%360),e=R*(23.439-.00000036*D);
 const ra=(Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L))/R/15+24)%24,dec=Math.asin(Math.sin(e)*Math.sin(L));
 let eq=q/15-ra;eq=((eq+12)%24+24)%24-12;
 const noon=12+TZ-LNG/15-eq,phi=R*LAT,H=a=>Math.acos((Math.sin(a)-Math.sin(phi)*Math.sin(dec))/(Math.cos(phi)*Math.cos(dec)))/R/15,m=h=>Math.round(h*60),s=(ans("asr")||"H")[0]==="H"?2:1;
 const p={Fajr:m(noon-H(-fa*R)),Zohar:m(noon),Asr:m(noon+H(Math.atan(1/(s+Math.tan(Math.abs(phi-dec)))))),Maghrib:m(noon+H(-.833*R)),Isha:m(noon+H(-ia*R))};
 // Far from the equator the summer sky never gets dark enough. Then a share of the night is used (angle / 60)
 let est=false;const night=1440-2*(p.Maghrib-p.Zohar);if(!Number.isFinite(p.Fajr)&&Number.isFinite(night)){p.Fajr=Math.round(2*p.Zohar-p.Maghrib-night*fa/60);est=true}if(!Number.isFinite(p.Isha)&&Number.isFinite(night)){p.Isha=Math.round(p.Maghrib+night*ia/60);est=true}
 if(!Object.values(p).every(Number.isFinite))return null;if(est)Object.defineProperty(p,"est",{value:true});
 if(!raw&&!away)PRAY.forEach(n=>p[n]+=+ans("adj"+n)||0);return p}
const PRAY=["Fajr","Zohar","Asr","Maghrib","Isha"];
const dur=n=>{n=Math.round(n);return(n>=60?Math.floor(n/60)+" h":"")+(n>=60&&n%60?" ":"")+(n%60||n<60?n%60+" min":"")};

/* Special days: Ramazan, Eid, travel and so on */
const TYPES_SP={Ramazan:{fasting:"Yes"},Eid:{fasting:"No",pause:"Workouts and habits",work:"No work"},Travel:{pause:"Workouts"},Illness:{fasting:"No",pause:"All except prayer",work:"No work"},Wedding:{pause:"Workouts and habits",work:"No work"},Holiday:{work:"No work"},Fasting:{fasting:"Yes"},Other:{}};
const PAUSE={"Nothing":[],"Workouts":["Workout"],"Workouts and habits":["Workout","Habits"],"All except prayer":["Food","Workout","Habits","Challenges"],"Everything":["Prayer","Food","Workout","Habits","Challenges"]};
const specialOn=d=>{const k=key(d);return T("special").filter(p=>parse(p.from)&&k>=p.from&&k<=(parse(p.to)?p.to:p.from))};
const pausedOn=(g,d)=>specialOn(d).find(s=>arr(PAUSE[s.pause]).includes(g));
const usualFast=d=>{const k=key(d);return arr(ansOn("fasting",k)).includes("Fixed weekdays")&&arr(ansOn("fastdays",k)).includes(DAYS[wd(d)])};
// "No" always wins, so Eid and illness switch fasting off
const fastOn=d=>{const s=specialOn(d);return s.some(x=>x.fasting==="No")?false:s.some(x=>x.fasting==="Yes")||usualFast(d)};

/* Routines: which day plan applies, and how its blocks fit around fixed times */
const ANCH=["Clock time","Wake-up","Work starts","Work ends",...PRAY,"Bedtime"];
const KINDS=["Fixed","Flexible","Optional","Sleep"];
const WAKE=["My usual time","Usual time, or earlier for Fajr","Before Fajr","Set time"];
const PRAYMIN=10,MAXPUSH=180;
const worksOn=d=>arr(ans("workdays")).includes(DAYS[wd(d)])&&!specialOn(d).some(s=>s.work==="No work");
function routineOn(d){
 const R=T("routines"),sp=specialOn(d).map(s=>R.find(r=>r.id===s.routine)).find(Boolean);if(sp)return sp;
 const k=key(d),c=R.find(r=>!r.kind&&r.use==="On chosen weekdays"&&(!arr(r.days).length||r.days.includes(wd(d)))&&(!parse(r.from)||k>=r.from)&&(!parse(r.to)||k<=r.to));
 return c||R.find(r=>r.kind===(worksOn(d)?"work":"off"))||null}
function wakeOn(d,r,P){
 const u=mins(ans("wake"));if(!r)return u;const b=P?P.Fajr-(+r.wakemin||45):null;
 return r.wakemode==="Set time"?mins(r.wake)??u:r.wakemode==="Before Fajr"?b??u:r.wakemode==="Usual time, or earlier for Fajr"?(b===null?u:u===null?b:Math.min(u,b)):u}
function dayPlan(d,forced){
 const L=[],P=prayers(d),r=forced||routineOn(d),r2=forced||routineOn(plus(d,1)),work=worksOn(d)&&!(r&&(r.kind==="off"||r.work==="No work"))||!!(forced&&r.kind==="work");
 const w=wakeOn(d,r,P),goal=(+ans("sleep")||0)*60,w2=wakeOn(plus(d,1),r2,prayers(plus(d,1)));
 const o=work?mins(ans("officestart")):null,x=work?mins(ans("officeend")):null,tr=+ans("travel")||0;
 const add=(t,a,c,len,kind)=>{if(t!==null&&Number.isFinite(t)){const i={t,a,c:c||"",len:len||0,kind};L.push(i);return i}};
 L.warn=[];L.skipped=[];L.routine=r;
 add(w,"Wake up");if(o!==null){if(tr)add(o-tr,"Travel to work","",tr,"Fixed");add(o,"Work starts")}if(x!==null){add(x,"Work ends"+(tr?", travel home":""),"",tr,tr?"Fixed":"")}
 due("Prayer",d).forEach(h=>{let n=h.name,t=mins(h.time);if(h.calc){t=P?P[h.calc]:null;if(h.calc==="Zohar"&&wd(d)===4&&mins(ans("jumuah"))!==null){t=mins(ans("jumuah"));n="Jumu'ah"}}add(t,n,"pr",PRAYMIN,"Prayer")});
 ["Food","Workout","Habits"].forEach(g=>due(g,d).forEach(h=>add(mins(h.time),h.name)));
 const B=r?T("blocks").filter(b=>b.routine===r.id):[],bed0=w2!==null&&goal?w2+1440-goal:null;
 const from=b=>{const n=(b.rel==="Before"?-1:1)*(+b.mins||0),k=b.anchor||"Clock time";
  if(k==="Clock time")return mins(b.time);const a={"Wake-up":w,"Work starts":o===null?null:o-(b.rel==="Before"?tr:0),"Work ends":x===null?null:x+(b.rel==="Before"?0:tr),Bedtime:bed0}[k]??(P?P[k]:null);
  return a===null||a===undefined?null:a+n};
 if(!forced&&tightOn(d))for(let i=B.length-1,sk=arr(tightOn(d).skip);i>=0;i--)if(sk.includes(B[i].id)){L.skipped.push([B[i].name,"tight day"]);B.splice(i,1)}
 const len=b=>Math.max(5,+b.len||30),busy=()=>L.filter(i=>i.len);
 // 1. Fixed blocks stay where they are
 B.filter(b=>(b.kind||"Fixed")==="Fixed").forEach(b=>{const t=from(b);if(t===null)return missing(b);busy().filter(i=>i.kind==="Fixed"&&t<i.t+i.len&&i.t<t+len(b)).forEach(i=>L.warn.push(`"${b.name}" and "${i.a}" overlap by ${dur(Math.min(t+len(b),i.t+i.len)-Math.max(t,i.t))}.`));if(w!==null&&t<w)L.warn.push(`"${b.name}" starts before you wake up.`);add(t,b.name,"",len(b),"Fixed")});
 function missing(b){L.skipped.push([b.name,/Work/.test(b.anchor)?"no work today":PRAY.includes(b.anchor)?"add your city for prayer times":"no start time"])}
 // 2. The rest fit into the free time: sleep first, then flexible (may shrink to half), then optional (full length or not at all)
 let nap=0,limit=1439;
 const setLimit=()=>{const is=L.filter(i=>i.kind==="Prayer").reduce((m,i)=>Math.max(m,i.t+i.len),0);limit=bed0===null?1439:Math.max(bed0+nap,is)};setLimit();
 ["Sleep","Flexible","Optional"].forEach(kd=>{B.filter(b=>b.kind===kd).map(b=>[from(b),b]).sort((a,b)=>(a[0]??9999)-(b[0]??9999)).forEach(([t0,b])=>{
  if(t0===null)return missing(b);let t=Math.max(t0,w??0),h;const l=len(b),out=o!==null&&x!==null&&(b.anchor||"Clock time")!=="Clock time"?[{t:o,len:x-o}]:[],hold=()=>busy().concat(out);
  while(h=hold().find(i=>t>=i.t&&t<i.t+i.len))t=h.t+h.len;
  const next=Math.min(limit,...hold().filter(i=>i.t>=t).map(i=>i.t)),free=next-t,need=kd==="Optional"?l:Math.max(5,Math.ceil(l/2));
  if(t-t0>MAXPUSH||free<need)return L.skipped.push([b.name,"no free time"]);
  const n=Math.min(l,free);add(t,b.name,kd==="Sleep"?"sl":"",n,kd).cut=n<l?l:0;if(kd==="Sleep")nap+=n});setLimit()});
 if(bed0!==null){const last=L.reduce((m,i)=>i.len?Math.max(m,i.t+i.len):m,0);L.bed=Math.max(bed0+nap,last);L.sleep=w2+1440-L.bed+nap;L.nap=nap;L.goal=goal;add(L.bed,"Sleep");if(L.sleep<goal-4)L.warn.push(`Sleep is ${dur(L.sleep)}, short of your ${dur(goal)}.`)}
 if(P&&P.est)L.warn.push("In summer this place has no full darkness, so Fajr or Isha is an estimate. Follow the local masjid.");
 if(!forced)tasksAt(d).forEach(x=>{const i=add(x.pt,x.name,"tk",tlen(x),"Task");i.id=x.id;i.done=tDone(x,d)});
 L.wake=w;L.P=P;L.sort((a,b)=>a.t-b.t);return L}
/* Water: is the daily goal possible at a gentle pace in the hours available? General caution, not medical advice */
function water(d,L=dayPlan(d)){
 const goal=+ans("water")||0,lim=+ans("waterlimit")||.7;if(!goal||L.wake===null||L.wake===undefined||!L.bed)return null;
 const fast=fastOn(d);if(fast&&!L.P)return null;const parts=fast?[["before Fajr",Math.max(0,L.P.Fajr-L.wake)/60],["after Maghrib",Math.max(0,L.bed-L.P.Maghrib)/60]]:[["through the day",(L.bed-L.wake-(L.nap||0))/60]],h=parts.reduce((s,p)=>s+p[1],0);if(h<=0)return null;
 return{goal,h,pace:goal/h,lim,ok:goal/h<=lim+.001,fits:h*lim,parts:parts.map(([n,x])=>[n,Math.min(x*lim,goal*x/h)]),fast}}
const litre=n=>(Math.floor(n*10+1e-6)/10).toString()+" L";
/* ===== 6. Question fields. The same fields are used in sign-up and in Settings ===== */
const S={screen:"welcome",page:"Dashboard",mode:"Day",sel:null,tab:{},set:"1",pop:null,rm:null,edit:null,draft:{},err:{},bad:{},imp:null,qstep:1};
const opt=(l,v,blank="Select")=>(blank===null?"":`<option value="">${blank}</option>`)+l.map(x=>{const[a,b]=arr(x).length?x:[x,x];return`<option value="${esc(a)}" ${String(a)===String(v??"")?"selected":""}>${esc(b)}</option>`}).join("");
const asked=q=>{ // is this question shown to this user now?
 if(!q.active||(me&&arr(me.hidden).includes(q.id)&&!q.lock)||(q.by!=="all"&&(!me||q.by!==me.id)))return false;
 const w=q.when;if(!w)return true;if(w.rows)return Store.rows("payments").some(p=>p.group==="Family");
 const a=arr(ans(w.q));return w.any?a.some(x=>x!=="None"&&x!=="Fixed weekdays"):a.includes(w.has)};
const stepQs=s=>Store.db.questions.filter(q=>q.step===s&&asked(q)).sort((a,b)=>a.order-b.order);
const COLS={
 goals:[["name","text","What do you want to achieve?"],["area","area"],["year","year"]],
 areas:[["name","text","Area name"],["phase","phase"]],
 habits:[["name","text","Name"],["time","time"],["days","days"],["amt","amt"],["goal","hgoal"],["start","from"]],
 challenges:[["name","text","Challenge name","challenges"],["start","date","Starts"],["days","number","Days"],["rest","rest"]],
 payments:[["name","text","Name"],["amount","number","₹ a month"],["inside","inside"]],
 special:[["name","text","Name, for example Ramazan"],["from","date","From"],["to","date","To"]],
 milestones:[["name","text","Milestone"],["goal","goal"],["due","date","Due"]]};
function cell(t,r,[c,k,label,list]){
 const a=`data-t="${t}" data-id="${esc(r.id)}" data-c="${c}" aria-label="${esc(label||c)}"`,v=r[c];
 if(k==="from")return v?`<label class="f">Counts from <input type="date" ${a} value="${esc(v)}" max="${key(end())}"></label>`:"";
 if(k==="amt"||k==="hgoal")return r.group==="Prayer"?"":habitExtra(r,k);
 if(k==="days")return`<span class="days" role="group" aria-label="Days">${DAYS.map((d,i)=>`<button type="button" data-act="rowday" ${`data-t="${t}" data-id="${esc(r.id)}"`} data-v="${i}" aria-label="${d}" aria-pressed="${!arr(v).length||v.includes(i)}">${d[0]}</button>`).join("")}</span>`;
 if(k==="area")return`<select ${a.replace(/aria-label="[^"]*"/,'aria-label="Area"')}>${opt(areas().map(x=>[x.id,x.name]),v,"Area")}</select>`;
 if(k==="year")return`<select ${a.replace(/aria-label="[^"]*"/,'aria-label="Target year"')}>${opt(planYears().map(String),v,"Year")}</select>`;
 if(k==="phase")return`<select ${a.replace(/aria-label="[^"]*"/,'aria-label="Phase"')}>${opt(Object.entries(PHASES).map(([x,y])=>[x,x+" · "+y]),v,null)}</select>`;
 if(k==="goal")return`<select ${a.replace(/aria-label="[^"]*"/,'aria-label="Goal"')}>${opt(T("goals").filter(g=>g.area===r.area).map(g=>[g.id,g.name]),v,"No goal")}</select>`;
 if(k==="rest")return`<label class="f">Rest day <select data-t="${t}" data-id="${esc(r.id)}" data-c="rest">${opt(DAYS,v,"None")}</select></label>`;
 if(k==="inside")return r.group==="Family"?`<select ${a.replace(/aria-label="[^"]*"/,'aria-label="How to count it"')}>${opt(["Separate","Inside another payment"],v||"Separate",null)}</select>`:"";
 if(k==="time"&&r.calc)return`<span class="tag">Time from city</span>`;
 if(k==="date")return`<label class="f">${label} <input type="date" ${a} value="${esc(v)}"></label>`;
 return`<input type="${k}" ${a} value="${esc(v)}" ${k==="text"?`placeholder="${esc(label)}" maxlength="120"`:""} ${k==="number"?`min="0" placeholder="${esc(label)}"`:""} ${list?`list="dl-${list}"`:""}>`}
const hasHistory=(t,r)=>t==="goals"||t==="challenges"||(t==="habits"&&Object.values(Store.db.log[me.id]||{}).some(l=>l[r.id]));
function rmBox(t,r){return S.rm&&S.rm.id===r.id?`<div class="rm" role="group" aria-label="Remove ${esc(r.name)}"><span>Remove "${esc(r.name)}"?</span><input type="text" id="why" maxlength="200" placeholder="Why did you stop? (optional)" aria-label="Reason"><button type="button" class="btn" data-act="stop" data-t="${t}" data-id="${esc(r.id)}">Keep in Unfinished</button><button type="button" class="btn2 danger" data-act="del" data-t="${t}" data-id="${esc(r.id)}">Delete</button><button type="button" class="btn2" data-act="rmno">Cancel</button></div>`:""}
const xBtn=(t,r)=>`<button type="button" class="x" data-act="rm" data-t="${t}" data-id="${esc(r.id)}" aria-label="Remove ${esc(r.name||"row")}">×</button>`;
const editRows=(t,list,extra)=>list.map(r=>`<div class="rw">${extra?extra(r):""}${COLS[t].map(c=>cell(t,r,c)).join("")}${xBtn(t,r)}${S.err[r.id]?`<p class="err" style="flex-basis:100%">${S.err[r.id]}</p>`:""}${rmBox(t,r)}</div>`).join("");
const addBtn=(t,label,d)=>`<button type="button" class="btn2" data-act="add" data-t="${t}" data-d="${esc(JSON.stringify(d||{}))}">+ ${label}</button>`;
const chip=(act,q,v,on,extra="")=>`<button type="button" class="pill" data-act="${act}" data-q="${esc(q)}" data-v="${esc(v)}" ${extra} aria-pressed="${!!on}">${esc(v)}</button>`;
function field(q){
 const v=q.id in S.bad?S.bad[q.id]:me?ans(q.id):S.draft[q.id],a=`id="f-${esc(q.id)}" data-q="${esc(q.id)}" ${S.err[q.id]?'aria-invalid="true"':""}`;let h="";
 if(q.type==="check")h=`<label class="chk"><input type="checkbox" ${a} ${v?"checked":""}>${esc(q.text)}<span class="req">Required</span></label>`;
 else if(q.type==="password")h=`<div class="pwd pwbox"><div style="position:relative;flex:1 1 190px"><input type="password" ${a} autocomplete="new-password" placeholder="Password" aria-label="Password" value="${esc(S.draft.password)}" style="width:100%;padding-right:58px">${showBtn}</div><input type="password" id="f-password2" name="password2" data-q="password2" autocomplete="new-password" placeholder="Repeat" aria-label="Type the password again" value="${esc(S.draft.password2)}" style="flex:1 1 150px"></div>`;
 else if(q.type==="select")h=`<select ${a}>${opt(arr(q.choices),v)}</select>`;
 else if(q.type==="yesno")h=`<div class="chips">${["Yes","No"].map(x=>chip("one",q.id,x,v===x)).join("")}</div>`;
 else if(q.type==="multi"){const l=(q.from?starters(q.from):arr(q.choices)).concat(q.own?["My own"]:[],q.none?["None"]:[]);h=`<div class="chips">${l.map(x=>chip("many",q.id,x,arr(v).includes(x))).join("")}</div>`}
 else if(q.type==="city"){const ok=cityAt(v),pin=ans("pincode")||"",opts=arr(S.pinCities);h=`<div class="fg" style="gap:8px;max-width:380px"><label class="fl" style="flex:0 0 132px"><span>PIN code (India)</span><input type="text" id="f-pincode" name="pincode" inputmode="numeric" maxlength="6" data-act2="pincode" placeholder="e.g. 140603" value="${esc(pin)}"></label>${opts.length?`<label class="fl" style="flex:1 1 200px"><span>Select city / area</span><select ${a} name="city"><option value="">Choose from PIN ${esc(pin)}</option>${opts.map(c=>`<option value="${esc(c)}" ${c===v?"selected":""}>${esc(c)}</option>`).join("")}</select></label>`:`<label class="fl" style="flex:1 1 200px"><span>City</span><input type="text" ${a} name="city" list="dl-city" maxlength="60" autocomplete="off" placeholder="Type PIN above or city name" value="${esc(v)}"></label>`}</div>${S.pinCityMsg?`<p class="help" style="margin:5px 0 0">${esc(S.pinCityMsg)}</p>`:""}`+(v&&!ok?`<p class="help" style="margin:7px 0">Not in built-in prayer coordinates yet. Add latitude &amp; longitude for exact prayer times:</p><div class="chips"><label class="f">Latitude <input type="number" step="any" min="-65" max="65" data-q="lat" value="${esc(ans("lat"))}"></label><label class="f">Longitude <input type="number" step="any" min="-180" max="180" data-q="lng" value="${esc(ans("lng"))}"></label></div>`:"")}
 else if(q.type==="goals"){const l=Store.rows("goals"),n=l.length;h=`<select data-act2="goalcount" aria-label="Number of things">${opt(Array.from({length:Math.max(10,n)},(_,i)=>String(i+1)),n||"","Choose a number")}</select>${editRows("goals",l)}${n?`<div class="acts">${addBtn("goals","Add another")}</div>`:""}`}
 else if(q.type==="areas"){const l=Store.rows("areas").sort((x,y)=>x.order-y.order),n=l.filter(x=>x.pinned).length;h=`<p class="help">${n} of 5 starred</p>`+editRows("areas",l,r=>`<button type="button" class="x" data-act="pin" data-id="${esc(r.id)}" aria-pressed="${!!r.pinned}" aria-label="Show ${esc(r.name)} in the menu" style="${r.pinned?"color:var(--gold2)":""}">${r.pinned?"★":"☆"}</button>`)+`<div class="acts">${addBtn("areas","Add an area",{phase:"B",order:999})}</div>`}
 else if(q.type==="practice"){const sets=starters("practice").map(x=>x.split(":")[0].trim());h=`<div class="chips">${[...sets,"My own","None"].map(x=>chip("practice",q.id,x,arr(v).includes(x))).join("")}</div>${editRows("habits",Store.rows("habits").filter(x=>x.group==="Prayer"))}`+(arr(v).some(x=>x!=="None")?`<div class="acts">${addBtn("habits","Add another",{group:"Prayer",set:"My own"})}</div>`:"")}
 else if(q.type==="habits"){const l=Store.rows("habits").filter(x=>x.group===q.group),left=starters(q.from).filter(x=>!l.some(r=>r.name===x));h=(left.length?`<div class="chips">${left.map(x=>`<button type="button" class="pill" data-act="quick" data-g="${q.group}" data-v="${esc(x)}">+ ${esc(x)}</button>`).join("")}</div>`:"")+editRows("habits",l)+`<div class="acts">${addBtn("habits","My own",{group:q.group})}</div>`}
 else if(q.type==="challenges")h=Store.rows("challenges").map(c=>editRows("challenges",[c])+partsBox(c)).join("")+challengeLibrary()+`<div class="acts">${addBtn("challenges","My own custom challenge",{start:newChStart(),days:30})}</div>`;
 else if(q.type==="payments")h=editRows("payments",Store.rows("payments").filter(x=>x.group===q.group))+`<div class="acts">${addBtn("payments","Add",{group:q.group})}</div>`;
 else if(q.type==="periods")h=editRows("special",Store.rows("special").filter(x=>x.fasting==="Yes"))+`<div class="acts">${addBtn("special","Add dates",{type:"Fasting",fasting:"Yes"})}</div>`;
 else if(q.type==="adjust"){const P=prayers(nowDay());h=`<div class="chips">${PRAY.map(n=>`<label class="adj">${n}<input type="number" step="1" min="-60" max="60" data-q="adj${n}" value="${esc(ans("adj"+n)||"")}" placeholder="0">${P?`<small>${clock(P[n])}</small>`:""}</label>`).join("")}</div>${P?`<p class="help" style="margin:7px 0 0">Times shown are for today.</p>`:`<p class="help" style="margin:7px 0 0">Add your city in "About you" to see the times.</p>`}`}
 else h=`<input type="${esc(q.type)}" ${a} value="${esc(v)}" ${q.type==="number"?`step="${q.stepv||"any"}" min="${q.min??""}" max="${q.max??""}"`:'maxlength="200"'} ${q.type==="email"?'autocomplete="username"':""}>`;
 const simple=["text","email","number","date","time","select","city"].includes(q.type),lb=esc(q.text)+(q.req?'<span class="req">Required</span>':"");
 return`<div class="q" data-qbox="${esc(q.id)}">${q.type==="check"?"":simple?`<label class="lb" for="f-${esc(q.id)}">${lb}</label>`:`<span class="lb">${lb}</span>`}${q.help?`<p class="help">${esc(q.help)}</p>`:""}${h}${S.err[q.id]?`<p class="err" role="alert">${esc(S.err[q.id])}</p>`:""}</div>`}
const lists=()=>`<datalist id="dl-city">${Object.keys(CITY).sort().map(c=>`<option value="${c}">`).join("")}</datalist><datalist id="dl-challenges">${starters("challenges").map(c=>`<option value="${esc(c)}">`).join("")}</datalist>`;
function checkValue(q,v){
 if(v===""||v===undefined||v===null)return q.req?"Please fill this in.":"";
 if(q.type==="number"){const n=+v;if(!Number.isFinite(n))return"Enter a number.";if(q.min!==undefined&&n<q.min||q.max!==undefined&&n>q.max)return q.max!==undefined?`Enter a number from ${q.min} to ${q.max}.`:"This cannot be negative."}
 if(q.type==="date"&&!parse(v))return"Enter a full date.";
 if(q.id==="start"){const y=parse(v).getFullYear();if(y<2020||y>2100)return"Choose a year from 2020 to 2100."}
 return""}
function checkRows(step){let ok=true;const bad=(r,m)=>{S.err[r.id]=m;ok=false};
 if(step===5){T("challenges").forEach(c=>{if(!parse(c.start)||!(+c.days>=1))bad(c,"Add a start date and the number of days.")});T("special").forEach(p=>{if((p.from||p.to)&&!(parse(p.from)&&parse(p.to)&&p.from<=p.to))bad(p,"The end date must be the same as or after the start date.")})}
 if(step===7)T("payments").forEach(p=>{if(!(+p.amount>=0)||p.amount===""||p.amount===undefined)bad(p,"Add a monthly amount.")});
 return ok}
function checkStep(s){S.err={};stepQs(s).forEach(q=>{const e=q.id in S.bad?checkValue(q,S.bad[q.id]):q.type==="check"?(ans(q.id)?"":"Please confirm."):["goals","areas","practice","habits","challenges","payments","periods","adjust"].includes(q.type)?"":arr(ans(q.id)).length?"":checkValue(q,ans(q.id));if(e)S.err[q.id]=e});return checkRows(s)&&!Object.keys(S.err).length}

/* ===== 7. Welcome, login, sign-up ===== */
const mark=`<div class="mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 5h12l-2.5 4L17 13H5"/></svg></div>`;
const showBtn='<button type="button" class="showp" data-act="show" aria-label="Show password">Show</button>';
const inp=(id,label,type,ac,extra="")=>`<div class="q"><label class="lb" for="${id}">${label}</label><div class="pwbox"><input id="${id}" type="${type}" autocomplete="${ac}" required ${extra}>${type==="password"?showBtn:""}</div></div>`;
const arrow='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
// The first page: what the app is, and one card for signing in or signing up
function home(tab){
 const up=tab==="signup",first=!S.seen;S.seen=1;
 const seg=(v,t,i)=>`<button type="button" data-act="go" data-v="${v}" aria-pressed="${tab===v}">${ic(i,19)}${t}</button>`;
 const stairs=[["Today","Tick it off"],["Week","Choose your top tasks"],["Month","Set targets"],["Year","Reach milestones"],["Goal","Arrive"]];
 const feats=[["grid","One plan for your whole life","Career, money, family and health."],["cal","A day that fits you","Prayer, habits and workouts around work."],["check","Tick once","It shows as done in every view."],["rupee","Know what is left","Income, payments and savings by month."],["fire","Nothing is lost","What you stop can be restarted."],["shield","Yours to take away","Download all your entries any time."]];
 return`<div class="home"><section class="intro"><div class="brand">${mark}<span>Qadam</span></div><h1>Big goals are reached one step at a time.</h1><p class="lead">Qadam means "step". Plan the years ahead, then see exactly what to do today.</p>
  <ol class="stairs ${first?"rise":""}" aria-label="From today to your goal">${stairs.map(([a,b],n)=>`<li style="--n:${n}">${n===4?`<i><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 5h12l-2.5 4L17 13H5"/></svg></i>`:""}<b>${a}</b><small>${b}</small></li>`).join("")}</ol>
  <ul class="feats">${feats.map(([i,t,d])=>`<li>${ic(i,20)}<div><b>${t}</b><p>${d}</p></div></li>`).join("")}</ul></section>
  <form class="clay card auth ${S.busy?"auth-busy":""} ${!S.seen?"auth-in":""}" data-form="${up?"step":"login"}" novalidate>${up?gateSky(sunOf(nowDay()).R+14,"road"):gateSky(nowMin(),"homes")}<h2>${up?"Create your account":"Welcome back"}</h2><p class="sub">${up?"2 quick steps and you're in. Customize the rest anytime.":"Sign in with your email and password."}</p>
  <div class="seg" role="group" aria-label="Sign in or sign up">${seg("login","Sign in","user")}${seg("signup","Sign up","star")}</div>
  ${up?stepQs(0).map(field).join("")+`<div class="q"><label class="lb" for="f-pin">4-digit quick PIN <span class="sub" style="font-weight:400">(optional)</span></label><input id="f-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" data-q="pin" placeholder="e.g. 1234 — fast sign-in on this device" value="${esc(S.draft.pin||"")}">${S.err.pin?`<p class="err" role="alert">${esc(S.err.pin)}</p>`:""}</div>`:S.pinLogin&&hasDevicePin()?pinLoginCard():inp("l-mail","Email","email","username",`data-q="email" placeholder="name@example.com" value="${esc(S.draft.email)}"`)+inp("l-pass","Password","password","current-password",'placeholder="Enter your password"')+`<div class="two"><label class="chk"><input type="checkbox" id="l-keep" checked>Keep me signed in</label><button type="button" class="link" data-act="go" data-v="forgot">Forgot password?</button></div>`+(hasDevicePin()?`<p style="margin:6px 0 -4px;text-align:center"><button type="button" class="link" data-act="togglepinlogin">Sign in with 4-digit PIN instead</button></p>`:"")}
  ${S.pinLogin&&!up&&hasDevicePin()?"":`${errLine()}<button class="btn go" ${S.busy?"disabled":""}>${S.busy?`<span class="spin-btn" aria-hidden="true"></span> ${up?"Creating account…":"Signing in…"}`:`${up?"Create account":"Sign in"} ${arrow}`}</button>`}
  <p class="alt">${up?'Already have an account? <button type="button" class="link" data-act="go" data-v="login">Sign in</button>':'New to Qadam? <button type="button" class="link" data-act="go" data-v="signup">Sign up</button>'} <span aria-hidden="true">·</span> <button type="button" class="link" data-act="go" data-v="restore">Restore a backup</button></p><p class="pnote"><a class="link" href="/privacy" target="_blank" rel="noopener">Privacy Policy</a> <span aria-hidden="true">·</span> <a class="link" href="/terms" target="_blank" rel="noopener">Terms of Service</a>${cloudEnabled()?"":` <span aria-hidden="true">·</span> Preview mode`}</p></form></div>`}
const errLine=()=>S.err.form?`<p class="err" role="alert">${esc(S.err.form)}</p>`:"";
const GATE={
 welcome:()=>home(S.auth||(Store.db.users.length?"login":"signup")),
 login:()=>home("login"),
 forgot:()=>`<form class="clay card" data-form="forgot">${gateSky(1410,"mill")}<h1>Reset password</h1><p class="sub">${cloudEnabled()?"Enter your email and we will send you a password reset link.":"The final app will email you a code. This preview cannot send email, so you can set a new password directly."}</p>${inp("l-mail","Email","email","username")}${cloudEnabled()?"":inp("l-pass","New password","password","new-password")+inp("l-pass2","Type it again","password","new-password")}${errLine()}<div class="stack"><button class="btn">${cloudEnabled()?"Send reset link":"Set new password"}</button></div><div class="acts"><button type="button" class="link" data-act="go" data-v="login">Back</button></div></form>`,
 verify:()=>`<form class="clay card" data-form="verify" novalidate>${gateSky(sunOf(nowDay()).R+20,"road")}<h1>Check your email</h1><p class="sub">We sent a verification code to <b>${esc(S.verifyEmail||"")}</b>. Enter it below to activate your account.</p><div class="q"><label class="lb" for="v-code">Verification code</label><input id="v-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Enter code from email" style="width:100%;font-size:20px;letter-spacing:.22em;text-align:center" required></div>${errLine()}<div class="stack"><button class="btn">Verify &amp; continue</button></div><div class="acts" style="justify-content:space-between"><button type="button" class="link" data-act="resendcode">Resend code</button><button type="button" class="link" data-act="go" data-v="login">Back to sign in</button></div></form>`,
 restore:()=>`<form class="clay card" data-form="restore">${gateSky(600,"homes")}<h1>Restore a backup</h1><p class="sub">Choose the file you exported from this app.</p><div class="q"><label class="lb" for="r-file">Backup file</label><input id="r-file" type="file" accept=".json,application/json" data-act2="readfile" style="max-width:100%"></div>${S.imp?impInfo()+`<p class="sub" style="margin-top:8px">Set a new password. Backups do not contain passwords.</p>${inp("l-pass","New password","password","new-password")}${inp("l-pass2","Type it again","password","new-password")}`:""}${errLine()}<div class="stack"><button class="btn" ${S.imp?"":"disabled"}>Restore</button></div><div class="acts"><button type="button" class="link" data-act="go" data-v="welcome">Back</button></div></form>`,
 signup(){
  if(!me)return home("signup");
  const s=me.step>2?2:Math.max(1,me.step||1),done=me.stepsDone,WIZ=["Account","Your plan","Quick start"];
  const body=s===1
   ?stepQs(1).map(field).join("")+`<div style="border-top:1px solid var(--line);margin-top:8px;padding-top:4px">${field(Store.db.questions.find(q=>q.id==="city")||{id:"city",step:2,text:"City",type:"city"})}</div>`
   :quickPickMarkup();
  return`<section class="clay sign"><nav class="steps" aria-label="Sign-up steps">${WIZ.map((t,i)=>`<button type="button" data-act="step" data-v="${i}" class="${i===s?"on":""} ${done.includes(i)?"ok":""}" ${i===0||(i>1&&!done.includes(1))?"disabled":""} ${i===s?'aria-current="step"':""}><i>${done.includes(i)&&i!==s?"✓":i+1}</i>${t}</button>`).join("")}</nav>
  <form class="sform" data-form="step" novalidate><p class="sub mprog">Step ${s+1} of ${WIZ.length}</p><div class="pbar mprog"><i style="width:${100*(s+1)/WIZ.length}%"></i></div><h2>${WIZ[s]}</h2><div class="body" id="qs">${body}</div>${errLine()}
  <div class="foot">${s===1?`<button type="button" class="btn2" data-act="signout">Sign out</button>`:`<button type="button" class="btn2" data-act="step" data-v="1">Back</button>`}<button type="button" class="btn2" data-act="later">Skip to dashboard</button><button class="btn">${s===2?"Open my dashboard":"Continue"}</button></div></form></section>`}};
const addOwn=s=>`<div class="q">${S.own===s?qForm(s,true):`<button type="button" class="link" data-act="own" data-v="${s}">Add my own question to this step</button>`}</div>`;
const qForm=(s,mine)=>`<div class="rm" style="background:rgb(var(--w)/.55)"><input type="text" id="nq-text" maxlength="160" placeholder="Your question" aria-label="Your question"><select id="nq-type" data-act2="nqtype" aria-label="Answer type">${opt(Object.entries(TYPES),"text",null)}</select><input type="text" id="nq-ch" maxlength="400" placeholder="Choices, separated by commas" aria-label="Choices" hidden>${mine?"":`<select id="nq-by" aria-label="Who sees it">${opt([["all","For everyone"],["me","Only for me"]],"all",null)}</select><label class="f"><input type="checkbox" id="nq-req"> Required</label>`}<button type="button" class="btn" data-act="addq" data-v="${s}">Add question</button><p class="err" id="nq-err" style="flex-basis:100%" hidden></p></div>`;

/* ===== 8. Screens ===== */
const IC={clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',home:'<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',work:'<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M9 8V5h6v3"/>',rupee:'<circle cx="12" cy="12" r="9"/><path d="M9 8h6M9 11h6M10 8c4 0 4 6 0 6l4 3"/>',ring:'<circle cx="12" cy="15" r="6"/><path d="M9 5h6l-3 4z"/>',heart:'<path d="M12 20S3 14.5 3 8.8A4.6 4.6 0 0112 7a4.6 4.6 0 019 1.8C21 14.5 12 20 12 20z"/>',shield:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',grid:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',map:'<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>',check:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',more:'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',fire:'<path d="M12 3c1 5 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-6 1 2 2 2 2 2s0-4 1-7z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',bell:'<path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/>',find:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',star:'<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.1-5.5L4 9.7 9.6 9z"/>'};
const ic=(n,z=21)=>`<svg viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke="currentColor" stroke-width="${n==="more"?3.4:2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const areaIcon=n=>/career|learn|work|job/i.test(n)?"work":/money|invest|income|retire/i.test(n)?"rupee":/marri|wedding/i.test(n)?"ring":/famil|parent|child|health|fitness/i.test(n)?"heart":/protect|legal|document|insur/i.test(n)?"shield":/home|house/i.test(n)?"home":"star";
const C=(cls,title,body,o={})=>`<section class="clay ${cls}" data-tab="${esc(o.tab||title)}" ${o.id?`id="${o.id}"`:""}><div class="hd"><h4>${esc(title)}</h4>${o.tag||""}</div><div class="body">${body}</div>${o.foot||""}</section>`;
const R=(a,b)=>`<div class="r"><span>${a}</span><span>${b??""}</span></div>`;
const none=t=>`<p class="empty">${t}</p>`;
const bar=p=>`<div class="pbar"><i style="width:${Math.min(100,Math.max(0,p||0))}%"></i></div>`;
const toSet=(v,t)=>`<button type="button" class="link" data-act="set" data-v="${v}">${t}</button>`;
const areaName=id=>{const a=T("areas").find(x=>x.id===id);return a?a.name:""};
const LV={day:"Day",week:"Week",month:"Month",any:"Any time"};
const lab=(l,h)=>`<label class="fl"><span>${l}</span>${h}</label>`;
const fin=(t,r,c,type,l,x="")=>lab(l,`<input type="${type}" data-t="${t}" data-id="${esc(r.id)}" data-c="${c}" value="${esc(r[c])}" ${x}>`);
const fsel=(t,r,c,o,l,b=null)=>lab(l,`<select data-t="${t}" data-id="${esc(r.id)}" data-c="${c}">${opt(o,r[c],b)}</select>`);
const goalOpts=a=>T("goals").filter(g=>!a||g.area===a).map(g=>[g.id,g.name]);
function taskEditor(){const x=T("tasks").find(t=>t.id===S.edit);if(!x)return"";const id=esc(x.id),on=x.level==="month"?x.date+"-01":x.date;
 return`<div class="sheet" data-act="edit" data-v=""></div><div class="ed" role="dialog" aria-label="Edit task"><label class="fl w"><span>Task</span><input type="text" id="ed" name="tname" data-t="tasks" data-id="${id}" data-c="name" maxlength="120" value="${esc(x.name)}"></label>
  ${lab("When",`<select name="tlevel" data-act2="tlevel" data-id="${id}">${opt([["day","On a day"],["week","In a week"],["month","In a month"],["any","Any time"]],x.level,null)}</select>`)}${x.level==="any"?"":lab(x.level==="day"?"Date":"Any date in it",`<input type="date" name="tdate" data-act2="tdate" data-id="${id}" value="${esc(on)}">`)}
  ${x.level==="day"?fsel("tasks",x,"repeat",REPEAT,"Repeat"):""}${repeats(x)?fin("tasks",x,"until","date","Repeat until"):""}${taskWhen(x)}${fsel("tasks",x,"area",areas().map(a=>[a.id,a.name]),"Area","No area")}${fsel("tasks",x,"goal",goalOpts(x.area),"Goal","No goal")}
  ${x.level==="day"?`<label class="chk" style="flex-basis:100%;font-size:13px"><input type="checkbox" name="tgcal" data-act2="tgcal" data-id="${id}" ${x.gcal?"checked":""}>Include in Google Calendar Sync <span class="syncpill">Preview</span></label>`:""}
  <div class="acts" style="flex-basis:100%;margin:2px 0 0"><button type="button" class="btn" data-act="edit" data-v="">Done</button>${x.done?"":`<button type="button" class="btn2" data-act="focusgo" data-v="${id}">Start focus timer</button>`}<button type="button" class="btn2 danger" data-act="rm" data-t="tasks" data-id="${id}">Delete</button></div></div>`}
function taskRow(x,withDate,d){
 const id=esc(x.id);
 const rep=repeats(x),dn=rep&&d?taskDone(x,d):x.done,late=x.level==="day"&&!rep&&!x.done&&live()&&x.date<key(nowDay()),sh=q=>show(parse(q),{day:"numeric",month:"short"});
 const sub=[areaName(x.area),rep?x.repeat:late?"From "+sh(x.date):withDate&&x.level!=="any"?(x.level==="day"?sh(x.date):x.level==="week"?"Week of "+sh(x.date):MON[+x.date.slice(5)-1]):x.level==="week"&&S.mode!=="Week"?"This week":""].filter(Boolean).join(" · ");
 return`<div class="it"><label>${rep&&!d?`<i class="rep" aria-hidden="true">↻</i>`:`<input type="checkbox" data-tick="${rep?"rep":"tasks"}" ${rep?`data-v="${key(d)}"`:""} data-id="${id}" ${dn?"checked":""}>`}<span>${esc(x.name)}${sub?`<small>${esc(sub)}</small>`:""}</span></label>${late?`<button type="button" class="link" data-act="move" data-id="${id}">Move to today</button>`:""}${(x.level==="week"||x.level==="day"&&!rep&&(x.top||d))&&!withDate?`<button type="button" class="x" data-act="top" data-id="${id}" aria-pressed="${!!x.top}" aria-label="Top 3: ${esc(x.name)}" style="${x.top?"color:var(--gold2)":""}">${x.top?"★":"☆"}</button>`:""}${d&&!dn&&live()?`<button type="button" class="x fgo" data-act="focusgo" data-v="${id}" aria-label="Start the focus timer for ${esc(x.name)}" title="Start the focus timer">${PLAY}</button>`:""}<button type="button" class="link" data-act="edit" data-v="${id}" aria-label="Edit ${esc(x.name)}">Edit</button></div>`}
// Older week and month tasks are never moved silently; the user decides
function leftovers(level,now){const l=T("tasks").filter(x=>x.level===level&&!x.done&&x.date<now);return l.length?`<h5>Left from before</h5>`+l.map(x=>`<div class="it"><span>${esc(x.name)}<small>${level==="week"?"Week of "+show(parse(x.date),{day:"numeric",month:"short"}):monthName(x.date)}</small></span><button type="button" class="link" data-act="bring" data-id="${esc(x.id)}" data-v="${now}">Move here</button><button type="button" class="link danger" data-act="rm" data-t="tasks" data-id="${esc(x.id)}">Drop</button></div>`).join(""):""}
const addTask=(level,date,ph,area,goal)=>`<form class="addf" data-form="task" data-level="${level}" data-date="${date||""}" data-goal="${esc(goal||"")}"><input type="text" name="n" maxlength="120" placeholder="${ph}" aria-label="${ph}" required>${area?`<input type="hidden" name="a" value="${esc(area==="none"?"":area)}">`:`<select name="a" aria-label="Area" style="max-width:130px">${opt(areas().map(a=>[a.id,a.name]),"","No area")}</select>`}<button class="btn">Add</button></form>`;
function tracker(d,cls){
 const gs=usedGroups(),l=logAt(d),can=canTick(d),wk=[6,5,4,3,2,1,0].map(n=>plus(d,-n)).filter(x=>x>=start());
 const body=gs.length?gs.map(g=>{const it=due(g,d),p=rate(g),n=streak([g]);if(g==="Fasting"&&!it.length)return"";return`<div class="drow"><b>${g==="Prayer"&&hasNamaz()?`<button type="button" class="link" data-act="page" data-v="Prayer record" title="Prayer record and make-up list">Prayer</button>`:g==="Workout"?`<button type="button" class="link" data-act="page" data-v="Body" title="Weight and waist">Workout</button>`:g}</b>${it.length?it.map(x=>itemPill(x,d,can)).join("")+(S.ci?"":openRow(it,d,can)):`<span class="tag">${tightOn(d)&&dueAll(g,d).length?"Excused, tight day":pausedOn(g,d)?"Paused: "+esc(pausedOn(g,d).name):g==="Workout"?"Rest day":"Nothing today"}</span>`}<small>${n} day streak${p===null?"":` · ${p}% in 30 days`}</small></div>`}).join("")+
  `<table><caption class="sr">Last 7 days</caption><tr><th scope="col">Last 7 days</th>${wk.map(x=>`<th scope="col">${show(x,{weekday:"short"})}</th>`).join("")}</tr>${gs.map(g=>`<tr><th scope="row">${g}</th>${wk.map(x=>{const b=due(g,x).length,a=doneIn(g,x);return`<td class="${b&&a===b?"full":""}">${b?a+"/"+b:"–"}</td>`}).join("")}</tr>`).join("")}</table>`
  :none(`Nothing to track yet. ${toSet(6,"Add daily habits")} or ${toSet(5,"prayer and challenges")}.`);
 const why=!gs.length?"":!live()?"Ticking opens on "+show(start(),{day:"numeric",month:"short"}):can?"":d>nowDay()?"Future day":"Closed after 7 days";
 return C(cls,"Daily tracker",body,{tab:"Tracker",tag:`<span class="tag">${why||show(d,{weekday:"short",day:"numeric",month:"short"})}</span>`})}
const setupLeft=()=>STEPS.map((_,i)=>i).filter(i=>i&&!me.stepsDone.includes(i));
function nowCard(d){
 const left=setupLeft(),fin=left.length?`<button type="button" class="btn finb" data-act="resume">Finish setup: ${plural(left.length,"step")} left</button>`:"";
 if(!live()){const n=gap(nowDay(),start());return`<div class="now2"><div><small>Your plan</small><b>Starts in ${plural(n,"day")}</b></div><div><small>Start date</small><b>${show(start())}</b></div>${fin}</div>`}
 const pre=d<planStart(),n=pre?gap(nowDay(),planStart()):gap(planStart(),d)+1,tot=gap(planStart(),end())+1,isT=key(d)===key(nowDay()),rv=reviewsOn(d);let a="";
 if(isT){const L=dayPlan(d),m=new Date().getHours()*60+new Date().getMinutes(),c=[...L].reverse().find(x=>x.t<=m),x=L.find(x=>x.t>m);a=(c?`<div><small>Now, since ${clock(c.t)}</small><b>${esc(c.a)}</b></div>`:"")+(x?`<div><small>Next, ${clock(x.t)}</small><b>${esc(x.a)}</b></div>`:"")}
 return`<div class="now2"><div><small>${pre?`Preview open · ${planStart().getFullYear()} to ${end().getFullYear()}`:hijriOn()&&innerWidth<761?hijriText(d):"Plan progress"}</small><b>${pre?`${plural(n,"day")} until plan starts`:`Day ${n} of ${tot.toLocaleString("en-IN")}`}</b></div>${a}${specialOn(d).map(s=>`<span class="tag w">${esc(s.name)}</span>`).join("")}${fastOn(d)?'<span class="tag w">Fasting day</span>':""}${rv.length?`<span class="tag w">${rv.join(" and ")} review</span>`:""}${awayOn(d)?`<span class="tag w">In ${esc(awayOn(d).city||"another place")}</span>`:""}${isT?backupNote():""}${dayButtons(d)}${fin}</div>`}
const inWeek=(x,d)=>x.level==="week"&&x.date===key(monday(d)),inMonth=(x,d)=>x.level==="month"&&x.date===key(d).slice(0,7);
const COL=[1,2,3,4,5,6,7,8,9].map(n=>`var(--c${n})`);
const goalLink=x=>`<button type="button" class="link" data-act="goal" data-v="${esc(x.id)}">${esc(x.name)}</button>`;
const goalLine=x=>R(goalLink(x),goalPct(x)+"%")+bar(goalPct(x));
function moneyCard(cls,mm){
 const{income,L,left}=cash(mm);if(!income&&!L.length)return C(cls,"Monthly money",none(`Not entered yet. ${toSet(7,"Add your money details")}.`),{tab:"Money"});
 const all=L.concat(left>0?[["Left",left]]:[]),sum=all.reduce((s,x)=>s+x[1],0)||1;let at=0;
 const g=all.map((x,i)=>{const f=at;at+=100*x[1]/sum;return`${COL[i%9]} ${f}% ${at}%`}).join();
 return C(cls,"Monthly money",`<div class="donutw"><div class="donut" role="img" aria-label="${esc(all.map(x=>x[0]+" "+money(x[1])).join(", "))}" style="background:conic-gradient(${g})"><span>${income>=100000?"₹"+(income/100000).toFixed(1).replace(".0","")+"L":"₹"+Math.round(income/1000)+"K"}</span></div><ul class="legend">${all.map((x,i)=>`<li><i style="background:${COL[i%9]}"></i>${esc(x[0])}<b>${money(x[1])}</b></li>`).join("")}</ul></div>${left<0?`<p class="err">You are planning ${money(-left)} more than your income.</p>`:""}`,{tab:"Money"})}
const pick2=(t,r,c,o,l)=>`<select data-t="${t}" data-id="${esc(r.id)}" data-c="${c}" aria-label="${l}">${opt(o,r[c]||arr(o[0])[0]||o[0],null)}</select>`;
const numIn=(t,r,c,l,p="")=>`<input type="number" min="0" max="900" data-t="${t}" data-id="${esc(r.id)}" data-c="${c}" aria-label="${l}" placeholder="${p}" value="${esc(r[c])}">`;
const blRow=b=>{const k=(b.anchor||"Clock time")==="Clock time";return`<div class="rw bl"><input type="text" data-t="blocks" data-id="${esc(b.id)}" data-c="name" maxlength="80" placeholder="What is it?" aria-label="Block name" value="${esc(b.name)}">${pick2("blocks",b,"kind",KINDS,"Kind")}${xBtn("blocks",b)}<span class="ln2">${k?"At":`<span class="nb">${numIn("blocks",b,"mins","Minutes before or after","0")} min</span> `+pick2("blocks",b,"rel",["After","Before"],"Before or after")} ${pick2("blocks",b,"anchor",ANCH,"Starts from")} ${k?`<input type="time" data-t="blocks" data-id="${esc(b.id)}" data-c="time" aria-label="Start time" value="${esc(b.time)}">`:""} <span class="nb">for ${numIn("blocks",b,"len","Length in minutes","30")} min</span></span></div>`};
const spRow=p=>{const f=(c,o,l)=>`<label class="f">${l} ${pick2("special",p,c,o,l)}</label>`;return`<div class="rw bl"><input type="text" data-t="special" data-id="${esc(p.id)}" data-c="name" maxlength="80" placeholder="Name" aria-label="Name" value="${esc(p.name)}">${cell("special",p,["from","date","From"])}${cell("special",p,["to","date","To"])}${xBtn("special",p)}<span class="ln2">${f("fasting",["As usual","Yes","No"],"Fasting")}${f("work",["As usual","No work"],"Work")}${f("pause",Object.keys(PAUSE),"Pause")}${f("routine",[["","Usual routine"],...T("routines").filter(r=>!r.kind).map(r=>[r.id,r.name])],"Routine")}${p.type==="Travel"?`<label class="f">City <input type="text" list="dl-city" data-t="special" data-id="${esc(p.id)}" data-c="city" maxlength="60" placeholder="Where to?" aria-label="City you travel to" style="width:130px" value="${esc(p.city)}"></label>${p.city&&!cityAt(p.city)?`<span class="nb">Not in the list. Latitude <input type="number" step="any" data-t="special" data-id="${esc(p.id)}" data-c="lat" aria-label="Latitude" style="width:92px" value="${esc(p.lat)}"> Longitude <input type="number" step="any" data-t="special" data-id="${esc(p.id)}" data-c="lng" aria-label="Longitude" style="width:92px" value="${esc(p.lng)}"></span>`:placeOf(p)?`<span class="tag">Prayer times follow ${esc(p.city)}</span>`:""}`:""}${["Ramazan","Eid"].includes(p.type)?f("sure",["Expected","Confirmed"],"Date"):""}</span>${S.err[p.id]?`<p class="err" style="flex-basis:100%">${S.err[p.id]}</p>`:""}</div>`};
function planList(d,L,cur){
 const W=water(d,L),parts=W&&W.parts.length>1?" "+W.parts.map(([n,x])=>`Up to ${litre(x)} ${n}`).join(", ")+".":"",warn=L.warn.map(esc);
 if(W&&!W.ok)warn.push(`Water: ${W.goal} L in ${dur(W.h*60)} is ${W.pace.toFixed(1)} L an hour, above your limit of ${W.lim}. About ${litre(W.fits)} fits today.${parts}`);
 return(warn.length?`<div class="warn" style="margin:0 0 8px">${warn.map(x=>`<p>${x}</p>`).join("")}</div>`:"")+L.map(x=>`<div class="pl ${x.c} ${x===cur?"now":""}"><time>${clock(x.t)}</time><span>${esc(x.a)}${x.kind&&x.kind!=="Prayer"&&x.len&&!/^(Travel|Work)/.test(x.a)?` <small>${dur(x.len)}${x.cut?" (of "+dur(x.cut)+")":""}</small>`:""}</span></div>`).join("")+
  (L.skipped.length?`<p class="sub" style="margin-top:8px">Left out: ${L.skipped.map(([n,w])=>`${esc(n)} (${w})`).join(", ")}.</p>`:"")+
  (L.sleep!==undefined?`<p class="sub" style="margin-top:8px">Sleep: ${dur(L.sleep)} of ${dur(L.goal)}${L.nap?`, including ${dur(L.nap)} in the day`:""}.</p>`:"")+
  (W&&W.ok?`<p class="sub">Water: ${W.goal} L fits.${parts}</p>`:"")}
const TM={left:3600,total:3600,spent:0,run:0,at:0,saved:0,name:"",task:"",goal:"",leaf:""};
const tmText=()=>String(TM.left/60|0).padStart(2,"0")+":"+String(TM.left%60).padStart(2,"0");
function timeCards(){
 const ds=[6,5,4,3,2,1,0].map(n=>plus(nowDay(),-n)),v=ds.map(d=>Store.rows("timelog").filter(x=>x.date===key(d)).reduce((s,x)=>s+x.minutes,0)),mx=Math.max(60,...v);
 return C("c4","Focus time",v.some(Boolean)?`<div class="bars">${ds.map((d,i)=>`<div class="bc ${i===6?"t":""}"><span>${v[i]||""}</span><div><i style="height:${100*v[i]/mx}%"></i></div><span>${show(d,{weekday:"short"})}</span></div>`).join("")}</div>`:none("No focus time yet. Use the timer and your minutes appear here."),{tab:"Focus",tag:'<button type="button" class="link" data-act="page" data-v="Focus time">Records</button>'})+
 C("c3","Focus timer",`<div class="clock" style="height:100%">${TM.name?`<small>${esc(TM.name)}</small>`:""}<b class="tmt">${tmText()}</b><div><button type="button" class="btn" data-act="tmgo" id="tmgo">${TM.run?"Pause":TM.spent?"Continue":"Start"}</button> <button type="button" class="btn" data-act="tmreset">Reset</button></div><div class="tm-pre">${[25,45,60].map(n=>`<button type="button" data-act="tmpre" data-v="${n}">${n}m</button>`).join("")}</div></div>`,{tab:"Focus"})}
function payRow(p){
 const v=S.chg===p.id,fs=T("funds");return`<div class="rw bl"><input type="text" name="pname-${esc(p.id)}" data-t="payments" data-id="${esc(p.id)}" data-c="name" maxlength="80" placeholder="Name" aria-label="Name" value="${esc(p.name)}"><input type="number" name="pamt-${esc(p.id)}" class="am" min="0" step="any" data-t="payments" data-id="${esc(p.id)}" data-c="amount" aria-label="Amount in rupees" placeholder="₹" value="${esc(p.amount)}">${pick2("payments",p,"every",EVERY,"How often")}${p.group==="Family"||p.group==="Insurance"?cell("payments",{...p,group:"Family"},["inside","inside"]):""}${p.group==="Saving"&&fs.length?`<select name="pfund-${esc(p.id)}" data-t="payments" data-id="${esc(p.id)}" data-c="fund" aria-label="Fund">${opt(fs.map(f=>[f.id,"Into "+f.name]),p.fund,"No fund")}</select>`:""}${xBtn("payments",p)}
 <span class="ln2">${cell("payments",p,["from","date","From"])}${p.every==="Once"?"":cell("payments",p,["to","date","Until"])}${p.name&&p.every!=="Once"?`<button type="button" class="link" data-act="chg" data-v="${v?"":esc(p.id)}">${v?"Cancel":"Change from…"}</button>`:""}</span>${S.err[p.id]?`<p class="err" style="flex-basis:100%">${S.err[p.id]}</p>`:""}
 ${v?`<form class="rm" data-form="chg" data-id="${esc(p.id)}"><label class="f">New amount <input type="number" name="a" min="0" required style="width:120px"></label><label class="f">from <select name="m">${opt(Array.from({length:Math.max(1,monthGap(monthKey(today()),monthKey(end()))+1)},(_,i)=>monthAdd(monthKey(today()),i)).map(m=>[m,monthName(m)]),monthAdd(monthKey(today()),1),null)}</select></label><button class="btn">Save the change</button></form>`:""}</div>`}
const entryForm=m=>{const it=T("payments").filter(p=>inMonth$(p,m)),t=monthKey(nowDay())===m?key(nowDay()):m+"-01";return`<form class="addf ef" data-form="entry"><input type="number" name="a" min="0.01" step="any" placeholder="₹" aria-label="Amount" required><select name="i" aria-label="What is it?"><optgroup label="Planned">${it.map(p=>`<option value="p:${esc(rootOf(p))}">${esc(p.name)}</option>`).join("")}</optgroup><optgroup label="Other"><option value="s">Other spending</option><option value="r">Other income</option></optgroup>${T("funds").length?`<optgroup label="Funds">${T("funds").map(f=>`<option value="f:${esc(f.id)}">Save into ${esc(f.name)}</option><option value="o:${esc(f.id)}">Spend from ${esc(f.name)}</option>`).join("")}</optgroup>`:""}</select><input type="text" name="n" maxlength="80" placeholder="Note" aria-label="Note"><input type="date" name="d" aria-label="Date" value="${t}" min="${m}-01" max="${monthLast(m)}" required><button class="btn">Add</button></form>`};
function quarter(d){
 const q=qKey(d),qi=Math.floor(d.getMonth()/3),y=d.getFullYear(),ms=[0,1,2].map(i=>y+"-"+String(qi*3+i+1).padStart(2,"0")),G=T("goals"),fo=G.filter(g=>arr(g.focus).includes(q)),rest=G.filter(g=>!fo.includes(g)&&!g.done&&(!+g.year||+g.year>=y)),mi=T("milestones").filter(m=>ms.includes(String(m.due||"").slice(0,7))).sort((a,b)=>a.due<b.due?-1:1);
 return["minmax(0,1fr)",C("c4","Focus for this quarter",(fo.map(g=>goalLine(g)+`<button type="button" class="link" data-act="focus" data-id="${esc(g.id)}" data-v="${q}">Take out of focus</button>`).join("")||none("Choose up to 3 goals. Fewer goals get more done."))+(rest.length&&fo.length<3?`<h5>Add to focus</h5><div class="chips">${rest.slice(0,12).map(g=>`<button type="button" class="pill" data-act="focus" data-id="${esc(g.id)}" data-v="${q}">+ ${esc(g.name)}</button>`).join("")}</div>`:""),{tab:"Focus",tag:`<span class="tag">${fo.length} of 3</span>`})
 +C("c4","Milestones due",mi.map(m=>`<div class="it"><label><input type="checkbox" data-tick="milestones" data-id="${esc(m.id)}" ${m.done?"checked":""}><span>${esc(m.name)}<small>${show(parse(m.due),{day:"numeric",month:"short"})}${areaName(m.area)?" · "+esc(areaName(m.area)):""}</small></span></label></div>`).join("")||none("No milestones due in this quarter."),{tab:"Milestones"})
 +C("c4","Months",ms.map(m=>{const t=T("tasks").filter(x=>x.level==="month"&&x.date===m),k=cash(m);return`<h5><button type="button" class="link" data-act="monthof" data-v="${m}">${monthName(m)}</button></h5>`+R("Targets",t.length?t.filter(x=>x.done).length+"/"+t.length:"None yet")+R("Money left",k.income?money(k.left):"–")}).join(""))]}
function strip(d){
 const N={Day:"Daily",Week:"Weekly",Month:"Monthly",Quarter:"Quarterly",Year:"Yearly"};
 return`<section class="clay c12 prog" aria-label="Progress">${Object.entries(N).map(([k,n])=>{const p=progress(k,d),x=p.pct>0&&p.pct<10?p.pct.toFixed(1):Math.floor(p.pct);return`<button type="button" class="pgb ${S.mode===k?"on":""}" data-act="pgo" data-v="${k}" aria-label="${n} progress ${x} percent, ${p.done} of ${p.all} done"${k!=="Day"&&p.gone>0&&p.gone<100?` title="The gold line is today: ${Math.round(p.gone)}% of this ${k.toLowerCase()} has passed"`:""}><span>${n}<b>${x}%</b></span><span class="pbar"><i data-pk="${k}" data-w="${p.pct.toFixed(2)}" style="transform:scaleX(${p.pct/100})"></i>${k!=="Day"&&p.gone>0&&p.gone<100?`<u style="left:${p.gone}%"></u>`:""}</span><small>${p.all?p.done.toLocaleString("en-IN")+" of "+p.all.toLocaleString("en-IN"):"Nothing planned"}</small></button>`}).join("")}</section>`}
const VIEW={
 Dashboard(){
  const d=S.sel,all=T("tasks");
  if(S.mode==="Day"){
   const k=key(d),L=dayPlan(d),isT=live()&&k===key(nowDay()),m=new Date().getHours()*60+new Date().getMinutes(),cur=isT?[...L].reverse().find(x=>x.t<=m):null;
   const tg=tightOn(d),t=(tg?T("tasks").filter(x=>x.id===tg.task):[]).concat(tg?[]:tasksOn(d).sort((a,b)=>!!b.top-!!a.top),tg?[]:isT?all.filter(x=>x.level==="day"&&!repeats(x)&&!x.done&&x.date<k):[],all.filter(x=>inWeek(x,d)).sort((a,b)=>!!b.top-!!a.top));
   return["max-content max-content max-content minmax(230px,max-content)",heroCard(d,L)+"<!--prog-->"+tracker(d,"trk")+waterCard(d,L)+sleepCard(d)+C("pln","Day plan",balance888(d,L)+(L.length?planList(d,L,cur):none(`No times yet. ${toSet(4,"Add your day")} to see a plan.`)),{tag:`<button type="button" class="link" data-act="page" data-v="Routine">${L.routine?esc(L.routine.name):"Routine"}: edit</button>`})+C("tsk",tg?"Key task":"Tasks",t.map(x=>taskRow(x,0,d)).join("")||none(tg?"No key task chosen for this tight day.":"No tasks for this day."),{tag:tg?waitNote(d,tg):"",foot:addTask("day",k,"Add a task")})]}
  if(S.mode==="Week"){
   const a=monday(d),ds=DAYS.map((_,i)=>plus(a,i)).filter(x=>x>=start()&&x<=end());
   return["minmax(0,1fr)",C("c4","This week",fixNote(a)+(all.filter(x=>inWeek(x,d)).sort((a,b)=>!!b.top-!!a.top).map(x=>taskRow(x)).join("")||none("No tasks for this week."))+leftovers("week",key(a)),{tag:'<span class="tag">Star your top 3</span>',foot:addTask("week",key(a),"Add a task for the week")})+C("c4","By day",ds.map(x=>{const l=tasksOn(x),rv=reviewsOn(x);return R(`<button type="button" class="link" data-act="day" data-v="${key(x)}">${show(x,{weekday:"short",day:"numeric",month:"short"})}</button>`,[l.length?l.filter(t=>taskDone(t,x)).length+"/"+l.length+" tasks":"No tasks",...specialOn(x).map(s=>esc(s.name)),...rv.map(r=>r+" review"),fastOn(x)?"Fast":""].filter(Boolean).join(" · "))}).join(""))+C("c4","Daily tracker",ds.map(x=>{const[p,q]=totals(x);return`<button type="button" class="r" style="width:100%" data-act="day" data-v="${key(x)}"><span>${show(x,{weekday:"long"})}</span><span>${q?p+"/"+q:"–"}</span></button>${bar(q?100*p/q:0)}`}).join(""),{tab:"Tracker",tag:`<button type="button" class="link" data-act="summary" data-v="${key(a)}">Weekly summary</button>`})]}
  if(S.mode==="Month"){
   const y=d.getFullYear(),m=d.getMonth(),n=lastOf(y,m),g=wd(new Date(y,m,1));
   return["minmax(0,1fr)",C("c4","Targets for "+MON[m],(all.filter(x=>inMonth(x,d)).map(x=>taskRow(x)).join("")||none("No targets for this month."))+leftovers("month",monthKey(d)),{tab:"Targets",foot:addTask("month",key(d).slice(0,7),"Add a target")})+C("c4","Calendar",`<div class="mcal">${DAYS.map(x=>`<span>${x.slice(0,2)}</span>`).join("")}${"<span></span>".repeat(g)}${Array.from({length:n},(_,i)=>{const x=new Date(y,m,i+1),[p,q]=totals(x),out=x<start()||x>end();return`<button type="button" data-act="day" data-v="${key(x)}" ${out?"disabled":""} class="${q&&p===q?"full":p?"some":""} ${specialOn(x).length?"sp":""}" ${specialOn(x).length?`title="${esc(specialOn(x).map(s=>s.name).join(", "))}"`:""}>${i+1}<small>${q&&live()&&x<=nowDay()?p+"/"+q:"–"}</small></button>`}).join("")}</div>`)+moneyCard("c4",monthKey(d))]}
  if(S.mode==="Quarter")return quarter(d);
  const y=S.sel.getFullYear(),g=T("goals").filter(x=>+x.year===y),ws=monday(today()),wt=DAYS.flatMap((_,i)=>tasksOn(plus(ws,i)).map(t=>taskDone(t,plus(ws,i)))).concat(all.filter(x=>inWeek(x,today())).map(x=>!!x.done)),all0=T("goals");
  const st=(i,h,b,s)=>`<article class="stat"><i class="chip">${ic(i)}</i><h3>${h}</h3><b>${b}</b><small>${s}</small></article>`;
  return["auto minmax(0,1.35fr) minmax(0,1fr)",`<div class="stats" data-tab="Numbers">${live()?st("cal","Plan day",(gap(start(),today())+1).toLocaleString("en-IN"),"of "+(gap(start(),end())+1).toLocaleString("en-IN")):st("cal","Days to start",gap(nowDay(),start()),show(start(),{day:"numeric",month:"long",year:"numeric"}))}${st("star","Goals reached",all0.filter(x=>goalPct(x)===100).length+"/"+all0.length,"in the whole plan")}${st("check","Tasks this week",wt.filter(Boolean).length+"/"+wt.length,"done")}${st("fire","Daily streak",streak(GROUPS),"days with all done")}</div>`+yearMap(y)+C("c4","Goals for "+y,g.map(goalLine).join("")||none(`No goals for ${y}. ${toSet(1,"Add goals")}.`),{tab:"Goals"})+moneyCard("c5")+timeCards()]},
 "All areas"(){return["minmax(0,1fr)",Object.entries(PHASES).map(([p,n])=>C("c3",p+" · "+n,areas().filter(a=>a.phase===p).map(a=>{const q=areaPct(a);return R(`<button type="button" class="link" data-act="area" data-v="${esc(a.id)}">${esc(a.name)}</button>`,q===null?"Not planned yet":q+"%")}).join("")||none("No areas here."),{tab:n})).join("")]},
 Area(){
  const a=T("areas").find(x=>x.id===S.area);if(!a){S.page="All areas";return VIEW["All areas"]()}
  const g=T("goals").filter(x=>x.area===a.id),t=T("tasks").filter(x=>x.area===a.id&&(!x.done||S.alldone)),dn=T("tasks").filter(x=>x.area===a.id&&x.done).length,p=areaPct(a),ls=T("lists").filter(l=>l.area===a.id),ms=T("milestones").filter(m=>m.area===a.id).sort((x,y)=>(x.due||"9")<(y.due||"9")?-1:1);
  return["minmax(0,1fr) minmax(0,1fr)",C("c8","Goals",g.map(x=>{const n=T("milestones").filter(m=>m.goal===x.id);return`<div class="gl">${goalLink(x)}<span class="sub">${[x.date?"By "+show(parse(x.date)||nowDay(),{day:"numeric",month:"short",year:"numeric"}):x.year?"By end of "+x.year:"No target date",n.length?n.filter(m=>m.done).length+" of "+plural(n.length,"milestone"):"",goalBrief(x)].filter(Boolean).join(" · ")}</span><b>${goalPct(x)}%</b>${bar(goalPct(x))}</div>`}).join("")||none("No goals yet. Add what you want to reach in this area."),{foot:`<form class="addf" data-form="goal" data-area="${esc(a.id)}"><input type="text" name="n" maxlength="120" placeholder="Add a goal" aria-label="Add a goal" required><select name="y" aria-label="Target year">${opt(planYears().map(String),String(S.sel.getFullYear()),null)}</select><button class="btn">Add</button></form>`})
  +C("c4","Progress",p===null?none("Not planned yet. Add a goal to begin."):`<div class="big">${p}%</div>${bar(p)}<p class="sub">Average of ${plural(g.length,"goal")}. Open a goal to set how it is measured.</p>`)
  +C("c5","Tasks",t.map(x=>taskRow(x,1)).join("")||none("No open tasks."),{tag:dn?`<button type="button" class="link" data-act="alldone">${S.alldone?"Hide":"Show"} ${dn} done</button>`:"",foot:addTask("any","","Add a task",a.id)})
  +C("c4","Milestones",ms.map(m=>`<div class="it"><label><input type="checkbox" data-tick="milestones" data-id="${esc(m.id)}" ${m.done?"checked":""}><span>${esc(m.name)}<small>${[m.due?show(parse(m.due)||nowDay(),{day:"numeric",month:"short",year:"numeric"}):"",(g.find(x=>x.id===m.goal)||{}).name].filter(Boolean).map(esc).join(" · ")}</small></span></label></div>`).join("")||none("Milestones you add to a goal are shown here."))
  +C("c3","Lists and notes",ls.map(l=>R(`<button type="button" class="link" data-act="list" data-v="${esc(l.id)}">${esc(l.name)}</button>`,plural(Store.rows("listrows").filter(r=>r.list===l.id).length,"row"))).join("")+`<div class="acts" style="margin:8px 0"><button type="button" class="btn2" data-act="lists" data-v="${esc(a.id)}">+ Add a list</button></div><textarea style="min-height:90px" data-t="areas" data-id="${esc(a.id)}" data-c="notes" maxlength="4000" aria-label="Notes for ${esc(a.name)}" placeholder="Notes">${esc(a.notes)}</textarea>`,{tab:"Lists"})]},
 Goal(){
  const g=T("goals").find(x=>x.id===S.goal);if(!g){S.page="All areas";return VIEW["All areas"]()}
  const ms=Store.rows("milestones").filter(x=>x.goal===g.id),t=T("tasks").filter(x=>x.goal===g.id),fu=T("funds").filter(f=>f.goal===g.id),p=goalPct(g),q=qKey(today()),fo=arr(g.focus).includes(q);
  return[goalRace(g)?"minmax(0,1.62fr) minmax(0,1fr)":"minmax(0,1fr) minmax(0,1.1fr)",C("c5 span2","Goal",`<div class="fg"><label class="fl w"><span>What do you want to achieve?</span><input type="text" name="gname" data-t="goals" data-id="${esc(g.id)}" data-c="name" maxlength="120" value="${esc(g.name)}"></label>${fsel("goals",g,"area",areas().map(a=>[a.id,a.name]),"Area","No area")}<div class="fl"><span>${g.year&&!g.date?`Target date (currently end of ${g.year})`:"Target date"}</span><input type="date" name="gdate" data-t="goals" data-id="${esc(g.id)}" data-c="date" value="${esc(g.date)}">${g.year&&!g.date?`<button type="button" class="link" style="margin-top:2px;font-size:12px" data-act="setgyear" data-id="${esc(g.id)}" data-v="${esc(g.year)}-12-31">Set exact date to 31 Dec ${esc(g.year)}</button>`:""}</div>
   <label class="fl w"><span>Why does it matter?</span><textarea name="gwhy" data-t="goals" data-id="${esc(g.id)}" data-c="why" maxlength="600" rows="2">${esc(g.why)}</textarea></label>
   <h5>Measure it with a number (optional)</h5>${fin("goals",g,"unit","text","Counted in",'maxlength="30" placeholder="kg, pages, ₹"')}${fin("goals",g,"base","number","Starts at",'step="any"')}${fin("goals",g,"target","number","Target",'step="any"')}${fin("goals",g,"cost","number","Cost, if any (₹)",'min="0"')}
   <h5>Plan for the hard part</h5><label class="fl w"><span>What could stop you?</span><input type="text" name="gobs" data-t="goals" data-id="${esc(g.id)}" data-c="obstacle" maxlength="200" value="${esc(g.obstacle)}"></label><label class="fl w"><span>If that happens, then I will</span><input type="text" name="gift" data-t="goals" data-id="${esc(g.id)}" data-c="ifthen" maxlength="200" value="${esc(g.ifthen)}" placeholder="If I work late, I will do a 15-minute version instead of skipping"></label></div>
   <div class="acts">${`<button type="button" class="btn2 danger" data-act="rm" data-t="goals" data-id="${esc(g.id)}">Remove goal</button>`}</div>${rmBox("goals",g)}`,{tag:g.area?`<button type="button" class="link" data-act="area" data-v="${esc(g.area)}">Back to ${esc(areaName(g.area))}</button>`:""})
  +C("c4","Progress",`<div class="big">${p}%</div>${bar(p)}${hasNum(g)?`<label class="f" style="font-size:13px;margin:8px 0">Now at <input type="number" name="gnow" step="any" style="width:100px" data-t="goals" data-id="${esc(g.id)}" data-c="now" value="${esc(g.now)}" placeholder="${esc(g.base||0)}"> of ${esc(g.target)} ${esc(g.unit)}</label>`:`<p class="sub">${ms.length?ms.filter(m=>m.done).length+" of "+plural(ms.length,"milestone")+" done.":"Add milestones, or a number to measure."}</p>`}<label class="chk" style="margin-top:8px;font-size:13px"><input type="checkbox" data-tick="goals" data-id="${esc(g.id)}" ${g.done?"checked":""}>Goal reached</label>${goalRace(g)}${goalTrend(g)}`)
  +C("c3","Daily work",goalWork(g)+`<h5>Quarter and money</h5><button type="button" class="pill" data-act="focus" data-id="${esc(g.id)}" data-v="${q}" aria-pressed="${fo}">${fo?"In focus":"Focus on it"} this quarter</button><p class="sub" style="margin:6px 0 10px">Up to 3 goals at a time.</p>${fu.map(f=>{const x=fundPlan(f);return R(esc(f.name),money(x.saved)+" of "+money(x.target))+bar(x.target?100*x.saved/x.target:0)}).join("")}${fu.length?"":`<button type="button" class="link" data-act="newfund" data-v="${esc(g.id)}">Start a savings fund for it</button>`}`,{tab:"Daily work"})
  +C("c4","Milestones",ms.map(m=>`<div class="rw"><input type="checkbox" data-tick="milestones" data-id="${esc(m.id)}" ${m.done?"checked":""} aria-label="Done: ${esc(m.name)}">${cell("milestones",m,["name","text","Milestone"])}${cell("milestones",m,["due","date","Due"])}${xBtn("milestones",m)}</div>`).join("")||none("Break the goal into 2 to 5 milestones."),{foot:`<div class="acts">${addBtn("milestones","Add a milestone",{area:g.area||"",goal:g.id})}</div>`})
  +C("c3","Tasks",t.map(x=>taskRow(x,1)).join("")||none("No tasks yet."),{foot:addTask("any","","Add a task",g.area||"none",g.id)})]},
 Money(){
  const m=S.month||monthKey(today()),k=cash(m),sec=S.msec||"month",nav=(v,t)=>`<button type="button" data-act="msec" data-v="${v}" class="${sec===v?"on":""}">${t}</button>`,ar=areas().find(a=>/^money$/i.test(a.name));
  const side=`<section class="clay c3" id="setnav"><div class="body"><div class="setn"><small>Money</small>${nav("month","This month")}${nav("plan","Income and payments")}${nav("funds","Savings funds")}${nav("forecast","Forecast")}${ar?`<button type="button" data-act="areapage" data-v="${esc(ar.id)}">Goals, tasks and lists</button>`:""}</div></div></section>`;
  const mv=`<span class="mv"><button type="button" class="arr" data-act="mon" data-v="${monthAdd(m,-1)}" ${m<=monthKey(start())?"disabled":""} aria-label="Previous month">‹</button><b>${monthName(m)}</b><button type="button" class="arr" data-act="mon" data-v="${monthAdd(m,1)}" ${m>=monthKey(end())?"disabled":""} aria-label="Next month">›</button></span>`;
  if(sec==="plan"){const P=Store.rows("payments"),cur=monthKey(today()),past=P.filter(p=>p.to&&p.to.slice(0,7)<cur);
   return["minmax(0,1fr)",side+C("c9","Income and payments",`<p class="sub">Each item has a start month. Use "Change from" for a raise or a new amount, so earlier months stay as they were.</p>`+MGROUPS.map(g=>{const l=P.filter(p=>p.group===g&&!past.includes(p)).sort((a,b)=>(a.from||"")<(b.from||"")?-1:1);return`<h5>${{Income:"Income",Family:"Payments to family",Loan:"Loans and EMIs",Saving:"SIP and savings",Other:"Other payments"}[g]||g}</h5>${l.map(payRow).join("")}<div class="acts" style="margin:4px 0 8px">${addBtn("payments","Add",{group:g,every:"Monthly",from:key(new Date(today().getFullYear(),today().getMonth(),1))})}</div>`}).join("")+(P.some(p=>p.group==="Family")?field(Store.db.questions.find(q=>q.id==="essin")):"")+(past.length?`<h5>Ended</h5>${past.map(p=>R(esc(p.name)+" · "+money(+p.amount||0)+(p.every&&p.every!=="Monthly"?" "+p.every.toLowerCase():""),(p.from?monthName(p.from):"Start")+" to "+monthName(p.to))).join("")}`:""))]}
  if(sec==="funds"){const F=Store.rows("funds");return["minmax(0,1fr)",side+C("c9","Savings funds",`<p class="sub">A fund is money set aside for one thing, such as a wedding or a car. Link a monthly saving to it in Income and payments, or add money by hand.</p>`+(F.map(f=>{const x=fundPlan(f);return`<div class="fund"><div class="fg"><label class="fl w"><span>Fund for</span><input type="text" data-t="funds" data-id="${esc(f.id)}" data-c="name" maxlength="80" value="${esc(f.name)}"></label>${fin("funds",f,"target","number","Target (₹)",'min="0"')}${fin("funds",f,"by","date","Needed by")}${fin("funds",f,"opening","number","Already saved (₹)",'min="0"')}${fsel("funds",f,"goal",goalOpts(),"Goal","No goal")}</div>
   ${x.target?`${bar(100*x.saved/x.target)}<p class="sub">${money(x.saved)} of ${money(x.target)} saved.${x.by?x.rest<=0?" Fully saved.":x.n?` You need ${money(Math.ceil(x.need))} a month for ${plural(x.n,"month")}. Planned now: ${money(x.now)} a month.`:" The date has arrived.":" Add a date to see what you need each month."}</p>${x.by&&x.short>0?`<p class="err">At this rate you will be ${money(Math.ceil(x.short))} short.</p>`:""}${fundRace(f,x)}`:""}<div class="acts" style="margin-top:4px">${addBtn("payments","Save into it every month",{group:"Saving",every:"Monthly",name:"For "+(f.name||"fund"),fund:f.id,from:key(new Date(today().getFullYear(),today().getMonth(),1)),...(parse(f.by)?{to:monthLast(monthAdd(f.by.slice(0,7),-1))}:{})})}<button type="button" class="btn2 danger" data-act="rm" data-t="funds" data-id="${esc(f.id)}">Remove fund</button></div></div>`}).join("")||none("No funds yet.")),{foot:`<div class="acts">${addBtn("funds","Add a fund")}</div>`})]}
  if(sec==="forecast"){const f=forecastPlus(),mx=Math.max(1,...f.Y.map(y=>Math.abs(y.cash)));return["minmax(0,1fr)",side+C("c9","Forecast to "+end().getFullYear(),!cash().income&&!f.Y.some(y=>y.income)?none("Add your income first."):`<div class="fcast-opt"><label>Annual raise (%)<input type="number" name="fc_raise" min="0" max="50" step="0.5" data-act2="fcopt" data-v="raise" value="${esc(S.fcRaise??0)}"></label><label>SIP step-up (%)<input type="number" name="fc_step" min="0" max="50" step="0.5" data-act2="fcopt" data-v="step" value="${esc(S.fcStep??0)}"></label><label>Est. return (%)<input type="number" name="fc_ret" min="0" max="25" step="0.5" data-act2="fcopt" data-v="ret" value="${esc(S.fcRet??0)}"></label><label>Inflation (%)<input type="number" name="fc_inf" min="0" max="20" step="0.5" data-act2="fcopt" data-v="inf" value="${esc(S.fcInf??0)}"></label><span class="sub" style="flex:1 1 180px">Set all to 0 for the conservative cash-only plan.</span></div>${f.low?`<div class="warn">On this plan your cash goes below zero in <b>${monthName(f.low)}</b>. Lower a payment, move a date or raise your income.</div>`:`<p class="sub">Your cash stays above zero in every month of this plan.</p>`}<div class="scrollx"><table class="mt"><tr><th>Year</th><th>Income</th><th>Paid out</th><th>Fund shortages</th><th>Cash at year end</th><th>In funds</th><th>${+S.fcRet>0?"Projected savings":"Savings paid in"}</th></tr>${f.Y.map(y=>`<tr><th scope="row">${y.y}</th><td>${money(y.income)}</td><td>${money(y.out)}</td><td>${y.fund?money(y.fund):"–"}</td><td class="${y.cash<0?"neg":"full"}">${money(y.cash)}</td><td>${money(y.funds)}</td><td>${money(y.inv)}</td></tr>`).join("")}</table></div><h5>Cash at year end</h5><div class="hb">${f.Y.map(y=>`<div><span>${y.y}</span><i class="${y.cash<0?"neg":""}" style="width:${Math.max(1,70*Math.abs(y.cash)/mx)}%"></i><b>${money(y.cash)}</b></div>`).join("")}</div>${zakatCard()}<p class="sub" style="margin-top:10px">Starts from ${money(+ans("saved")||0)} saved today (${toSet(7,"change")}). Assumptions are estimates, not financial advice.</p>`)]}
  const E=entriesIn(m).sort((a,b)=>a.date<b.date?1:-1),act=p=>E.filter(e=>e.item===rootOf(p)&&!e.fund).reduce((s,e)=>s+(+e.amount||0),0),rows=T("payments").filter(p=>inMonth$(p,m)),other=E.filter(e=>e.kind==="Spent"&&!e.fund&&!rows.some(p=>rootOf(p)===e.item)).reduce((s,e)=>s+(+e.amount||0),0);
  const got=E.filter(e=>e.kind==="Received").reduce((s,e)=>s+(+e.amount||0),0),paid=E.filter(e=>e.kind!=="Received"&&!(e.fund&&e.kind==="Spent")).reduce((s,e)=>s+(+e.amount||0),0),savPlan=rows.filter(p=>p.group==="Saving").reduce((s,p)=>s+inMonth$(p,m),0),savRate=k.income?Math.round(100*Math.max(0,savPlan+Math.max(0,k.left))/k.income):0;
  return["minmax(0,1fr)",side+C("c5","Plan and actual",(k.income?`<div class="mstats"><div class="mstat"><small>Planned income</small><b>${money(k.income)}</b></div><div class="mstat"><small>Planned outflow</small><b>${money(k.income-k.left)}</b></div><div class="mstat"><small>Savings rate</small><b>${savRate}%</b></div></div>`:"")+(rows.length?`<table class="mt"><tr><th>Item</th><th>Planned</th><th>Actual</th></tr>${rows.sort((a,b)=>MGROUPS.indexOf(a.group)-MGROUPS.indexOf(b.group)).map(p=>{const v=act(p),pl=inMonth$(p,m),bad=p.group!=="Income"&&v>pl;return`<tr><th scope="row">${esc(p.name)}${p.inside==="Inside another payment"?"<small> inside another</small>":""}</th><td>${money(pl)}</td><td class="${bad?"neg":v?"full":""}">${v?money(v):"–"}${bad?"<small> over</small>":""}</td></tr>`}).join("")}${other?`<tr><th scope="row">Other spending</th><td>–</td><td>${money(other)}</td></tr>`:""}<tr class="tot"><th scope="row">Left</th><td class="${k.left<0?"neg":""}">${money(k.left)}</td><td>${E.length?money(got-paid):"–"}</td></tr></table>${k.left<0?`<p class="err">You are planning ${money(-k.left)} more than your income.</p>`:""}`:none(`Nothing planned for this month. Open "Income and payments" to add it.`)),{tag:mv})
  +C("c4","What happened",E.map(e=>`<div class="it"><span>${esc(e.name)}<small>${show(parse(e.date),{day:"numeric",month:"short"})} · ${esc(e.kind)}${e.fund?" · "+esc((T("funds").find(f=>f.id===e.fund)||{}).name||"fund"):""}</small></span><b>${e.kind==="Received"?"+":""}${money(+e.amount||0)}</b>${xBtn("entries",e)}</div>`).join("")||none("Add what you earn, spend and save, and compare it with the plan."),{foot:entryForm(m)})]},
 Lists(){
  const a=T("areas").find(x=>x.id===S.area);if(!a){S.page="All areas";return VIEW["All areas"]()}
  const ls=T("lists").filter(l=>l.area===a.id),l=ls.find(x=>x.id===S.list),side=`<section class="clay c3" id="setnav"><div class="body"><div class="setn"><small>${esc(a.name)}</small>${ls.map(x=>`<button type="button" data-act="list" data-v="${esc(x.id)}" class="${l===x?"on":""}">${esc(x.name)}</button>`).join("")}<button type="button" data-act="lists" data-v="${esc(a.id)}" class="${l?"":"on"}">+ Add a list</button><button type="button" data-act="areapage" data-v="${esc(a.id)}">Back to area</button></div></div></section>`;
  if(!l)return["minmax(0,1fr)",side+C("c9","Add a list",`<p class="sub">Choose a ready list or make your own. You can rename it and change its columns.</p><div class="chips" style="margin:12px 0">${Object.keys(LISTS).map(n=>`<button type="button" class="pill" data-act="newlist" data-v="${n}">+ ${n}</button>`).join("")}<button type="button" class="pill" data-act="newlist" data-v="">+ My own</button></div><p class="warn">Do not enter policy, card, bank, PAN or Aadhaar numbers.</p>`)];
  const cs=arr(l.cols),rs=Store.rows("listrows").filter(r=>r.list===l.id),it={text:"text",money:"number",number:"number",date:"date",due:"date"};
  return["minmax(0,1fr)",side+C("c9",l.name,(S.cols?`<div class="fund"><label class="fl w"><span>List name</span><input type="text" data-t="lists" data-id="${esc(l.id)}" data-c="name" maxlength="60" value="${esc(l.name)}"></label>${cs.map((c,i)=>`<div class="rw"><input type="text" data-act2="colname" data-i="${i}" maxlength="40" aria-label="Column name" value="${esc(colName(c))}"><select data-act2="coltype" data-i="${i}" aria-label="Column type">${opt(Object.entries(COLT),colType(c),null)}</select>${cs.length>1?`<button type="button" class="x" data-act="delcol" data-v="${i}" aria-label="Remove column ${esc(colName(c))}">×</button>`:""}</div>`).join("")}<div class="acts">${cs.length<6?`<button type="button" class="btn2" data-act="addcol">+ Add a column</button>`:'<span class="sub">6 columns is the most.</span>'}<button type="button" class="btn2 danger" data-act="rm" data-t="lists" data-id="${esc(l.id)}">Delete list</button><button type="button" class="btn" data-act="cols">Done</button></div></div>`:"")+
   (rs.length?`<div class="scrollx"><table class="lt"><tr>${cs.map(c=>`<th scope="col">${esc(colName(c))}</th>`).join("")}<th><span class="sr">Remove</span></th></tr>${rs.map(r=>`<tr>${cs.map((c,i)=>{const v=arr(r.v)[i]??"",ty=colType(c),d=ty==="due"?parse(v):null,n=d?gap(nowDay(),d):99;return`<td><input type="${it[ty]}" ${it[ty]==="number"?'step="any"':'maxlength="200"'} data-act2="lcell" data-id="${esc(r.id)}" data-i="${i}" aria-label="${esc(colName(c))}" value="${esc(v)}">${n<=30?`<small class="${n<0?"err":""}">${n<0?"Passed":n?"In "+plural(n,"day"):"Today"}</small>`:""}</td>`}).join("")}<td>${xBtn("listrows",r)}</td></tr>`).join("")}${cs.some(c=>colType(c)==="money")?`<tr class="tot">${cs.map((c,i)=>`<td>${colType(c)==="money"?money(rs.reduce((s,r)=>s+(+arr(r.v)[i]||0),0)):i?"":"Total"}</td>`).join("")}<td></td></tr>`:""}</table></div>`:none("No rows yet.")),{tag:`<button type="button" class="link" data-act="cols">${S.cols?"Hide columns":"Edit columns"}</button>`,foot:`<div class="acts"><button type="button" class="btn2" data-act="addrow">+ Add a row</button></div>`})]},
 Roadmap(){const ys=planYears(),lost=T("goals").filter(x=>!ys.includes(+x.year)),N=ys.length+(lost.length?1:0),cl=N<=4?"c3":"c4";return[N<=4?"minmax(0,1fr)":`repeat(${Math.ceil(N/3)},minmax(${N>6?150:0}px,1fr))`,ys.map(y=>{const g=T("goals").filter(x=>+x.year===y),m=T("milestones").filter(x=>String(x.due||"").slice(0,4)===String(y));return C(cl,String(y),g.map(x=>R(goalLink(x),`<span class="tag">${goalPct(x)}%</span>`)).join("")+m.sort((p,q)=>p.due<q.due?-1:1).map(x=>R(esc(x.name),`<span class="tag">${show(parse(x.due),{day:"numeric",month:"short"})}</span>`)).join("")||none("Nothing planned for this year."))}).join("")+(lost.length?C(cl,"No year in the plan",lost.map(x=>R(goalLink(x),areaName(x.area)?esc(areaName(x.area)):"No area")).join("")+`<div class="acts">${toSet(1,"Choose a year")}</div>`):"")]},
 Reviews(){
  const d=today(),y=d.getFullYear(),q=Math.floor(d.getMonth()/3)+1,P={Weekly:["Week of "+show(monday(d),{day:"numeric",month:"short",year:"numeric"}),key(monday(d)),"What got done? What is stuck? Top 3 for next week."],Monthly:[MON[d.getMonth()]+" "+y,key(d).slice(0,7),"How did the month go? Was the money on plan?"],Quarterly:["Quarter "+q+", "+y,y+"-Q"+q,"Score each goal. What is the next focus?"],Yearly:[String(y),String(y),"What changed? Re-plan the years that remain."]};
  return["minmax(0,1fr) minmax(0,1fr)",Object.entries(P).map(([n,[l,p,h]])=>{const r=Store.rows("reviews").find(x=>x.name===n&&x.period===p),old=Store.rows("reviews").filter(x=>x.name===n&&x.period!==p&&x.text).length;let nx="";for(let i=0;i<370;i++){const e=plus(d,i);if(reviewsOn(e).includes(n)){nx=show(e,{day:"numeric",month:"short"});break}}
   return C("c6",n+" review",`<p class="sub">${l}. ${h}</p><textarea style="margin-top:8px;min-height:90px;height:calc(100% - 60px)" maxlength="6000" data-review="${n}" data-p="${p}" aria-label="${n} review">${esc(r?r.text:"")}</textarea>`,{tab:n,tag:`${n==="Weekly"?`<button type="button" class="link" data-act="summary" data-v="${key(monday(d))}">See the week in numbers</button>`:""}${old?`<button type="button" class="link" data-act="oldrev" data-v="${n}">${S.old===n?"Hide":"See"} ${old} earlier</button>`:""}<span class="tag">${nx?"Next: "+nx:"No day set"}</span>`,foot:S.old===n?`<div class="body" style="max-height:45%">${Store.rows("reviews").filter(x=>x.name===n&&x.period!==p&&x.text).sort((a,b)=>a.period<b.period?1:-1).map(x=>`<h5>${n==="Weekly"?"Week of "+show(parse(x.period)||nowDay(),{day:"numeric",month:"short",year:"numeric"}):n==="Monthly"?monthName(x.period):esc(x.period.replace("-"," "))}</h5><p class="pre">${esc(x.text)}</p>`).join("")}</div>`:""})}).join("")]},
 Unfinished(){const l=Store.rows("unfinished").sort((a,b)=>b.stopped<a.stopped?-1:1);return["minmax(0,1fr)",C("c12","Unfinished",`<p class="sub">Things you started or planned and then stopped. Restart begins a new attempt; the old one stays here.</p>`+(l.map(u=>`<div class="it"><span><b>${esc(u.name)}</b><small>${esc({goals:"Goal",habits:"Habit",challenges:"Challenge"}[u.kind]||"")} · ${esc(u.progress)} · stopped ${show(parse(u.stopped)||nowDay(),{day:"numeric",month:"short",year:"numeric"})}${u.reason?" · "+esc(u.reason):""}${u.restarted?" · restarted "+show(parse(u.restarted),{day:"numeric",month:"short",year:"numeric"}):""}</small></span>${u.restarted?"":`<button type="button" class="btn2" data-act="restart" data-id="${esc(u.id)}">Restart</button>`}${xBtn("unfinished",u)}</div>`).join("")||none("Nothing here. Challenges, goals and habits you stop will be kept here.")))]},
 Routine(){
  const R0=T("routines"),d=parse(S.rday)||today(),v=S.rt||(routineOn(d)||R0[0]||{}).id,r=R0.find(x=>x.id===v)||(v==="special"?null:R0[0]);S.rday=key(d);
  const nav=(id,t)=>`<button type="button" data-act="rt" data-v="${esc(id)}" class="${(r?r.id:"special")===id?"on":""}">${esc(t)}</button>`;
  const side=C("c3","Routines",`<div class="setn"><small>Day types</small>${R0.map(x=>nav(x.id,x.name)).join("")}<small>Calendar</small>${nav("special","Special days")}</div><div class="acts"><button type="button" class="btn2" data-act="newrt">+ Add a routine</button></div><p class="sub" style="margin-top:12px">${toSet(5,"Prayer times")} · ${toSet(6,"Water goal")} · ${toSet(4,"Work and sleep")}</p>`,{tab:"Routines"});
  if(!r){const l=Store.rows("special").sort((a,b)=>(a.from||"9")<(b.from||"9")?-1:1);
   return["minmax(0,1fr)",side+C("c9","Special days",`<p class="sub">Paused items never break a streak. When fasting is set to "No", it wins over your usual fasting days.</p><div class="chips" style="margin:10px 0">${Object.keys(TYPES_SP).map(t=>`<button type="button" class="pill" data-act="newsp" data-v="${t}">+ ${t}</button>`).join("")}</div>${islamicDates()+l.map(spRow).join("")||none("No special days yet. Choose one above to add its dates.")}`,{tab:"Special days"})]}
  const bl=Store.rows("blocks").filter(b=>b.routine===r.id),L=dayPlan(d,r),used=T("special").filter(s=>s.routine===r.id),sel=(c,o,l)=>`<label class="f">${l} <select data-t="routines" data-id="${esc(r.id)}" data-c="${c}">${opt(o,r[c]||o[0],null)}</select></label>`;
  const num=(c,x,l)=>`<label class="f"><input type="number" min="0" max="600" style="width:74px" data-t="routines" data-id="${esc(r.id)}" data-c="${c}" value="${esc(r[c]??x)}"> ${l}</label>`;
  const head=`<div class="rw">${r.kind?`<b style="flex:1">${esc(r.name)}</b><span class="tag">${r.kind==="work"?"Follows your working days":"All other days"}</span>`:`<input type="text" data-t="routines" data-id="${esc(r.id)}" data-c="name" maxlength="60" aria-label="Routine name" value="${esc(r.name)}">${sel("use",["Only on special days","On chosen weekdays"],"Use")}${xBtn("routines",r)}`}</div>
   ${!r.kind&&r.use==="On chosen weekdays"?`<div class="rw">${cell("routines",r,["days","days"])}${cell("routines",r,["from","date","From"])}${cell("routines",r,["to","date","To"])}</div>`:""}${S.err[r.id]?`<p class="err">${S.err[r.id]}</p>`:""}
   <div class="rw">${sel("wakemode",WAKE,"Wake up")}${r.wakemode==="Set time"?`<input type="time" data-t="routines" data-id="${esc(r.id)}" data-c="wake" aria-label="Wake-up time" value="${esc(r.wake)}">`:/Fajr/.test(r.wakemode||"")?num("wakemin",45,"min before Fajr"):""}${r.kind?"":sel("work",["As usual","No work"],"Work")}</div>`;
  const left=starters("blocks").filter(x=>!bl.some(b=>b.name===x)),others=R0.filter(x=>x.id!==r.id&&T("blocks").some(b=>b.routine===x.id));
  return["minmax(0,1fr)",side+C("c5","Time blocks",head+`<div class="chips" style="margin:10px 0 4px">${left.map(x=>`<button type="button" class="pill" data-act="newbl" data-v="${esc(x)}">+ ${esc(x)}</button>`).join("")}<button type="button" class="pill" data-act="newbl" data-v="">+ My own</button></div>${bl.map(blRow).join("")||none("No blocks yet. Add what you do in a day; your prayers, work and sleep are already placed.")}${others.length&&!bl.length?`<label class="f" style="margin-top:8px">Copy blocks from <select data-act2="copybl">${opt(others.map(x=>[x.id,x.name]),"","Choose")}</select></label>`:""}<p class="sub" style="margin-top:12px"><b>Fixed</b> never moves. <b>Flexible</b> can shrink to half. <b>Optional</b> is left out when time is short. <b>Sleep</b> counts towards your sleep goal. During work hours, only Fixed or clock-time blocks are placed. Each prayer keeps ${PRAYMIN} minutes.</p>${used.length?`<p class="sub">Used for: ${esc(used.map(s=>s.name).join(", "))}</p>`:""}`,{tab:"Blocks"})+
   C("c4","Preview",L.length?planList(d,L):none("Add time blocks on the left or set your wake-up, work and sleep times in Settings to preview this day."),{tag:`<input type="date" name="rday" data-act2="rday" aria-label="Preview date" value="${key(d)}" min="${key(start())}" max="${key(end())}" style="padding:5px 9px;font-size:13px">`})]},
 More(){return["minmax(0,1fr)",C("c12","More",[["Routine","Your day, special days and water","clock"],["Roadmap","Goals by year","map"],["Reviews","Weekly to yearly","check"],["Weekly summary","Your week in numbers","star"],["Patterns","What goes with your good days","heart"],["Body","Weight and waist","user"],["Focus time","See and correct your focus records","clock"],...(hasNamaz()?[["Prayer record","On time, missed and to make up","shield"]]:[]),["Unfinished","Things you stopped","fire"],["Settings","Answers, questions and backup","gear"]].map(([p,s,i])=>`<button type="button" class="it" style="width:100%;text-align:left;padding:12px 0" data-act="page" data-v="${p}">${ic(i)}<span><b>${p}</b><small>${s}</small></span></button>`).join("")+`<div class="acts"><button type="button" class="btn2" data-act="signout">Sign out</button></div>`)]},
 Settings(){
  const realO=me.role==="owner",o=realO&&!S.viewAsUser,nav=(v,t)=>`<button type="button" data-act="set" data-v="${v}" class="${S.set===v?"on":""}">${t}</button>`;
  const side=`<section class="clay c3" id="setnav"><div class="body"><div class="setn"><small>App</small>${nav("account","Account")}${nav("notif","Notifications")}${nav("sync","Calendar sync")}${nav("backup","Backup")}${nav("bin","Bin")}${o?"":nav("myq","My questions")}<small>Preferences</small>${nav("5","Prayer & fasting")}${nav("6","Health & water")}${nav("2","About you")}<small>Manage in place</small><button type="button" data-act="page" data-v="Routine">Routine &amp; sleep →</button><button type="button" data-act="page" data-v="Money">Money &amp; funds →</button><button type="button" data-act="page" data-v="All areas">Life areas →</button>${o?`<small>Owner</small>${nav("questions","Questions")}${nav("starters","Starter lists")}${nav("care","App care")}`:""}</div></div></section>`;
  let t,b,f="";
  if(/^\d$/.test(S.set)){const i=+S.set;t=STEPS[i];b=stepQs(i).map(field).join("")||none("No questions in this step.")}
  else if(S.set==="notif"){t="Notifications";b=notifSettings()}
  else if(S.set==="sync"){t="Calendar sync";b=gcalSettings()}
  else if(S.set==="questions"||S.set==="myq"){t=o?"Questions":"My questions";b=qEditor(o)}
  else if(S.set==="starters"){t="Starter lists";b=`<p class="sub">One item per line. These are the suggestions new users see. Existing entries do not change.</p>`+[["areas","Life areas, with phase A to D"],["practice","Prayer and practice, as Name: item, item"],["blocks","Routine blocks"],["fasting","Fasting"],["challenges","Challenges"],["workouts","Workouts"],["habits","Habits"],["meals","Food"]].map(([k,l])=>`<div class="q"><label class="lb" for="st-${k}">${l}</label><textarea id="st-${k}" data-starter="${k}" rows="5">${esc(starters(k).join("\n"))}</textarea></div>`).join("")}
  else if(S.set==="care"){t="App care";const e=arr(Store.db.errors);b=R("App version","v1.0.0")+R("Cloud sync",cloudEnabled()?`<span class="syncbadge">Connected · Supabase</span>`:`<span class="tag">Local preview</span>`)+R("Accounts in this browser",Store.db.users.length)+R("Active questions",Store.db.questions.filter(q=>q.active).length)+R("Space used",Math.ceil(JSON.stringify(Store.db).length/1024)+" KB")+R("Last backup",lastBackup())+`<h4 style="margin-top:14px">Recent errors</h4>`+(e.length?e.slice().reverse().map(x=>R(esc(x.m),esc(x.t))).join("")+`<div class="acts"><button type="button" class="btn2" data-act="clearerr">Clear the list</button></div>`:none("No errors recorded."))}
  else if(S.set==="bin"){t="Bin";const D=TABLES.flatMap(tb=>Store.db.rows[tb].filter(r=>r.user===me.id&&r.deleted&&(!r.ended||r.binned)&&(r.name||tb==="listrows")).map(r=>({tb,r}))).sort((a,b)=>a.r.deleted<b.r.deleted?1:-1);b=`<p class="sub">Deleted items stay here for 30 days.</p>`+(D.map(({tb,r})=>`<div class="it"><span>${esc(r.name||arr(r.v)[0]||"List row")}<small>${{goals:"Goal",milestones:"Milestone",tasks:"Task",habits:"Habit",challenges:"Challenge",payments:"Money item",entries:"Money entry",funds:"Fund",lists:"List",listrows:"List row",routines:"Routine",blocks:"Time block",areas:"Area",unfinished:"Unfinished",timelog:"Focus time",body:"Weight entry",special:"Special day"}[tb]||tb} · deleted ${show(new Date(r.deleted),{day:"numeric",month:"short"})}</small></span><button type="button" class="btn2" data-act="undel" data-t="${tb}" data-id="${esc(r.id)}">Put back</button></div>`).join("")||none("The bin is empty."))}
  else if(S.set==="backup"){t="Backup";b=`<div class="q"><span class="lb">Export</span><p class="help">Downloads all your entries as one file. It does not contain your password.</p><p class="help"><b>${lastBackup()}</b></p><div class="acts"><button type="button" class="btn" data-act="export">Download backup</button><button type="button" class="btn2" data-act="exportcsv">Export Money CSV</button><button type="button" class="btn2" data-act="printpack">Print Life Admin Pack</button></div></div><div class="q"><label class="lb" for="r-file">Import</label><p class="help">Replaces your present entries with those in the file. You see the details before anything changes.</p><input id="r-file" type="file" accept=".json,application/json" data-act2="readfile" style="max-width:100%">${errLine()}${S.imp?impInfo()+`<div class="acts"><button type="button" class="btn" data-act="import">Replace my entries</button><button type="button" class="btn2" data-act="impno">Cancel</button></div>`:""}</div>`}
  else{t="Account";b=R("Name",esc(me.name))+R("Email",esc(me.email))+R("Role",realO?(S.viewAsUser?"Owner (viewing as Member)":"Owner"):"User")+R("Cloud sync",cloudEnabled()?`<span class="syncbadge">Connected · Supabase</span>`:`<span class="tag">Local preview</span>`)+R("Legal",`<a class="link" href="/privacy" target="_blank" rel="noopener">Privacy</a> · <a class="link" href="/terms" target="_blank" rel="noopener">Terms</a>`)+(realO?`<div class="q"><span class="lb">Member preview</span><p class="help">See the app exactly as a regular member sees it (hides Owner tools).</p><button type="button" class="pill" data-act="viewas" aria-pressed="${!!S.viewAsUser}">${S.viewAsUser?"Viewing as member":"Switch to member view"}</button></div>`:"")+(tester()?R("Test access",start()<planStart()?"Open since "+show(start())+". The plan still starts "+show(planStart()):"On"):"")+pinSettings()+dpdpSettings()+whatsNewBox()+`<div class="q"><span class="lb">Currency</span><div class="chips">${Object.keys(CURSYM).map(c=>`<button type="button" class="pill" data-act="setcur" data-v="${c}" aria-pressed="${((ans("currency")||"INR")===c)}">${c} (${CURSYM[c].trim()})</button>`).join("")}</div></div><div class="q"><span class="lb">Smart pause / exemption mode</span><p class="help">Respectfully pause obligatory prayer/fasting streak tracking during valid exemptions without breaking continuity.</p><button type="button" class="pill" data-act="exemp" aria-pressed="${ans("exemption")==="Yes"}">${ans("exemption")==="Yes"?"Paused (exempt)":"Normal tracking"}</button></div><div class="q"><span class="lb">Look</span><p class="help">Kept on this device.</p><div class="chips">${LOOKS.map(x=>`<button type="button" class="pill" data-act="look" data-v="${x}" aria-pressed="${look()===x}">${x}</button>`).join("")}</div></div><div class="q"><span class="lb">Animations</span><div class="chips">${["On","Off"].map(x=>`<button type="button" class="pill" data-act="motion" data-v="${x}" aria-pressed="${(ans("motion")||"On")===x}">${x}</button>`).join("")}</div></div>`+`<form data-form="name" class="q"><label class="lb" for="ac-name">Change name</label><div class="pwd"><input type="text" id="ac-name" maxlength="80" value="${esc(me.name)}" required><button class="btn2">Save</button></div></form><form data-form="pass" class="q"><span class="lb">Change password</span><div class="pwd"><input type="password" id="p-old" placeholder="Present password" aria-label="Present password" autocomplete="current-password" required><input type="password" id="l-pass" placeholder="New password" aria-label="New password" autocomplete="new-password" required><input type="password" id="l-pass2" placeholder="Type it again" aria-label="Type the new password again" autocomplete="new-password" required><button class="btn2">Save</button></div>${errLine()}</form><div class="q"><button type="button" class="btn2" data-act="signout">Sign out</button></div><form data-form="delacc" class="q"><span class="lb danger">Delete account</span><p class="help">Deletes your account and every entry${cloudEnabled()?" from the cloud and this browser":" from this browser"}. Download a backup first. Type DELETE to confirm.</p><div class="pwd"><input type="text" id="d-word" aria-label="Type DELETE" autocomplete="off"><button class="btn2 danger">Delete my account</button></div>${S.err.del?`<p class="err">${S.err.del}</p>`:""}</form>`}
  return["minmax(0,1fr)",side+C("c9",t,b,{id:"setbody",foot:f})]}};
function qEditor(o){
 const qs=Store.db.questions.filter(q=>q.step===S.qstep&&(q.by==="all"||q.by===me.id)).sort((a,b)=>a.order-b.order),on=qs.filter(q=>q.active),off=qs.filter(q=>!q.active);
 const mine=q=>o||q.by===me.id;
 return`<div class="acts" style="margin:0 0 6px"><label class="f">Step <select data-act2="qstep">${opt(STEPS.map((t,i)=>[i,(i+1)+". "+t]),S.qstep,null)}</select></label><span class="sub">${plural(on.length,"question")}</span></div>`+
 on.map((q,i)=>`<div class="qe">${mine(q)?`<input type="text" data-qe="text" data-id="${esc(q.id)}" maxlength="160" aria-label="Question" value="${esc(q.text)}">`:`<span style="flex:1 1 240px">${esc(q.text)}</span>`}<span class="tag">${esc(TYPES[q.type]||"Built in")}</span>${q.by!=="all"?'<span class="tag">Only me</span>':""}${q.lock?'<span class="tag w">Always kept</span>':mine(q)?`${TYPES[q.type]?`<label class="f"><input type="checkbox" data-qe="req" data-id="${esc(q.id)}" ${q.req?"checked":""}> Required</label>`:""}`:q.req?'<span class="tag w">Required</span>':`<button type="button" class="btn2" data-act="hideq" data-id="${esc(q.id)}">${arr(me.hidden).includes(q.id)?"Show":"Hide"}</button>`}${o?`<button type="button" class="arr" data-act="qup" data-id="${esc(q.id)}" ${i?"":"disabled"} aria-label="Move up">↑</button><button type="button" class="arr" data-act="qdown" data-id="${esc(q.id)}" ${i<on.length-1?"":"disabled"} aria-label="Move down">↓</button>`:""}${mine(q)&&!q.lock?`<button type="button" class="x" data-act="qoff" data-id="${esc(q.id)}" aria-label="Remove question">×</button>`:""}${mine(q)&&["select","multi"].includes(q.type)&&!q.from&&!q.lock?`<input type="text" style="flex:1 1 100%" data-qe="choices" data-id="${esc(q.id)}" maxlength="900" aria-label="Choices, separated by commas" value="${esc(arr(q.choices).join(", "))}">`:""}</div>`).join("")+
 `<h4 style="margin:14px 0 6px">Add a question</h4>${qForm(S.qstep,!o)}<p class="sub" style="margin-top:8px">Answers to a new question are saved and shown. They do not change any calculation.</p>`+
 (off.filter(mine).length?`<h4 style="margin-top:14px">Removed</h4><p class="sub">Answers already given are kept.</p>${off.filter(mine).map(q=>`<div class="qe"><span style="flex:1">${esc(q.text)}</span><button type="button" class="btn2" data-act="qon" data-id="${esc(q.id)}">Put back</button></div>`).join("")}`:"")}
/* ===== 9. Backup ===== */
function makeBackup(){
 const mine=o=>o.filter(r=>r.user===me.id).map(({user,...r})=>r);
 return{app:"Qadam",v:1,exported:new Date().toISOString(),user:{name:me.name,email:me.email,step:me.step,stepsDone:me.stepsDone,setup:me.setup,hidden:me.hidden},answers:Store.db.answers[me.id]||{},log:Store.db.log[me.id]||{},rows:Object.fromEntries(TABLES.map(t=>[t,mine(Store.db.rows[t])])),questions:Store.db.questions.filter(q=>q.by==="all"||q.by===me.id).map(q=>({...q,by:q.by==="all"?"all":"me"})),starters:Store.db.starters}}
const flat=v=>["string","number","boolean"].includes(typeof v)?v:Array.isArray(v)?v.filter(x=>["string","number"].includes(typeof x)):undefined;
const clean=o=>{const r={};if(o&&typeof o==="object"&&!Array.isArray(o))Object.keys(o).forEach(k=>{if(k==="__proto__"||k==="constructor"||k==="prototype")return;const v=flat(o[k]);if(v!==undefined)r[k]=v});return r};
function readBackup(txt){
 let j;try{j=JSON.parse(txt)}catch(e){throw Error("This file is not a backup from this app.")}
 if(!j||!["Qadam","2027 The App"].includes(j.app)||!j.user||!j.rows||!okMail(j.user.email||""))throw Error("This file is not a backup from this app.");
 if(j.v!==1)throw Error("This backup was made by a different version of the app.");
 const log={};Object.entries(j.log||{}).forEach(([d,l])=>{if(parse(d))log[d]=clean(l)});
 const qs=arr(j.questions).map(q=>{const c=clean(q);if(q&&q.when)c.when=clean(q.when);return c}).filter(q=>q.id&&q.text&&q.type&&Number.isInteger(q.step)&&q.step>=0&&q.step<STEPS.length);
 const st={};Object.keys(STARTERS).forEach(k=>st[k]=arr((j.starters||{})[k]).map(String));
 return{exported:String(j.exported||""),user:clean(j.user),answers:clean(j.answers),log,rows:Object.fromEntries(TABLES.map(t=>[t,arr(j.rows[t]).map(clean).filter(r=>r.id)])),questions:qs,starters:st}}
const impInfo=()=>{const i=S.imp,n=t=>i.rows[t].filter(r=>!r.deleted).length,d=new Date(i.exported);return`<div class="warn"><b>${esc(i.user.name)}</b>, ${esc(i.user.email)}<br>Exported ${isNaN(d)?"on an unknown date":show(d)}<br>${plural(n("goals"),"goal")}, ${plural(n("tasks"),"task")}, ${plural(n("habits"),"habit")}, ${plural(Object.keys(i.log).length,"tracked day")}</div>`};
function putBackup(i){
 const u=me.id;TABLES.forEach(t=>{Store.db.rows[t]=Store.db.rows[t].filter(r=>r.user!==u).concat(i.rows[t].map(r=>({...r,user:u})))});
 Store.db.answers[u]=i.answers;Store.db.log[u]=i.log;
 Object.assign(me,{stepsDone:arr(i.user.stepsDone).length?i.user.stepsDone:[0],setup:!!i.user.setup,hidden:arr(i.user.hidden),step:+i.user.step||1});
 const mineQ=i.questions.filter(q=>q.by==="me").map(q=>({...q,by:u}));
 if(me.role==="owner"&&i.questions.some(q=>q.by==="all")){Store.db.questions=Store.db.questions.filter(q=>q.by!=="all"&&q.by!==u).concat(i.questions.filter(q=>q.by==="all"),mineQ);QUESTIONS.forEach(q=>{const x=Store.db.questions.find(y=>y.id===q.id);if(!x)Store.db.questions.push({...q});else if(q.lock)Object.assign(x,{lock:1,req:1,active:true,type:q.type,step:q.step,by:"all"})});if(i.starters.areas.length)Store.db.starters=i.starters}
 else Store.db.questions=Store.db.questions.filter(q=>q.by!==u).concat(mineQ);
 tidy(Store.db);baseRoutines();Store.save()}

/* ===== 10. Drawing the page ===== */
function calPop(){
 const c=S.cm,y=c.getFullYear(),m=c.getMonth(),n=lastOf(y,m),g=wd(new Date(y,m,1)),a=start(),z=end(),mo=S.mode;
 const same=S.sel.getFullYear()===y&&S.sel.getMonth()===m;let h="";
 for(let i=1-g;i<=n;i+=7){const mon=new Date(y,m,i),off=plus(mon,6)<a||mon>z;h+=`<button type="button" class="wk ${mo==="Week"&&key(monday(S.sel))===key(mon)?"on":""}" data-act="week" data-v="${key(mon)}" ${off?"disabled":""} aria-label="Week of ${show(mon)}">Wk</button>`;for(let j=0;j<7;j++){const d=new Date(y,m,i+j);h+=d.getMonth()!==m?"<span></span>":`<button type="button" data-act="day" data-v="${key(d)}" ${d<a||d>z?"disabled":""} class="${key(d)===key(nowDay())?"now ":""}${mo==="Day"&&key(d)===key(S.sel)?"on":mo==="Week"&&key(monday(S.sel))===key(mon)?"in":""}">${d.getDate()}</button>`}}
 const qy=`<div class="y">${[0,1,2,3].map(q=>{const f=new Date(y,q*3,1),l=new Date(y,q*3+3,0);return`<button type="button" data-act="quarter" data-v="${y}-${q}" ${l<a||f>z?"disabled":""} class="${mo==="Quarter"&&qKey(S.sel)===y+"-Q"+(q+1)?"on":""}">Q${q+1}</button>`}).join("")}</div>`;
 return`<div class="pop cal" role="dialog" aria-label="Choose a date"><div class="h"><button type="button" data-act="cm" data-v="-1" aria-label="Previous month" ${new Date(y,m,0)<a?"disabled":""}>‹</button><button type="button" class="m ${mo==="Month"&&same?"on":""}" data-act="month">${show(c,{month:"long",year:"numeric"})}</button><button type="button" data-act="cm" data-v="1" aria-label="Next month" ${new Date(y,m+1,1)>z?"disabled":""}>›</button></div><div class="g"><span></span>${DAYS.map(d=>`<span>${d.slice(0,2)}</span>`).join("")}${h}</div>${qy}<div class="y">${planYears().map(x=>`<button type="button" data-act="year" data-v="${x}" class="${mo==="Year"&&S.sel.getFullYear()===x?"on":""}">${x}</button>`).join("")}</div></div>`}
function dueList(){
 const L=[...extraDue()],t=nowDay();setupLeft().length&&L.push(["Finish your setup",plural(setupLeft().length,"step")+" left","set",String(setupLeft()[0])]);
 if(live())L.push(...checkDue());
 if(live()){reviewsOn(t).forEach(r=>L.push([r+" review is today","",r==="Weekly"?"summary":"page",r==="Weekly"?key(monday(t)):"Reviews"]));T("tasks").filter(x=>x.level==="day"&&!repeats(x)&&!x.done&&x.date<=key(t)).concat(tasksOn(t).filter(x=>repeats(x)&&!taskDone(x,t)).map(x=>({...x,date:key(t)}))).forEach(x=>L.push([x.name,x.date<key(t)?"Overdue from "+show(parse(x.date),{day:"numeric",month:"short"}):"Due today","day",key(t)]))}
 T("special").filter(s=>{const f=parse(s.from);return f&&gap(t,f)>=0&&gap(t,f)<=7}).forEach(s=>{const n=gap(t,parse(s.from));L.push([s.name+(n?" starts in "+plural(n,"day"):" starts today"),["Ramazan","Eid"].includes(s.type)&&s.sure!=="Confirmed"?"Expected date. Confirm it after the moon is sighted.":"","rtgo","special"])});
 T("milestones").filter(x=>x.due&&!x.done&&gap(t,parse(x.due)||t)<=7).forEach(x=>L.push([x.name,"Milestone, "+show(parse(x.due),{day:"numeric",month:"short"}),x.goal?"goal":"area",x.goal||x.area]));
 listDues().filter(x=>gap(t,x.d)<=30&&gap(t,x.d)>=-7).sort((a,b)=>a.d-b.d).forEach(x=>L.push([x.t,`${x.c}, ${show(x.d,{day:"numeric",month:"short"})}`,"list",x.l.id]));
 T("funds").forEach(f=>{const x=fundPlan(f);if(x.by&&x.n&&x.n<=6&&x.short>0)L.push([f.name+" fund may be short",money(Math.ceil(x.short))+" by "+monthName(x.by),"msec","funds"])});return L}
const listPop=(t,l,e)=>`<div class="pop" role="dialog" aria-label="${t}"><h4>${t}</h4>${l.map(([a,b,c,v])=>`<button type="button" class="ln" data-act="${c}" data-v="${esc(v)}">${esc(a)}${b?`<small>${esc(b)}</small>`:""}</button>`).join("")||`<p class="sub">${e}</p>`}</div>`;
function found(){const s=S.q.toLowerCase(),L=[];["goals","milestones","tasks"].forEach(t=>T(t).filter(x=>x.name.toLowerCase().includes(s)).forEach(x=>L.push([x.name,{goals:"Goal",milestones:"Milestone",tasks:"Task"}[t]+(areaName(x.area)?" · "+areaName(x.area):""),t==="goals"?"goal":t==="milestones"&&x.goal?"goal":x.level==="day"?"day":x.area?"area":x.level==="week"?"week":x.level==="month"?"monthof":"page",t==="goals"?x.id:t==="milestones"&&x.goal?x.goal:x.level==="day"||(!x.area&&x.date)?x.date:x.area||"All areas"])));
 T("lists").forEach(l=>Store.rows("listrows").filter(r=>r.list===l.id&&arr(r.v).some(v=>String(v).toLowerCase().includes(s))).forEach(r=>L.push([String(arr(r.v)[0]||l.name),"In "+l.name,"list",l.id])));areas().filter(a=>a.name.toLowerCase().includes(s)).forEach(a=>L.push([a.name,"Area","area",a.id]));return L.slice(0,12)}
const calLabel=()=>S.mode==="Quarter"?"Quarter "+qKey(S.sel).slice(6)+", "+S.sel.getFullYear():S.mode==="Year"?String(S.sel.getFullYear()):S.mode==="Month"?MON[S.sel.getMonth()]+" "+S.sel.getFullYear():S.mode==="Week"?"Week of "+show(monday(S.sel),{day:"numeric",month:"short",year:"numeric"}):show(S.sel);
const title=()=>S.page==="Area"?areaName(S.area):S.page==="Goal"?"Goal":S.page==="Lists"?"Lists: "+areaName(S.area):S.page==="Dashboard"&&innerWidth<761?(S.mode==="Day"?"Today":"Plan"):S.page==="Weekly summary"&&innerWidth<761?"Summary":S.page;
function shell(){
 const pins=areas().filter(a=>a.pinned).slice(0,5),nb=(on,act,v,i,t)=>`<button type="button" class="navb ${on?"on":""}" data-act="${act}" data-v="${esc(v)}" ${on?'aria-current="page"':""}>${ic(i)}<span>${esc(t)}</span></button>`;
 const P=S.page,dash=P==="Dashboard",y=S.sel.getFullYear(),g=T("goals").find(x=>+x.year===y&&goalPct(x)<100);
 const gA=(T("goals").find(x=>x.id===S.goal)||{}).area;
 const moneyA=areas().find(a=>/^money$/i.test(a.name));
 let[rows,html]=(VIEW[P]||VIEW.Dashboard)();if(dash){rows=(S.mode==="Day"?"max-content ":"auto ")+rows;html=S.mode==="Day"?html.replace("<!--prog-->",()=>strip(S.sel)):strip(S.sel)+html}
 return`<div class="app${S.pinLocked?" pin-blur":""}"><aside><div class="hi">Hi, ${esc(me.name.split(" ")[0])}!</div><small class="role">${esc(ans("role")||"")}</small><nav id="side" aria-label="Main"><i class="slide" aria-hidden="true"></i>${nb(dash,"home","","home","Dashboard")}${pins.map(a=>nb(moneyA&&a.id===moneyA.id?P==="Money"||P==="Area"&&S.area===a.id:["Area","Lists"].includes(P)&&S.area===a.id||P==="Goal"&&gA===a.id,"area",a.id,areaIcon(a.name),a.name)).join("")}${nb(P==="All areas"||["Area","Lists"].includes(P)&&!pins.some(a=>a.id===S.area)||P==="Goal"&&!pins.some(a=>a.id===gA),"page","All areas","grid","All areas")}${nb(["Routine","Prayer record"].includes(P),"page","Routine","clock","Routine")}${nb(P==="Roadmap","page","Roadmap","map","Roadmap")}${nb(["Reviews","Weekly summary","Patterns"].includes(P),"page","Reviews","check","Reviews")}${nb(P==="Unfinished","page","Unfinished","fire","Unfinished")}${nb(P==="Settings","page","Settings","gear","Settings")}</nav>${innerWidth>760?focusBar():""}<div class="note"><b>${g?y+" goal":"Your plan"}</b><br>${esc(g?g.name:planStart().getFullYear()+" to "+end().getFullYear())}</div></aside>
 <main>${import.meta.env.VITE_MAINTENANCE_MSG?`<div class="warn" role="status" style="margin:0 0 8px"><b>Notice:</b> ${esc(import.meta.env.VITE_MAINTENANCE_MSG)}</div>`:""}<div class="top ${dash&&S.mode==="Day"?"":"vs "+(sky0().wh?"wh":"ik")}">${dash&&S.mode==="Day"?"":vista(P,dash?"dsh":"")}<div class="tt"><h1>${esc(title())}</h1><time id="now"></time></div><button type="button" id="savestate" data-act="retry" aria-live="polite"></button>
 ${dash?`<div id="pick" style="position:relative"><button id="calbtn" type="button" data-act="pop" data-v="cal" aria-haspopup="dialog" aria-expanded="${S.pop==="cal"}">${ic("cal",17)}<span>${calLabel()}</span></button>${S.pop==="cal"?calPop():""}</div>`:""}
 <div id="searchbox" style="position:relative"><label class="search">${ic("find",17)}<input id="q" type="search" placeholder="Search" aria-label="Search goals, milestones, tasks and areas" value="${esc(S.q||"")}"></label><div id="qpop"></div></div>
 <div style="position:relative"><button type="button" class="round plusb" data-act="pop" data-v="plus" aria-label="Add" aria-expanded="${S.pop==="plus"}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>${S.pop==="plus"?plusPop():""}</div>
 ${reloadBtn()}
 <button type="button" class="round" data-act="flip" aria-label="${isDark()?"Switch to light mode":"Switch to dark mode"}" title="${isDark()?"Light mode":"Dark mode"}">${isDark()?SUN:MOON}</button>
 <div style="position:relative"><button type="button" class="round" data-act="pop" data-v="bell" aria-label="What is due" aria-expanded="${S.pop==="bell"}">${ic("bell",20)}${dueList().length?'<i class="dot"></i>':""}</button>${S.pop==="bell"?listPop("What is due",dueList(),"Nothing is due."):""}</div>
 <div style="position:relative"><button type="button" class="round" data-act="pop" data-v="prof" aria-label="My account" aria-expanded="${S.pop==="prof"}">${ic("user",20)}</button>${S.pop==="prof"?`<div class="pop" role="dialog" aria-label="My account"><h4>${esc(me.name)}</h4><p class="sub">${esc(me.email)}</p>${[["About me","set","2"],["Account","set","account"],["Backup","set","backup"],...(hasPin()?[["Lock now","pinlock",""]]:[]),["Sign out","signout",""]].map(([t,a,v])=>`<button type="button" class="ln" data-act="${a}" data-v="${v}">${t}</button>`).join("")}</div>`:""}</div></div>
 <div id="tabs" role="group" aria-label="Sections"></div><div id="view" class="${["All areas","Area","Routine","Unfinished"].includes(P)?"sparse":""}" style="grid-template-rows:${rows}">${html}</div></main>${S.edit?taskEditor():""}${S.ci?checkPanel():""}${S.tg?tightPanel():""}${S.cmdk?cmdkPanel():""}${chPanel()}${innerWidth<761?focusBar():""}
 <nav id="bottom" aria-label="Main, phone">${nb(dash&&S.mode==="Day","home","","home","Today")}${nb(dash&&S.mode!=="Day"||P==="Roadmap","plan","","cal","Plan")}${nb(["All areas","Goal","Lists","Area"].includes(P),"page","All areas","grid","Areas")}${nb(P==="Money","page","Money","rupee","Money")}${nb(["More","Reviews","Weekly summary","Patterns","Prayer record","Body","Focus time","Unfinished","Routine"].includes(P)||P==="Settings","page","More","more","More")}</nav></div>`}
const plusPop=()=>{const d=S.page==="Dashboard"&&S.mode==="Day"?S.sel:today();return`<div class="pop" role="dialog" aria-label="Add"><h4>Add a task</h4><form class="addf" data-form="quick"><input type="text" name="n" maxlength="120" placeholder="What needs doing?" aria-label="Task" required><input type="date" name="d" aria-label="Date" value="${key(d)}" min="${key(start())}" max="${key(end())}" style="flex:1 1 120px"><select name="r" aria-label="Repeat" style="flex:1 1 120px">${opt(REPEAT,REPEAT[0],null)}</select><select name="a" aria-label="Area" style="flex:1 1 120px">${opt(areas().map(a=>[a.id,a.name]),"","No area")}</select><button class="btn">Add</button></form>
 <h4 style="margin-top:14px">Add money</h4>${entryForm(monthKey(d))}
 <h4 style="margin-top:14px">Something else</h4>${[["Goal","set","1"],["Weight","page","Body"],["Travel dates","newsp2","Travel"],["Special day","rtgo","special"],["Time block","page","Routine"],["List","page","All areas"]].map(([t,a,v])=>`<button type="button" class="ln" data-act="${a}" data-v="${v}">${t}</button>`).join("")}</div>`};
let lastView="",fresh=false;
addEventListener("focusin",()=>fresh=true,true);addEventListener("input",()=>fresh=false,true);
function render(){
 const root=$("#root"),view=S.screen+S.page+S.mode+S.area+S.set+S.goal+S.list+S.msec+S.rt+(me?me.step:""),same=view===lastView;lastView=view;
 const f=document.activeElement,fk=f&&f!==document.body?["id","name","data-act","data-q","data-t","data-id","data-c","data-v","data-tick","data-d","data-qe","data-act2","data-i","data-dp"].map(k=>f.hasAttribute(k)?`[${k}="${CSS.escape(f.getAttribute(k))}"]`:"").join(""):"";
 const typed=f&&f.matches&&f.matches("input:not([type=checkbox]):not([type=file]),textarea")?f.value:null;let at=null;try{at=typed!==null?f.selectionEnd:null}catch(x){}
 const sc=same?$$(".body,#view,.steps,.sform",root).map(e=>e.scrollTop):[],wy=same?window.scrollY:0;
 if(me&&S.screen==="app"){if(!S.sel||S.sel<start()||S.sel>end())S.sel=today();root.innerHTML=shell()+lists()+(S.pinLocked?pinOverlay():"")}
 else root.innerHTML=`<div class="gate">${flipBtn()}${GATE[S.screen]()}</div>`+(me?lists():`<datalist id="dl-city"></datalist>`);
 if(S.ci||S.tg)document.body.classList.add("held");else document.body.classList.remove("held");
 if(same){$$(".body,#view,.steps,.sform",root).forEach((e,i)=>e.scrollTop=sc[i]||0);if(wy)window.scrollTo(0,wy)}
 dress(root);tickClock();tabs();stateText();glassify();
 const on=$(".setn .on");if(on&&innerWidth<761)on.scrollIntoView({inline:"center",block:"nearest"});
 if(fk&&same){const e=($(".ed")&&$(".ed").querySelector(fk))||$(fk);if(e&&e!==document.activeElement){const was=fresh;e.focus({preventScroll:true});fresh=was;
  // Keep what was being typed and exact caret position while the page was redrawn
  if(typed!==null&&"value" in e){if(e.value!==typed){e.value=typed;e.addEventListener("blur",()=>e.dispatchEvent(new Event("change",{bubbles:true})),{once:true})}
   if(at!==null)try{e.setSelectionRange(at,at)}catch(x){}else if(was&&e.select)e.select()}}}
 panelFocus(fk);motion(same);alive(same);moves(same);
 document.title=(me&&S.screen==="app"?title()+" - ":"")+"Qadam"}
function tabs(){
 const t=$("#tabs");if(!t)return;const small=innerWidth<761,c=$$("#view>[data-tab]"),n=[...new Set(c.map(e=>e.dataset.tab))].filter(Boolean),k=S.page+S.mode;
 if(!small||n.length<2||$("#setnav")){t.innerHTML="";c.forEach(e=>e.classList.remove("off"));return}
 const at=n.includes(S.tab[k])?S.tab[k]:n[0];t.innerHTML=n.map(x=>`<button type="button" data-act="tab" data-v="${esc(x)}" aria-pressed="${x===at}">${esc(x)}</button>`).join("");c.forEach(e=>e.classList.toggle("off",e.dataset.tab!==at))}
function stateText(){const e=$("#savestate");if(e){e.textContent={saved:"Saved",saving:"Saving",offline:"Offline (saved locally)",failed:"Not saved. Tap to retry"}[Store.state]||"Saved";e.classList.toggle("danger",Store.state==="failed");e.disabled=!["failed","offline"].includes(Store.state)}else if(Store.state==="failed")toast("Not saved. This browser blocked saving.")}
let tt=0;function toast(m,undo){const e=$("#toast");e.innerHTML=`<span>${esc(m)}</span>`+(undo?'<button type="button" id="undo">Undo</button>':"");e.hidden=false;if(undo)$("#undo").onclick=()=>{undo();e.hidden=true;render()};clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,undo?8000:4500)}

/* ===== 11. Actions ===== */
const goPage=p=>{S.page=p;S.ci=S.tg=S.oi=null;S.pop=null;S.rm=null;S.edit=null;S.err={};S.bad={};S.imp=null;S.q="";S.cols=false;S.chg="";S.old="";S.alldone=false};
function stopItem(t,id,why){
 const r=Store.get(t,id);if(!r)return;let p="";
 if(t==="challenges"){const n=r.start&&live()?Math.max(0,Math.min(+r.days||0,gap(chStart(r)||nowDay(),nowDay())+1)):0;p=`${chDone(r)} of ${+r.days||0} days done`+(n?"":", not started")}
 else if(t==="goals")p=goalPct(r)+"% done";else p=plural(Object.values(Store.db.log[me.id]||{}).filter(l=>l[r.id]).length,"day")+" ticked";
 const copy=Object.fromEntries(Object.entries(r).filter(([k])=>!["id","user","created","updated","deleted","ended"].includes(k)));
 if(t==="goals"&&S.page==="Goal"){S.page="Area";S.area=r.area}
 const u=Store.add("unfinished",{name:r.name,kind:t,progress:p,reason:why||"",stopped:key(nowDay()),began:r.start||key(start()),item:JSON.stringify(copy)});
 // Days already recorded stay as they were. A challenge or habit ends today.
 Store.set(t,id,{deleted:new Date().toISOString(),ended:key(nowDay())});
 toast(`"${r.name}" moved to Unfinished`,()=>{Store.set(t,id,{deleted:"",ended:""});Store.db.rows.unfinished=Store.db.rows.unfinished.filter(x=>x!==u);Store.save()})}
function leaveStep(done){
 if(done&&!me.stepsDone.includes(me.step))me.stepsDone.push(me.step);
 TABLES.forEach(t=>{if(["goals","habits","challenges","payments","special","areas"].includes(t))Store.db.rows[t]=Store.db.rows[t].filter(r=>r.user!==me.id||String(r.name||"").trim())});
 S.err={};S.bad={};S.rm=null;S.own=null;
 if(me.step>=STEPS.length-1){me.setup=true;openApp()}else me.step++;Store.save();render()}
function openApp(){baseRoutines();S.screen="app";goPage("Dashboard");S.mode="Day";S.sel=today()}
const nearSel=(y,m)=>{const a=new Date(y,m,1),t=today();const d=t.getFullYear()===y&&t.getMonth()===m?t:a;return d<start()?start():d>end()?end():d};
const swap=(id,n)=>{const l=Store.db.questions.filter(q=>q.step===S.qstep&&q.active&&(q.by==="all"||q.by===me.id)).sort((a,b)=>a.order-b.order),i=l.findIndex(q=>q.id===id),j=i+n;if(i<0||j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];l.forEach((q,k)=>q.order=S.qstep*1000+k);Store.save()};
const ACT={
 go(v){S.screen=v;S.auth=v==="login"||v==="signup"?v:S.auth;S.err={};S.imp=null},
 show(v,b){const on=b.textContent==="Show";$$("input",b.closest(".pwbox")).forEach(i=>i.type=on?"text":"password");b.textContent=on?"Hide":"Show";b.setAttribute("aria-label",on?"Hide password":"Show password");return 1},
 step(v){me.step=+v;S.err={};S.bad={};S.rm=null;S.own=null;Store.save()},
 back(){S.err={};S.bad={};S.rm=null;me.step--;Store.save()},
 skip(){leaveStep(false);return 1},
 later(){Store.save();openApp()},
 resume(){S.screen="signup";me.step=setupLeft()[0]||1;S.err={}},
 own(v){S.own=+v},
 signout(){Store.flush();session.clear();stopTimer();cloudUnsubscribe();if(cloudEnabled())cloudSignOut();try{localStorage.removeItem("theapp.tm")}catch(e){}S.pinLocked=false;S.pinLogin=false;S.pinBuf="";me=null;S.screen="welcome";S.auth="";S.draft={};S.err={};S.bad={};S.pop=null;S.sel=null;S.rm=null;S.tab={}},
 home(){goPage("Dashboard");S.mode="Day";S.sel=today()},plan(){goPage("Dashboard");S.mode="Month"},
 page(v){goPage(v);if(v==="Settings"&&innerWidth<761)S.set=S.set||"1"},area(v){if(!v){goPage("All areas");return}const a=T("areas").find(x=>x.id===v);if(a&&/^money$/i.test(a.name))return void goPage("Money");goPage("Area");S.area=v},areapage(v){goPage("Area");S.area=v},goal(v){goPage("Goal");S.goal=v},set(v){goPage("Settings");S.set=v},
 tab(v){S.tab[S.page+S.mode]=v},retry(){Store.save()},
 pop(v){S.pop=S.pop===v?null:v;if(S.pop==="cal")S.cm=new Date(S.sel.getFullYear(),S.sel.getMonth(),1)},
 cm(v){S.cm=new Date(S.cm.getFullYear(),S.cm.getMonth()+ +v,1)},
 day(v){goPage("Dashboard");S.mode="Day";S.sel=parse(v)},
 week(v){goPage("Dashboard");S.mode="Week";const m=parse(v);S.sel=m<start()?start():m},
 month(){S.mode="Month";S.sel=nearSel(S.cm.getFullYear(),S.cm.getMonth());S.pop=null},
 monthof(v){goPage("Dashboard");S.mode="Month";const[y,m]=v.split("-");S.sel=nearSel(+y,m-1)},
 quarter(v){const[y,q]=v.split("-");S.mode="Quarter";S.sel=nearSel(+y,q*3);const t=today();if(qKey(t)===y+"-Q"+(+q+1))S.sel=t;S.pop=null},
 year(v){S.mode="Year";const t=today();S.sel=t.getFullYear()===+v?t:nearSel(+v,0);S.pop=null},
 motion(v){setAns("motion",v)},
 pgo(v){if(v==="Day"){ACT.day(key(S.sel));return}S.mode=v;S.pop=null},
 // ACT.tick is defined once in the Amounts/Leaves module below
 top(v,b){const r=Store.get("tasks",b.dataset.id);if(!r.top&&T("tasks").filter(x=>x.level===r.level&&x.date===r.date&&x.top).length>=3){toast("You already have 3. Remove a star first.");return}Store.set("tasks",r.id,{top:!r.top})},
 bring(v,b){Store.set("tasks",b.dataset.id,{date:v})},alldone(){S.alldone=!S.alldone},oldrev(v){S.old=S.old===v?"":v},
 focus(v,b){const g=Store.get("goals",b.dataset.id),f=arr(g.focus);if(!f.includes(v)&&T("goals").filter(x=>arr(x.focus).includes(v)).length>=3){toast("Three goals are already in focus. Take one out first.");return}Store.set("goals",g.id,{focus:f.includes(v)?f.filter(x=>x!==v):[...f,v]})},
 msec(v){goPage("Money");S.msec=v},mon(v){S.month=v},chg(v){S.chg=v},
 newfund(v){const g=Store.get("goals",v),f=Store.add("funds",{name:g.name,goal:g.id,target:g.cost||"",by:g.date||""});goPage("Money");S.msec="funds";focusRow(f.id,"target")},
 lists(v){goPage("Lists");S.area=v;S.list=""},list(v){const l=T("lists").find(x=>x.id===v);if(!l)return;goPage("Lists");S.area=l.area;S.list=v},
 newlist(v){const l=Store.add("lists",{name:v||"New list",area:S.area,cols:LISTS[v]?[...LISTS[v]]:["Item|text","Note|text"]});S.list=l.id;S.cols=!v;if(v)ACT.addrow()},
 cols(){S.cols=!S.cols},addcol(){const l=Store.get("lists",S.list);Store.set("lists",l.id,{cols:[...l.cols,"Column "+(l.cols.length+1)+"|text"]})},
 delcol(v){const l=Store.get("lists",S.list),i=+v,old=[...l.cols],rs=Store.rows("listrows").filter(r=>r.list===l.id).map(r=>[r.id,[...arr(r.v)]]);Store.set("lists",l.id,{cols:old.filter((_,k)=>k!==i)});rs.forEach(([id,w])=>Store.set("listrows",id,{v:w.filter((_,k)=>k!==i)}));toast(`Column "${colName(old[i])}" removed`,()=>{Store.set("lists",l.id,{cols:old});rs.forEach(([id,w])=>Store.set("listrows",id,{v:w}))})},
 addrow(){const l=Store.get("lists",S.list),r=Store.add("listrows",{list:l.id,v:l.cols.map(()=>"")});setTimeout(()=>{const e=$(`[data-act2="lcell"][data-id="${r.id}"]`);if(e){e.focus();e.scrollIntoView({block:"nearest"})}})},
 undel(v,b){Store.set(b.dataset.t,b.dataset.id,{deleted:"",...(["habits","challenges"].includes(b.dataset.t)?{ended:"",binned:""}:{})});toast("Put back")},
 move(v,b){Store.set("tasks",b.dataset.id,{date:key(nowDay())})},
 edit(v){S.edit=v||null;if(v)setTimeout(()=>{const e=$("#ed");if(e){e.focus();e.select()}})},
 add(v,b){const t=b.dataset.t,r=Store.add(t,{...(t==="habits"?fromNow():{}),...JSON.parse(b.dataset.d)});setTimeout(()=>{const e=$(`[data-id="${r.id}"][data-c="name"]`);if(e){if(!r.name)e.focus();e.scrollIntoView({block:"nearest"})}})},
 quick(v,b){Store.add("habits",{...fromNow(),group:b.dataset.g,name:v})},
 rowday(v,b){const r=Store.get(b.dataset.t,b.dataset.id),n=+v;let l=arr(r.days).length?[...r.days]:[0,1,2,3,4,5,6];l=l.includes(n)?l.filter(x=>x!==n):[...l,n].sort();if(!l.length){toast("Keep at least one day.");return}Store.set(b.dataset.t,r.id,{days:l.length===7?[]:l})},
 pin(v,b){const r=Store.get("areas",b.dataset.id);if(!r.pinned&&Store.rows("areas").filter(a=>a.pinned).length>=5){toast("You can star 5. Remove a star first.");return}Store.set("areas",r.id,{pinned:!r.pinned})},
 rm(v,b){const t=b.dataset.t,r=Store.get(t,b.dataset.id);if(!r)return;if(t==="tasks"){S.edit=null;if(endRepeat(r))return}if(t==="lists"){S.list="";S.cols=false}if(String(r.name||"").trim()&&hasHistory(t,r)){S.rm={t,id:r.id};return}
  if(t==="areas"&&["goals","tasks","milestones"].some(x=>T(x).some(y=>y.area===r.id))){toast("This area has goals or tasks. Move or remove them first.");return}
  if(t==="routines")S.rt="";
  Store.del(t,r.id);if(r.name)toast(`"${r.name}" deleted`,()=>Store.set(t,r.id,{deleted:""}))},
 rt(v){S.rt=v;S.tab["Routine"+S.mode]=v==="special"?"Special days":"Blocks"},
 rtgo(v){goPage("Routine");ACT.rt(v)},
 newrt(){S.rt=Store.add("routines",{name:"New routine",use:"Only on special days"}).id},
 newbl(v){const r=T("routines").find(x=>x.id===S.rt)||routineOn(parse(S.rday)||today()),b=Store.add("blocks",{name:v,routine:r.id,anchor:"Clock time",kind:"Fixed",len:30});focusRow(b.id)},
 newsp(v){const p=Store.add("special",{name:v==="Other"?"":v,type:v,...TYPES_SP[v]});focusRow(p.id,"from")},
 rmno(){S.rm=null},stop(v,b){const w=($("#why")||{}).value;S.rm=null;stopItem(b.dataset.t,b.dataset.id,String(w||"").trim())},
 del(v,b){const t=b.dataset.t,r=Store.get(t,b.dataset.id);S.rm=null;if(t==="goals"&&S.page==="Goal"){S.page="Area";S.area=r.area}if(t==="habits"||t==="challenges"){Store.set(t,r.id,{deleted:new Date().toISOString(),ended:key(nowDay()),binned:1});toast(`"${r.name}" deleted. Past days are kept.`,()=>Store.set(t,r.id,{deleted:"",ended:"",binned:""}));return}Store.del(t,r.id);toast(`"${r.name}" deleted`,()=>Store.set(t,r.id,{deleted:""}))},
 restart(v,b){const u=Store.get("unfinished",b.dataset.id);let o={};try{o=clean(JSON.parse(u.item))}catch(e){}if(!["goals","habits","challenges"].includes(u.kind))return;if(u.kind==="challenges"||u.kind==="habits")o.start=key(today());if(o.area&&!areaName(o.area))o.area="";if(u.kind==="goals"){o.done=false;if(+o.year<today().getFullYear())o.year=String(today().getFullYear())}Store.add(u.kind,o);Store.set("unfinished",u.id,{restarted:key(nowDay())});toast(`"${u.name}" restarted`)},
 one(v,b){setAns(b.dataset.q,ans(b.dataset.q)===v?"":v);delete S.err[b.dataset.q]},
 many(v,b){const q=b.dataset.q;let l=arr(ans(q));l=l.includes(v)?l.filter(x=>x!==v):/^(None|No one)$/.test(v)?[v]:[...l.filter(x=>!/^(None|No one)$/.test(x)),v];setAns(q,l);delete S.err[q]},
 practice(v){let l=arr(ans("practice"));const on=l.includes(v),kill=s=>Store.rows("habits").filter(h=>h.group==="Prayer"&&(!s||h.set===s)).forEach(h=>{if(h.name&&hasHistory("habits",h))stopItem("habits",h.id,"");else Store.del("habits",h.id)});
  if(on){l=l.filter(x=>x!==v);if(v!=="None")kill(v)}else if(v==="None"){kill();l=["None"]}
  else{l=[...l.filter(x=>x!=="None"),v];if(v==="My own")Store.add("habits",{...fromNow(),group:"Prayer",set:v});else{const s=starters("practice").find(x=>x.split(":")[0].trim()===v)||"";(s.split(":")[1]||v).split(",").map(x=>x.trim()).filter(Boolean).forEach(n=>Store.add("habits",{...fromNow(),group:"Prayer",set:v,name:n,...(v==="Namaz"&&["Fajr","Zohar","Asr","Maghrib","Isha"].includes(n)?{calc:n}:{})}))}}setAns("practice",l)},
 addq(v){const s=+v,t=$("#nq-text").value.trim(),ty=$("#nq-type").value,ch=$("#nq-ch").value.split(",").map(x=>x.trim()).filter(Boolean),by=$("#nq-by"),bad=!t?"Write your question.":["select","multi"].includes(ty)&&ch.length<2?"Add at least two choices, separated by commas.":"";
  if(bad){const e=$("#nq-err");e.textContent=bad;e.hidden=false;return 1}
  Store.db.questions.push({id:"q"+newId(),step:s,text:t,type:ty,...(ch.length&&["select","multi"].includes(ty)?{choices:[...new Set(ch)]}:{}),by:by&&by.value==="all"&&me.role==="owner"?"all":me.id,req:$("#nq-req")&&$("#nq-req").checked?1:0,active:true,order:s*1000+999});S.own=null;Store.save();toast("Question added")},
 qoff(v,b){const q=Store.db.questions.find(x=>x.id===b.dataset.id);q.active=false;Store.save();toast("Question removed. Answers are kept.",()=>{q.active=true;Store.save()})},
 qon(v,b){Store.db.questions.find(x=>x.id===b.dataset.id).active=true;Store.save()},qup(v,b){swap(b.dataset.id,-1)},qdown(v,b){swap(b.dataset.id,1)},
 hideq(v,b){const i=b.dataset.id,h=arr(me.hidden);me.hidden=h.includes(i)?h.filter(x=>x!==i):[...h,i];Store.save()},
 clearerr(){Store.db.errors=[];Store.save()},
 export(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(makeBackup(),null,1)],{type:"application/json"}));a.download="qadam-backup-"+key(nowDay())+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast("Backup downloaded. Keep a copy in 04_data.");me.backup=key(nowDay());Store.save()},
 import(){const old=JSON.stringify(Store.db),id=me.id;putBackup(S.imp);S.imp=null;S.sel=today();toast("Your entries were replaced.",()=>{Store.db=JSON.parse(old);me=Store.db.users.find(u=>u.id===id);Store.save()})},impno(){S.imp=null},
 tmgo(){TM.run?stopTimer():startTimer()},tmreset(){stopTimer();newTimer({})}};
const focusRow=(id,c="name")=>setTimeout(()=>{const e=$(`[data-id="${id}"][data-c="${c}"]`);if(e){e.focus();e.scrollIntoView({block:"center"})}});
const FORM={
 async login(){
  if(cloudEnabled()){
   const em=mail($("#l-mail").value),pw=$("#l-pass").value,keep=$("#l-keep").checked;
   const data=await cloudSignIn(em,pw);
   const cd=await cloudLoadUserData(data.user.id);
   const u=hydrateCloudUser(data.user,cd);
   enter(u,keep);return}
  const u=findUser($("#l-mail").value),p=$("#l-pass").value,keep=$("#l-keep").checked,bad="Email or password is not correct.";
  if(u&&u.until>Date.now())throw Error(`Too many tries. Wait ${plural(Math.ceil((u.until-Date.now())/6e4),"minute")} and try again.`);
  if(!u)throw Error(bad);if(await scramble(p,u.salt)!==u.pass){u.tries=(u.tries||0)+1;if(u.tries>=5){u.until=Date.now()+9e5;u.tries=0}Store.save();throw Error(u.until>Date.now()?"Too many tries. Wait 15 minutes and try again.":bad)}
  u.tries=0;u.until=0;enter(u,keep)},
 async forgot(){
  if(cloudEnabled()){await cloudResetPassword($("#l-mail").value);S.screen="login";S.err={};toast("Password reset link sent to your email.");return}
  const u=findUser($("#l-mail").value),p=newPass();if(!u)throw Error("No account with this email in this browser.");u.salt=newSalt();u.pass=await scramble(p,u.salt);u.tries=0;u.until=0;Store.save();S.screen="login";S.err={};toast("Password changed. Sign in with the new one.")},
 async verify(){
  const code=String(($("#v-code")||{}).value||"").trim(),em=S.verifyEmail;
  if(!em)throw Error("No email pending verification. Please sign up again.");
  if(!/^\d{6,10}$/.test(code))throw Error("Enter the numeric verification code from your email.");
  const data=await cloudVerifySignupCode(em,code);
  if(!data||!data.user)throw Error("Could not verify code. Check the digits and try again.");
  const meta=S.verifyMeta||{};
  if(meta.pin)await setPinForUser(data.user.id,meta.pin,{id:data.user.id,email:em,name:meta.name||em.split("@")[0]});
  await cloudLogConsent(data.user.id,"core_app","v1",true);
  const cd=await cloudLoadUserData(data.user.id);
  me=hydrateCloudUser(data.user,cd);firstData();
  S.verifyEmail="";S.verifyMeta=null;session.set(me.id,true);S.screen="signup";startRealtimeSync();Store.save();
  toast("Email verified! Let's finish setting up your plan.")},
 async restore(){if(!S.imp)return;const i=S.imp,p=newPass();if(findUser(i.user.email))throw Error("This email already has an account here. Sign in, then use Settings, Backup, Import.");const u=await createUser(String(i.user.name),i.user.email,p);me=u;putBackup(i);S.imp=null;enter(u,true);toast("Backup restored.")},
 async step(){
  if(!me){const d=S.draft,E=S.err={};if(!String(d.name||"").trim())E.name="Enter your name.";if(!okMail(mail(d.email)))E.email="Enter a valid email.";else if(!cloudEnabled()&&findUser(d.email))E.email="This email already has an account. Go back and sign in.";
   if(String(d.password||"").length<8)E.password="Use at least 8 characters.";else if(d.password!==d.password2)E.password="The two passwords are not the same.";if(d.pin&&!/^\d{4}$/.test(String(d.pin).trim()))E.pin="PIN must be exactly 4 digits (or leave empty).";if(!d.adult)E.adult="You must be 18 or older to use this app.";if(Object.keys(E).length)return;
   const chosenPin=String(d.pin||"").trim();
   if(cloudEnabled()){
    const data=await cloudSignUp(d.name,d.email,d.password);
    if(chosenPin&&data.user){await setPinForUser(data.user.id,chosenPin,{id:data.user.id,email:mail(d.email),name:d.name.trim()})}
    if(!data.session){S.verifyEmail=mail(d.email);S.verifyMeta={name:d.name.trim(),pin:chosenPin};S.draft={};S.screen="verify";S.err={};toast("Verification code sent to your email.");return}
    await cloudLogConsent(data.user.id,"core_app","v1",true);
    const cd=await cloudLoadUserData(data.user.id);
    me=hydrateCloudUser(data.user,cd);firstData();Store.db.questions.filter(q=>q.step===0&&!q.lock&&d[q.id]!==undefined).forEach(q=>setAns(q.id,d[q.id]));S.draft={};session.set(me.id,true);S.screen="signup";startRealtimeSync();Store.save();return}
   me=await createUser(d.name,d.email,d.password);if(chosenPin){await setPinForUser(me.id,chosenPin,{id:me.id,email:me.email,name:me.name})}firstData();Store.db.questions.filter(q=>q.step===0&&!q.lock&&d[q.id]!==undefined).forEach(q=>setAns(q.id,d[q.id]));S.draft={};session.set(me.id,true);S.screen="signup";Store.save();return}
  if(me.step>=2){applyQuickTemplate(S.qtpl||"muslim");me.stepsDone=[...new Set([...me.stepsDone,1,2,3,4,5,6,7,8])];me.setup=true;openApp();Store.save();return}
  if(checkStep(me.step))leaveStep(true);else S.err.form="Please check the marked questions."},
 async task(f){const n=f.n.value.trim();if(!n)return;Store.add("tasks",{name:n,area:f.a.value,level:f.dataset.level,date:f.dataset.date,goal:f.dataset.goal||"",done:false});S.focus=`form[data-level="${f.dataset.level}"] [name=n]`},
 async goal(f){const n=f.n.value.trim();if(n)Store.add("goals",{name:n,area:f.dataset.area,year:f.y.value});S.focus="form[data-form=goal] [name=n]"},
 async quick(f){const n=f.n.value.trim(),d=parse(f.d.value);if(!n)return;if(!d)throw Error("Choose a date.");Store.add("tasks",{name:n,area:f.a.value,level:"day",date:key(d),repeat:f.r.value,done:false});S.pop=null;toast(`Task added for ${show(d,{day:"numeric",month:"short"})}`)},
 async entry(f){const a=+f.a.value,[k,id]=f.i.value.split(":"),d=parse(f.d.value);if(!(a>0)||!d)return toast("Enter an amount and a date.");const p=k==="p"&&T("payments").find(x=>rootOf(x)===id),u=(k==="f"||k==="o")&&T("funds").find(x=>x.id===id);
  Store.add("entries",{date:key(d),amount:a,name:f.n.value.trim()||(p?p.name:u?u.name:k==="r"?"Other income":"Other spending"),kind:k==="r"||p&&p.group==="Income"?"Received":k==="f"||p&&p.group==="Saving"?"Saved":"Spent",item:p?id:"",fund:u?u.id:p&&p.fund?p.fund:""});S.pop=null;toast("Added "+money(a))},
 async chg(f){const p=Store.get("payments",f.dataset.id),a=f.a.value,m=f.m.value;if(a==="")return;if((p.from||key(start())).slice(0,7)>=m){Store.set("payments",p.id,{amount:+a})}else{const{id,user,created,updated,deleted,...c}=p,to=p.to||"";Store.set("payments",p.id,{to:monthLast(monthAdd(m,-1))});Store.add("payments",{...c,root:rootOf(p),amount:+a,from:m+"-01",to})}S.chg="";toast(`${p.name}: ${money(+a)} from ${monthName(m)}`)},
 async name(f){const n=$("#ac-name").value.trim();if(!n)return;me.name=n;Store.save();toast("Name changed")},
 async pass(){
  if(cloudEnabled()){const p=newPass();await cloudUpdatePassword(p);S.err={};toast("Password changed");return}
  const o=$("#p-old").value,p=newPass();if(await scramble(o,me.salt)!==me.pass)throw Error("The present password is not correct.");me.salt=newSalt();me.pass=await scramble(p,me.salt);Store.save();S.err={};toast("Password changed")},
 async delacc(){if($("#d-word").value!=="DELETE"){S.err={del:"Type DELETE in capital letters to confirm."};return}const u=me.id,d=Store.db;if(cloudEnabled()&&me.cloud)await cloudDeleteUserData(u);try{localStorage.removeItem("theapp.pin."+u)}catch(e){}TABLES.forEach(t=>d.rows[t]=d.rows[t].filter(r=>r.user!==u));delete d.answers[u];delete d.log[u];d.questions=d.questions.filter(q=>q.by!==u);d.users=d.users.filter(x=>x.id!==u);if(d.users.length&&!d.users.some(x=>x.role==="owner"))d.users[0].role="owner";Store.save();ACT.signout();toast("Account deleted")}};
const newPass=()=>{const a=$("#l-pass").value,b=$("#l-pass2").value;if(a.length<8)throw Error("Use at least 8 characters.");if(a!==b)throw Error("The two passwords are not the same.");return a};
function enter(u,keep){me=u;session.set(u.id,keep);try{if(readPinByUser(u.id))localStorage.setItem("theapp.pinUser",JSON.stringify({id:u.id,email:u.email,name:u.name}))}catch(e){}S.err={};S.pinLogin=false;if(cloudEnabled()&&u.cloud)startRealtimeSync();if(u.setup||u.stepsDone.includes(1))openApp();else S.screen="signup"}

/* ===== 12. Events ===== */
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-act]");
 if(!b){if(S.pop&&!e.target.closest(".pop")){S.pop=null;render()}else if($("#qpop")&&!e.target.closest("#searchbox"))$("#qpop").innerHTML="";return}
 if(b.disabled||!ACT[b.dataset.act])return;if(ACT[b.dataset.act](b.dataset.v,b)!==1)render()});
document.addEventListener("submit",async e=>{const f=e.target.closest("form[data-form]");if(!f)return;e.preventDefault();if(S.busy)return;S.busy=true;if(f.classList.contains("auth"))render();
 try{S.err={};await FORM[f.dataset.form](f)}catch(x){S.err={form:x.message}}S.busy=false;
 if(!S.err.form&&f.matches(".addf,.rm"))f.reset();
 const keep=Object.fromEntries($$("input",f).filter(i=>i.id&&i.type!=="file"&&S.err.form).map(i=>[i.id,i.type==="checkbox"?i.checked:i.value]));
 render();Object.entries(keep).forEach(([k,v])=>{const i=document.getElementById(k);if(i){if(i.type==="checkbox")i.checked=v;else i.value=v}});
 if(S.focus){const i=$(S.focus);S.focus="";if(i)i.focus()}const er=$("[aria-invalid=true],.err");if(er)er.scrollIntoView({block:"center"})});
document.addEventListener("input",e=>{const t=e.target,d=t.dataset;
 if(!me&&d.q){S.draft[d.q]=t.type==="checkbox"?t.checked:t.value;return}
 if(t.id==="q"){S.q=t.value;$("#qpop").innerHTML=S.q.trim()?listPop("Results",found(),"Nothing found."):"";return}
 if(d.review){const r=Store.rows("reviews").find(x=>x.name===d.review&&x.period===d.p);r?Store.set("reviews",r.id,{text:t.value}):Store.add("reviews",{name:d.review,period:d.p,text:t.value})}
 else if(d.c==="notes")Store.set("areas",d.id,{notes:t.value})});
document.addEventListener("change",async e=>{const t=e.target,d=t.dataset;delete S.err.form;
 if(d.tick==="rep"){const l=Store.db.log[me.id]=Store.db.log[me.id]||{},x=l[d.v]=l[d.v]||{};if(t.checked)x["t"+d.id]=1;else delete x["t"+d.id];Store.save();return render()}
 if(d.tick){Store.set(d.tick,d.id,{done:t.checked,doneon:t.checked?key(nowDay()):""});return render()}
 if(d.act2==="nqtype"){$("#nq-ch").hidden=!["select","multi"].includes(t.value);return}
 if(d.act2==="rday"){if(parse(t.value)&&parse(t.value)>=start()&&parse(t.value)<=end())S.rday=t.value;return later()}
 if(d.act2==="copybl"){const to=(T("routines").find(x=>x.id===S.rt)||routineOn(parse(S.rday)||today())).id;T("blocks").filter(b=>b.routine===t.value).forEach(({id,user,created,updated,deleted,...b})=>Store.add("blocks",{...b,routine:to}));return later()}
 if(d.act2==="tlevel"){const r=Store.get("tasks",d.id),D=parse(r.level==="month"?r.date+"-01":r.date)||S.sel||today(),v=t.value;Store.set("tasks",r.id,{level:v,date:v==="day"?key(D):v==="week"?key(monday(D)):v==="month"?monthKey(D):"",...(v==="day"?{}:{repeat:"",until:""})});return later()}
 if(d.act2==="tdate"){const r=Store.get("tasks",d.id),D=parse(t.value);if(D)Store.set("tasks",r.id,{date:r.level==="week"?key(monday(D)):r.level==="month"?monthKey(D):key(D)});return later()}
 if(d.act2==="lcell"){const r=Store.get("listrows",d.id),v=[...arr(r.v)];while(v.length<=+d.i)v.push("");v[+d.i]=t.type==="number"&&t.value!==""?+t.value:t.value;Store.set("listrows",r.id,{v,name:String(v.find(x=>x!=="")??"")});return later()}
 if(d.act2==="colname"||d.act2==="coltype"){const l=Store.get("lists",S.list),c=[...l.cols],[n,y]=c[+d.i].split("|");const nn=d.act2==="colname"?t.value.replace(/\|/g," ").trim():n;if(!nn){t.value=n;return toast("A column needs a name.")}c[+d.i]=nn+"|"+(d.act2==="coltype"?t.value:y);Store.set("lists",l.id,{cols:c});return later()}
 if(d.act2==="qstep"){S.qstep=+t.value;return render()}
 if(d.act2==="readfile"){S.err={};S.imp=null;const f=t.files[0];if(f)try{if(f.size>4e6)throw Error("This backup is larger than 4 MB and may exceed browser storage limits. Use a smaller backup.");S.imp=readBackup(await f.text())}catch(x){S.err={form:x.message}}return render()}
 if(d.act2==="goalcount"){const l=Store.rows("goals"),n=+t.value;if(!n)return render();for(let i=l.length;i<n;i++)Store.add("goals",{year:""});for(let i=l.length-1;i>=n&&!l[i].name;i--)Store.del("goals",l[i].id);if(Store.rows("goals").length>n)toast("Named goals are kept. Use × to remove one.");return render()}
 if(d.starter){Store.db.starters[d.starter]=t.value.split("\n").map(x=>x.trim()).filter(Boolean);Store.save();return toast("List saved")}
 if(d.qe){const q=Store.db.questions.find(x=>x.id===d.id);if(d.qe==="req")q.req=t.checked?1:0;else if(d.qe==="text"){if(!t.value.trim()){t.value=q.text;return toast("A question cannot be empty.")}q.text=t.value.trim()}else{const c=t.value.split(",").map(x=>x.trim()).filter(Boolean);if(c.length<2){t.value=arr(q.choices).join(", ");return toast("Keep at least two choices.")}q.choices=[...new Set(c)]}Store.save();return}
 if(d.t&&d.c&&d.c!=="notes"){const v=t.type==="number"&&t.value!==""?+t.value:t.value;
  if(t.type==="number"&&v<0&&d.t!=="goals"){t.value="";return toast("This cannot be negative.")}
  if(d.c==="name"&&!String(v).trim()&&Store.get(d.t,d.id).name){t.value=Store.get(d.t,d.id).name;return toast("A name cannot be empty. Use × to remove it.")}
  delete S.err[d.id];const o={[d.c]:v};if(d.t==="habits"&&d.c==="name"&&Store.get("habits",d.id).calc&&Store.get("habits",d.id).calc!==v)o.name=v;
  if(d.t==="tasks"&&d.c==="repeat"&&splitRepeat(d.id,v))return later();
  if(d.t==="goals"){const g=Store.get("goals",d.id);if(d.c==="date"&&parse(v))o.year=v.slice(0,4);if(d.c==="year"&&g.date&&g.date.slice(0,4)!==v)o.date="";if(d.c==="area")T("milestones").filter(m=>m.goal===g.id).forEach(m=>Store.set("milestones",m.id,{area:v}));if(d.c==="now"&&v!==""){const tk=key(nowDay()),hs=arr(g.hist).filter(x=>!String(x).startsWith(tk+"|"));hs.push(tk+"|"+v);o.hist=hs.slice(-120)}}
  Store.set(d.t,d.id,o);if(["special","routines","payments"].includes(d.t)){const r=Store.get(d.t,d.id);if(r.from&&r.to&&r.from>r.to)S.err[d.id]="The end date must be the same as or after the start date."}if(d.done)S.edit=null;return later()}
 if(me&&d.q){
  if(/^adj/.test(d.q)){const n=Math.round(+t.value||0);if(Math.abs(n)>60){toast("Use up to 60 minutes.");return later()}setAns(d.q,n);return later()}
  if(d.q==="lat"||d.q==="lng"){setAns(d.q,t.value===""?"":+t.value);return later()}
  const q=Store.db.questions.find(x=>x.id===d.q),bad=q.type==="check"?"":checkValue(q,t.value);if(bad){S.err[d.q]=bad;S.bad[d.q]=t.value;return later()}delete S.err[d.q];delete S.bad[d.q];
  const before=key(planStart());setAns(d.q,t.type==="checkbox"?t.checked:q.type==="city"&&cityAt(t.value)?Object.keys(CITY).find(c=>c.toLowerCase()===t.value.trim().toLowerCase()):q.type==="number"&&t.value!==""?+t.value:t.value);
  if(d.q==="start"){T("challenges").forEach(c=>{if(c.start===before)Store.set("challenges",c.id,{start:t.value})});const n=Object.keys(Store.db.log[me.id]||{}).filter(k=>k<t.value&&Object.keys(Store.db.log[me.id][k]).length).length;S.sel=today();if(n)toast(plural(n,"recorded day")+" before this date will be hidden, not deleted.")}
  later()}});
// Redraw after the browser has moved to the next field, so typing and tapping are not interrupted
let held=false,wait=false;
const later=()=>{wait=true;setTimeout(()=>{if(wait&&!held){wait=false;render()}},0)};
addEventListener("pointerdown",()=>held=true,true);
["pointerup","pointercancel"].forEach(n=>addEventListener(n,()=>setTimeout(()=>{held=false;if(wait){wait=false;render()}},60),true));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&(S.pop||S.edit||S.rm||S.ci||S.tg||S.oi)){S.pop=S.edit=S.rm=S.ci=S.tg=S.oi=null;render()}
 if(e.key==="Enter"&&e.target.matches("input[data-t],input[data-act2],#why,#nq-text,#nq-ch,.sform input[data-q]:not([type=checkbox])")&&(me||!e.target.dataset.q)){e.preventDefault();e.target.blur()}});
let lit=0;document.addEventListener("pointermove",e=>{if(lit||e.pointerType==="touch")return;lit=requestAnimationFrame(()=>lit=0);const el=e.target.closest&&e.target.closest(".clay,.stat,aside");if(el){const r=el.getBoundingClientRect();el.style.setProperty("--mx",e.clientX-r.left+"px");el.style.setProperty("--my",e.clientY-r.top+"px")}});
let wide=innerWidth>760;addEventListener("resize",()=>{const w=innerWidth>760;if(w!==wide){wide=w;render()}else tabs()});
addEventListener("pagehide",()=>{stopTimer();Store.flush()});
addEventListener("storage",async e=>{if(e.key!=="theapp"||Store.state!=="saved")return;const id=me&&me.id;await Store.open();me=id?Store.db.users.find(u=>u.id===id)||null:null;if(id&&!me)S.screen="welcome";if(!(document.activeElement&&document.activeElement.matches("input,textarea,select")))render()});
addEventListener("error",e=>{try{if(Store.db){Store.db.errors=arr(Store.db.errors).concat({t:new Date().toISOString().slice(0,16).replace("T"," "),m:String(e.message).slice(0,200)}).slice(-20);Store.save()}}catch(x){}});
setInterval(()=>{if(me&&S.screen==="app"&&S.page==="Dashboard"&&S.mode==="Day"&&!S.pop&&!S.rm&&!S.edit&&!S.ci&&!S.tg&&!busyTyping()&&!cdrag&&!sdrag&&!MO.vt)render()},60000);

/* ===== 13. Liquid glass: edges bend the background (Chrome and Edge only) ===== */
var seen=new Map(),uid=0,ro;
function glassify(){
 if(!/Chrome\//.test(navigator.userAgent))return;
 if(document.body.classList.contains("inapp")){seen.forEach((id,el)=>{if(ro)ro.unobserve(el);document.getElementById(id)?.remove()});seen.clear();return}
 const NS="http://www.w3.org/2000/svg",mk=(n,a)=>{const x=document.createElementNS(NS,n);for(const k in a)x.setAttribute(k,a[k]);return x};
 const map=(w,h,r,b)=>"data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="${NS}" width="${w}" height="${h}"><defs><linearGradient id="x"><stop stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop stop-color="#000"/><stop offset="1" stop-color="#0f0"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#x)"/><rect width="${w}" height="${h}" fill="url(#y)" style="mix-blend-mode:screen"/><rect x="${b}" y="${b}" width="${w-2*b}" height="${h-2*b}" rx="${r}" fill="#808000" style="filter:blur(${b*.7}px)"/></svg>`);
 ro=ro||new ResizeObserver(es=>es.forEach(({target:el})=>{
  const w=el.offsetWidth,h=el.offsetHeight;if(!w||!h)return;if(el.tagName==="ASIDE"&&innerWidth<761){el.style.backdropFilter="";return}const id=seen.get(el),r=Math.min(parseFloat(getComputedStyle(el).borderRadius)||32,h/2),b=Math.max(8,Math.min(22,h/5));
  document.getElementById(id)?.remove();
  const f=mk("filter",{id,x:0,y:0,width:w,height:h,filterUnits:"userSpaceOnUse","color-interpolation-filters":"sRGB"});
  f.append(mk("feImage",{href:map(w,h,r,b),x:0,y:0,width:w,height:h,result:"m"}),mk("feDisplacementMap",{in:"SourceGraphic",in2:"m",scale:-55,xChannelSelector:"R",yChannelSelector:"G"}));
  document.getElementById("fx").append(f);el.style.backdropFilter=`url(#${id}) blur(9px) saturate(1.8)`}));
 seen.forEach((id,el)=>{if(!el.isConnected){ro.unobserve(el);document.getElementById(id)?.remove();seen.delete(el)}});
 document.querySelectorAll(".clay,.stat,.search,.round,.hero,aside").forEach(el=>{if(!seen.has(el)){seen.set(el,"lg"+uid++);ro.observe(el)}});
}

/* ===== 14. Start ===== */
/* ===== Pickers: every date opens a calendar and every time opens a clock. Both can also be typed ===== */
const CALI='<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',CLKI='<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>';
const niceDate=v=>{const d=parse(v);return d?show(d,{day:"numeric",month:"short",year:"numeric"}):""};
const niceTime=v=>{const m=mins(v);return m===null?"":clock(m)};
function readDate(s,near){
 s=s.trim().toLowerCase().replace(/,/g," ").replace(/\s+/g," ");if(!s)return"";const t=nowDay();
 if(s==="today")return key(t);if(s==="tomorrow")return key(plus(t,1));if(s==="yesterday")return key(plus(t,-1));
 let m,y,mo,d;const yr=n=>n===undefined?(near||t).getFullYear():+n<100?2000+ +n:+n,mon=w=>MON.findIndex(x=>w.startsWith(x.toLowerCase()))+1;
 if(m=/^(\d{4})-(\d\d?)-(\d\d?)$/.exec(s))[,y,mo,d]=m;
 else if(m=/^(\d\d?)[\/\-. ](\d\d?)(?:[\/\-. ](\d{2}|\d{4}))?$/.exec(s)){d=m[1];mo=m[2];y=yr(m[3])}
 else if(m=/^(\d\d?)(?:st|nd|rd|th)?[ \-]?([a-z]{3,})(?:[ \-]?(\d{2}|\d{4}))?$/.exec(s)){d=m[1];mo=mon(m[2]);y=yr(m[3])}
 else if(m=/^([a-z]{3,}) (\d\d?)(?:st|nd|rd|th)?(?: (\d{4}))?$/.exec(s)){d=m[2];mo=mon(m[1]);y=yr(m[3])}
 else return null;
 const k=y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0");return parse(k)?k:null}
function readTime(s){
 s=s.trim().toLowerCase().replace(/\s|\./g,m=>m==="."?":":"");if(!s)return"";const m=/^(\d{1,2}):?(\d{2})?:?(a|p|am|pm|a:m:?|p:m:?)?$/.exec(s);if(!m)return null;
 let h=+m[1],n=+(m[2]||0);const p=(m[3]||"")[0];if(n>59||h>23||(p&&(h<1||h>12)))return null;if(p)h=h%12+(p==="p"?12:0);return String(h).padStart(2,"0")+":"+String(n).padStart(2,"0")}
const attrKey=e=>["name","data-q","data-t","data-id","data-c","data-act2","data-i"].map(k=>e.hasAttribute(k)?k+"="+e.getAttribute(k):"").join("|")+"|"+(e.form?e.form.dataset.form||"":"");
const HIDE="position:absolute;left:0;bottom:0;width:1px;height:1px;min-width:0;padding:0;border:0;opacity:0;pointer-events:none";
// The real field stays in the page and keeps its value; a friendlier one is shown in front of it
function dress(root=$("#root")){
 $$('input[type="date"],input[type="time"]',root).forEach(o=>{
  if(o.dataset.on)return;o.dataset.on="1";const D=o.type==="date",w=document.createElement("span");w.className="dp "+(D?"dd":"dt");
  const lb=o.getAttribute("aria-label")||(o.closest("label")||{}).textContent||(o.id&&($(`label[for="${CSS.escape(o.id)}"]`)||{}).textContent)||(D?"Date":"Time");
  w.innerHTML=`<input type="text" class="dv" autocomplete="off" data-dp="${esc(attrKey(o))}" placeholder="${D?"dd/mm/yyyy":"Set a time"}" aria-label="${esc(lb.replace(/Required/,"").trim())}, ${D?"type a date or press the down arrow for a calendar":"type a time or press the down arrow for a clock"}" ${o.getAttribute("aria-invalid")?'aria-invalid="true"':""}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${D?CALI:CLKI}</svg>`;
  o.before(w);w.append(o);o.style.cssText=HIDE;o.tabIndex=-1;const v=$("input",w),put=()=>v.value=D?niceDate(o.value):niceTime(o.value);put();
  if(matchMedia("(pointer:coarse)").matches)v.inputMode="none";
  o.addEventListener("focus",()=>v.focus());o.addEventListener("input",put);
  v.addEventListener("click",()=>openPick(o,v));
  v.addEventListener("input",e=>{e.stopPropagation();const r=D?readDate(v.value,parse(o.value)||S.sel):readTime(v.value);if(PK.o===o&&r)pickShow(r)});
  v.addEventListener("keydown",e=>{if(e.key==="ArrowDown"){e.preventDefault();openPick(o,v,true)}else if(e.key==="Enter"){e.preventDefault();e.stopPropagation();commit()}else if(e.key==="Tab")closePick()});
  const commit=()=>{const r=D?readDate(v.value,parse(o.value)||S.sel):readTime(v.value);if(r===null){toast(D?"Type the date as day/month/year, or choose it from the calendar.":"Type the time like 8:30 pm, or choose it on the clock.");put();return}if(setPick(o,r))closePick();else put()};
  v.addEventListener("change",e=>{e.stopPropagation();commit()})})}
function setPick(o,v){
 if(v===o.value)return true;if(v&&o.type==="date"&&((o.min&&v<o.min)||(o.max&&v>o.max))){toast(`Choose a date from ${niceDate(o.min)||"the start"} to ${niceDate(o.max)||"the end"}.`);return false}
 if(!v&&o.required){toast("A date is needed here.");return false}
 o.value=v;o.dispatchEvent(new Event("input",{bubbles:true}));o.dispatchEvent(new Event("change",{bubbles:true}));return true}
const PK={o:null,v:null,k:"",m:null,part:"h",h:8,n:0};
const real=()=>PK.o&&PK.o.isConnected?PK.o:($$(".dv").find(e=>e.dataset.dp===PK.k)||{parentNode:{lastElementChild:null}}).parentNode.lastElementChild;
function closePick(){const p=$("#picker");if(p.hidden)return;p.hidden=true;PK.o=null}
function openPick(o,v,keys){
 if(PK.o===o&&!$("#picker").hidden){if(keys)focusPick();return}
 Object.assign(PK,{o,v,k:v.dataset.dp,d:o.type==="date",part:"h"});const t=mins(o.value);PK.h=t===null?8:Math.floor(t/60);PK.n=t===null?0:t%60;PK.day=parse(o.value);const c=PK.day||(o.min&&parse(o.min)>nowDay()?parse(o.min):S.sel||nowDay());PK.m=new Date(c.getFullYear(),c.getMonth(),1);PK.cur=PK.day||c;
 const p=$("#picker");p.hidden=false;drawPick();const r=v.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
 if(innerWidth<761){p.style.left=(innerWidth-w)/2+"px";p.style.top=Math.max(10,(innerHeight-h)/2)+"px"}
 else{p.style.left=Math.max(10,Math.min(r.left,innerWidth-w-10))+"px";p.style.top=(r.bottom+6+h>innerHeight?Math.max(10,r.top-h-6):r.bottom+6)+"px"}
 if(!calm())p.animate([{opacity:0,transform:"translateY(-6px) scale(.97)"},{opacity:1,transform:"none"}],{duration:150,easing:EASE});if(keys)focusPick()}
const focusPick=()=>{const e=$("#picker [data-first]")||$("#picker button");if(e)e.focus()};
function pickShow(v){if(PK.d){PK.day=PK.cur=parse(v);PK.m=new Date(PK.day.getFullYear(),PK.day.getMonth(),1)}else{const t=mins(v);PK.h=Math.floor(t/60);PK.n=t%60}drawPick()}
function drawPick(){
 const p=$("#picker"),o=real(),sv=d=>`<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;if(!o)return closePick();
 const typeIt=matchMedia("(pointer:coarse)").matches?`<button type="button" class="link" data-p="type">Type it</button>`:"";
 if(PK.d){
  const y=PK.m.getFullYear(),m=PK.m.getMonth(),n=lastOf(y,m),g=wd(PK.m),lo=o.min?parse(o.min):null,hi=o.max?parse(o.max):null,a=Math.min(y,lo?lo.getFullYear():nowDay().getFullYear()-2),z=Math.max(y,hi?hi.getFullYear():end$().getFullYear()+1),td=key(nowDay());
  p.setAttribute("aria-label","Choose a date");p.innerHTML=`<div class="ph"><button type="button" data-p="mv" data-v="-1" aria-label="Previous month">${sv("M15 5l-7 7 7 7")}</button><select data-p="mo" aria-label="Month">${MON.map((x,i)=>`<option value="${i}" ${i===m?"selected":""}>${x}</option>`).join("")}</select><select data-p="yr" aria-label="Year">${Array.from({length:z-a+1},(_,i)=>`<option ${a+i===y?"selected":""}>${a+i}</option>`).join("")}</select><button type="button" data-p="mv" data-v="1" aria-label="Next month">${sv("M9 5l7 7-7 7")}</button></div>
  <div class="pg7" role="grid">${DAYS.map(d=>`<span>${d.slice(0,2)}</span>`).join("")}${"<span></span>".repeat(g)}${Array.from({length:n},(_,i)=>{const d=new Date(y,m,i+1),k=key(d),on=PK.day&&k===key(PK.day),c=k===key(PK.cur);return`<button type="button" data-p="day" data-v="${k}" ${c?"data-first":""} tabindex="${c?0:-1}" ${(lo&&d<lo)||(hi&&d>hi)?"disabled":""} class="${on?"on":""} ${k===td?"now":""}" aria-label="${show(d)}" ${on?'aria-current="date"':""}>${i+1}</button>`}).join("")}</div>
  <div class="pf"><button type="button" class="link" data-p="day" data-v="${td}" ${(lo&&nowDay()<lo)||(hi&&nowDay()>hi)?"disabled":""}>Today</button>${o.required||o.dataset.q==="start"||o.dataset.act2?"":`<button type="button" class="link" data-p="clear">Clear</button>`}${typeIt}</div>`}
 else{
  const hr=PK.part==="h",sel=hr?PK.h%12:PK.n,ang=(hr?sel*30:sel*6),L=hr?[12,1,2,3,4,5,6,7,8,9,10,11]:[0,5,10,15,20,25,30,35,40,45,50,55],pm=PK.h>=12;
  p.setAttribute("aria-label","Choose a time");p.innerHTML=`<div class="tv"><button type="button" data-p="part" data-v="h" aria-pressed="${hr}" aria-label="Hour">${PK.h%12||12}</button><b>:</b><button type="button" data-p="part" data-v="m" aria-pressed="${!hr}" aria-label="Minutes">${String(PK.n).padStart(2,"0")}</button><span class="ap"><button type="button" data-p="ap" data-v="0" aria-pressed="${!pm}">am</button><button type="button" data-p="ap" data-v="12" aria-pressed="${pm}">pm</button></span></div>
  <div class="dial" data-dial><i class="hand" style="transform:rotate(${ang}deg)"></i><i class="hub"></i>${L.map((x,i)=>{const r=i*30*Math.PI/180,on=hr?x%12===sel:x===sel;return`<button type="button" data-p="num" data-v="${x}" class="${on?"on":""}" ${on?"data-first":""} style="left:${50+39*Math.sin(r)}%;top:${50-39*Math.cos(r)}%" aria-label="${hr?x+" o'clock":x+" minutes"}">${hr?x:String(x).padStart(2,"0")}</button>`}).join("")}</div>
  <div class="pf">${o.required?"":`<button type="button" class="link" data-p="clear">Clear</button>`}${typeIt}<button type="button" class="btn" data-p="ok">Set time</button></div>`}}
const end$=()=>me?end():new Date(nowDay().getFullYear()+6,0,1);
function choose(v){const o=real();if(!o)return closePick();const k=PK.k;if(setPick(o,v)){closePick();setTimeout(()=>{const e=$$(".dv").find(x=>x.dataset.dp===k);if(e)e.focus({preventScroll:true})},20)}}
{const p=document.createElement("div");p.id="picker";p.hidden=true;p.setAttribute("role","dialog");document.body.append(p);
 const stop=e=>e.stopPropagation();["change","input","submit","focusin"].forEach(n=>p.addEventListener(n,stop));
 p.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("[data-p]");if(!b||b.disabled||b.tagName==="SELECT")return;const a=b.dataset.p,v=b.dataset.v;
  if(a==="mv")PK.m=new Date(PK.m.getFullYear(),PK.m.getMonth()+ +v,1),drawPick();else if(a==="day")choose(v);else if(a==="clear")choose("");
  else if(a==="type"){const e2=$$(".dv").find(x=>x.dataset.dp===PK.k);closePick();if(e2){e2.inputMode="text";e2.blur();e2.focus();e2.select()}}
  else if(a==="part"){PK.part=v;drawPick()}else if(a==="ap"){PK.h=PK.h%12+ +v;drawPick()}
  else if(a==="num"){if(PK.part==="h"){PK.h=+v%12+(PK.h>=12?12:0);PK.part="m"}else PK.n=+v;drawPick();focusPick()}
  else if(a==="ok")choose(String(PK.h).padStart(2,"0")+":"+String(PK.n).padStart(2,"0"))});
 p.addEventListener("change",e=>{const a=e.target.dataset.p;if(a==="mo")PK.m=new Date(PK.m.getFullYear(),+e.target.value,1);if(a==="yr")PK.m=new Date(+e.target.value,PK.m.getMonth(),1);drawPick()});
 p.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){const v=PK.k;closePick();const x=$$(".dv").find(q=>q.dataset.dp===v);if(x)x.focus();return}
  const s={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,PageUp:-30,PageDown:30}[e.key];if(!s||e.target.tagName==="SELECT")return;e.preventDefault();
  if(PK.d){PK.cur=plus(PK.cur,s);PK.m=new Date(PK.cur.getFullYear(),PK.cur.getMonth(),1)}else{const q=e.key==="ArrowLeft"||e.key==="ArrowDown"?-1:1;if(PK.part==="h")PK.h=(PK.h+q+24)%24;else PK.n=(PK.n+q+60)%60}drawPick();focusPick()});
 // Drag or tap anywhere on the clock face for the exact minute
 let drag=false;const at=e=>{const r=$("[data-dial]",p).getBoundingClientRect(),a=(Math.atan2(e.clientX-r.left-r.width/2,-(e.clientY-r.top-r.height/2))*180/Math.PI+360)%360;if(PK.part==="h")PK.h=Math.round(a/30)%12+(PK.h>=12?12:0);else PK.n=Math.round(a/6)%60;drawPick()};
 p.addEventListener("pointerdown",e=>{if(e.target.closest("[data-dial]")&&!e.target.closest("button")){drag=true;p.setPointerCapture(e.pointerId);at(e)}});
 p.addEventListener("pointermove",e=>{if(drag)at(e)});p.addEventListener("pointerup",()=>{if(drag){drag=false;if(PK.part==="h"){PK.part="m";drawPick()}}});
 addEventListener("pointerdown",e=>{if(!p.hidden&&!p.contains(e.target)&&e.target!==PK.v)closePick()},true);
 addEventListener("scroll",e=>{if(!p.hidden&&innerWidth>760&&!p.contains(e.target))closePick()},true);addEventListener("resize",closePick)}

/* ===== Live date and time ===== */
let dayNow=key(nowDay());
function tickClock(){if(typeof heroTick==="function")try{heroTick()}catch(e){if(!(e instanceof ReferenceError))throw e}const e=$("#now"),d=new Date();if(e)e.textContent=(innerWidth<761?show(d,{weekday:"short",day:"numeric",month:"short"}):show(d))+", "+d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",second:"2-digit"}).toLowerCase()+(innerWidth>760&&me&&S.screen==="app"&&hijriOn()?" · "+hijriText(nowDay()):"");
 const k=key(nowDay());if(k!==dayNow){const old=dayNow;dayNow=k;if(me&&S.sel&&key(S.sel)===old){S.sel=today();if(!busyTyping())render()}}}
const busyTyping=()=>document.activeElement&&document.activeElement.matches("input,textarea,select")||!$("#picker").hidden;
(function beat(){tickClock();setTimeout(beat,1000-Date.now()%1000+5)})();

/* ===== Motion: short, only moves and fades, and off when the device or the user asks for less ===== */
const EASE="cubic-bezier(.2,.8,.3,1)",lessMotion=matchMedia("(prefers-reduced-motion:reduce)");
const calm=()=>lessMotion.matches||(me&&ans("motion")==="Off");
const MO={nav:null,pop:null,edit:null,bars:{},full:null};
function motion(same,view){
 document.body.classList.toggle("calm",!!calm());document.body.classList.toggle("inapp",!!me&&S.screen==="app");
 const on=$("#side .navb.on"),sl=$("#side .slide");
 if(on&&sl){const y=on.offsetTop,h=on.offsetHeight;sl.style.cssText=`transform:translateY(${y}px);height:${h}px`;if(MO.nav!==null&&MO.nav!==y&&!calm())sl.animate([{transform:`translateY(${MO.nav}px)`},{transform:`translateY(${y}px)`}],{duration:320,easing:EASE});MO.nav=y}
 $$("[data-pk]").forEach(e=>{const k=e.dataset.pk,n=+e.dataset.w,o=MO.bars[k];if(o!==n&&!calm())e.animate([{transform:`scaleX(${(o||0)/100})`},{transform:`scaleX(${n/100})`}],{duration:o===undefined?700:450,easing:EASE});MO.bars[k]=n});
 if(!same){const yw=$(".ymw"),td=$(".ym .td");if(yw&&td)yw.scrollLeft=td.getBoundingClientRect().left-yw.getBoundingClientRect().left-yw.clientWidth/2;}
 if(calm()){MO.pop=S.pop;MO.edit=S.edit||S.ci||S.tg||(chOpen()?S.oi:null);return}
 if(!same){const from9=enterFrom();$$("#view>*:not(.prog)").filter(e=>!e.classList.contains("off")).slice(0,9).forEach((e,i)=>e.animate([{opacity:0,transform:from9},{opacity:1,transform:"none"}],{duration:340,delay:i*32,easing:EASE,fill:"backwards"}));
  $$("#view .pbar i:not([data-pk]),#view .hb i").slice(0,40).forEach(e=>e.animate([{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:600,delay:120,easing:EASE,fill:"backwards"}));
  const d=$("#view .donut");if(d)d.animate([{transform:"rotate(-70deg) scale(.9)",opacity:0},{transform:"none",opacity:1}],{duration:600,easing:EASE});
  const q=$("#qs");if(q){const back=MO.step>(me?me.step:0);q.animate([{opacity:0,transform:`translateX(${back?-24:24}px)`},{opacity:1,transform:"none"}],{duration:280,easing:EASE})}MO.step=me?me.step:0}
 if(S.pop&&S.pop!==MO.pop){const p=$(".top .pop");if(p)p.animate([{opacity:0,transform:"translateY(-8px) scale(.97)"},{opacity:1,transform:"none"}],{duration:170,easing:EASE})}MO.pop=S.pop;
 const dlg=S.edit||S.ci||S.tg||(chOpen()?S.oi:null);if(dlg&&dlg!==MO.edit){const p=$(".ed"),s=$(".sheet");if(p)p.animate([{opacity:0,transform:"translate(-50%,-46%) scale(.97)"},{opacity:1,transform:"translate(-50%,-50%)"}],{duration:200,easing:EASE});if(s)s.animate([{opacity:0},{opacity:1}],{duration:180})}MO.edit=dlg}
// A tick answers with a small pop, and a finished day with one short burst
function cheer(sel,was){
 if(calm())return;const e=sel&&$(sel);if(e)e.animate([{transform:"scale(.9)"},{transform:"scale(1.07)"},{transform:"scale(1)"}],{duration:260,easing:"ease-out"});
 const[a,b]=totals(S.sel||today());if(!b||a<b||was)return;const r=(e||document.body).getBoundingClientRect(),h=document.createElement("div");h.className="burst";h.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px`;
 for(let i=0;i<18;i++){const p=document.createElement("i"),g=i/18*6.283,q=60+i%3*26;p.style.background=["#e0a43a","#1f6349","#8fc7a9"][i%3];h.append(p);p.animate([{transform:"translate(0,0) scale(1)",opacity:1},{transform:`translate(${Math.cos(g)*q}px,${Math.sin(g)*q+24}px) scale(.3)`,opacity:0}],{duration:850,easing:"cubic-bezier(.1,.7,.4,1)",fill:"forwards"})}
 document.body.append(h);setTimeout(()=>h.remove(),900);toast("Everything done for this day. Well done!")}
/* ===== Look: light, dark, or the same as the device. Kept on the device so the Welcome page follows it too ===== */
const LOOKS=["Light","Dark","Same as device"],nightNow=matchMedia("(prefers-color-scheme:dark)");let lookIs="Light";
try{const v=localStorage.getItem("theapp.look");if(LOOKS.includes(v))lookIs=v}catch(e){}
const look=()=>lookIs,isDark=()=>lookIs==="Dark"||lookIs==="Same as device"&&nightNow.matches;
const SUN='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/></svg>',MOON='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.2A8.2 8.2 0 019.8 4 8.2 8.2 0 1020 14.2z"/></svg>';
const paint=()=>document.documentElement.classList.toggle("dark",isDark());paint();
function setLook(v){lookIs=v;try{localStorage.setItem("theapp.look",v)}catch(e){}paint();if(!calm())$("#root").animate([{opacity:.35},{opacity:1}],{duration:260,easing:"ease-out"})}
nightNow.addEventListener("change",()=>{if(lookIs==="Same as device"){paint();if(!busyTyping())render()}});
addEventListener("storage",e=>{if(e.key==="theapp.look"&&LOOKS.includes(e.newValue)){lookIs=e.newValue;paint()}});
const RELOAD='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/></svg>';
const reloadBtn=()=>`<button type="button" class="round" data-act="hardreload" aria-label="Hard refresh" title="Hard refresh (Cmd+Shift+R)">${RELOAD}</button>`;
const flipBtn=()=>`<div class="gate-tools">${reloadBtn()}<button type="button" class="round flipb" data-act="flip" aria-label="${isDark()?"Switch to light mode":"Switch to dark mode"}" title="${isDark()?"Light mode":"Dark mode"}">${isDark()?SUN:MOON}</button></div>`;

/* ===== Evening check-in: tick what is left, move tasks, choose the top 3, one line about the day ===== */
const MOODS=["Hard","Low","Okay","Good","Great"];
const checkOf=k=>Store.rows("checkins").find(x=>x.date===k);
const openTasks=k=>T("tasks").filter(x=>x.level==="day"&&!repeats(x)&&!x.done&&x.date<=k).sort((a,b)=>a.date<b.date?-1:1);
function checkDue(){
 const t=nowDay(),y=plus(t,-1),at=mins(ans("remdaily"))??1200,m=new Date().getHours()*60+new Date().getMinutes(),L=[];
 if(t<=end()&&m>=at&&!checkOf(key(t)))L.push(["Evening check-in","One minute to close the day","checkin",key(t)]);
 if(m<720&&y>=start()&&Store.rows("checkins").some(c=>c.date<key(y))&&!checkOf(key(y)))L.push(["Yesterday's check-in was missed","You can still do it now","checkin",key(y)]);return L}
function dayButtons(d){
 if(!live())return"";const k=key(d),n=gap(d,nowDay());if(n<0||n>1||d>end())return"";const c=checkOf(k),t=tightOn(d);
 return`<span class="db">${t?`<span class="tag w">Tight day</span>${n?"":`<button type="button" class="link" data-act="tightoff" data-v="${k}">Back to normal</button>`}`:n?"":`<button type="button" class="btn2" data-act="tight" data-v="${k}">Tight day</button>`}<button type="button" class="btn2" data-act="checkin" data-v="${k}">${c?"✓ Check-in":"Check-in"}</button></span>`}
function checkPanel(){
 const k=S.ci,d=parse(k),nx=plus(d,1),n=key(nx),l=logAt(d),open=openTasks(k),seen=open.concat(T("tasks").filter(x=>x.level==="day"&&!repeats(x)&&x.done&&x.date<=k&&x.doneon===key(nowDay()))).sort((a,b)=>a.date+a.created+a.id<b.date+b.created+b.id?-1:1),f=S.cif,next=nx<=end(),nl=k===key(nowDay())?"tomorrow":"today",tm=next?tasksOn(nx).filter(x=>!repeats(x)).sort((a,b)=>!!b.top-!!a.top):[],stars=tm.filter(x=>x.top).length;
 const it=usedGroups().flatMap(g=>due(g,d)),left=it.filter(x=>!l[x.id]).length;
 return`<div class="sheet" data-act="checkno"></div><div class="ed ck" role="dialog" aria-modal="true" aria-label="Check-in"><div class="ckh"><h2>${nl==="tomorrow"?"Evening check-in":"Yesterday's check-in"}</h2><span class="sub">${show(d)}</span></div>
 <section><h5>1. Tick what you did${it.length?` <small>${left?left+" left":"all done"}</small>`:""}</h5><div class="chips">${it.map(x=>itemPill(x,d,canTick(d))).join("")+openRow(it,d,canTick(d))||`<span class="sub">Nothing to track on this day.</span>`}</div></section>
 <section><h5>2. Unfinished tasks</h5>${seen.map(x=>`<div class="it"><label><input type="checkbox" data-tick="tasks" data-id="${esc(x.id)}" ${x.done?"checked":""}><span>${esc(x.name)}${x.date<k?`<small>From ${show(parse(x.date),{day:"numeric",month:"short"})}</small>`:""}</span></label>${x.done?"</div>":`${next?`<button type="button" class="link" data-act="bring" data-id="${esc(x.id)}" data-v="${n}">Move to ${nl}</button>`:""}<button type="button" class="link danger" data-act="rm" data-t="tasks" data-id="${esc(x.id)}">Drop</button></div>`}`).join("")||`<p class="sub">No unfinished tasks.</p>`}${open.length>1&&next?`<div class="acts"><button type="button" class="btn2" data-act="moveall" data-v="${n}">Move all ${open.length} to ${nl}</button></div>`:""}</section>
 ${next?`<section><h5>3. Top 3 for ${nl} <small>${stars} of 3</small></h5>${tm.map(x=>`<div class="it"><button type="button" class="x st" data-act="top" data-id="${esc(x.id)}" aria-pressed="${!!x.top}" aria-label="Top 3: ${esc(x.name)}">${x.top?"★":"☆"}</button><span>${esc(x.name)}</span></div>`).join("")}${stars<3?`<form class="addf" data-form="citop" data-date="${n}"><input type="text" name="n" maxlength="120" placeholder="What matters most ${nl}?" aria-label="Add a top task" required><button class="btn2">Add</button></form>`:""}</section>`:""}
 <section><h5>${next?4:3}. How was the day?</h5><div class="chips">${MOODS.map((m,i)=>`<button type="button" class="pill" data-act="mood" data-v="${i+1}" aria-pressed="${f.mood===i+1}">${m}</button>`).join("")}</div><input type="text" id="ci-note" data-ci="note" maxlength="300" placeholder="One line about today (optional)" aria-label="One line about the day" value="${esc(f.note)}" style="width:100%;margin-top:8px"></section>
 <div class="acts ckf"><button type="button" class="btn" data-act="checkok">Finish check-in</button><button type="button" class="btn2" data-act="checkno">Later</button></div></div>`}

/* ===== Tight day: a sick or very full day keeps only what was chosen, and one key task ===== */
const tblocks=d=>{const r=routineOn(d);return r?T("blocks").filter(b=>b.routine===r.id):[]};
function tightPanel(){
 const k=S.tg,d=parse(k),it=["Food","Workout","Habits","Challenges"].flatMap(g=>dueAll(g,d)),t=tasksOn(d).filter(x=>!taskDone(x,d)).concat(openTasks(k).filter(x=>x.date<k)),f=S.tgf;
 return`<div class="sheet" data-act="tightno"></div><div class="ed ck" role="dialog" aria-modal="true" aria-label="Tight day"><div class="ckh"><h2>Tight day</h2><span class="sub">${show(d)}</span></div><p class="sub" style="flex-basis:100%">For a sick or very busy day. Prayer and fasting always stay. Everything not chosen is excused today and does not break a streak.</p>
 <section><h5>Also keep</h5><div class="chips">${it.map(x=>`<button type="button" class="pill" data-act="tkeep" data-v="${esc(x.id)}" aria-pressed="${f.keep.includes(x.id)}">${esc(x.name)}</button>`).join("")||`<span class="sub">Nothing else is planned today.</span>`}</div>${it.some(x=>x.id[0]==="c"&&x.note&&!f.keep.includes(x.id))?`<p class="err" style="color:var(--goldt)">A challenge you leave out is excused here, but its own rules may still count it as a missed day.</p>`:""}</section>
 ${tblocks(d).length?`<section><h5>Leave out of today's plan</h5><div class="chips">${tblocks(d).map(b=>`<button type="button" class="pill" data-act="tskip" data-v="${esc(b.id)}" aria-pressed="${f.skip.includes(b.id)}">${esc(b.name)}</button>`).join("")}</div></section>`:""}
 <section><h5>One key task</h5>${t.length?`<select id="tg-task" data-act2="tgtask" aria-label="Key task" style="width:100%">${opt(t.map(x=>[x.id,x.name]),f.task,"No key task")}</select>`:`<p class="sub">No open tasks today.</p>`}</section>
 <div class="acts ckf"><button type="button" class="btn" data-act="tightok">Start tight day</button><button type="button" class="btn2" data-act="tightno">Cancel</button></div></div>`}
const waiting=(d,t)=>tasksOn(d).concat(openTasks(key(d)).filter(x=>x.date<key(d))).filter(x=>x.id!==t.task&&!taskDone(x,d));
function waitNote(d,t){const w=waiting(d,t),m=w.filter(x=>!repeats(x)).length;return w.length?`<span class="tag">${plural(w.length,"task")} can wait</span>${m&&d<end()&&key(d)===key(nowDay())?`<button type="button" class="link" data-act="waitmove" data-v="${key(plus(d,1))}">Move to tomorrow</button>`:""}`:""}

/* ===== Year map: one square for each day of the year ===== */
const level=(p,q)=>!q||!p?0:p===q?4:p/q<.4?1:p/q<.7?2:3;
function yearMap(y){
 const a=new Date(y,0,1),z=new Date(y,11,31),o=wd(a),n=nowDay(),s=14;let g="",ml="",full=0,D=0,A=0;const mo=Array.from({length:12},()=>[0,0]),wk=Array.from({length:7},()=>[0,0]);
 for(let i=0,x=a;x<=z;i++,x=plus(x,1)){const c=Math.floor((i+o)/7),r=wd(x),inn=x>=start()&&x<=end(),past=inn&&x<=n&&live(),[p,q]=past?dayCount(x):[0,0];
  if(x.getDate()===1)ml+=`<text x="${30+c*s+(o&&!x.getMonth()?0:0)}" y="10">${MON[x.getMonth()]}</text>`;
  if(past&&q){D+=p;A+=q;if(p===q)full++;mo[x.getMonth()][0]+=p;mo[x.getMonth()][1]+=q;wk[r][0]+=p;wk[r][1]+=q}
  g+=`<rect x="${30+c*s}" y="${17+r*s}" width="12" height="12" rx="3.2" style="fill:var(--h${level(p,q)})" class="${past?"":"fu"}${key(x)===key(n)?" td":""}" ${inn?`data-act="day" data-v="${key(x)}"`:""}><title>${show(x)}${past?q?`: ${p} of ${q} done`:": nothing planned":""}</title></rect>`}
 const top=(l,f)=>{const b=l.map(([p,q],i)=>[q?p/q:-1,i]).sort((u,v)=>v[0]-u[0])[0];return b[0]>0?`${f(b[1])} (${Math.round(100*b[0])}%)`:"–"};
 return C("c8","Your "+y,`<div class="ymw"><svg class="ym" viewBox="0 0 772 116" role="img" aria-label="${y}: ${full} days with everything done, ${A?Math.round(100*D/A):0} percent done overall">${ml}${[0,2,4].map(i=>`<text x="0" y="${27+i*s}">${DAYS[i].slice(0,3)}</text>`).join("")}${g}</svg></div><div class="yml"><span>Less</span>${[0,1,2,3,4].map(i=>`<i style="background:var(--h${i})"></i>`).join("")}<span>All done</span></div>
 <div class="ys"><div><small>Days with all done</small><b>${full}</b></div><div><small>Done so far</small><b>${A?Math.round(100*D/A)+"%":"–"}</b></div><div><small>Best month</small><b>${top(mo,i=>MON[i])}</b></div><div><small>Best weekday</small><b>${top(wk,i=>DAYS[i])}</b></div></div>`,{tab:"Year map",tag:'<span class="tag">Select a day to open it</span>'})}

/* ===== Weekly summary: worked out from the records, with one thing to fix ===== */
const fixOf=k=>{const r=Store.rows("reviews").find(x=>x.name==="Weekly fix"&&x.period===k);return r?String(r.text||"").trim():""};
const fixNote=a=>{const f=fixOf(key(plus(a,-7)));return f?`<div class="warn" style="margin:0 0 8px"><b>One thing to fix this week:</b> ${esc(f)}</div>`:""};
function weekFacts(a){
 const ds=DAYS.map((_,i)=>plus(a,i)).filter(x=>x>=start()&&x<=end()&&x<=nowDay()&&live()),items={};let D=0,A=0,full=0,best=null,td=0,ta=0;const late=[];
 ds.forEach(x=>{const[p,q]=dayCount(x),l=logAt(x);D+=p;A+=q;if(q&&p===q)full++;if(q&&(!best||p/q>best[1]))best=[x,p/q];
  GROUPS.forEach(g=>due(g,x).forEach(i=>{const o=items[i.id]=items[i.id]||{n:i.name,a:0,b:0};o.b++;if(l[i.id])o.a++}));
  const tg=tightOn(x);tasksOn(x).filter(t=>!tg||t.id===tg.task).forEach(t=>{ta++;if(taskDone(t,x))td++;else if(!repeats(t))late.push(t)})});
 T("tasks").filter(t=>t.level==="week"&&t.date===key(a)).forEach(t=>{ta++;if(t.done)td++;else late.push(t)});
 const A0=key(a),Z=key(plus(a,6)),inn=x=>x>=A0&&x<=Z,E=T("entries").filter(e=>inn(e.date));
 return{ds,pct:A?Math.round(100*D/A):null,full,best,td,ta,late,items:Object.values(items),mile:T("milestones").filter(m=>m.done&&inn(m.doneon||"")),focus:Store.rows("timelog").filter(x=>inn(x.date)).reduce((s,x)=>s+x.minutes,0),spent:E.filter(e=>e.kind==="Spent").reduce((s,e)=>s+ +e.amount,0),got:E.filter(e=>e.kind==="Received").reduce((s,e)=>s+ +e.amount,0),saved:E.filter(e=>e.kind==="Saved").reduce((s,e)=>s+ +e.amount,0),checks:Store.rows("checkins").filter(c=>inn(c.date)).sort((x,y)=>x.date<y.date?-1:1),tight:Store.db.rows.tight.filter(t=>t.user===me.id&&!t.deleted&&inn(t.date)).length}}
VIEW["Weekly summary"]=()=>{
 const a=parse(S.sw)||monday(today()),k=key(a),w=weekFacts(a),pv=weekFacts(plus(a,-7)),prev=plus(a,-1)>=start(),next=plus(a,7)<=nowDay()&&plus(a,7)<=end(),st=(i,h,b,s)=>`<article class="stat"><i class="chip">${ic(i)}</i><h3>${h}</h3><b>${b}</b><small>${s}</small></article>`;
 const nav=`<section class="clay c12 swn"><button type="button" class="arr" data-act="summary" data-v="${key(plus(a,-7))}" aria-label="Earlier week" ${prev?"":"disabled"}>‹</button><b>${show(a,{day:"numeric",month:"short"})} to ${show(plus(a,6),{day:"numeric",month:"short",year:"numeric"})}</b><button type="button" class="arr" data-act="summary" data-v="${key(plus(a,7))}" aria-label="Later week" ${next?"":"disabled"}>›</button><span class="sub">${w.ds.length?w.ds.length<7&&plus(a,6)>=nowDay()?"So far, "+plural(w.ds.length,"day"):"Full week":""}</span><button type="button" class="link" data-act="page" data-v="Reviews" style="margin-left:auto">Write the review</button><button type="button" class="link" data-act="page" data-v="Patterns">Patterns</button></section>`;
 if(!w.ds.length)return["auto minmax(0,1fr)",nav+C("c12","Weekly summary",none(live()?"Nothing recorded for this week.":"Your summary begins on "+show(start())+"."))];
 const good=w.items.filter(i=>i.a/i.b>=.8).sort((x,y)=>y.a/y.b-x.a/x.b||y.b-x.b),slip=w.items.filter(i=>i.a/i.b<.6).sort((x,y)=>x.a/x.b-y.a/y.b||y.b-x.b),line=i=>R(esc(i.n),`${i.a} of ${i.b}`)+bar(100*i.a/i.b);
 const ch=(w.pct===null||pv.pct===null?"no earlier week":w.pct===pv.pct?"same as the week before":Math.abs(w.pct-pv.pct)+(w.pct>pv.pct?" points up":" points down")+` from ${pv.pct}%`)+(w.pct===null?"":w.pct>=85?" · ★ 85%+ target":" · target 85%");
 return["auto auto minmax(0,1fr)",nav+`<div class="stats" data-tab="Numbers">${st("check","Done",w.pct===null?"–":w.pct+"%",ch)}${st("cal","Days with all done",w.full+"/"+w.ds.length,w.best&&w.best[1]>0?"Best day: "+show(w.best[0],{weekday:"long"}):"")}${st("star","Tasks",w.td+"/"+w.ta,w.late.length?w.late.length+" not done":"")}${st("fire","Focus time",dur(w.focus),w.tight?plural(w.tight,"tight day"):"")}</div>`
 +C("c4","Went well",w.mile.map(m=>R("Milestone: "+esc(m.name),"✓")).join("")+good.slice(0,8).map(line).join("")||none("Nothing reached 80% this week. Pick one small item and protect it."),{tag:'<span class="tag">80% or more</span>'})
 +C("c4","Slipped",(slip.slice(0,6).map(line).join("")||none("No tracked item fell below 60%."))+(w.late.length?`<h5>Tasks not done</h5>`+w.late.slice(0,8).map(t=>`<div class="it"><span>${esc(t.name)}</span><button type="button" class="link" data-act="edit" data-v="${esc(t.id)}">Edit</button></div>`).join(""):""),{tag:'<span class="tag">Below 60%</span>'})
 +C("c4","One thing to fix",`<p class="sub">Choose one. It is shown at the top of next week.</p><textarea id="fix" data-review="Weekly fix" data-p="${k}" maxlength="300" style="min-height:62px;margin-top:6px" placeholder="${slip.length?"For example: "+esc(slip[0].n)+", at a fixed time":"For example: sleep on time"}" aria-label="One thing to fix next week">${esc(fixOf(k))}</textarea>`
  +bodyLine(a)+amountLines(w.ds)+focusLines(k)+(w.spent||w.got||w.saved?`<h5>Money recorded</h5>`+(w.got?R("Received",money(w.got)):"")+(w.spent?R("Spent",money(w.spent)):"")+(w.saved?R("Saved",money(w.saved)):""):"")
  +(w.checks.length?`<h5>Check-ins</h5>`+w.checks.map(c=>R(show(parse(c.date),{weekday:"short"})+(c.note?": "+esc(c.note):""),MOODS[c.mood-1]||"")).join(""):""),{tab:"Fix"})]};

/* ===== Actions ===== */
Object.assign(ACT,{
 look(v){setLook(v)}, // ACT.flip is defined once in Shared movement below
 checkin(v){const d=parse(v);if(!d)return;if(S.page!=="Dashboard"){goPage("Dashboard");S.mode="Day";S.sel=d}S.pop=null;const c=checkOf(v);S.cif={mood:c?+c.mood||0:0,note:c?c.note||"":""};S.ci=v},
 checkno(){S.ci=null},mood(v){S.cif.mood=S.cif.mood===+v?0:+v},
 moveall(v){const l=openTasks(S.ci),o=l.map(x=>[x.id,x.date]);l.forEach(x=>Store.set("tasks",x.id,{date:v}));toast(plural(l.length,"task")+" moved",()=>o.forEach(([i,d])=>Store.set("tasks",i,{date:d})))},
 checkok(){const c=checkOf(S.ci),o={name:"Check-in",date:S.ci,mood:S.cif.mood||"",note:S.cif.note.trim()};c?Store.set("checkins",c.id,o):Store.add("checkins",o);const n=Store.rows("checkins").filter(x=>gap(parse(x.date),nowDay())<30).length;S.ci=null;toast(`Check-in saved. ${plural(n,"evening")} in the last 30 days.`)},
 tight(v){const d=parse(v),was=ans("tightkeep"),it=["Food","Workout","Habits","Challenges"].flatMap(g=>dueAll(g,d)).map(x=>x.id),t=tasksOn(d).filter(x=>!taskDone(x,d)).sort((a,b)=>!!b.top-!!a.top)[0];S.pop=null;const wk=ans("tightskip"),B=tblocks(d);S.tgf={skip:B.filter(b=>Array.isArray(wk)?wk.includes(b.id):b.kind==="Optional"||/exercise|run|workout|walk|yoga|gym|study|skill/i.test(b.name)).map(b=>b.id),keep:Array.isArray(was)?was.filter(x=>it.includes(x)):it.filter(x=>dueAll("Challenges",d).some(c=>c.id===x)),task:t?t.id:""};S.tg=v},
 tkeep(v){const k=S.tgf.keep;S.tgf.keep=k.includes(v)?k.filter(x=>x!==v):[...k,v]},tskip(v){const k=S.tgf.skip;S.tgf.skip=k.includes(v)?k.filter(x=>x!==v):[...k,v]},tightno(){S.tg=null},
 tightok(){if(S.tg!==key(nowDay()))return void(S.tg=null);const{keep,task,skip}=S.tgf;setAns("tightkeep",keep);setAns("tightskip",skip);Store.add("tight",{name:"Tight day",date:S.tg,keep,task,skip});S.tg=null;toast("Tight day is on. Take care of yourself.")},
 tightoff(v){Store.db.rows.tight=Store.db.rows.tight.filter(x=>!(x.user===me.id&&x.date===v));Store.save();toast("Back to the normal day")},
 waitmove(v){const d=plus(parse(v),-1),t=tightOn(d),l=waiting(d,t).filter(x=>!repeats(x)),o=l.map(x=>[x.id,x.date]);l.forEach(x=>Store.set("tasks",x.id,{date:v}));toast(plural(l.length,"task")+" moved to tomorrow",()=>o.forEach(([i,q])=>Store.set("tasks",i,{date:q})))},
 summary(v){goPage("Weekly summary");S.sw=v},
 newsp2(v){goPage("Routine");ACT.rt("special");ACT.newsp(v)}});
FORM.citop=async f=>{const n=f.n.value.trim();if(!n)return;Store.add("tasks",{name:n,area:"",level:"day",date:f.dataset.date,goal:"",done:false,top:true});S.focus="form[data-form=citop] [name=n]"};
document.addEventListener("input",e=>{if(e.target.dataset.ci==="note")S.cif.note=e.target.value});
document.addEventListener("change",e=>{if(e.target.dataset.act2==="tgtask")S.tgf.task=e.target.value});
/* ===== Amounts: litres, pages and minutes, not only a tick ===== */
const UNITS=["L","pages","min","km","steps","glasses","times","g"];
const amtText=/^(.*?)[\s:,(]*(\d+(?:\.\d+)?)\s*(litres?|liters?|l|pages?|minutes?|mins?|km|steps?|glass(?:es)?|times?)\b\)?(.*)$/i;
const unitOf=u=>{u=u.toLowerCase();return/^l/.test(u)?"L":/^page/.test(u)?"pages":/^min/.test(u)?"min":/^step/.test(u)?"steps":/^glass/.test(u)?"glasses":/^time/.test(u)?"times":u};
const readAmt=s=>{const m=amtText.exec(s);return m&&+m[2]>0?{goal:+m[2],unit:unitOf(m[3]),rest:(m[1]+" "+m[4]).trim()}:null};
const stepOf=u=>({L:[.25,.5],pages:[1,5],min:[5,15],km:[.5,1],steps:[500,1000]}[u]||[1,5]);
const num=n=>String(Math.round(n*100)/100);
// A habit's own amount wins. Without one, it is read from the name ("Read 10 pages") or from the daily water goal. 0 means tick only
function habitAmt(h){
 if(h.group==="Prayer")return null;if(h.amt===0)return null;const m=readAmt(h.name||"");
 if(+h.amt>0)return{goal:+h.amt,unit:h.unit||(m&&m.unit)||(/water/i.test(h.name)?"L":"times")};
 if(m)return m;return/water/i.test(h.name||"")&&+ans("water")>0?{goal:+ans("water"),unit:"L"}:null}
function defaultUnitOf(name){
 const n=String(name||"");
 if(/water|drink/i.test(n))return"L";
 if(/step/i.test(n))return"steps";
 if(/\bkm\b|cycl|swim/i.test(n))return"km";
 if(/walk|run|jog|yoga|workout|exercise|cardio|stretch|meditat|quran/i.test(n))return"min";
 if(/read|page|book/i.test(n))return"pages";
 if(/glass/i.test(n))return"glasses";
 return""}
function habitExtra(r,k){const id=esc(r.id),q=habitAmt({...r,amt:""});
 if(k==="hgoal")return T("goals").length?`<select data-t="habits" data-id="${id}" data-c="goal" aria-label="Goal it helps">${opt(T("goals").map(g=>[g.id,"For: "+g.name]),r.goal,"No goal")}</select>`:"";
 const defU=defaultUnitOf(r.name),curU=r.unit==="pages"&&/walk|run|jog|yoga|workout|exercise/i.test(r.name||"")?"min":(r.unit||(q&&q.unit)||defU);
 return`<span class="nb"><input type="number" step="any" min="0" style="width:84px" data-t="habits" data-id="${id}" data-c="amt" aria-label="Daily amount for ${esc(r.name||"this item")}, optional" title="Daily amount. Leave empty for a simple tick, or write 0 to turn an amount off" placeholder="${q?num(q.goal):"Amount"}" value="${esc(r.amt)}"><select data-t="habits" data-id="${id}" data-c="unit" aria-label="Unit">${opt(UNITS,curU,"Unit")}</select></span>`}

/* A challenge can have a daily list. It is done when every part is done */
const listOf=c=>c.list!==undefined&&c.list!==null?String(c.list):/75\s*hard/i.test(c.name||"")?`Indoor workout 45 min\nOutdoor workout 45 min\nWater ${+ans("water")||3.8} L\nRead 10 pages\nFollow the food plan\nProgress photo`:"";
const slug=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"-").slice(0,40);
// Things that mean the same are entered once: water, pages, indoor and outdoor workout, or the same name
const same=n=>/water/i.test(n)?"water":/quran/i.test(n)?slug(n):/\bread|\bpages\b/i.test(n)?"pages":/indoor/i.test(n)?"indoor":/outdoor/i.test(n)?"outdoor":slug((readAmt(n)||{rest:n}).rest||n);
const partsOf=c=>listOf(c).split("\n").map(s=>s.trim()).filter(Boolean).slice(0,20).map(s=>{const q=readAmt(s);return{id:"p"+c.id+"-"+slug(q?q.rest||s:s),name:q?q.rest||s:s,q,same:same(s)}});
const partsBox=c=>`<label class="fl w" style="margin:0 0 10px"><span>Daily list for ${esc(c.name||"this challenge")}, one per line. An amount such as "Water 5 L" becomes a counter.</span><textarea rows="${Math.max(2,Math.min(7,listOf(c).split("\n").length))}" data-t="challenges" data-id="${esc(c.id)}" data-c="list" maxlength="900">${esc(listOf(c))}</textarea></label>`;
const byCh=id=>Store.db.rows.challenges.find(c=>"c"+c.id===id);
// Everything that can be entered on a day, with challenge parts as separate items
function leaves(d){return GROUPS.flatMap(g=>due(g,d).flatMap(x=>{
 if(g==="Challenges"){const c=byCh(x.id),p=c?partsOf(c):[];return p.length?p.map(y=>({...y,g,parent:x.id})):[{...x,g,q:null,same:slug(x.name)}]}
 return[{...x,g,q:g==="Fasting"||g==="Prayer"?null:habitAmt(x),same:g==="Prayer"||g==="Fasting"?"":same(x.name)}]}))}
const dayLog=k=>{const l=Store.db.log[me.id]=Store.db.log[me.id]||{};return l[k]=l[k]||{}};
const has=(l,x)=>x.q?+(l["n"+x.id]??(l[x.id]?x.q.goal:0)):l[x.id]?1:0;
function put(l,x,v){if(x.q){v=Math.max(0,Math.min(99999,Math.round(v*100)/100));if(v)l["n"+x.id]=v;else delete l["n"+x.id];if(v>=x.q.goal)l[x.id]=1;else delete l[x.id]}else if(v)l[x.id]=v;else delete l[x.id];if(v)delete l["x"+x.id]}
// A challenge ticked before it had a daily list counts as fully done: its parts are filled in, never cleared
function fillParts(l,L){const P={};L.filter(y=>y.parent).forEach(y=>(P[y.parent]=P[y.parent]||[]).push(y));Object.entries(P).forEach(([p,a])=>{if(l[p]&&!a.some(y=>l[y.id]||l["n"+y.id]))a.forEach(y=>put(l,y,y.q?y.q.goal:1))});return l}
const seeLog=d=>fillParts({...logAt(d)},leaves(d));
function setLeaf(d,id,v){
 const L=leaves(d),x=L.find(y=>y.id===id),l=dayLog(key(d));if(!x)return;
 const hit=new Set([x,...(x.same?L.filter(y=>y.same===x.same):[])].map(y=>y.parent).filter(Boolean));fillParts(l,L.filter(y=>hit.has(y.parent)));put(l,x,v);
 if(x.same)L.filter(y=>y!==x&&y.same===x.same).forEach(y=>put(l,y,y.q?x.q&&x.q.unit===y.q.unit?v:l[x.id]?Math.max(has(l,y),y.q.goal):x.q?has(l,y):0:l[x.id]?1:0));
 const P={};L.filter(y=>hit.has(y.parent)).forEach(y=>(P[y.parent]=P[y.parent]||[]).push(!!l[y.id]));Object.entries(P).forEach(([p,a])=>{if(a.every(Boolean))l[p]=1;else delete l[p]});Store.save()}

/* ===== Prayer status: 1 on time, 2 late, 3 made up. Missed is kept apart, so it never counts as done ===== */
const PST=[[1,"On time"],[2,"Late"],[3,"Made up"],["x","Missed"]];
const hasNamaz=()=>T("habits").some(h=>h.calc);
const calcOf=id=>{const h=Store.db.rows.habits.find(x=>x.id===id&&x.user===me.id);return h&&h.calc};
const statOf=(l,id)=>l["x"+id]?"x":l[id]?+l[id]:0;
function setStat(k,id,v){const l=dayLog(k);delete l["x"+id];delete l[id];if(v==="x")l["x"+id]=1;else if(+v)l[id]=+v;Store.save()}
const must=d=>specialOn(d).some(s=>s.type==="Ramazan"&&s.fasting==="Yes");

function itemPill(x,d,can){
 const k=key(d),l=logAt(d),id=esc(x.id),on=!!l[x.id],dis=can?"":"disabled",open=S.oi===x.id,cal=calcOf(x.id),c=x.id[0]==="c"&&byCh(x.id),parts=c?partsOf(c):[],note=x.note?" · "+esc(x.note):"";
 const more=t=>`<button type="button" class="pill cn" data-act="openit" data-id="${id}" data-v="${k}" aria-expanded="${open}" aria-pressed="${on}" ${dis}>${t}</button>`;
 const miss=c?chMiss(c).length:0;if(parts.length){const n=parts.filter(p=>l[p.id]).length;return more(`${esc(x.name)}${note} · ${on?parts.length:n}/${parts.length}${miss?` · ${miss} missed`:""}`)}
 const h=!c&&x.id!=="fast"?habitAmt(x):null;if(h)return more(`${esc(h.rest||x.name)} · ${num(has(l,{...x,q:h}))}/${num(h.goal)} ${h.unit}`);
 if(cal||x.id==="fast"){const s=statOf(l,x.id),t=s==="x"?" · missed":s===2?" · late":s===3?" · made up":"";return`<span class="sp ${s==="x"?"ms":s===2?"lt2":""}"><button type="button" class="pill" data-act="tick" data-id="${id}" data-v="${k}" aria-pressed="${on}" ${dis}>${esc(x.name)}${t}</button><button type="button" class="pill ca" data-act="openit" data-id="${id}" data-v="${k}" aria-expanded="${open}" aria-pressed="${on}" aria-label="${esc(x.name)}: more choices" ${dis}>▾</button></span>`}
 return`<button type="button" class="pill" data-act="tick" data-id="${id}" data-v="${k}" aria-pressed="${on}" ${dis}>${esc(x.name)}${note}</button>`}
function counter(y,d,label=true){const k=key(d),v=has(seeLog(d),y),[a,b]=stepOf(y.q.unit),bt=(n,t)=>`<button type="button" class="arr" data-act="qadd" data-id="${esc(y.id)}" data-v="${k}" data-d="${n}" aria-label="${n>0?"Add":"Take away"} ${Math.abs(n)} ${y.q.unit}">${t}</button>`;
 return`<div class="ct ${v>=y.q.goal?"ok":""}">${label?`<b>${esc(y.q.rest||y.name)}</b>`:""}<span class="nb">${bt(-a,"−")}<input type="number" step="any" min="0" data-act2="qty" data-id="${esc(y.id)}" data-v="${k}" aria-label="${esc(y.name)}, ${y.q.unit}" value="${num(v)}">${bt(a,"+"+a)}${bt(b,"+"+b)}</span><small>of ${num(y.q.goal)} ${y.q.unit}</small>${v<y.q.goal?`<button type="button" class="link" data-act="qfull" data-id="${esc(y.id)}" data-v="${k}">All done</button>`:"<small>✓</small>"}${y.q.unit==="min"&&key(d)===key(nowDay())?`<button type="button" class="x fgo" data-act="focusleaf" data-id="${esc(y.id)}" data-v="${k}" aria-label="Start the focus timer for ${esc(y.name)}" title="Start the focus timer">${PLAY}</button>`:""}</div>`}
function openRow(items,d,can){
 const x=items.find(i=>i.id===S.oi);if(!x||!can)return"";const k=key(d),l=seeLog(d),id=esc(x.id),close=`<button type="button" class="x" data-act="openit" data-id="${id}" data-v="${k}" aria-label="Close">×</button>`,box=h=>`<div class="oi" role="group" aria-label="${esc(x.name)}">${h}${close}</div>`;
 const L=leaves(d),P=L.filter(y=>y.parent===x.id);
 if(P.length)return!S.ci?"":box(`<div class="cl">${P.map(y=>y.q?counter(y,d):`<label class="ct"><input type="checkbox" data-act2="part" data-id="${esc(y.id)}" data-v="${k}" ${l[y.id]?"checked":""}><b>${esc(y.name)}</b></label>`).join("")}</div>`);
 const me1=L.find(y=>y.id===x.id);if(me1&&me1.q)return box(counter(me1,d));
 const s=statOf(l,x.id),ch=x.id==="fast"?[[1,"Kept"],["x","Missed"]]:PST;return box(`<b>${esc(x.name)}</b>${ch.map(([v,t])=>`<button type="button" class="pill" data-act="pst" data-id="${id}" data-v="${v}" data-d="${k}" aria-pressed="${String(s)===String(v)}">${t}</button>`).join("")}${s?`<button type="button" class="link" data-act="pst" data-id="${id}" data-v="0" data-d="${k}">Clear</button>`:""}`)}

// A challenge with a daily list opens as its own panel
const chOpen=()=>{const c=S.oi&&!S.ci&&S.page==="Dashboard"&&byCh(S.oi);return c&&(partsOf(c).length||S.chf)?c:null};
function chPanel(){const c=chOpen(),d=S.sel;if(!c||!canTick(d)&&!S.chf)return"";const k=key(d),l=seeLog(d),x=due("Challenges",d).find(i=>i.id===S.oi)||{id:S.oi,note:"Not due today"};const P=leaves(d).filter(y=>y.parent===x.id),n=P.filter(y=>l[y.id]).length;
 return`<div class="sheet" data-act="oino"></div><div class="ed ck" role="dialog" aria-modal="true" aria-label="${esc(c.name)}"><div class="ckh"><h2>${esc(c.name)}</h2><span class="sub">${esc(x.note)} · ${show(d,{weekday:"short",day:"numeric",month:"short"})}</span></div>${missBox(c)}${P.length?`<div style="flex:1 1 100%">${bar(100*n/P.length)}</div>`:""}<div class="oi pl1" ${P.length?"":"hidden"}><div class="cl">${P.map(y=>y.q?counter(y,d):`<label class="ct"><input type="checkbox" data-act2="part" data-id="${esc(y.id)}" data-v="${k}" ${l[y.id]?"checked":""}><b>${esc(y.name)}</b></label>`).join("")}</div></div><div class="acts ckf"><button type="button" class="btn" data-act="oino">Close</button><button type="button" class="link" data-act="set" data-v="5">Change the list</button></div></div>`}

/* ===== Prayer record and make-up list ===== */
function prayerDays(){const o=[];if(!live())return o;for(let d=nowDay()>end()?end():nowDay();d>=start();d=plus(d,-1))o.push(d);return o}
VIEW["Prayer record"]=()=>{
 if(!hasNamaz()&&!usedGroups().includes("Fasting"))return["minmax(0,1fr)",C("c12","Prayer record",none(`Choose Namaz or fasting in ${toSet(5,"Prayer, fasting and challenges")} to use this page.`))];
 const days=prayerDays(),H=T("habits").filter(h=>h.calc),nm=Object.fromEntries(H.map(h=>[h.id,h.name])),st=Object.fromEntries(H.map(h=>[h.id,{1:0,2:0,3:0,x:0,0:0}])),owe=[],open=[],P=mm=>mm.t;
 const mNow=new Date().getHours()*60+new Date().getMinutes(),tk=key(nowDay());let fast={1:0,3:0,x:0};
 days.forEach((d,i)=>{const l=logAt(d),k=key(d),un=[];due("Prayer",d).filter(x=>nm[x.id]).forEach(x=>{const s=statOf(l,x.id);if(i<30&&(s||k!==tk))st[x.id][s]++;if(s==="x")owe.push([k,x.id,x.name]);else if(!s&&k!==tk)un.push(x)});if(un.length)open.push([d,un]);
  if(fastOn(d)){const s=statOf(l,"fast");if(s)fast[s]=(fast[s]||0)+1;if(s==="x"&&must(d))owe.push([k,"fast","Fast"])}});
 const tot=H.reduce((a,h)=>{Object.entries(st[h.id]).forEach(([k,v])=>a[k]=(a[k]||0)+v);return a},{}),all=Object.values(tot).reduce((a,b)=>a+b,0),Q=Store.rows("qada"),kinds=[...PRAY.filter(p=>H.some(h=>h.calc===p)),"Fast"],left=Q.reduce((s,q)=>s+Math.max(0,(+q.owed||0)-(+q.made||0)),0);
 return["minmax(0,1fr)",
 C("c4","Last 30 days",(all?`<div class="big">${Math.round(100*tot[1]/all)}%</div><p class="sub">prayed on time</p>`:"")+`<table class="mt prt"><tr><th></th><th>On time</th><th>Late</th><th>Made up</th><th>Missed</th><th>Not marked</th></tr>${H.map(h=>`<tr><th scope="row">${esc(h.name)}</th>${[1,2,3,"x",0].map(v=>`<td>${st[h.id][v]||"–"}</td>`).join("")}</tr>`).join("")}</table>${fast[1]||fast[3]||fast.x?`<h5>Fasts</h5>`+R("Kept",fast[1])+(fast[3]?R("Made up",fast[3]):"")+R("Missed",fast.x):""}<p class="sub" style="margin-top:10px">Use ▾ beside a prayer in the Daily tracker to mark it late or missed.</p>`,{tab:"Record"})
 +C("c4","To make up",`<p class="sub">Missed prayers, and missed Ramazan fasts. Ask a scholar which ones you need to make up.</p>`+(owe.slice().reverse().slice(0,60).map(([k,id,n])=>`<div class="it"><span>${esc(n)}<small>${show(parse(k))}</small></span><button type="button" class="btn2" data-act="pst" data-id="${esc(id)}" data-v="3" data-d="${k}">Made up</button></div>`).join("")||none("Nothing on the list."))+(owe.length>60?`<p class="sub">And ${owe.length-60} more.</p>`:"")
  +`<h5>From before this plan (optional)</h5><p class="sub">Enter how many you still owe. Use + each time you make one up.</p>${kinds.map(n=>{const q=Q.find(x=>x.name===n)||{},lf=Math.max(0,(+q.owed||0)-(+q.made||0));return`<div class="it"><span>${n}</span><input type="number" min="0" max="99999" style="width:88px" data-act2="qowed" data-v="${n}" aria-label="${n}: how many you still owe from before" placeholder="0" value="${lf||""}"><button type="button" class="arr" data-act="qmade" data-v="${n}" aria-label="One ${n} made up" ${lf?"":"disabled"}>+</button><small style="min-width:62px">${+q.made?q.made+" done":""}</small></div>`}).join("")}`,{tab:"Make up",tag:owe.length+left?`<span class="tag w">${owe.length+left} left</span>`:""})
 +C("c4","Not marked",`<p class="sub">Past days without an entry. Choose a prayer you missed, then mark the rest as prayed.</p>`+(open.slice(0,30).map(([d,u])=>`<div class="nm"><b>${show(d,{weekday:"short",day:"numeric",month:"short"})}</b><div class="chips">${u.map(x=>`<button type="button" class="pill" data-act="pst" data-id="${esc(x.id)}" data-v="x" data-d="${key(d)}" aria-label="${esc(x.name)} missed on ${show(d)}">${esc(x.name)}</button>`).join("")}<button type="button" class="link" data-act="allpr" data-v="${key(d)}">${u.length>4?"All prayed":"Rest prayed"}</button></div></div>`).join("")||none("Every past day is marked."))+(open.length>30?`<p class="sub">And ${open.length-30} earlier days.</p>`:""),{tab:"Not marked",tag:open.length?`<span class="tag">${plural(open.length,"day")}</span>`:""})]};

/* ===== Goals: the daily work behind them ===== */
const helpers=g=>T("habits").filter(h=>h.goal===g.id).concat(T("challenges").filter(c=>c.goal===g.id).map(c=>({...c,ch:1})));
function rate30(h){let a=0,b=0;const id=h.ch?"c"+h.id:h.id,gr=h.ch?"Challenges":h.group;for(let i=0;i<30&&live();i++){const d=plus(nowDay(),-i);if(d<start())break;if(due(gr,d).some(x=>x.id===id)){b++;if(logAt(d)[id])a++}}return[a,b]}
const focusMin=f=>Store.rows("timelog").filter(f).reduce((s,x)=>s+(+x.minutes||0),0);
function goalBrief(g){const h=helpers(g);if(!h.length)return"";const[a,b]=h.map(rate30).reduce((p,q)=>[p[0]+q[0],p[1]+q[1]],[0,0]);return plural(h.length,"daily habit")+(b?" at "+Math.round(100*a/b)+"%":"")}
function goalWork(g){
 const h=helpers(g),free=T("habits").filter(x=>x.group!=="Prayer"&&x.goal!==g.id).map(x=>["h:"+x.id,x.name]).concat(T("challenges").filter(c=>c.goal!==g.id).map(c=>["c:"+c.id,c.name])),m=focusMin(x=>x.goal===g.id),w=focusMin(x=>x.goal===g.id&&x.date>key(plus(nowDay(),-7)));
 const spark=x=>{const id=x.ch?"c"+x.id:x.id,gr=x.ch?"Challenges":x.group;return`<span class="gspark" aria-hidden="true">${[6,5,4,3,2,1,0].map(n=>{const d=plus(nowDay(),-n),on=live()&&d>=start()&&due(gr,d).some(y=>y.id===id)&&!!logAt(d)[id];return`<i class="${on?"on":""}"></i>`}).join("")}</span>`};
 return h.map(x=>{const[a,b]=rate30(x);return`<div class="gh"><span>${esc(x.name)}${spark(x)}</span><small>${b?a+" of "+plural(b,"day"):"Not started"}</small><button type="button" class="x" data-act="unlink" data-v="${x.ch?"c":"h"}:${esc(x.id)}" aria-label="Unlink ${esc(x.name)}">×</button>${bar(b?100*a/b:0)}</div>`}).join("")+(h.length?"":`<p class="sub" style="margin-bottom:8px">Which daily habit moves this goal? Link it to see it here.</p>`)
 +(free.length?`<select data-act2="linkhab" data-id="${esc(g.id)}" aria-label="Link a daily habit" style="width:100%;margin:6px 0 4px">${opt(free,"","Link a habit")}</select>`:`<p class="sub">${toSet(6,"Add a daily habit")}</p>`)+R("Focus time",m?dur(m)+(w?`, ${dur(w)} this week`:""):"None yet")}

/* ===== Focus timer: works for a task, a habit in minutes, or on its own ===== */
const PLAY='<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
const flen=()=>(+(me&&ans("focuslen"))||60)*60;
function newTimer(o){Object.assign(TM,{name:"",task:"",goal:"",leaf:"",spent:0,saved:0,total:flen(),run:0},o);TM.left=TM.total}
const showTime=()=>$$(".tmt").forEach(e=>e.textContent=tmText());
function startTimer(){
 if(TM.left<=0)newTimer({name:TM.name,task:TM.task,goal:TM.goal,leaf:TM.leaf});TM.at=Date.now();TM.from=TM.spent;
 TM.run=setInterval(()=>{TM.spent=TM.from+Math.floor((Date.now()-TM.at)/1000);TM.left=Math.max(0,TM.total-TM.spent);showTime();if(!TM.left){TM.spent=TM.total;stopTimer();toast(`Focus time complete${TM.name?": "+TM.name:""}.`);render()}},1000)}
function stopTimer(){
 if(!TM.run)return;clearInterval(TM.run);TM.run=0;const u=Math.floor(TM.spent/60)-TM.saved;if(u<=0||!me)return;TM.saved+=u;Store.add("timelog",{date:key(nowDay()),minutes:u,name:TM.name||"Focus",task:TM.task,goal:TM.goal});
 if(TM.leaf){const x=leaves(nowDay()).find(y=>y.id===TM.leaf);if(x&&x.q)setLeaf(nowDay(),x.id,has(logAt(nowDay()),x)+u)}}
function focusBar(){if(!TM.name&&!TM.run)return"";
 return`<div id="fbar" role="group" aria-label="Focus timer"><button type="button" class="round plusb" data-act="tmgo" aria-label="${TM.run?"Pause":"Start"}">${TM.run?'<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>':PLAY}</button><div><small>${esc(TM.name||"Focus")}</small><b class="tmt">${tmText()}</b></div><select data-act2="flen" aria-label="Length in minutes">${opt([15,25,45,60,90,120].concat([15,25,45,60,90,120].includes(TM.total/60)?[]:[TM.total/60]).map(n=>[n,n+" min"]),TM.total/60,null)}</select>${TM.task?`<button type="button" class="btn2" data-act="focusdone">Task done</button>`:""}<button type="button" class="x" data-act="focusend" aria-label="Stop and save the time">×</button></div>`}
const focusLines=k=>{const o={};Store.rows("timelog").filter(x=>x.date>=k&&x.date<=key(plus(parse(k),6))).forEach(x=>o[x.name]=(o[x.name]||0)+(+x.minutes||0));const l=Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,6);return l.length?`<h5>Focus time</h5>`+l.map(([n,m])=>R(esc(n),dur(m))).join(""):""};
const amountLines=ds=>{const o={};ds.forEach(d=>{const l=logAt(d),seen={};leaves(d).filter(x=>x.q&&!seen[x.same]&&(seen[x.same]=1)).forEach(x=>{const n=(x.q.rest||x.name)+"|"+x.q.unit,q=o[n]=o[n]||[0,0];q[0]+=has(l,x);q[1]++})});const L=Object.entries(o).filter(([,q])=>q[0]),z=ds.map(sleepOf).filter(Boolean);return L.length||z.length?`<h5>Daily average</h5>`+(z.length?R("Sleep",hm(z.reduce((a,b)=>a+b,0)/z.length)):"")+L.map(([n,[s,c]])=>R(esc(n.split("|")[0]),num(s/c>=10?Math.round(s/c):Math.round(s/c*10)/10)+" "+n.split("|")[1])).join(""):""};

/* ===== Patterns: which things happen on better days. It compares, it does not prove a cause ===== */
const NEED=14,EACH=5;
function patterns(){
 const K=Store.rows("checkins").filter(c=>+c.mood>=1&&parse(c.date)).sort((a,b)=>a.date<b.date?-1:1),F={},add=(n,on,m)=>{const f=F[n]=F[n]||[0,0,0,0];f[on?0:2]+=m;f[on?1:3]++};
 K.forEach(c=>{const d=parse(c.date),l=logAt(d),m=+c.mood;["Fasting","Food","Workout","Habits","Challenges"].forEach(g=>due(g,d).forEach(x=>add(g==="Fasting"?"Fasted":x.name,!!l[x.id],m)));const p=due("Prayer",d);
  if(p.length){add("All prayers done",p.every(x=>l[x.id]),m);if(p.some(x=>calcOf(x.id)))add("All prayers on time",p.every(x=>+l[x.id]===1),m)}
  const t=tasksOn(d);if(t.length)add("All tasks done",t.every(x=>taskDone(x,d)),m);if(+l.sleep)add("Slept your goal",+l.sleep>=sleepGoal()-.01,m);add("Focus time used",focusMin(x=>x.date===c.date)>0,m)});
 const L=Object.entries(F).filter(([,f])=>f[1]>=EACH&&f[3]>=EACH).map(([n,f])=>({n,a:f[0]/f[1],b:f[2]/f[3],c:f[1],e:f[3]})).map(x=>({...x,d:x.a-x.b})).sort((x,y)=>Math.abs(y.d)-Math.abs(x.d));
 return{K,L}}
VIEW.Patterns=()=>{
 const{K,L}=patterns(),n=K.length,avg=n?K.reduce((s,c)=>s+ +c.mood,0)/n:0,last=K.slice(-60),wk=DAYS.map((_,i)=>{const l=K.filter(c=>wd(parse(c.date))===i);return l.length>=3?l.reduce((s,c)=>s+ +c.mood,0)/l.length:0}),line=x=>`<div class="pt"><b>${esc(x.n)}</b><small>${x.a.toFixed(1)} with (${plural(x.c,"day")}), ${x.b.toFixed(1)} without (${plural(x.e,"day")})</small><span class="pbar"><i style="width:${20*x.a}%"></i></span><span class="pbar no"><i style="width:${20*x.b}%"></i></span></div>`,up=L.filter(x=>x.d>=.4),dn=L.filter(x=>x.d<=-.4);
 const wait=n<NEED?`<div class="warn" style="margin:0 0 8px">${n} of ${NEED} check-ins so far. Patterns appear when there is enough to compare.</div>`:"";
 return["minmax(0,1fr)",C("c4","Your days",wait+(n?`<div class="big">${avg.toFixed(1)}<small style="font-size:14px"> of 5</small></div><p class="sub">Average of ${plural(n,"check-in")}</p><div class="mb" role="img" aria-label="Mood in the last ${last.length} check-ins">${last.map(c=>`<i title="${show(parse(c.date))}: ${MOODS[c.mood-1]}" style="height:${20*c.mood}%;background:var(--h${Math.max(1,c.mood-1)})"></i>`).join("")}</div>${wk.some(Boolean)?`<h5>By weekday</h5>`+wk.map((v,i)=>v?R(DAYS[i],v.toFixed(1)):"").join(""):""}`:none("Finish an evening check-in and choose how the day was. Your days appear here.")),{tab:"Days"})
 +C("c4","Goes with better days",(n<NEED?none("Not enough check-ins yet."):up.slice(0,8).map(line).join("")||none("No clear pattern yet."))+`<p class="sub" style="margin-top:10px">This shows what happens together. It does not prove that one causes the other.</p>`,{tab:"Better days"})
 +C("c4","Goes with harder days",n<NEED?none("Not enough check-ins yet."):dn.slice(0,8).map(line).join("")||none("No clear pattern yet."),{tab:"Harder days"})]};

/* ===== Actions ===== */
Object.assign(ACT,{
 tick(v,b){const d=parse(v),id=b.dataset.id;if(!canTick(d))return;try{navigator.vibrate?.(10)}catch(e){}const was=(([p,q])=>q&&p===q)(totals(d));setTimeout(()=>cheer(`.pill[data-act=tick][data-id="${CSS.escape(id)}"]`,was));const x=leaves(d).find(y=>y.id===id);if(!x)return;setLeaf(d,id,logAt(d)[id]?0:x.q?x.q.goal:1)},
 openit(v,b){S.oi=S.oi===b.dataset.id?null:b.dataset.id},
 oino(){S.oi=null;S.chf=0},
 pst(v,b){const k=b.dataset.d,id=b.dataset.id,was=statOf(logAt(parse(k)),id);setStat(k,id,v);if(S.page==="Prayer record")toast(v==="3"?"Marked as made up":v==="x"?"Added to the make-up list":"Saved",()=>setStat(k,id,was));else S.oi=null},
 allpr(v){const d=parse(v),l=logAt(d),u=due("Prayer",d).filter(x=>calcOf(x.id)&&!statOf(l,x.id)).map(x=>x.id);u.forEach(i=>setStat(v,i,1));toast(plural(u.length,"prayer")+" marked as prayed",()=>u.forEach(i=>setStat(v,i,0)))},
 qmade(v){const q=Store.rows("qada").find(x=>x.name===v);if(q&&(+q.owed||0)>(+q.made||0))Store.set("qada",q.id,{made:(+q.made||0)+1})},
 qadd(v,b){const d=parse(v),x=leaves(d).find(y=>y.id===b.dataset.id);if(x&&canTick(d)){const o=has(seeLog(d),x);setLeaf(d,x.id,o+ +b.dataset.d);if(x.same==="water")notePour(d,x,Math.max(0,o+ +b.dataset.d)-o)}},
 qfull(v,b){const d=parse(v),x=leaves(d).find(y=>y.id===b.dataset.id);if(x&&canTick(d))setLeaf(d,x.id,x.q.goal)},
 unlink(v){const[t,i]=v.split(":");Store.set(t==="c"?"challenges":"habits",i,{goal:""})},
 focusgo(v){const t=Store.get("tasks",v);if(!t)return;stopTimer();newTimer({name:t.name,task:t.id,goal:t.goal||""});S.edit=null;startTimer()},
 focusleaf(v,b){const x=leaves(nowDay()).find(y=>y.id===b.dataset.id);if(!x)return;const h=Store.get("habits",x.id),c=x.parent&&byCh(x.parent),rest=x.q.goal-has(logAt(nowDay()),x);stopTimer();newTimer({name:x.q.rest||x.name,leaf:x.id,goal:(h||c||{}).goal||"",total:(rest>0&&rest<=180?Math.ceil(rest):flen()/60)*60});startTimer()},
 focusend(){const m=Math.floor(TM.spent/60);stopTimer();newTimer({});if(m)toast(plural(m,"minute")+" of focus saved")},
 focusdone(){const t=Store.get("tasks",TM.task);stopTimer();if(t){if(repeats(t)){dayLog(key(nowDay()))["t"+t.id]=1;Store.save()}else Store.set("tasks",t.id,{done:true,doneon:key(nowDay())})}newTimer({});toast("Task done, and the focus time is saved")}});
document.addEventListener("change",e=>{const t=e.target,d=t.dataset,a=d.act2;
 if(a==="qty"){const D=parse(d.v);if(canTick(D))setLeaf(D,d.id,Math.max(0,+t.value||0));later()}
 else if(a==="part"){const D=parse(d.v);if(canTick(D))setLeaf(D,d.id,t.checked?1:0);later()}
 else if(a==="qowed"){const n=Math.max(0,Math.round(+t.value||0)),q=Store.rows("qada").find(x=>x.name===d.v);q?Store.set("qada",q.id,{owed:n+(+q.made||0)}):Store.add("qada",{name:d.v,owed:n,made:0});later()}
 else if(a==="linkhab"&&t.value){const[k,i]=t.value.split(":");Store.set(k==="c"?"challenges":"habits",i,{goal:d.id});later()}
 else if(a==="flen"){const n=+t.value;setAns("focuslen",n);TM.total=Math.max(n*60,TM.spent+60);TM.left=TM.total-TM.spent;later()}});
/* ===== Keeping the past as it was ===== */
const newChStart=()=>key(settled()?nowDay():planStart());
const yest=()=>key(plus(nowDay(),-1));
// A repeating task that already ran is ended, not removed, so earlier days stay the same
function endRepeat(r){if(!repeats(r)||r.date>=key(nowDay())||(parse(r.until)&&r.until<key(nowDay())))return false;const was=r.until||"";Store.set("tasks",r.id,{until:yest()});toast(`"${r.name}" stops from today. Past days are kept.`,()=>Store.set("tasks",r.id,{until:was}));return true}
function splitRepeat(id,v){const r=Store.get("tasks",id);if(!repeats(r)||r.date>=key(nowDay()))return false;const t=key(nowDay()),{id:_,user,created,updated,deleted,...c}=r,l=logAt(nowDay()),done=!!l["t"+id];Store.set("tasks",id,{until:yest()});const n=Store.add("tasks",{...c,repeat:v,date:t,done:v===REPEAT[0]&&done});if(done&&v!==REPEAT[0])dayLog(t)["t"+n.id]=1;S.edit=n.id;return true}

/* ===== Challenges: missed days are shown, and the user decides ===== */
function chMiss(c){const s=chStart(c),o=[];if(!s||!live()||c.ended)return o;const z=plus(nowDay(),-1),e=plus(s,(+c.days||0)-1),id="c"+c.id;for(let d=s<start()?start():s;d<=z&&d<=e;d=plus(d,1))if(!logAt(d)[id]&&due("Challenges",d).some(x=>x.id===id))o.push(key(d));return o}
const newMiss=c=>chMiss(c).filter(k=>k>(c.okmiss||""));
const dshort=k=>show(parse(k),{weekday:"short",day:"numeric",month:"short"});
function missBox(c){
 const m=chMiss(c),n=newMiss(c),dn=chDone(c);if(!m.length)return`<p class="sub" style="flex-basis:100%">${plural(dn,"day")} done, none missed.</p>`;const late=n.filter(k=>canTick(parse(k)));
 return`<div class="warn" style="flex:1 1 100%;margin:0"><b>${plural(dn,"day")} done, ${m.length} missed</b><br>${m.slice(-6).map(dshort).join(", ")}${m.length>6?` and ${m.length-6} earlier`:""}${n.length?`<div class="acts">${late.map(k=>`<button type="button" class="btn2" data-act="chday" data-v="${k}">I did it on ${dshort(k)}</button>`).join("")}<button type="button" class="btn2" data-act="chrestart" data-v="${esc(c.id)}">Restart from today</button><button type="button" class="btn2" data-act="chgo" data-v="${esc(c.id)}">Continue the count</button></div>${/75\s*hard/i.test(c.name)?`<p style="margin-top:6px">The 75 Hard rules say to start again from day 1 after a missed day. It is your decision.</p>`:""}`:""}</div>`}

/* ===== Backup reminder ===== */
const backupAge=()=>{const d=parse(me.backup)||new Date(me.created);return isNaN(d)?0:gap(new Date(d.getFullYear(),d.getMonth(),d.getDate()),nowDay())};
const needBackup=()=>me.setup&&backupAge()>=7;
const lastBackup=()=>parse(me.backup)?"Last backup: "+show(parse(me.backup))+(backupAge()?`, ${plural(backupAge(),"day")} ago`:", today"):"No backup yet.";
const backupNote=()=>needBackup()?`<button type="button" class="btn2 bk" data-act="export" title="${lastBackup()}">Back up now · ${parse(me.backup)?plural(backupAge(),"day")+" old":"none yet"}</button>`:"";
function extraDue(){
 const L=[],t=nowDay();if(needBackup())L.push(["Download a backup",lastBackup(),"set","backup"]);
 if(live())T("challenges").forEach(c=>{const n=newMiss(c),s=chStart(c);if(n.length)L.push([`${c.name}: ${n.length===1?"missed "+dshort(n[0]):n.length+" days missed"}`,"Restart or continue?","chask",c.id]);const e=s&&+c.days?plus(s,+c.days-1):null;if(e&&gap(e,t)>0&&gap(e,t)<=7){const m=chMiss(c).length;L.push([c.name+" is finished",`${plural(chDone(c),"day")} done, ${m} missed`,"chask",c.id])}});
 if(hijriOn()){const x=nextIslamic().find(e=>gap(t,e.d)>=0&&gap(t,e.d)<=45&&!hasIslamic(e));if(x)L.push([`${x.name} is expected on ${show(x.d,{day:"numeric",month:"short"})}`,"Add it to your special days","rtgo","special"])}
 return L}

/* ===== Focus records: see, correct, add ===== */
VIEW["Focus time"]=()=>{
 const l=Store.rows("timelog").sort((a,b)=>a.date===b.date?(a.created<b.created?1:-1):a.date<b.date?1:-1),wk=l.filter(x=>x.date>key(plus(nowDay(),-7))).reduce((s,x)=>s+(+x.minutes||0),0),gs=T("goals"),by={};l.forEach(x=>{const g=gs.find(y=>y.id===x.goal);const n=g?g.name:"No goal";by[n]=(by[n]||0)+(+x.minutes||0)});
 return["minmax(0,1fr)",C("c8","Focus records",l.slice(0,120).map(x=>`<div class="rw"><input type="text" data-t="timelog" data-id="${esc(x.id)}" data-c="name" maxlength="120" aria-label="What" value="${esc(x.name)}"><input type="date" data-t="timelog" data-id="${esc(x.id)}" data-c="date" aria-label="Date" value="${esc(x.date)}" max="${key(nowDay())}"><span class="nb"><input type="number" min="0" max="1440" style="width:78px" data-t="timelog" data-id="${esc(x.id)}" data-c="minutes" aria-label="Minutes" value="${esc(x.minutes)}"> min</span><select data-t="timelog" data-id="${esc(x.id)}" data-c="goal" aria-label="Goal" style="max-width:170px">${opt(gs.map(g=>[g.id,g.name]),x.goal,"No goal")}</select>${xBtn("timelog",x)}</div>`).join("")||none("No focus time yet. Start the timer from a task, or add time here."),{tab:"Records",foot:`<form class="addf" data-form="focusadd"><input type="text" name="n" maxlength="120" placeholder="Add time you spent" aria-label="What" required><input type="number" name="m" min="1" max="1440" placeholder="Minutes" aria-label="Minutes" style="width:100px" required><input type="date" name="d" aria-label="Date" value="${key(nowDay())}" max="${key(nowDay())}" required><button class="btn">Add</button></form>`})
 +C("c4","Totals",`<div class="big">${dur(wk)||"0 min"}</div><p class="sub">in the last 7 days</p>${Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([n,m])=>R(esc(n),dur(m))).join("")}`,{tab:"Totals"})]};
FORM.focusadd=async f=>{const d=parse(f.d.value),m=Math.round(+f.m.value);if(!d||d>nowDay())throw Error("Choose today or an earlier date.");if(!(m>=1&&m<=1440))throw Error("Enter 1 to 1440 minutes.");Store.add("timelog",{date:key(d),minutes:m,name:f.n.value.trim()||"Focus",task:"",goal:""});toast("Added "+dur(m))};

/* ===== Body: weight and waist over time ===== */
const bodyRows=f=>Store.rows("body").filter(x=>parse(x.date)&&(!f||+x[f]>0)).sort((a,b)=>a.date<b.date?-1:1);
// Change a week, from a straight line through the last 28 days
function perWeek(f){const l=bodyRows(f).filter(x=>gap(parse(x.date),nowDay())<=28);if(l.length<4)return null;const p=l.map(x=>[gap(parse(l[0].date),parse(x.date)),+x[f]]),n=p.length,sp=p[n-1][0];if(sp<14)return null;const mx=p.reduce((s,q)=>s+q[0],0)/n,my=p.reduce((s,q)=>s+q[1],0)/n;return 7*p.reduce((s,q)=>s+(q[0]-mx)*(q[1]-my),0)/p.reduce((s,q)=>s+(q[0]-mx)**2,0)}
function lineChart(l,f,unit,goal){
 if(l.length<2)return none(l.length?"Add one more entry to see the line.":"No entries yet.");
 const W=340,H=230,L=40,B=26,v=l.map(x=>+x[f]).concat(+goal>0?[+goal]:[]);let lo=Math.min(...v),hi=Math.max(...v);const pad=Math.max(.5,(hi-lo)*.12);lo-=pad;hi+=pad;const d0=parse(l[0].date),sp=Math.max(1,gap(d0,parse(l[l.length-1].date))),X=x=>L+(W-L-40)*gap(d0,parse(x.date))/sp,Y=n=>10+(H-B-10)*(hi-n)/(hi-lo),avg=l.map((y,i)=>{const s=l.slice(0,i+1).filter(x=>gap(parse(x.date),parse(y.date))<10);return s.reduce((a,x)=>a+ +x[f],0)/s.length}),z=l[l.length-1],tk=[0,1,2,3].map(i=>lo+(hi-lo)*(i+.5)/4);
 return`<svg class="lc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${unit}: from ${num(+l[0][f])} on ${show(d0)} to ${num(+z[f])} on ${show(parse(z.date))}">${tk.map(t=>`<path d="M${L} ${Y(t).toFixed(1)}H${W-40}" class="gr"/><text x="${L-7}" y="${(Y(t)+4).toFixed(1)}" text-anchor="end">${t.toFixed(1)}</text>`).join("")}${+goal>0?`<path d="M${L} ${Y(+goal).toFixed(1)}H${W-40}" class="gl2"/><text x="${W-36}" y="${(Y(+goal)+4).toFixed(1)}">Goal</text>`:""}<polyline points="${l.map((x,i)=>X(x).toFixed(1)+","+Y(avg[i]).toFixed(1)).join(" ")}" class="ln3"/>${l.map(x=>`<circle cx="${X(x).toFixed(1)}" cy="${Y(+x[f]).toFixed(1)}" r="3.4"><title>${show(parse(x.date))}: ${num(+x[f])} ${unit}</title></circle>`).join("")}<text x="${L}" y="${H-5}">${show(d0,{day:"numeric",month:"short"})}</text><text x="${W-40}" y="${H-5}" text-anchor="end">${show(parse(z.date),{day:"numeric",month:"short"})}</text></svg>`}
VIEW.Body=()=>{
 const w=bodyRows("weight"),s=bodyRows("waist"),card=(t,l,f,u)=>{const r=perWeek(f),z=l[l.length-1],g=+ans(f+"goal")||0,c=z?+z[f]-+l[0][f]:0;return C("c4 bdy",t,(z?`<div class="big">${num(+z[f])}<small style="font-size:14px"> ${u}</small></div><p class="sub">${l.length>1?(c?`${num(Math.abs(c))} ${u} ${c<0?"less":"more"} than on ${show(parse(l[0].date),{day:"numeric",month:"short"})}`:"Same as at the start")+(r===null?"":`. Now ${Math.abs(r)<.05?"steady":num(Math.round(Math.abs(r)*10)/10)+" "+u+(r<0?" down":" up")+" a week"}`)+".":"First entry."}</p>`:"")+(f==="weight"&&r!==null&&r<-1?`<div class="warn">You are losing more than about 1 kg a week. That can cost muscle. Eat enough protein and talk to a doctor.</div>`:"")+lineChart(l,f,u,g)+`<label class="f" style="font-size:13px;margin-top:8px">Goal <input type="number" step="any" min="0" style="width:84px" data-act2="bgoal" data-v="${f}" aria-label="${t} goal" value="${g||""}"> ${u}</label>`,{tab:t})};
 return["minmax(0,1fr)",card("Weight",w,"weight","kg")+card("Waist",s,"waist","cm")+C("c4","Entries",`<p class="sub">Weigh at the same time of day, for example once a week after Fajr. If you weigh every day, the line smooths the last 10 days.</p>`+(bodyRows().reverse().slice(0,80).map(x=>`<div class="it"><span>${show(parse(x.date),{weekday:"short",day:"numeric",month:"short",year:"numeric"})}<small>${[+x.weight?num(+x.weight)+" kg":"",+x.waist?num(+x.waist)+" cm":""].filter(Boolean).join(" · ")}</small></span>${xBtn("body",x)}</div>`).join("")||none("Add your first entry below.")),{tab:"Entries",foot:`${S.err.form?`<p class="err">${esc(S.err.form)}</p>`:""}<form class="addf bdf" data-form="body"><input type="number" name="w" step="any" placeholder="Weight kg" aria-label="Weight in kg"><input type="number" name="s" step="any" placeholder="Waist cm" aria-label="Waist in cm"><input type="date" name="d" aria-label="Date" value="${key(nowDay())}" max="${key(nowDay())}" required><button class="btn">Add</button></form>`})]};
FORM.body=async f=>{const w=+f.w.value||0,s=+f.s.value||0,d=parse(f.d.value);if(!w&&!s)throw Error("Enter a weight, a waist, or both.");if(w&&(w<20||w>300))throw Error("Weight must be between 20 and 300 kg.");if(s&&(s<30||s>250))throw Error("Waist must be between 30 and 250 cm.");if(!d||d>nowDay())throw Error("Choose today or an earlier date.");const o=Store.rows("body").find(x=>x.date===key(d)),v={name:"Entry of "+show(d,{day:"numeric",month:"short"}),date:key(d),...(w?{weight:w}:{}),...(s?{waist:s}:{})};o?Store.set("body",o.id,v):Store.add("body",v);toast("Saved for "+show(d,{day:"numeric",month:"short"}))};
const bodyLine=a=>{const l=bodyRows("weight"),e=key(plus(a,6)),i=l.filter(x=>x.date<=e&&x.date>=key(a)).pop(),p=l.filter(x=>x.date<key(a)).pop();return i?`<h5>Weight</h5>`+R(num(+i.weight)+" kg",p?(c=>c?num(Math.abs(c))+(c<0?" kg less":" kg more"):"No change")(+i.weight-+p.weight):""):""};

/* ===== Hijri date and expected days. Worked out from the Saudi calendar, moved by the chosen number of days ===== */
const HMON=["Muharram","Safar","Rabi ul-Awwal","Rabi us-Sani","Jumada ul-Ula","Jumada us-Sani","Rajab","Shaban","Ramazan","Shawwal","Zilqad","Zilhaj"];
let hf=null;try{hf=new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn",{year:"numeric",month:"numeric",day:"numeric"});if(hf.resolvedOptions().calendar!=="islamic-umalqura")hf=null}catch(e){}
const hijriOn=()=>!!hf&&(hasNamaz()||arr(ans("fasting")).some(x=>x==="Ramazan"));
const hlag=()=>{const i=HLAG.indexOf(ans("hijri"));if(i>=0)return i;const c=cityAt(ans("city"));return c&&c[2]&&c[2]!=="Asia/Kolkata"?0:1};
function hijri(d){const p={};hf.formatToParts(plus(d,-hlag())).forEach(x=>p[x.type]=parseInt(x.value));return{y:p.year,m:p.month,d:p.day}}
const hijriText=d=>{const h=hijri(d);return`${h.d} ${HMON[h.m-1]} ${h.y}`};
let isl={k:""};
// Ramazan, both Eids and the three days after Eid ul-Adha, for the whole plan
function islamicAll(){
 const k=[key(planStart()),key(end()),hlag()].join();if(isl.k===k)return isl.L;const L=[];let r=null;
 for(let d=plus(planStart(),-31);d<=end();d=plus(d,1)){const h=hijri(d);if(h.d>10&&!(h.m===8&&h.d>28))continue;
  if(h.m===9&&h.d===1)r=d;else if(h.m===10&&h.d===1){if(r)L.push({type:"Ramazan",name:"Ramazan "+d.getFullYear(),d:r,to:plus(d,-1)});L.push({type:"Eid",name:"Eid ul-Fitr "+d.getFullYear(),d,to:d});r=null}
  else if(h.m===12&&h.d===10)L.push({type:"Eid",name:"Eid ul-Adha "+d.getFullYear(),d,to:d},{type:"Other",name:"Days after Eid ul-Adha "+d.getFullYear(),d:plus(d,1),to:plus(d,3),extra:{fasting:"No"}})}
 isl={k,L:L.filter(e=>e.to>=planStart()&&e.d<=end()).map(e=>({...e,d:e.d<planStart()?planStart():e.d,to:e.to>end()?end():e.to}))};return isl.L}
const nextIslamic=()=>islamicAll().filter(e=>e.to>=nowDay());
const hasIslamic=e=>T("special").some(s=>parse(s.from)&&(s.type===e.type||s.name===e.name)&&Math.abs(gap(parse(s.from),e.d))<=6&&(e.type!=="Other"||s.name===e.name));
function islamicDates(){if(!hijriOn())return"";const L=nextIslamic().filter(e=>!hasIslamic(e));if(!L.length)return"";const f=e=>show(e.d,{day:"numeric",month:"short",year:"numeric"})+(e.to>e.d?" to "+show(e.to,{day:"numeric",month:"short"}):"");
 return`<div class="warn isl"><b>Expected dates</b> <span>They can move by a day when the moon is sighted. Correct them then.</span>${L.slice(0,4).map(e=>`<div class="it"><span>${e.name}<small>${f(e)}</small></span><button type="button" class="btn2" data-act="addisl" data-v="${e.name}">Add</button></div>`).join("")}${L.length>4?`<button type="button" class="link" data-act="addisl" data-v="all">Add all ${L.length} until the plan ends</button>`:""}</div>`}

/* ===== Keyboard: the cursor moves into a panel, stays there, and returns afterwards ===== */
let pf={};
function panelFocus(fk){
 const p=$(".app>.ed"),k=S.edit||S.ci||S.tg||(p&&S.oi)||null;
 if(p){$$(".app>*").forEach(e=>{if(!e.matches(".sheet,.ed"))e.inert=true});p.tabIndex=-1;if(!pf.k)pf={k,back:fk};if(!p.contains(document.activeElement)&&!S.edit)p.focus({preventScroll:true})}
 else if(pf.k){const e=pf.back&&$(pf.back);pf={};if(e)e.focus({preventScroll:true})}}
// Tab goes round inside an open panel
document.addEventListener("keydown",e=>{if(e.key!=="Tab"||!$("#picker").hidden)return;const p=$(".app>.ed");if(!p)return;const l=$$("button,input,select,textarea",p).filter(x=>!x.disabled&&x.tabIndex>=0&&x.checkVisibility());if(!l.length)return;const a=document.activeElement,i=l.indexOf(a);if(e.shiftKey?i<=0:i===l.length-1||!p.contains(a)){e.preventDefault();l[e.shiftKey?l.length-1:0].focus()}});

Object.assign(ACT,{
 chask(v){goPage("Dashboard");S.mode="Day";S.sel=today();S.oi="c"+v;S.chf=1},
 chgo(v){const c=Store.get("challenges",v),m=chMiss(c);Store.set("challenges",v,{okmiss:m[m.length-1]||""});toast("The count continues. Missed days stay visible.")},
 chday(v){S.oi=null;S.chf=0;S.sel=parse(v);S.mode="Day";toast("Tick what you did on this day.")},
 chrestart(v){
  const c=Store.get("challenges",v),t=key(nowDay()),{id,user,created,updated,deleted,ended,was,okmiss,...o}=c,l=dayLog(t),m=chMiss(c).length,keep=JSON.stringify(l);
  const u=Store.add("unfinished",{name:c.name,kind:"challenges",progress:`${chDone(c,yest())} of ${+c.days||0} days done, ${m} missed`,reason:"Restarted after a missed day",stopped:t,began:c.start,restarted:t,item:JSON.stringify(o)});
  Store.set("challenges",v,{deleted:new Date().toISOString(),ended:t});const n=Store.add("challenges",{...o,start:t});
  Object.keys(l).forEach(k=>{if(k.includes(v)){l[k.replace(v,n.id)]=l[k];delete l[k]}});Store.save();S.oi="c"+n.id;
  toast(`${c.name} starts again today. The first attempt is kept in Unfinished.`,()=>{Store.db.rows.unfinished=Store.db.rows.unfinished.filter(x=>x!==u);Store.db.rows.challenges=Store.db.rows.challenges.filter(x=>x!==n);Store.set("challenges",v,{deleted:"",ended:""});Store.db.log[me.id][t]=JSON.parse(keep);S.oi=null;Store.save()})},
 addisl(v){const L=nextIslamic().filter(e=>!hasIslamic(e)&&(v==="all"||e.name===v)),a=L.map(e=>Store.add("special",{name:e.name,type:e.type,...TYPES_SP[e.type],...(e.extra||{}),from:key(e.d),to:key(e.to),sure:"Expected"}));toast(plural(a.length,"date")+" added",()=>{Store.db.rows.special=Store.db.rows.special.filter(x=>!a.includes(x));Store.save()})}});
document.addEventListener("change",e=>{const t=e.target,d=t.dataset;if(d.act2==="bgoal"){setAns(d.v+"goal",Math.max(0,+t.value||0)||"");later()}});
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}

/* ===== Living banner: sky, sun and moon follow the day's own prayer times ===== */
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),mixC=(a,b,k)=>{const x=hexRgb(a),y=hexRgb(b);return"#"+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,"0")).join("")};
const lumC=h=>{const[r,g,b]=hexRgb(h).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
// top, middle, low sky, then far, middle and near hill
const SKY={night:["#0d1f2b","#17343a","#2a4f4a","#1f443c","#15332b","#0d251d"],dawn:["#27405c","#5f6b8a","#d9a58c","#3d5a5c","#27463f","#173229"],rise:["#8fb9c2","#f0d3a8","#f6b872","#7d9a86","#4a7760","#28533f"],day:["#a9d3d6","#d3e8df","#f3f0dc","#9cc4ab","#5f9d7c","#2f7256"],gold:["#a5c8c8","#f3dcae","#f0b55c","#93ab82","#5d865f","#31614a"],set:["#3f4569","#a5636a","#f0a45a","#5e6a66","#3a5a4e","#1d3d31"],dusk:["#1a2f47","#3b4a66","#7c6a72","#2d4748","#1c382f","#11291f"]};
function sunOf(d){
 const P=me?prayers(d):null,Q=P&&prayers(d,true);if(!P)return{F:330,R:405,A:960,M:1095,I:1180};
 return{F:P.Fajr,R:Math.max(P.Fajr+30,2*Q.Zohar-Q.Maghrib),A:P.Asr,M:P.Maghrib,I:Math.max(P.Isha,P.Maghrib+40)}}
function skyAt(t,s){
 t=((t%1440)+1440)%1440;const K=[[-60,"night"],[s.F-25,"night"],[s.F+25,"dawn"],[s.R+8,"rise"],[s.R+75,"day"],[Math.max(s.R+80,s.M-110),"day"],[s.M-35,"gold"],[s.M+8,"set"],[s.I-20,"dusk"],[s.I+20,"night"],[1500,"night"]];
 for(let i=1;i<K.length;i++)if(t<=K[i][0]){const k=Math.max(0,(t-K[i-1][0])/Math.max(1,K[i][0]-K[i-1][0]));return SKY[K[i-1][1]].map((c,j)=>mixC(c,SKY[K[i][1]][j],k))}return SKY.night}
// Loops keep their place when the page is redrawn
const loop=(sec,off=0)=>`animation-duration:${sec}s;animation-delay:-${((performance.now()/1000+off)%sec).toFixed(2)}s`;
const HILL={far:"M0 118C120 84 230 132 350 112S560 66 690 100 900 122 1010 84 1140 78 1200 92V200H0Z",mid:"M0 150C150 118 270 164 420 146S640 118 770 142 960 118 1060 100 1160 92 1200 96V200H0Z",near:"M0 184C180 164 380 192 580 184S800 186 866 172 1016 116 1086 98 1160 94 1200 98V200H0Z"};
const hillY=x=>{const k=Math.min(1,Math.max(0,(x-826)/270));return 180-83*(k*k*(3-2*k))};
const CLOUD='<svg viewBox="0 0 120 40" width="120" height="40" aria-hidden="true"><path d="M18 36a13 13 0 010-26 11 11 0 0113 1A20 20 0 0169 9a16 16 0 0128 5 11 11 0 013 22z" fill="#fff"/></svg>';
function stars(n,seed){let x=seed,o="";const r=()=>(x=(x*16807)%2147483647)/2147483647;for(let i=0;i<n;i++)o+=`<circle cx="${(r()*1200).toFixed(0)}" cy="${(r()*105).toFixed(0)}" r="${(.7+r()*1.1).toFixed(1)}"/>`;return`<svg viewBox="0 0 1200 200" preserveAspectRatio="xMaxYMax slice" fill="#fff6dd">${o}</svg>`}
const STARS=[stars(34,71),stars(30,933),stars(26,4177)];
// One step for each thing planned today. A step lights up when something is done
function stepsSvg(done,all,c,dark){
 const n=all?Math.min(16,Math.max(all,1)):0,lit=all?done===all?n:Math.min(n-1,Math.floor(n*done/all+1e-9)):0;let o="";
 for(let i=0;i<n;i++){const x=842+(242/n)*(i+.5),y=hillY(x)-2,w=Math.min(26,224/n),on=i<lit;o+=`<g class="stp ${on?"lit":""}" data-n="${i}"><rect x="${(x-w/2).toFixed(1)}" y="${(y-1).toFixed(1)}" width="${w.toFixed(1)}" height="6" rx="2.6" fill="${on?"#ffd98a":mixC(c[5],"#ffffff",dark?.22:.42)}"/>${on?`<circle cx="${x.toFixed(1)}" cy="${(y-4).toFixed(1)}" r="9" fill="#ffc95c" opacity=".3"/><circle cx="${x.toFixed(1)}" cy="${(y-5).toFixed(1)}" r="2.9" fill="#fff0c4"/>`:""}</g>`}
 const f=all&&done===all;return{lit,n,svg:o+`<g transform="translate(-22)"><path d="M1126 97V77l14-11 14 11v20z" fill="${mixC(c[5],"#fff3dc",dark?.16:.78)}"/><path d="M1121 79l19-15 19 15" fill="none" stroke="${dark?"#c98a3a":"#a5612a"}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="1136" y="83" width="8" height="14" rx="1.5" fill="${dark||f?"#ffd98a":c[4]}"/><path d="M1168 96V58" stroke="${dark?"#d9e6df":"#2b3a33"}" stroke-width="2.4" stroke-linecap="round"/><path class="flag" d="M1169 59l19 6-19 7z" fill="${f?"#ffc24a":"#e0a43a"}" opacity="${f?1:.75}"/></g>`}}
const MASJID=c=>`<g fill="${c}"><path d="M694 104V84h46v20zM700 85c0-13 17-14 17-22 0 8 17 9 17 22z"/><path d="M682 106V66l3.500-7 3.500 7v40zM745 106V66l3.500-7 3.500 7v40z"/></g>`;
function moonPath(r,k){k=Math.min(1,Math.max(0,k));if(k<=.01)return"";if(k>=.99)return`M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;return`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${(Math.abs(1-2*k)*r).toFixed(2)} ${r} 0 0 ${k<.5?0:1} 0 ${-r}Z`}
const nextPr=(d,L,m)=>{const n=L.find(x=>x.c==="pr"&&x.t>m);if(n)return[n.a,n.t-m];const f=dayPlan(plus(d,1)).find(x=>x.c==="pr");return f?[f.a,1440-m+f.t]:null};
function heroText(d,L){
 const n=nowDay(),isT=key(d)===key(n),m=nowMin(),h=new Date().getHours();
 if(!isT&&live())return[show(d,{weekday:"long"}),show(d,{day:"numeric",month:"long",year:"numeric"})];
 const hi=`Good ${h<4?"evening":h<12?"morning":h<17?"afternoon":"evening"}, ${me.name.split(" ")[0]}`;
 if(!live())return[hi,`Your plan starts in ${plural(gap(n,start()),"day")}`];
 const P=L.P,p=nextPr(d,L,m);
 if(P&&fastOn(d)&&m<P.Fajr)return[hi,`Sehri ends in ${dur(P.Fajr-m)}`];
 if(P&&fastOn(d)&&m>=P.Asr&&m<P.Maghrib)return[hi,`Iftari in ${dur(P.Maghrib-m)}`];
 if(p)return[hi,`${p[0]} in ${dur(p[1])}`];
 const x=L.find(y=>y.t>m);return[hi,x?`${x.a} in ${dur(x.t-m)}`:L.length?"The day is almost done":"One step at a time"]}
function scene(d,L){
 const isT=key(d)===key(nowDay())||!live(),m=isT?nowMin():600,s=sunOf(isT?nowDay():d),c=skyAt(m,s),day=m>=s.R-6&&m<=s.M+6,k=day?(m-s.R)/(s.M-s.R):((m-s.M+1440)%1440)/((s.R-s.M+1440)%1440);
 const bg=mixC(c[0],c[1],.45),wh=lumC(bg)<.24,dark=lumC(c[1])<.16,[a,b]=heroText(d,L),[dn,al]=live()?dayCount(d):[0,0],st=stepsSvg(dn,al,c,dark),kk=Math.min(1,Math.max(0,k)),nt=dark?Math.min(1,(.16-lumC(c[1]))/.08):0;
 return`<div class="scn ${wh?"wh":"ik"}" style="background:linear-gradient(180deg,${c[0]},${c[1]} 52%,${c[2]} 88%)">
 ${nt?`<div class="stz" style="opacity:${nt.toFixed(2)}">${STARS.map((x,i)=>`<i style="${loop(4+i*1.7,i)}">${x}</i>`).join("")}<b class="sht" style="${loop(19)}"></b></div>`:""}
 <div class="orb" data-k="${kk.toFixed(3)}" style="left:${(44+36*kk).toFixed(1)}%;top:${(day?90-68*Math.sin(Math.PI*kk):78-56*Math.sin(Math.PI*kk)).toFixed(0)}px">${day?`<i class="ray" style="${loop(7)}"></i><u class="sun"></u>`:`<svg viewBox="-24 -24 48 48" width="44" height="44" aria-hidden="true"><circle r="22" fill="#ffe9b8" opacity=".14"/><path d="${moonPath(14,hijriOn()?(1-Math.cos(2*Math.PI*hijri(d).d/29.5))/2:.7)}" fill="#ffefc9" transform="rotate(-24)"/></svg>`}</div>
 <div class="cld" style="opacity:${dark?.13:.8}">${[[8,95,.9],[30,140,.62],[48,118,.45]].map(([t,q,z],i)=>`<i style="top:${t}px;${loop(q,i*47)}"><span style="transform:scale(${z})">${CLOUD}</span></i>`).join("")}</div>
 ${day?`<div class="brd" style="${loop(46,8)}"><svg viewBox="0 0 70 30" width="70" height="30" fill="none" stroke="${mixC(c[5],"#000000",.15)}" stroke-width="1.800" stroke-linecap="round" aria-hidden="true"><path d="M4 12q5-6 9 0q4-6 9 0M30 22q4-5 7 0q4-5 7 0M46 8q4-5 7 0q4-5 7 0"/></svg></div>`:""}
 <div class="scr"></div>${[["far",3,3,(hasNamaz()?MASJID(mixC(c[3],c[4],.35)):"")],["mid",4,7,""],["near",5,12,st.svg]].map(([n,i,z,x])=>`<div class="hl" data-z="${z}"><svg viewBox="0 0 1200 200" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${n==="far"?x:""}<path d="${HILL[n]}" fill="${c[i]}"/>${n==="near"?x:""}</svg></div>`).join("")}
 <div class="htx"><h2>${esc(a)}</h2><p>${esc(b)}</p></div>${al?`<div class="hst"><span>${st.lit===st.n?"Every step is lit":`${dn} of ${al} done`}</span></div>`:""}</div>`}

/* ===== The day as a coloured strip, dawn to night ===== */
function dayStrip(d,L){
 if(L.length<2)return"";const isT=live()&&key(d)===key(nowDay()),m=nowMin(),s=sunOf(d),a=L[0].t-25,z=Math.max(...L.map(x=>x.t+x.len))+25,X=t=>100*(t-a)/(z-a),W=innerWidth<761?880:Math.min(1400,innerWidth)-300,px=n=>n/(z-a)*W;
 const w0=L.find(x=>x.a==="Work starts"),w1=L.find(x=>/^Work ends/.test(x.a)),B=L.filter(x=>x.len&&x.c!=="pr"&&x!==w1).map(x=>({n:x.a,t:x.t,l:x.len,k:x.kind,id:x.id,dn:x.done}));
 if(w0&&w1&&w1.t>w0.t)B.push({n:"Work",t:w0.t,l:w1.t-w0.t,k:"Work"});if(w1&&w1.len)B.push({n:"Travel home",t:w1.t,l:w1.len,k:"Fixed"});B.sort((p,q)=>p.t-q.t);
 const say=x=>`${x.n}, ${clock(x.t)}${x.l?" to "+clock(x.t+x.l)+", "+dur(x.l):""}`,cur=B.filter(x=>m>=x.t&&m<x.t+x.l).pop();
 // Prayer names come first; wake-up and sleep only where there is room, and times only where they fit
 const N=[];L.filter(x=>x.c==="pr").concat(L.filter(x=>x.a==="Wake up"||x.a==="Sleep")).forEach(x=>{if(!N.some(y=>px(Math.abs(y.t-x.t))<(x.c==="pr"?52:100)))N.push(x)});N.sort((p,q)=>p.t-q.t);
 const labs=N.map((x,i)=>{const near=[N[i-1],N[i+1]].filter(Boolean).some(y=>px(Math.abs(y.t-x.t))<112),p=X(x.t);return`<span class="${x.c} ${px(x.t-a)<56?"lf":px(z-x.t)<56?"rt":""}" style="left:${p.toFixed(2)}%"><b>${esc(x.a)}</b>${near?"":" "+clock(x.t)}</span>`}).join("");
 return`<div class="dsw"><div class="ds" data-a="${a}" data-z="${z}" ${isT?`data-now="${X(m).toFixed(2)}"`:""}><div class="dsb" style="background:linear-gradient(90deg,${Array.from({length:19},(_,i)=>{const t=a+(z-a)*i/18,c=skyAt(t,s);return mixC(c[1],c[2],.25)}).join(",")})">
 ${isT?`<i class="gone" style="width:${Math.min(100,Math.max(0,X(m)))}%"></i>`:""}
 ${L.filter(x=>x.c==="pr").map(x=>`<i class="pk1" style="left:${X(x.t).toFixed(2)}%"></i>`).join("")}
 ${B.map(x=>`<button type="button" class="dc ${x.k==="Work"?"wk1":x.id?"tk"+(x.dn?" dn":""):""} ${isT&&x===cur?"on":""}" ${x.id?`data-act="edit" data-v="${esc(x.id)}" data-id="${esc(x.id)}" data-n="${esc(x.n)}"`:`data-act="strp" data-v="${esc(say(x))}"`} title="${esc(say(x))}${x.id?". Drag to move, click to edit":""}" aria-label="${esc(say(x))}" style="left:${X(x.t).toFixed(2)}%;width:${(100*x.l/(z-a)).toFixed(2)}%">${px(x.l)>=(x.id?90:44)?esc(x.n):x.id&&px(x.l)>=24?esc(x.n.split(" ")[0]):""}</button>`).join("")}
 ${isT&&m>=a&&m<=z?`<i class="nw" style="left:${X(m).toFixed(2)}%"></i>`:""}</div>
 <div class="dsl">${labs}</div></div></div><p class="dsr" id="dsr" aria-live="polite" hidden></p>`}
const heroCard=(d,L)=>`<section class="clay c12 hero" id="hero" data-tab="Tracker"><div id="scn">${scene(d,L)}</div><div id="dst">${dayStrip(d,L)}</div><div id="ptray">${planTray(d,L)}</div><div class="hft">${heroFoot(d,L)}</div></section>`;

/* ===== Water: a glass that fills. It uses the same figure as the water habit and 75 Hard ===== */
function waterLeaf(d){const l=leaves(d).filter(x=>x.same==="water"&&x.q),x=l.find(y=>y.q.unit==="L")||l[0];if(x)return x;const g=+ans("water")||0;return g?{id:"water",name:"Water",own:1,q:{goal:g,unit:"L"}}:null}
const waterOn=(d,x)=>x.own?+logAt(d).nwater||0:has(seeLog(d),x);
const pours=()=>arr(logAt(nowDay()).wt).map(s=>s.split("|").map(Number));
const lastHour=()=>{const m=nowMin();return pours().filter(p=>p[0]>m-60&&p[0]<=m)};
// The time of each glass is kept for today, so the pace can be checked
function notePour(d,x,by){
 if(!x||!x.q||x.q.unit!=="L"||key(d)!==key(nowDay())||!by)return;const l=dayLog(key(d)),w=arr(l.wt).slice();
 if(by>0)w.push(nowMin()+"|"+by);else{let r=-by;while(r>.001&&w.length){const[m,q]=w.pop().split("|").map(Number);if(q>r+.001)w.push(m+"|"+num(q-r));r-=q}}
 if(w.length)l.wt=w.slice(-60);else delete l.wt;Store.save()}
function pour(d,by){const x=waterLeaf(d);if(!x||!canTick(d))return;const o=waterOn(d,x),n=Math.max(0,Math.round((o+by)*100)/100);if(x.own){const l=dayLog(key(d));if(n)l.nwater=n;else delete l.nwater;Store.save()}else setLeaf(d,x.id,n);notePour(d,x,n-o)}
function waterNote(d,x,v,L){
 const isT=key(d)===key(nowDay()),lim=+ans("waterlimit")||.7,m=nowMin(),W=water(d,L);
 if(x.q.unit==="L"&&isT){const h=lastHour(),s=h.reduce((a,p)=>a+p[1],0);if(s>lim+.001){let r=s,t=m;for(const p of h){r-=p[1];t=p[0]+60;if(r+.25<=lim+.001)break}return["warn",`${num(s)} L in the last hour is above your limit of ${num(lim)} L. Have the next glass after ${clock(t)}.`]}}
 if(v>=x.q.goal)return["ok","Goal reached for this day."];
 if(isT&&L.P&&fastOn(d)&&m>=L.P.Fajr&&m<L.P.Maghrib)return["",`Fasting until ${clock(L.P.Maghrib)}. You can still add what you drank at Sehri.`];
 if(W&&!W.ok)return["",`About ${litre(W.fits)} fits this day at ${num(W.lim)} L an hour.`];
 return["",`${num(x.q.goal-v)} ${x.q.unit} to go.`]}
const PITCHER='<svg viewBox="0 0 70 60" width="70" height="60" aria-hidden="true"><path d="M20 14c4 8-8 14-8 26 0 10 8 15 20 15s20-5 20-15c0-12-12-18-8-26z" fill="#e0a43a"/><path d="M20 14L8 7c6-3 14-3 18-3h16c4 0 4 6 2 10z" fill="#ecc06a"/><path d="M46 16c14-4 20 6 16 14s-9 9-11 10" fill="none" stroke="#c98a1f" stroke-width="4.500" stroke-linecap="round"/><path d="M19 32c-2 6-1 12 4 16" fill="none" stroke="#fff3d6" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>';
const WAVE='<svg viewBox="0 0 240 14" preserveAspectRatio="none"><path d="M0 7C20 0 40 0 60 7S100 14 120 7 160 0 180 7 220 14 240 7V14H0Z"/></svg>';
function waterCard(d,L){
 const x=waterLeaf(d),can=canTick(d);if(!x)return C("wtr","Water",`<div class="wtw" style="opacity:.78"><div class="gls" aria-hidden="true" style="width:74px;height:94px"><svg class="gout" viewBox="0 0 100 124"><path d="M5 4l9 108q1 8 9 8h54q8 0 9-8l9-108"/><path d="M12.5 34h9M14.7 60h9M16.9 86h9" class="tk"/></svg></div><div class="wtr1"><p class="empty" style="padding:0">${toSet(6,"Set a daily water goal")} to fill your glass and track your hourly pace.</p></div></div>`,{tab:"Health"});
 const v=waterOn(d,x),u=x.q.unit,p=Math.min(1,v/x.q.goal),st=u==="L"?[.25,.5]:[1],[c,t]=waterNote(d,x,v,L),bt=(n,h,cls)=>`<button type="button" class="${cls}" data-act="pour" data-v="${key(d)}" data-d="${n}" ${can?"":"disabled"} aria-label="${n>0?"Add":"Take away"} ${Math.abs(n)} ${u}">${h}</button>`;
 return C("wtr","Water",`<div class="wtw"><div class="gls" id="gls" data-p="${p.toFixed(3)}" role="img" aria-label="${num(v)} of ${num(x.q.goal)} ${u}"><div class="gin"><div class="wat" style="transform:translateY(${(100-92*p).toFixed(1)}%)"><i class="w1" style="${loop(5)}">${WAVE}</i><i class="w2" style="${loop(3.6)}">${WAVE}</i><b></b></div></div><svg class="gout" viewBox="0 0 100 124" aria-hidden="true"><path d="M5 4l9 108q1 8 9 8h54q8 0 9-8l9-108" /><path d="M12.500 34h9M14.700 60h9M16.900 86h9" class="tk"/></svg><div class="ptc" hidden>${PITCHER}</div><div class="stm" hidden></div></div>
 <div class="wtr1"><div class="big"><span id="wnum" data-v="${v}">${num(v)}</span><small> of ${num(x.q.goal)} ${u}</small></div><p class="wn ${c}" role="status">${esc(t)}</p><div class="wbt">${bt(-st[0],"−","round")}${bt(st[0],u==="L"?"+ 250 ml":"+ 1","btn")}${st[1]?bt(st[1],"+ 500 ml","btn2"):""}</div></div></div>`,{tab:"Health",tag:`<span class="tag">${Math.round(100*v/x.q.goal)}%</span>`})}

/* ===== Sleep: drag the moon. A full moon is a full night ===== */
const SMAX=12,sleepGoal=()=>+ans("sleep")||8,sleepOf=d=>{const v=+logAt(d).sleep;return v>0?v:0},hm=h=>dur(h*60);
const sAng=h=>Math.PI*(1-h/SMAX),sXY=h=>[130+100*Math.cos(sAng(h)),122-100*Math.sin(sAng(h))];
const sArc=h=>{const[x,y]=sXY(h);return`M30 122A100 100 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`};
const sleepSay=v=>{const g=sleepGoal(),n=g-v;return n<=.01?n<-.01?`${hm(-n)} more than your goal`:"A full night":`${hm(n)} short of ${hm(g)}`};
function sleepCard(d){
 const can=canTick(d),v=sleepOf(d),g=sleepGoal(),pl=dayPlan(plus(d,-1)).sleep,plan=pl?Math.round(pl/15)/4:0,at=v||0,[x,y]=sXY(at),[gx,gy]=sXY(Math.min(SMAX,g)),ds=[6,5,4,3,2,1,0].map(n=>plus(d,-n)).filter(q=>q>=start()),l=ds.map(sleepOf).filter(Boolean);
 return C("slp","Sleep",`<svg id="sdial" class="${v?"":"nov"}" viewBox="0 0 260 138" data-h="${at}" data-v="${key(d)}" role="slider" tabindex="${can?0:-1}" aria-label="Hours slept in the night before ${show(d)}" aria-valuemin="0" aria-valuemax="${SMAX}" aria-valuenow="${v||0}" aria-valuetext="${v?hm(v):"Not recorded"}" ${can?"":'aria-disabled="true"'}><g class="sst" fill="#fff2cf"><circle cx="70" cy="66" r="1.300"/><circle cx="196" cy="58" r="1.500"/><circle cx="104" cy="50" r="1"/><circle cx="166" cy="78" r="1"/><circle cx="16" cy="40" r="1.200"/><circle cx="246" cy="34" r="1.300"/></g><path class="st0" d="${sArc(SMAX-.001)}"/><path class="st1" d="${sArc(at)}"/><circle class="sgl" cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="3.500"/><text x="130" y="100" class="shr">${v?hm(v):"–"}</text><text x="130" y="122" class="ssb">${v?sleepSay(v):can?"Drag the moon":"Not recorded"}</text><g class="mn" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="21" fill="#ffe9b8" opacity=".16"/><circle r="14" fill="#54776b"/><path d="${moonPath(14,at/g)}" fill="#ffefc9"/></g></svg>
 <div class="s7">${ds.map(q=>{const h=sleepOf(q);return`<span title="${show(q)}: ${h?hm(h):"not recorded"}"><svg viewBox="-10 -10 20 20" width="20" height="20" role="img" aria-label="${show(q,{weekday:"long"})}: ${h?hm(h):"not recorded"}"><circle r="8" class="${h?"m0":"mx"}"/><path d="${h?moonPath(8,h/g):""}" fill="#ffefc9"/></svg><small>${show(q,{weekday:"short"}).slice(0,2)}</small></span>`}).join("")}<em>${l.length?(()=>{const debt=Math.max(0,l.reduce((s,h)=>s+(g-h),0));return`Average<b>${hm(l.reduce((a,b)=>a+b,0)/l.length)}</b><small style="color:${debt>.5?"#f3d596":"#93e3c0"}">${debt>.25?`${hm(debt)} debt`:"No debt ✓"}</small>`})():""}</em></div>
 ${can&&(v||plan)?`<div class="sac">${v?`<button type="button" class="link" data-act="slept" data-v="0">Clear</button>`:`<button type="button" class="link" data-act="slept" data-v="${plan}">As planned: ${hm(plan)}</button>`}</div>`:""}`,{tab:"Health",tag:'<span class="tag">Last night</span>'})}
function setSleep(d,h){if(!canTick(d))return;const l=dayLog(key(d));h=Math.min(SMAX,Math.max(0,Math.round(h*4)/4));if(h)l.sleep=h;else delete l.sleep;Store.save()}
// While dragging only the dial is changed; the page is redrawn on release
function dialTo(e,h){const g=sleepGoal(),[x,y]=sXY(h);e.dataset.h=h;e.classList.remove("nov");$(".st1",e).setAttribute("d",sArc(h));$(".mn",e).setAttribute("transform",`translate(${x} ${y})`);$(".mn path",e).setAttribute("d",moonPath(14,h/g));$(".shr",e).textContent=hm(h);$(".ssb",e).textContent=h?sleepSay(h):"Not recorded"}
let sdrag=null;
const dialAt=(e,ev)=>{const r=e.getBoundingClientRect(),k=r.width/260,a=Math.atan2(122-(ev.clientY-r.top)/k,(ev.clientX-r.left)/k-130);return Math.round(4*SMAX*(1-(a<-Math.PI/2?Math.PI:Math.max(0,a))/Math.PI))/4};
document.addEventListener("pointerdown",ev=>{const e=ev.target.closest&&ev.target.closest("#sdial");if(!e||e.getAttribute("aria-disabled")||!ev.isPrimary)return;const r=e.getBoundingClientRect(),k=r.width/260,q=Math.hypot((ev.clientX-r.left)/k-130,(ev.clientY-r.top)/k-122);if(q<72||q>132)return;ev.preventDefault();sdrag=e;try{e.setPointerCapture(ev.pointerId)}catch(x){}dialTo(e,dialAt(e,ev))});
document.addEventListener("pointermove",ev=>{if(sdrag)dialTo(sdrag,dialAt(sdrag,ev))});
["pointerup","pointercancel"].forEach(n=>document.addEventListener(n,()=>{if(!sdrag)return;const e=sdrag;sdrag=null;if(n==="pointerup")setSleep(parse(e.dataset.v),+e.dataset.h);render()}));
document.addEventListener("keydown",ev=>{const e=ev.target;if(e.id!=="sdial"||e.getAttribute("aria-disabled"))return;const s={ArrowRight:.25,ArrowUp:.25,ArrowLeft:-.25,ArrowDown:-.25,PageUp:1,PageDown:-1}[ev.key];if(!s)return;ev.preventDefault();setSleep(parse(e.dataset.v),+e.dataset.h+(e.classList.contains("nov")?0:s));render()});

/* ===== Movement of the banner, glass and moon. Only moves and fades ===== */
function countTo(e,a,b,ms){const t0=performance.now(),f=t=>{if(!e.isConnected)return;const k=Math.min(1,Math.max(0,(t-t0)/ms)),q=1-(1-k)**3;e.textContent=num(k<1?a+(b-a)*q:b);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function alive(same){
 const v=$("#view"),day=!!me&&S.screen==="app"&&S.page==="Dashboard"&&S.mode==="Day";if(v)v.classList.toggle("dayv",day);if(!day){MO.dk=null;return}
 const k=key(S.sel),fresh1=MO.dk!==k||!same,q=calm(),lit=$$("#hero .stp.lit").length,g=$("#gls"),p=g?+g.dataset.p:0,wn=$("#wnum"),wv=wn?+wn.dataset.v:0,ds=$(".dsw"),nw=$(".ds");
 if(ds&&nw&&nw.dataset.now){if(fresh1)MO.dsx=Math.max(0,nw.scrollWidth*nw.dataset.now/100-ds.clientWidth/2);ds.scrollLeft=MO.dsx||0;ds.onscroll=()=>MO.dsx=ds.scrollLeft}
 if(!q){
  if(fresh1){
   const o=$("#hero .orb"),A=(e,f,t)=>e&&e.animate(f,{easing:EASE,fill:"backwards",...t});
   A(o,[{transform:"translate(-70px,70px)",opacity:0},{transform:"none",opacity:1}],{duration:1300});
   $$("#hero .hl").forEach((e,i)=>A(e,[{transform:`translateY(${26+i*14}px)`},{transform:"none"}],{duration:750+i*90,delay:i*70}));
   A($("#hero .htx"),[{opacity:0,transform:"translateX(-18px)"},{opacity:1,transform:"none"}],{duration:520,delay:160});
   $$("#hero .stp.lit").forEach((e,i)=>A(e,[{opacity:0},{opacity:1}],{duration:260,delay:520+i*70}));
   A($(".dsb"),[{clipPath:"inset(0 100% 0 0 round 13px)"},{clipPath:"inset(0 0 0 0 round 13px)"}],{duration:900,delay:200});
   const a=$("#sdial .st1");if(a){const n=a.getTotalLength();A(a,[{strokeDasharray:`${n} 400`,strokeDashoffset:n},{strokeDasharray:`${n} 400`,strokeDashoffset:0}],{duration:900,delay:300})}
  }else{const nw9=$$("#hero .stp.lit").slice(MO.lit||0),w9=nw9.length?sparkTo(nw9[0]):0;nw9.forEach((e,i)=>e.animate([{opacity:0,transform:"translateY(-22px)"},{opacity:1,transform:"translateY(2px)",offset:.7},{opacity:1,transform:"none"}],{duration:520,delay:w9+i*90,easing:"ease-out",fill:"backwards"}))}
  const from=fresh1?0:MO.wp;
  if(g&&from!==undefined&&from!==p){const up=p>from&&!fresh1&&S.poured;$(".wat",g).animate([{transform:`translateY(${100-92*from}%)`},{transform:`translateY(${100-92*p}%)`}],{duration:up?950:700,delay:up?330:150,easing:"cubic-bezier(.3,.1,.3,1)",fill:"backwards"});countTo(wn,fresh1?0:MO.wv||0,wv,up?1200:800);
   if(up){const j=$(".ptc",g),s=$(".stm",g);j.hidden=s.hidden=false;s.style.height=Math.max(24,96-88*p+38)+"px";
    j.animate([{opacity:0,transform:"translate(16px,-10px) rotate(0)"},{opacity:1,transform:"translate(0,0) rotate(-34deg)",offset:.22},{opacity:1,transform:"translate(0,0) rotate(-38deg)",offset:.72},{opacity:0,transform:"translate(16px,-10px) rotate(0)"}],{duration:1350,easing:"ease-in-out"}).onfinish=()=>j.hidden=true;
    s.animate([{transform:"scaleY(0)",transformOrigin:"top",opacity:1},{transform:"scaleY(1)",transformOrigin:"top",opacity:1,offset:.24},{transform:"scaleY(1)",transformOrigin:"bottom",opacity:1,offset:.76},{transform:"scaleY(0)",transformOrigin:"bottom",opacity:.8}],{duration:900,delay:280,fill:"backwards"}).onfinish=()=>s.hidden=true}}}
 S.poured=0;MO.dk=k;MO.lit=lit;MO.wp=p;MO.wv=wv}
// Hills answer the pointer a little, which gives depth
document.addEventListener("pointermove",e=>{const h=e.pointerType==="mouse"&&e.target.closest&&e.target.closest(".scn");if(!h||calm())return;const r=h.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5;$$(".hl",h).forEach(l=>l.style.transform=`translateX(${(-x*l.dataset.z).toFixed(1)}px)`)});
// Once a minute the sky, the countdown and the line on the strip move on
let heroMin=-1;
function heroTick(){const m=nowMin();if(m===heroMin)return;const first=heroMin<0;heroMin=m;const h=$("#hero");if(first||!h||!me||S.pop||document.hidden||cdrag||sdrag||MO.vt)return;if(key(S.sel)!==key(nowDay())&&live())return;const L=dayPlan(S.sel);$("#scn").innerHTML=scene(S.sel,L);if(!$("#dst").contains(document.activeElement)){$("#dst").innerHTML=dayStrip(S.sel,L);const w=$(".dsw");if(w){w.scrollLeft=MO.dsx||0;w.onscroll=()=>MO.dsx=w.scrollLeft}}if(!$(".hft").contains(document.activeElement))$(".hft").innerHTML=heroFoot(S.sel,L)}
document.addEventListener("visibilitychange",()=>{if(!document.hidden){heroMin=0;heroTick()}});
Object.assign(ACT,{
 pour(v,b){const d=parse(v),by=+b.dataset.d,x=waterLeaf(d),was=(([p,q])=>q&&p===q)(totals(d)),o=x?waterOn(d,x):0;try{navigator.vibrate?.(10)}catch(e){}pour(d,by);S.poured=by>0?1:0;if(x&&o<x.q.goal&&waterOn(d,x)>=x.q.goal)setTimeout(()=>{if(!$("#toast").hidden)return;cheer("#gls",was);if($("#toast").hidden)toast("Water goal reached. Well done!")},1150)},
 slept(v){setSleep(S.sel,+v)},
 strp(v,b){const r=$("#dsr"),same=!r.hidden&&r.textContent===v;$$(".dc.sel").forEach(e=>e.classList.remove("sel"));r.hidden=same;r.textContent=same?"":v;if(!same)b.classList.add("sel");return 1}});

/* ===== Plan my day: tasks get a time in the free part of the day =====
   A task keeps its time in pt (minute), pl (length) and pd (the day it was planned for). Repeating tasks keep the same time every day. */
const TLEN=30,ptOn=(x,k)=>Number.isFinite(x.pt)&&(repeats(x)||x.pd===k),tlen=x=>Math.max(5,+x.pl||TLEN);
function tasksAt(d){const k=key(d),tg=tightOn(d);return T("tasks").filter(x=>x.level==="day"&&ptOn(x,k)&&(!tg||tg.task===x.id)&&(!repeats(x)||repeatOn(x,d)))}
const isToday=d=>key(d)===key(nowDay()),tDone=(x,d)=>repeats(x)?taskDone(x,d):!!x.done;
function toPlan(d){if(tightOn(d)||d<nowDay())return[];const k=key(d);return tasksOn(d).concat(isToday(d)&&live()?T("tasks").filter(x=>x.level==="day"&&!repeats(x)&&!x.done&&x.date<k):[]).filter(x=>!tDone(x,d)&&!ptOn(x,k)).sort((a,b)=>!!b.top-!!a.top||(a.date<b.date?-1:a.date>b.date?1:0))}
function gapsOf(d,L,from,skip){
 const a=Math.max(from,L.wake??480),z=L.bed?L.bed-20:1290,w0=L.find(x=>x.a==="Work starts"),w1=L.find(x=>/^Work ends/.test(x.a)),B=L.filter(x=>x.len&&!(x.id&&skip&&skip.has(x.id))).map(x=>[x.t,x.t+x.len]);
 if(w0&&w1&&ans("planwork")!=="Yes")B.push([w0.t,w1.t]);B.sort((p,q)=>p[0]-q[0]);const G=[];let t=a;B.forEach(([p,q])=>{if(p>t)G.push([t,Math.min(p,z)]);t=Math.max(t,q)});if(t<z)G.push([t,z]);return G.map(([p,q])=>[Math.ceil(p/5)*5,q]).filter(([p,q])=>q-p>=5)}
const soonest=d=>isToday(d)?nowMin()+5:0;
// First free place at or after each wish. Longest wait is the end of the day; what does not fit stays without a time
function fitAll(d,L,want,skip){const G=gapsOf(d,L,soonest(d),skip),ok=[],no=[];want.forEach(([x,t0])=>{let l=tlen(x);const at=()=>G.findIndex(([p,q])=>q-Math.max(p,t0)>=l);let i=at();if(i<0&&!x.pl){l=15;i=at()}if(i<0)return no.push(x);const[p,q]=G[i],t=Math.max(p,t0);G.splice(i,1,...[[p,t],[t+l,q]].filter(([m,n])=>n-m>=5));ok.push([x,t,l<tlen(x)?l:0])});return{ok,no}}
const keepPt=l=>{const o=l.map(x=>[x.id,x.pt??"",x.pd??"",x.pl??""]);return()=>{o.forEach(([i,pt,pd,pl])=>Store.set("tasks",i,{pt,pd,pl}));MO.fly=null}};
const setPt=(x,t,k,l)=>Store.set("tasks",x.id,{pt:t,pd:k,...(l?{pl:l}:{})});
const taskById=id=>T("tasks").find(x=>x.id===id);
function planTray(d,L){
 if(L.length<2&&!toPlan(d).length||d<nowDay())return"";const l=toPlan(d),k=key(d),at=tasksAt(d).filter(x=>!tDone(x,d)),later=isToday(d)&&at.some(x=>x.pt+tlen(x)>nowMin()),n=innerWidth<761?2:4;
 if(!l.length&&!at.length)return"";
 return`<div class="ptl">${l.length?`<b>${l.length} to plan</b>${l.slice(0,n).map(x=>`<button type="button" class="pch" data-act="edit" data-v="${esc(x.id)}" data-tk="${esc(x.id)}" title="${esc(x.name)}">${x.top?'<i>★</i>':""}${esc(x.name)}</button>`).join("")}${l.length>n?`<span class="sub">+${l.length-n} more</span>`:""}`:`<b class="okp"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="ckp" d="M5 13l5 5L19 7"/></svg>Every task has a time</b>`}</div><div class="ptb">${l.length&&worksOn(d)&&mins(ans("officestart"))!==null?`<label class="chk pwk"><input type="checkbox" data-act2="planwork" ${ans("planwork")==="Yes"?"checked":""}>Use office hours too</label>`:""}${later?`<button type="button" class="btn2" data-act="late" title="Move what is left by 30 minutes">Running late</button>`:""}${at.length?`<button type="button" class="btn2" data-act="unplan">Clear times</button>`:""}${l.length?`<button type="button" class="btn spk" data-act="planday"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M10 3l1.9 5.600L17.5 10.5l-5.6 1.900L10 18l-1.900-5.600L2.5 10.5l5.600-1.900zM19 14l.9 2.6 2.600.9-2.600.9L19 21l-.9-2.600-2.600-.9 2.600-.9z"/></svg>Plan my day</button>`:""}</div>`}
const rectOf=e=>{const r=e.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height}};
// Remember where the task chips are now, so they can travel to their new place after the page is redrawn
function markFly(kind){if(calm())return;const r={};$$(".dc[data-id]").forEach(e=>r[e.dataset.id]=rectOf(e));$$(".pch[data-tk]").forEach(e=>r[e.dataset.tk]=rectOf(e));const b=$(".spk")||$("#ptray");MO.fly={kind,r,b:b&&rectOf(b),t:performance.now()}}
function flyChips(){
 const f=MO.fly;MO.fly=null;if(!f||calm()||performance.now()-f.t>1500)return;const box=$(".dsw");let n=0;
 $$(".dc[data-id]").sort((a,b)=>a.offsetLeft-b.offsetLeft).forEach(e=>{const o=f.r[e.dataset.id]||f.kind==="plan"&&f.b;if(!o)return;const r=rectOf(e),dx=o.x-r.x,dy=o.y-r.y;if(Math.abs(dx)<2&&Math.abs(dy)<2)return;
  const vis=box?r.x+r.w>rectOf(box).x&&r.x<rectOf(box).x+box.clientWidth:true;
  if(Math.abs(dy)<4||!vis){e.animate([{transform:`translateX(${dx}px)`},{transform:"none"}],{duration:520,easing:EASE,delay:n++*50,fill:"backwards"});return}
  const g=document.createElement("div");g.className="fly";g.textContent=e.dataset.n;const W=Math.max(r.w,Math.min(o.w,190));g.style.cssText=`left:${r.x}px;top:${r.y}px;width:${W}px;height:${r.h}px`;document.body.append(g);
  const dl=n++*170,ms=760,k=Math.min(1,r.w/W),lift=Math.min(90,40+Math.abs(dx)*.09);
  g.animate([{transform:`translate(${dx}px,${dy}px) scale(1)`,opacity:1},{transform:`translate(${dx*.52}px,${dy*.5-lift}px) scale(1.08) rotate(${dx>0?-4:4}deg)`,opacity:1,offset:.5},{transform:`translate(0,0) scale(${k.toFixed(2)},1)`,opacity:1}],{duration:ms,delay:dl,easing:"cubic-bezier(.45,.05,.25,1)",fill:"both"}).onfinish=()=>g.remove();g.style.transformOrigin="0 50%";setTimeout(()=>g.remove(),dl+ms+400);
  e.animate([{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"scale(1.14,1.25)",offset:.45},{opacity:1,transform:"none"}],{duration:340,delay:dl+ms-60,easing:"ease-out",fill:"backwards"})});
 const p=$(".okp .ckp");if(p&&f.kind==="plan")p.animate([{strokeDasharray:"0 40"},{strokeDasharray:"40 40"}],{duration:380,delay:n*170+620,fill:"backwards"})}
Object.assign(ACT,{
 planday(){const d=S.sel,L=dayPlan(d),l=toPlan(d),k=key(d),un=keepPt(l),{ok,no}=fitAll(d,L,l.map(x=>[x,0]));if(!ok.length){toast(L.bed||L.length?"No free time is left on this day. Try office hours or another day.":"Add your day in Routine first.");return}
  markFly("plan");ok.forEach(([x,t,l])=>setPt(x,t,k,l));toast(`${plural(ok.length,"task")} ${ok.length>1?"have":"has"} a time${no.length?`. No room for ${no.length>1?no.length:`"${no[0].name}"`}`:""}`,un)},
 late(){const d=S.sel,k=key(d),m=nowMin(),l=tasksAt(d).filter(x=>!tDone(x,d)&&x.pt+tlen(x)>m).sort((a,b)=>a.pt-b.pt),un=keepPt(l),{ok,no}=fitAll(d,dayPlan(d),l.map(x=>[x,Math.max(x.pt,m)+30]),new Set(l.map(x=>x.id)));markFly("late");
  ok.forEach(([x,t,l])=>setPt(x,t,k,l));no.forEach(x=>setPt(x,"",""));toast(`${ok.length?plural(ok.length,"task")+" moved later":"Nothing fits later today"}${no.length?`. No room for ${no.length>1?no.length:`"${no[0].name}"`}`:""}`,un)},
 unplan(){const l=tasksAt(S.sel).filter(x=>!tDone(x,S.sel)),un=keepPt(l);l.forEach(x=>setPt(x,"",""));toast("Times cleared",un)}});
document.addEventListener("change",e=>{const t=e.target,a=t.dataset.act2;
 if(a==="planwork"){setAns("planwork",t.checked?"Yes":"");render()}
 if(a==="ttime"){const x=Store.get("tasks",t.dataset.id),v=mins(t.value);if(x)Store.set("tasks",x.id,{pt:v===null?"":v,pd:v===null?"":isToday(S.sel)&&x.date<key(nowDay())?key(nowDay()):x.date});later()}
 if(a==="tlength"){Store.set("tasks",t.dataset.id,{pl:+t.value||""});later()}});
const taskWhen=x=>x.level!=="day"?"":lab("Time (optional)",`<input type="time" data-act2="ttime" data-id="${esc(x.id)}" value="${Number.isFinite(x.pt)?String(x.pt/60|0).padStart(2,"0")+":"+String(x.pt%60).padStart(2,"0"):""}">`)+lab("How long",`<select data-act2="tlength" data-id="${esc(x.id)}">${opt([[10,"10 min"],[15,"15 min"],[30,"30 min"],[45,"45 min"],[60,"1 h"],[90,"1 h 30 min"],[120,"2 h"],[180,"3 h"]],tlen(x),null)}</select>`);
// Drag a task along the strip. It settles in the nearest free place
let cdrag=null,cskip=0;
document.addEventListener("pointerdown",e=>{const c=e.target.closest&&e.target.closest(".dc.tk");if(!c||!e.isPrimary||e.button)return;const s=c.closest(".ds"),x=taskById(c.dataset.id);if(!x||S.sel<nowDay()||tDone(x,S.sel))return;cdrag={c,x,x0:e.clientX,t:x.pt,a:+s.dataset.a,z:+s.dataset.z,w:s.clientWidth,on:false}});
document.addEventListener("pointermove",e=>{const q=cdrag;if(!q)return;const dx=e.clientX-q.x0;if(!q.on){if(Math.abs(dx)<5)return;q.on=true;q.c.classList.add("drg");try{q.c.setPointerCapture(e.pointerId)}catch(x){}q.b=document.createElement("b");q.b.className="dbb";q.c.parentNode.append(q.b)}
 q.t=Math.round(Math.min(q.z-tlen(q.x),Math.max(q.a,q.x.pt+dx/q.w*(q.z-q.a)))/5)*5;const l=100*(q.t-q.a)/(q.z-q.a);q.c.style.left=q.b.style.left=l+"%";q.b.textContent=clock(q.t)});
["pointerup","pointercancel"].forEach(n=>document.addEventListener(n,()=>{const q=cdrag;cdrag=null;if(!q||!q.on)return;cskip=performance.now();if(n==="pointercancel")return render();const from=rectOf(q.c);dropAt(q.x,q.t);if(!calm())MO.fly={kind:"late",r:{[q.x.id]:from},t:performance.now()};render()}));
addEventListener("click",e=>{if(performance.now()-cskip<250&&e.target.closest&&e.target.closest(".dc")){e.stopPropagation();e.preventDefault()}},true);
function dropAt(x,t){const d=S.sel,l=tlen(x),G=gapsOf(d,dayPlan(d),soonest(d),new Set([x.id])).filter(([p,q])=>q-p>=l).map(([p,q])=>Math.min(q-l,Math.max(p,t))).sort((a,b)=>Math.abs(a-t)-Math.abs(b-t)),un=keepPt([x]),n=G.length?Math.floor(G[0]/5)*5:null;
 if(n===null){toast("There is no free place for it on this day.");return}setPt(x,n,key(d));toast(Math.abs(n-t)>5?`That time is taken. Moved to ${clock(n)}`:`"${x.name}" at ${clock(n)}`,un)}
document.addEventListener("keydown",e=>{const c=e.target;if(!c.matches||!c.matches(".dc.tk")||!/^Arrow(Left|Right)$/.test(e.key))return;const x=taskById(c.dataset.id);if(!x||S.sel<nowDay()||tDone(x,S.sel))return;e.preventDefault();const s=e.key==="ArrowRight"?1:-1,l=tlen(x),G=gapsOf(S.sel,dayPlan(S.sel),soonest(S.sel),new Set([x.id]));let n=null;for(let t=x.pt+s*5;t>=0&&t<1440;t+=s*5)if(G.some(([p,q])=>t>=p&&t+l<=q)){n=t;break}if(n===null)return;setPt(x,n,key(S.sel));render();const y=$(`.dc[data-id="${CSS.escape(x.id)}"]`);if(y)y.focus()});

/* ===== Ring: how much of the present part of the day is left ===== */
function nowRing(d,L){
 if(!live()||!isToday(d))return"";const m=nowMin(),c=[...L].reverse().find(x=>x.t<=m),x=L.find(x=>x.t>m);if(!c||!x||x.t===c.t)return"";const k=Math.min(1,(m-c.t)/(x.t-c.t)),n=x.t-m,C1=2*Math.PI*21;
 return`<div class="nring" role="img" aria-label="${dur(n)} until ${esc(x.a)}"><svg viewBox="0 0 50 50" width="50" height="50"><circle cx="25" cy="25" r="21" class="r0"/><circle cx="25" cy="25" r="21" class="r1" data-l="${C1.toFixed(1)}" data-k="${k.toFixed(4)}" stroke-dasharray="${(C1*(1-k)).toFixed(1)} ${C1.toFixed(1)}"/></svg><b>${n>=60?(n/60|0)+"h":n}<small>${n>=60?n%60||"":"min"}</small></b></div>`}
const heroFoot=(d,L)=>nowRing(d,L)+nowCard(d);

/* ===== A strip of scenery behind each page title. The sky is the real one; every page has its own landmark ===== */
const PIC={
 mill:c=>`<path d="M36 58l5-32h10l5 32z" fill="${c.w}"/><path d="M39 27c1-8 13-8 14 0z" fill="${c.r}"/><rect x="43" y="46" width="7" height="12" rx="1" fill="${c.g}"/><g class="spin" style="${loop(16)}"><path d="M46 27l-3-24h6zM46 27l24-3v6zM46 27l3 24h-6zM46 27l-24 3v-6z" fill="${c.w}" stroke="${c.d}" stroke-width=".8"/></g><circle cx="46" cy="27" r="2.6" fill="${c.g}"/>`,
 clock:c=>{const n=new Date(),h=n.getHours()%12*30+n.getMinutes()/2,m=n.getMinutes()*6;return`<path d="M32 58V20h28v38z" fill="${c.w}"/><path d="M28 21L46 5l18 16z" fill="${c.r}"/><circle cx="46" cy="33" r="10" fill="#fffaf0" stroke="${c.g}" stroke-width="2"/><g stroke="#262e2a" stroke-linecap="round"><path d="M46 33v-5.5" stroke-width="2" transform="rotate(${h} 46 33)"/><path d="M46 33v-7.5" stroke-width="1.4" transform="rotate(${m} 46 33)"/></g><rect x="42" y="48" width="8" height="10" rx="1" fill="${c.d}"/>`},
 homes:c=>`<g fill="${c.w}"><path d="M8 58V40h20v18zM34 58V32h22v26zM64 58V42h18v16z"/></g><g fill="${c.r}"><path d="M5 41l13-11 13 11zM31 33l14-12 14 12zM61 43l12-10 12 10z"/></g><g fill="${c.l}"><rect x="13" y="46" width="6" height="6" rx="1"/><rect x="38" y="38" width="6" height="6" rx="1"/><rect x="47" y="38" width="6" height="6" rx="1"/><rect x="70" y="47" width="6" height="6" rx="1"/></g><rect x="50" y="22" width="4" height="8" fill="${c.d}"/>${[0,1,2].map(i=>`<circle class="smk" cx="52" cy="18" r="3" fill="#fff" style="${loop(5,i*1.7)}"/>`).join("")}`,
 road:c=>`<path d="M20 60c22-6 44-6 36-16S30 36 46 26" fill="none" stroke="${c.w}" stroke-width="7" stroke-linecap="round" opacity=".85"/><path class="dash" d="M20 60c22-6 44-6 36-16S30 36 46 26" fill="none" stroke="${c.g}" stroke-width="1.6" stroke-dasharray="4 5" style="${loop(1.8)}"/><path d="M70 60V14" stroke="${c.d}" stroke-width="3" stroke-linecap="round"/><path d="M58 16h22l6 5-6 5H58zM82 30H64l-6 4.5 6 4.5h18z" fill="${c.w}" stroke="${c.d}" stroke-width="1"/>`,
 light:c=>`<g class="beam" style="${loop(6)}"><path d="M46 17L-14 4v28zM46 17l60-13v28z" fill="#ffe9a8"/></g><path d="M38 58l4-36h8l4 36z" fill="${c.w}"/><path d="M40.5 36h11l.9 8H39.600z" fill="${c.r}"/><rect x="40" y="13" width="12" height="9" rx="1.5" fill="${c.l}" stroke="${c.d}" stroke-width="1.2"/><path d="M38 13l8-7 8 7z" fill="${c.r}"/>`,
 tree:c=>`<path d="M44 58c1-10 0-14-1-20h7c-1 7-1 11 0 20z" fill="${c.d}"/><g class="sway" style="${loop(6)}"><circle cx="34" cy="30" r="13" fill="${c.a}"/><circle cx="57" cy="29" r="14" fill="${c.a}"/><circle cx="46" cy="19" r="14" fill="${c.b}"/>${[[33,33],[43,25],[55,34],[60,23],[47,12]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.6" fill="#f0c04f" stroke="#b9801c" stroke-width=".9"/>`).join("")}</g>`,
 camp:c=>`<path d="M14 58l22-34 22 34z" fill="${c.w}"/><path d="M36 24l9 34H27z" fill="${c.d}"/><path d="M36 25v-6" stroke="${c.d}" stroke-width="2"/><path d="M66 58l14-4M66 54l14 4" stroke="${c.d}" stroke-width="3" stroke-linecap="round"/><path class="flm" d="M73 36c1 6 7 8 7 13a7 6 0 01-14 0c0-4 3-5 3-8 2 1 3 2 3 3 1-2 1-5 1-8z" fill="#f0a23a" style="${loop(1.3)}"/><path class="flm" d="M73 45c1 3 3 4 3 6a3 3 0 01-6 0c0-2 2-3 3-6z" fill="#ffe08a" style="${loop(.9)}"/>`,
 peak:c=>`<path d="M4 60L34 18l12 15 8-9 28 36z" fill="${c.b}"/><path d="M34 18l-9 13 6-2 4 4 5-4 4 2z" fill="${c.w}"/><path d="M34 19V3" stroke="${c.d}" stroke-width="2" stroke-linecap="round"/><path class="wavy" d="M35 3.5l15 4-15 5z" fill="${c.g}" style="${loop(2.4)}"/>`,
 masjid:c=>`<path d="M26 58V38h40v20z" fill="${c.w}"/><path d="M31 39c0-12 14-13 15-22 1 9 15 10 15 22z" fill="${c.g}"/><path d="M16 58V24l4-8 4 8v34zM68 58V24l4-8 4 8v34z" fill="${c.w}"/><path d="M41 58V49c0-6 10-6 10 0v9z" fill="${c.l}"/>`};
const PICOF={Dashboard:"peak",Goal:"peak",Area:"homes","All areas":"homes",Lists:"homes",Routine:"clock",Roadmap:"road",Reviews:"light","Weekly summary":"light",Patterns:"light",Unfinished:"camp",Money:"tree",Settings:"mill","Prayer record":"masjid",Body:"peak","Focus time":"clock",More:"mill"};
function sky0(){const s=sunOf(nowDay()),c=skyAt(nowMin(),s);return{s,c,wh:lumC(mixC(c[0],c[1],.5))<.24,dark:lumC(c[1])<.16}}
const picCols=(c,dark)=>({w:dark?mixC(c[4],"#fff3dc",.42):"#fdf6e6",r:dark?"#a4622f":"#b86a35",g:dark?"#c98a2c":"#d08c22",d:dark?mixC(c[5],"#ffffff",.2):"#5b4632",l:dark?"#ffd98a":mixC(c[1],"#4f7f86",.6),a:mixC(c[4],"#2f7d4f",.45),b:mixC(c[4],"#4f9b63",.5)});
function vista(name,cls=""){
 const{c,wh,dark}=sky0(),q=picCols(c,dark);
 return`<div class="vis ${wh?"wh":"ik"} ${cls}" aria-hidden="true" style="background:linear-gradient(180deg,${c[0]},${c[1]} 58%,${c[2]})">${dark?`<div class="stz"><i style="${loop(5)}">${STARS[0]}</i><i style="${loop(6.7,2)}">${STARS[1]}</i></div>`:""}<div class="cld" style="opacity:${dark?.12:.75}"><i style="top:5px;${loop(80)}"><span style="transform:scale(.5)">${CLOUD}</span></i><i style="top:20px;${loop(120,50)}"><span style="transform:scale(.36)">${CLOUD}</span></i></div><svg class="vh1" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 34C160 10 300 44 470 28S760 8 900 26s200 6 300-6V60H0Z" fill="${c[3]}"/></svg><div class="pic"><svg viewBox="0 0 92 62" width="92" height="62" overflow="visible">${(PIC[PICOF[name]]||PIC.peak)(q)}</svg></div><svg class="vh2" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 52C200 38 380 56 600 48S980 38 1200 50V60H0Z" fill="${c[4]}"/></svg><div class="scr"></div></div>`}

/* ===== Your pace: two markers climb to the goal date, one for the plan and one for you ===== */
const PATH="M14 96C70 100 92 78 140 76S214 60 262 52 330 30 386 20";
const nice=v=>{const e=10**Math.floor(Math.log10(Math.max(v,1e-6))),m=v/e;return(m<=1?1:m<=2?2:m<=5?5:10)*e},fine2=v=>v>=100?Math.round(v).toLocaleString("en-IN"):num(v);
function raceOf(o){ // left to do, weeks (or months) left, share done, share of the time used, pace planned now
 const need=o.left/Math.max(o.n,.15),st=nice(need/25),mx=Math.ceil(need*2.2/st)*st,d0=o.now>0?Math.min(mx,o.now):need;return{...o,need,st,mx,v:S.race&&S.race.id===o.id?S.race.v:Math.min(mx,o.now>0?Math.round(d0/st)*st:Math.ceil(d0/st-1e-9)*st)}}
function raceSay(o,v){
 const u=o.per;if(!(v>0))return["Move the slider to try a pace.",o.done,""];const n=o.left/v,days=Math.round(n*(u==="month"?30.44:7)),f=plus(nowDay()>start()?nowDay():start(),days),g=gap(f,o.by),at=Math.min(1,o.done+(1-o.done)*Math.min(1,o.n/n));
 const t=x=>x>=14?plural(Math.round(x/7),"week"):plural(x,"day");
 return[g>=0?`You arrive on ${show(f,{day:"numeric",month:"long",year:"numeric"})}${g?`, ${t(g)} early`:", right on time"}.`:`You arrive ${t(-g)} late. On the day you would be at ${Math.floor(100*at)}%.`,at,g>=0?"ok":"warn"]}
function raceCard(o){
 const r=raceOf(o),[t,at,c]=raceSay(r,r.v),pr=x=>(o.pre||"")+fine2(x)+(o.unit?" "+o.unit:"");
 return`<div class="race" data-race='${esc(JSON.stringify({id:o.id,left:o.left,n:o.n,done:o.done,per:o.per,by:key(o.by),pre:o.pre||"",unit:o.unit||"",need:r.need}))}'><svg viewBox="0 0 410 112" role="img" aria-label="${esc(t)}"><path d="M0 112V104C70 108 96 86 144 84S218 68 266 60 334 38 410 26V112Z" class="hl9"/><path d="${PATH}" class="p0"/><path d="${PATH}" class="p1" pathLength="100" stroke-dasharray="${(100*o.done).toFixed(1)} 100"/><path d="M386 20V-4" stroke="var(--gold)" stroke-width="2.6" stroke-linecap="round"/><path class="wavy" d="M387-4l17 5-17 6z" fill="var(--gold)" style="${loop(2.4)}"/><g class="mk me1" data-at="${at.toFixed(4)}"><circle r="13" class="gl9"/><circle r="7.5"/></g></svg>
 <div class="rk"><span><i class="k1"></i>Done now ${Math.round(100*o.done)}%</span><span><i class="k2"></i>You on ${show(o.by,{day:"numeric",month:"short",year:"numeric"})}</span></div>
 <label class="rsl"><span>At <b>${esc(pr(r.v))}</b> a ${o.per}</span><input type="range" min="0" max="${r.mx}" step="${r.st}" value="${r.v}" data-act2="race" aria-label="Pace a ${o.per}" aria-valuetext="${esc(pr(r.v))} a ${o.per}. ${esc(t)}" style="--v:${(100*r.v/r.mx).toFixed(1)}%"></label><p class="rt ${c}" role="status">${esc(t)}</p><p class="sub">You need ${esc(pr(r.need))} a ${o.per} to arrive on the day.</p></div>`}
function placeMk(root=document){$$(".race .mk",root).forEach(g=>{const p=$(".p0",g.closest("svg")),q=p.getPointAtLength(p.getTotalLength()*+g.dataset.at);g.style.transform=`translate(${q.x.toFixed(1)}px,${(q.y-1).toFixed(1)}px)`})}
function goalRace(g){
 const by=parse(g.date),n0=nowDay()>start()?nowDay():start(),b=+g.base||0,cur=g.now===""||g.now===undefined?b:+g.now,left=Math.abs(+g.target-cur),n=by?gap(n0,by)/7:0;
 if(!hasNum(g)||!by||n<=0||goalPct(g)>=100||!left)return"";const rup=/₹|rs|rupee|inr/i.test(g.unit||"");return raceCard({id:g.id,left,n,done:goalPct(g)/100,per:"week",by,unit:rup?"":g.unit||"",pre:rup?"₹":"",now:0})}
const fundRace=(f,x)=>x.target&&x.by&&x.n&&x.rest>0&&parse(f.by)?raceCard({id:f.id,left:x.target-x.saved,n:x.n,done:x.saved/x.target,per:"month",by:parse(f.by),pre:"₹",unit:"",now:x.now}):"";
document.addEventListener("input",e=>{const i=e.target;if(i.dataset.act2!=="race")return;const c=i.closest(".race"),o=JSON.parse(c.dataset.race),v=+i.value;o.by=parse(o.by);S.race={id:o.id,v};const[t,at,k]=raceSay(o,v),p=o.pre+fine2(v)+(o.unit?" "+o.unit:"");$(".rsl b",c).textContent=p;i.style.setProperty("--v",100*v/ +i.max+"%");i.setAttribute("aria-valuetext",`${p} a ${o.per}. ${t}`);const r=$(".rt",c);r.textContent=t;r.className="rt "+k;$(".mk",c).dataset.at=at;placeMk(c)});

/* ===== Shared movement ===== */
const ORDER=["home","Day","Week","Month","Quarter","Year"],NAVY={Dashboard:0,Area:2,Money:2,Lists:2,Goal:2.5,"All areas":3,Routine:4,"Prayer record":4.5,Roadmap:5,Reviews:6,"Weekly summary":6.5,Patterns:6.7,Unfinished:7,Settings:8,More:9};
// A longer period pulls back, a shorter one moves closer, and menu pages come from their side of the menu
function enterFrom(){const o=MO.at||{p:S.page,m:S.mode},p=S.page,m=S.mode;MO.at={p,m};if(o.p===p&&p==="Dashboard"&&o.m!==m)return ORDER.indexOf(m)>ORDER.indexOf(o.m)?"scale(1.045)":"scale(.95)";return(NAVY[p]??5)<(NAVY[o.p]??5)?"translateY(-16px)":"translateY(16px)"}
// The last thing pressed, so an answer can start from there
document.addEventListener("pointerdown",e=>{MO.src={x:e.clientX,y:e.clientY,t:performance.now()}},true);
document.addEventListener("keydown",e=>{if((e.key===" "||e.key==="Enter")&&document.activeElement!==document.body){const r=rectOf(document.activeElement);MO.src={x:r.x+r.w/2,y:r.y+r.h/2,t:performance.now()}}},true);
// A spark travels from the tick to the step it lights
function sparkTo(step,done){
 const s=MO.src,v=$("#view");if(!s||performance.now()-s.t>900||!step||!v)return 0;const r=rectOf(step),b=rectOf(v);if(r.y<b.y-4||r.y>innerHeight||r.w===0)return 0;
 const h=document.createElement("i");h.className="sprk";document.body.append(h);const x=r.x+r.w/2,y=r.y+r.h*.3,dx=x-s.x,dy=y-s.y,F=[];for(let i=0;i<=10;i++){const k=i/10;F.push({transform:`translate(${s.x+dx*k}px,${s.y+dy*k-Math.sin(Math.PI*k)*Math.min(80,30+Math.abs(dx)*.1)}px) scale(${k<.15?.4+4*k:1-.35*k})`,opacity:k===0?.2:1})}
 h.animate(F,{duration:560,easing:"cubic-bezier(.4,.05,.5,1)",fill:"both"}).onfinish=()=>h.remove();setTimeout(()=>h.remove(),900);return 500}
// Numbers count up when a page opens
function countUp(e,ms=750){if(e.childElementCount)return;const t=e.textContent,m=t.match(/\d[\d,]*(\.\d+)?/);if(!m||m[0].length>12)return;const n=+m[0].replace(/,/g,""),dp=(m[1]||"").length-1,cm=m[0].includes(",");if(!(n>1)||/\d/.test(t.slice(m.index+m[0].length))||/\d/.test(t.slice(0,m.index)))return;const a=t.slice(0,m.index),z=t.slice(m.index+m[0].length),t0=performance.now();
 const f=q=>{if(!e.isConnected)return;const k=Math.min(1,Math.max(0,(q-t0)/ms)),v=n*(1-(1-k)**3);if(k>=1){e.textContent=t;return}const s=dp>0?v.toFixed(dp):String(Math.floor(v));e.textContent=a+(cm?(+s).toLocaleString("en-IN"):s)+z;requestAnimationFrame(f)};requestAnimationFrame(f)}
function strike(e){const s=$("label span",e)||e;const i=document.createElement("i"),r=document.createRange();r.selectNodeContents(s.firstChild);const w=r.getClientRects()[0];if(!w)return;const o=rectOf(s);i.className="stk";i.style.cssText=`left:${w.left-o.x}px;top:${w.top-o.y+w.height*.54}px;width:${w.width}px`;s.style.position="relative";s.append(i);i.animate([{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:340,easing:"cubic-bezier(.5,0,.2,1)"}).onfinish=()=>i.remove();
 const c=$("input[type=checkbox]",e);if(c)c.animate([{transform:"scale(.7)"},{transform:"scale(1.18)",offset:.55},{transform:"none"}],{duration:360,easing:"ease-out"})}
// Rows slide to their new place, and a new row comes in softly
function flipRows(same){
 const v=$("#view"),q=calm(),N={};if(!v){MO.rows=null;return}
 $$("#view .it").forEach(e=>{const i=$("[data-id]",e);if(!i)return;const k=(e.closest("[data-tab]")||{dataset:{}}).dataset.tab+i.dataset.id;N[k]={y:e.offsetTop,c:!!$("input:checked",e)};const o=MO.rows&&MO.rows[k];if(!same||q||!MO.rows)return;
  if(!o)e.animate([{opacity:0,transform:"translateY(-10px) scale(.97)"},{opacity:1,transform:"none"}],{duration:340,easing:EASE});else{if(o.y!==N[k].y&&Math.abs(o.y-N[k].y)<900)e.animate([{transform:`translateY(${o.y-N[k].y}px)`},{transform:"none"}],{duration:380,easing:EASE});if(N[k].c&&!o.c)strike(e)}});
 MO.rows=N}
function moves(same){
 placeMk();flyChips();flipRows(same);const q=calm();
 const sg=$(".seg"),on=sg&&$("[aria-pressed=true]",sg);
 if(on){const x=on.offsetLeft;if(MO.seg!==undefined&&MO.seg!==null&&MO.seg!==x&&!q){on.animate([{transform:"none"}],1);const g=document.createElement("i");g.className="sgp";g.style.cssText=`left:${x}px;width:${on.offsetWidth}px;top:${on.offsetTop}px;height:${on.offsetHeight}px`;sg.append(g);sg.classList.add("mv9");g.animate([{transform:`translateX(${MO.seg-x}px)`},{transform:"none"}],{duration:360,easing:EASE}).onfinish=()=>{g.remove();sg.classList.remove("mv9")};
   const s=x>MO.seg?22:-22;$$(".auth>.q,.auth>.two,.auth>.btn,.auth>h2,.auth>.sub").forEach((e,i)=>e.animate([{opacity:0,transform:`translateX(${s}px)`},{opacity:1,transform:"none"}],{duration:320,delay:i*24,easing:EASE,fill:"backwards"}))}MO.seg=x}else MO.seg=null;
 const gs=$(".gsk"),gk=gs?S.screen+(on?on.dataset.v:""):null;if(gs&&MO.gsk!==gk&&!q){gs.animate([{opacity:.25},{opacity:1}],{duration:520,easing:"ease-out"});$(".pic",gs).animate([{transform:"translateY(56px)"},{transform:"translateY(-4px)",offset:.7},{transform:"none"}],{duration:760,delay:80,easing:"ease-out",fill:"backwards"});const m=$(".gm,.sun",gs);if(m)m.animate([{translate:"0 46px",opacity:0},{translate:"0 0",opacity:1}],{duration:900,easing:EASE})}MO.gsk=gk;
 const cd=$(".gate>.card");if(cd&&!same&&!q)cd.animate([{opacity:0,transform:"translateY(18px) scale(.985)"},{opacity:1,transform:"none"}],{duration:380,easing:EASE});
 if(q)return;
 if(!same){$$("#view .stat b,#view .big,#view .pgb b,#view .pgb strong").slice(0,14).forEach(e=>countUp(e));
  $$(".race .p1").forEach(e=>e.animate([{strokeDasharray:"0 100"},{strokeDasharray:e.getAttribute("stroke-dasharray")}],{duration:900,easing:EASE}));$$(".race .mk").forEach(g=>{const p=$(".p0",g.closest("svg")),l=p.getTotalLength(),F=[];for(let i=0;i<=16;i++){const a=p.getPointAtLength(l*+g.dataset.at*i/16);F.push({transform:`translate(${a.x}px,${a.y-1}px)`})}g.animate(F,{duration:1100,delay:150,easing:"cubic-bezier(.3,.1,.2,1)",fill:"backwards"})});
  const v=$(".vis");if(v&&MO.vis!==S.page){const p=$(".pic",v);p.animate([{transform:"translateY(34px)"},{transform:"translateY(-3px)",offset:.7},{transform:"none"}],{duration:620,easing:"ease-out"})}}
 MO.vis=S.page;
 const r=$(".nring .r1"),d=key(S.sel||nowDay());if(r&&(MO.ring!==d||!same)){const l=+r.dataset.l;r.animate([{strokeDasharray:`${l} ${l}`},{strokeDasharray:r.getAttribute("stroke-dasharray")}],{duration:1100,delay:250,easing:EASE,fill:"backwards"})}MO.ring=r?d:null}
// Light and dark: the new look opens as a circle from the button
ACT.flip=(v,b)=>{
 const to=isDark()?"Light":"Dark";if(calm()||!document.startViewTransition||document.hidden){setLook(to);return}
 const r=rectOf(b),x=r.x+r.w/2,y=r.y+r.h/2,R0=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));MO.vt=1;
 const t=document.startViewTransition(()=>{setLook(to);render()});t.ready.then(()=>document.documentElement.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${R0}px at ${x}px ${y}px)`]},{duration:620,easing:"cubic-bezier(.4,.1,.2,1)",pseudoElement:"::view-transition-new(root)"})).catch(()=>{});MO.vt=t;t.finished.finally(()=>MO.vt=0);return 1};
// The browser holds clicks back during that change. A click ends it at once and is then passed on
addEventListener("click",e=>{const t=MO.vt;if(!t||!t.skipTransition||!e.isTrusted||e.target!==document.documentElement)return;t.skipTransition();t.finished.finally(()=>{const x=document.elementFromPoint(e.clientX,e.clientY);if(x&&x!==document.documentElement){if(x.matches("input,textarea,select"))x.focus();(x.closest("button,label,input")||x).click()}})},true);
// Reset password and restore: a small night or dawn picture on the card
function gateSky(t,pic){const s=sunOf(nowDay()),c=skyAt(t,s),dark=lumC(c[1])<.16;return`<div class="gsk" aria-hidden="true" style="background:linear-gradient(180deg,${c[0]},${c[1]} 60%,${c[2]})">${dark?`<div class="stz"><i style="${loop(5)}">${STARS[0]}</i><i style="${loop(6.7,2)}">${STARS[2]}</i></div><svg class="gm" viewBox="-20 -20 40 40" width="40" height="40"><circle r="17" fill="#ffe9b8" opacity=".12"/><circle r="12" fill="#ffefc9"/><g fill="#ecd6a0"><circle cx="-4" cy="-3" r="2.6"/><circle cx="4" cy="3" r="1.9"/><circle cx="2" cy="-6" r="1.2"/><circle cx="-3" cy="5" r="1.3"/></g></svg>`:'<u class="sun"></u>'}<svg class="vh1" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 34C160 10 300 44 470 28S760 8 900 26s200 6 300-6V60H0Z" fill="${c[3]}"/></svg><div class="pic"><svg viewBox="0 0 92 62" width="92" height="62" overflow="visible">${PIC[pic](picCols(c,dark))}</svg></div><svg class="vh2" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 52C200 38 380 56 600 48S980 38 1200 50V60H0Z" fill="${c[4]}"/></svg></div>`}
/* ===== Batch 3: Calendar Sync preview, forecast assumptions, goal trends, persistent timer, Cmd+K palette ===== */
function gcalSettings(){
 const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||"Asia/Kolkata";
 const paused=ans("gcal_paused")==="Yes";
 const items=[["gcal_tasks","Timed tasks & repeating tasks","Tasks with a time or date appear on your calendar."],["gcal_prayers","Daily prayer times","Adjusted to your city and masjid minutes."],["gcal_milestones","Goal milestones","All-day reminders on each milestone due date."],["gcal_special","Special days & travel","Ramazan, Eid, weddings, and travel dates."]];
 return`<p class="sub" style="margin-bottom:10px">Export your schedule instantly to <b>Google Calendar, Apple Calendar, or Outlook</b> using the <code>.ics</code> file below. Live two-way OAuth sync connects once Google Cloud credentials are verified.</p>${R("Detected timezone",`<b>${esc(tz)}</b>`)}${R("Sync status",`<span class="syncbadge">${paused?"Sync paused":"Ready · .ics export active"}</span>`)}${items.map(([k,t,d])=>{const on=ans(k)!=="Off";return`<div class="it"><span><b>${t}</b><small>${d}</small></span><button type="button" class="pill" data-act="gcaltog" data-v="${k}" aria-pressed="${on}">${on?"On":"Off"}</button></div>`}).join("")}<div class="acts" style="margin-top:12px"><button type="button" class="btn" data-act="exportics">Download .ics calendar file</button><button type="button" class="btn2" data-act="gcalpause">${paused?"Resume sync":"Pause sync"}</button><button type="button" class="btn2 danger" data-act="gcalclear">Reset sync flags</button></div><p class="sub" style="margin-top:10px">Tip: Inside any daily task editor, you can also toggle <b>Include in Google Calendar Sync</b> per task.</p>`}
const CHALLENGE_LIB=[
 {name:"75 Hard",days:75,desc:"2×45m workouts (1 outdoor), water goal, 10 pages, food rule, progress photo. Strict reset.",list:"Indoor workout 45 min\nOutdoor workout 45 min\nWater 3.8 L\nRead 10 pages\nFollow the food plan\nProgress photo"},
 {name:"75 Soft",days:75,desc:"1×45m workout (1 rest day/wk), 3 L water, 10 pages, mindful eating. Sustainable daily pace.",list:"Workout 45 min\nWater 3 L\nRead 10 pages\nMindful eating"},
 {name:"Project 50",days:50,desc:"Early wake, 1 h skill/side project, 45m workout, 10 pages, 10m journal.",list:"Wake up on time\nSkill or side project 60 min\nWorkout 45 min\nRead 10 pages\nJournal 10 min"},
 {name:"Winter Arc",days:90,desc:"90-day focus sprint with forgiving streak recovery — customize your core habits.",list:"Deep work 60 min\nWorkout 30 min\nRead 10 pages\nNo late scrolling"},
 {name:"Monk Mode",days:30,desc:"Minimal distractions, dedicated deep work, daily physical care.",list:"Zero social media scrolling\nDeep work 90 min\nWorkout 30 min\nRead 10 pages"},
 {name:"No Sugar 30",days:30,desc:"30 days without added sugar or sweetened drinks.",list:"No added sugar today"},
 {name:"No Snooze 30",days:30,desc:"Wake up on the first alarm for 30 days.",list:"Up on first alarm"},
 {name:"Digital Detox 30",days:30,desc:"No phone for the first 30 min after waking and before sleep.",list:"No phone first 30 min\nNo phone last 30 min"},
 {name:"3 Gratitudes 30",days:30,desc:"Write down 3 things you are grateful for every evening.",list:"Write 3 gratitudes"},
 {name:"10K Steps 30",days:30,desc:"Hit 10,000 steps daily for 30 days.",list:"Walk 10000 steps"},
 {name:"Fajr on Time 30",days:30,desc:"Pray Fajr on time every day for 30 consecutive days.",list:"Fajr on time"}];
function challengeLibrary(){
 const have=new Set(Store.rows("challenges").map(c=>String(c.name||"").toLowerCase()));
 const avail=CHALLENGE_LIB.filter(c=>!have.has(c.name.toLowerCase()));
 if(!avail.length)return"";
 return`<h5>Challenge library (1-tap add)</h5><div class="chlib">${avail.map(c=>`<div class="chcard"><b>${esc(c.name)} <small>(${c.days}d)</small></b><small>${esc(c.desc)}</small><button type="button" class="btn2" data-act="addpreset" data-v="${esc(c.name)}">+ Add</button></div>`).join("")}</div>`}
function balance888(d,L){
 if(!L.length)return"";
 const w0=L.find(x=>x.a==="Work starts"),w1=L.find(x=>/^Work ends/.test(x.a));
 const workMin=w0&&w1&&w1.t>w0.t?w1.t-w0.t:0;
 const commuteMin=(+ans("travel")||0)*2*(worksOn(d)?1:0);
 const sleepHr=sleepOf(d)||(L.sleep?L.sleep/60:sleepGoal());
 const sleepMin=Math.round(sleepHr*60);
 const persMin=Math.max(0,1440-workMin-commuteMin-sleepMin);
 const pct=m=>Math.max(0,100*m/1440).toFixed(1),fH=m=>(m/60).toFixed(1).replace(/\.0$/,"")+"h";
 const creep=workMin>480;
 return`<div style="margin:0 0 10px;padding:9px 11px;border-radius:14px;background:rgb(var(--t)/.45)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px"><b>8-8-8 Daily Balance</b>${creep?`<span class="tag w">Work creep: +${fH(workMin-480)}</span>`:`<span class="sub">Work · Personal · Sleep</span>`}</div><div class="b888" role="img" aria-label="Work ${fH(workMin)}, Commute ${fH(commuteMin)}, Personal ${fH(persMin)}, Sleep ${fH(sleepMin)}"><i class="wk" style="width:${pct(workMin)}%"></i><i class="cm" style="width:${pct(commuteMin)}%"></i><i class="pr" style="width:${pct(persMin)}%"></i><i class="sl" style="width:${pct(sleepMin)}%"></i></div><div class="k888"><span><i style="background:#3d5f8a"></i>Work ${fH(workMin)}</span>${commuteMin?`<span><i style="background:var(--gold)"></i>Commute ${fH(commuteMin)}</span>`:""}<span><i style="background:var(--bar)"></i>Personal ${fH(persMin)}</span><span><i style="background:#1c3f37"></i>Sleep ${fH(sleepMin)}</span></div></div>`}
function notifSettings(){
 const isIOS=/iPhone|iPad|iPod/i.test(navigator.userAgent);
 const isStandalone=window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches;
 const perm=typeof Notification!=="undefined"?Notification.permission:"unsupported";
 const waterInt=ans("notif_water_int")||"90",qf=ans("notif_quiet_from")||"22:30",qt=ans("notif_quiet_to")||"05:00";
 const toggles=[["notif_prayer","Prayer time reminders","Alert at each prayer (uses your masjid adjustment)."],["notif_fast","Ramazan Sehri & Iftari","Gentle countdown nudges on fasting days."],["notif_water","Smart water drinking alerts","Spaced across wake hours, paused while fasting, muted at goal."],["notif_morning","Morning plan brief","Top 3 tasks and day balance overview."],["notif_evening","Evening check-in","Reminder at your daily check-in time."],["notif_dues","Due dates & renewals","Milestones, policies, documents, and vendor balances."],["notif_weekly","Weekly review","Nudge on your chosen weekly review day."]];
 return`<p class="sub" style="margin-bottom:10px">Stay on track with gentle, fasting-aware reminders and quiet hours.</p>${isIOS&&!isStandalone?`<div class="warn" style="margin:0 0 10px"><b>iPhone setup required:</b> Safari only enables Web Push after installing Qadam. Tap <b>Share → Add to Home Screen</b>, open Qadam from there, then enable alerts below.</div>`:""}${R("Browser permission",`<span class="syncbadge">${perm==="granted"?"Allowed":perm==="denied"?"Blocked in browser":perm==="unsupported"?"Not supported here":"Not asked yet"}</span>`)}<div class="acts" style="margin:8px 0 12px"><button type="button" class="btn" data-act="enablenotif">Enable push alerts</button><button type="button" class="btn2" data-act="testnotif">Send test alert</button></div>${toggles.map(([k,t,d])=>{const on=ans(k)!=="Off";return`<div class="it"><span><b>${t}</b><small>${d}</small></span><button type="button" class="pill" data-act="gcaltog" data-v="${k}" aria-pressed="${on}">${on?"On":"Off"}</button></div>`}).join("")}<div class="fg" style="margin-top:12px;gap:10px"><label class="fl"><span>Water reminder interval</span><select data-act2="notifset" data-v="notif_water_int">${opt([["60","Every 60 min"],["90","Every 90 min"],["120","Every 2 hours"]],waterInt,null)}</select></label><label class="fl"><span>Quiet hours start</span><input type="time" data-act2="notifset" data-v="notif_quiet_from" value="${esc(qf)}"></label><label class="fl"><span>Quiet hours end</span><input type="time" data-act2="notifset" data-v="notif_quiet_to" value="${esc(qt)}"></label></div><p class="sub" style="margin-top:10px">Background push when the app is closed activates once your server <code>VAPID_PUBLIC_KEY</code> is added to Vercel.</p>`}
function buildIcs(){
 const escIcs=s=>String(s||"").replace(/[,;\\]/g,"\\$&").replace(/\n/g,"\\n");
 const dt=d=>key(d).replace(/-/g,"");
 const dtt=(d,m)=>dt(d)+"T"+String(Math.floor(m/60)).padStart(2,"0")+String(m%60).padStart(2,"0")+"00";
 const ev=[];const t0=nowDay(),t1=plus(t0,30);
 if(ans("gcal_tasks")!=="Off"){
  T("tasks").filter(x=>x.level==="day"&&x.date&&!x.done).forEach(x=>{
   const d=parse(x.date);if(!d)return;
   if(Number.isFinite(x.pt)){ev.push("BEGIN:VEVENT","UID:qadam-task-"+x.id+"@qadam","SUMMARY:"+escIcs(x.name),"DTSTART:"+dtt(d,x.pt),"DTEND:"+dtt(d,x.pt+tlen(x)),"END:VEVENT")}
   else{ev.push("BEGIN:VEVENT","UID:qadam-task-"+x.id+"@qadam","SUMMARY:"+escIcs(x.name),"DTSTART;VALUE=DATE:"+dt(d),"DTEND;VALUE=DATE:"+dt(plus(d,1)),"END:VEVENT")}
  });
 }
 if(ans("gcal_milestones")!=="Off"){
  T("milestones").filter(m=>m.due&&!m.done).forEach(m=>{const d=parse(m.due);if(d)ev.push("BEGIN:VEVENT","UID:qadam-ms-"+m.id+"@qadam","SUMMARY:"+escIcs("Milestone: "+m.name),"DTSTART;VALUE=DATE:"+dt(d),"DTEND;VALUE=DATE:"+dt(plus(d,1)),"END:VEVENT")});
 }
 if(ans("gcal_special")!=="Off"){
  T("special").filter(s=>parse(s.from)).forEach(s=>{const a=parse(s.from),b=parse(s.to)||a;ev.push("BEGIN:VEVENT","UID:qadam-sp-"+s.id+"@qadam","SUMMARY:"+escIcs(s.name),"DTSTART;VALUE=DATE:"+dt(a),"DTEND;VALUE=DATE:"+dt(plus(b,1)),"END:VEVENT")});
 }
 if(ans("gcal_prayers")!=="Off"&&hasNamaz()){
  for(let d=new Date(t0);d<=t1;d=plus(d,1)){const P=prayers(d);if(!P)break;PRAY.forEach(n=>ev.push("BEGIN:VEVENT","UID:qadam-pr-"+n+"-"+dt(d)+"@qadam","SUMMARY:"+n,"DTSTART:"+dtt(d,P[n]),"DTEND:"+dtt(d,P[n]+PRAYMIN),"END:VEVENT"))}
 }
 return["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Qadam//Life Planner//EN","CALSCALE:GREGORIAN",...ev,"END:VCALENDAR"].join("\r\n")}
function forecastPlus(){
 const r=(+S.fcRaise||0)/100,st=(+S.fcStep||0)/100,ret=(+S.fcRet||0)/100/12,inf=(+S.fcInf||0)/100;
 if(!r&&!st&&!ret&&!inf)return forecast();
 const z=monthKey(end()),m0=monthKey(today()),F=T("funds").map(f=>({f,b:fundSaved(f)})),Y=[],P=T("payments");let c=+ans("saved")||0,inv=0,low=null;
 for(let m=m0;m<=z;m=monthAdd(m,1)){
  const yrs=Math.floor(monthGap(m0,m)/12),rk=(1+r)**yrs,sk=(1+st)**yrs,ik=(1+inf)**yrs;
  let income=0,out=0;const fam=P.some(p=>p.group==="Family"&&inMonth$(p,m));
  P.forEach(p=>{const raw=inMonth$(p,m);if(!raw)return;const v=p.group==="Income"?raw*rk:p.group==="Saving"?raw*sk:raw*ik;if(p.group==="Income")income+=v;else if(p.inside!=="Inside another payment"&&!(p.group==="Essentials"&&ans("essin")==="Yes"&&fam))out+=v});
  let y=Y.find(x=>x.y===m.slice(0,4));if(!y)Y.push(y={y:m.slice(0,4),income:0,out:0,fund:0});y.income+=income;y.out+=out;c+=income-out;
  inv=inv*(1+ret);
  P.forEach(p=>{const raw=p.inside==="Inside another payment"||p.group==="Income"?0:inMonth$(p,m);if(!raw)return;const v=p.group==="Saving"?raw*sk:raw,x=F.find(q=>q.f.id===p.fund);if(x)x.b+=v;else if(p.group==="Saving")inv+=v});
  F.forEach(x=>{if(parse(x.f.by)&&x.f.by.slice(0,7)===m){const t=+x.f.target||0,s=Math.max(0,t-x.b);c-=s;y.fund+=s;x.b=Math.max(0,x.b-t)}});
  if(c<0&&!low)low=m;y.cash=c;y.inv=inv;y.funds=F.reduce((s,x)=>s+x.b,0)}
 return{Y,low}}
function zakatCard(){
 const cash0=+ans("saved")||0,gold=+ans("zk_gold")||0,inv0=+ans("zk_inv")||0,debt=+ans("zk_debt")||0,nisab=+ans("zk_nisab")||70000;
 const net=Math.max(0,cash0+inv0+gold-debt),due=net>=nisab?Math.round(net*0.025):0;
 return`<div class="fund" style="margin-top:14px"><h5>Optional Zakat Estimator (2.5%)</h5><p class="sub" style="margin-bottom:8px">Estimate only — confirm Hawl (lunar year) and Nisab with a qualified scholar.</p><div class="fg" style="gap:8px"><label class="fl"><span>Investments / Eligible Savings</span><input type="number" min="0" data-act2="zkin" data-v="zk_inv" value="${inv0||""}" placeholder="0"></label><label class="fl"><span>Gold / Silver value</span><input type="number" min="0" data-act2="zkin" data-v="zk_gold" value="${gold||""}" placeholder="0"></label><label class="fl"><span>Short-term debts due</span><input type="number" min="0" data-act2="zkin" data-v="zk_debt" value="${debt||""}" placeholder="0"></label><label class="fl"><span>Nisab threshold</span><input type="number" min="0" data-act2="zkin" data-v="zk_nisab" value="${nisab}"></label></div><p style="margin-top:8px;font-size:13.5px">Eligible pool (incl. ${money(cash0)} cash): <b>${money(net)}</b> · Estimated Zakat: <b style="color:var(--et2)">${money(due)}</b>${net<nisab?" (below Nisab)":""}</p></div>`}
function goalTrend(g){
 if(!hasNum(g))return"";const rows=arr(g.hist).map(s=>{const[d,v]=String(s).split("|");return parse(d)&&Number.isFinite(+v)?{date:d,val:+v}:null}).filter(Boolean).sort((a,b)=>a.date<b.date?-1:1);
 if(rows.length<2)return`<p class="sub" style="margin-top:8px">Update "Now at" on two or more days to see your trend chart.</p>`;
 return`<h5 style="margin-top:12px">Progress trend</h5>${lineChart(rows,"val",g.unit||"",+g.target||0)}`}
function saveTimerState(){try{if(me&&(TM.run||TM.spent>0||TM.name))localStorage.setItem("theapp.tm",JSON.stringify({user:me.id,name:TM.name,task:TM.task,goal:TM.goal,leaf:TM.leaf,total:TM.total,spent:TM.spent,saved:TM.saved,run:!!TM.run,at:TM.at||Date.now()}));else localStorage.removeItem("theapp.tm")}catch(e){}}
function restoreTimerState(){try{const raw=localStorage.getItem("theapp.tm");if(!raw)return;const s=JSON.parse(raw);if(!s||!s.total||!me||s.user!==me.id)return;Object.assign(TM,{name:s.name||"",task:s.task||"",goal:s.goal||"",leaf:s.leaf||"",total:+s.total||3600,spent:+s.spent||0,saved:+s.saved||0});if(s.run){const elapsed=Math.floor((Date.now()-(+s.at||Date.now()))/1000);TM.spent=Math.min(TM.total,TM.spent+Math.max(0,elapsed));TM.left=Math.max(0,TM.total-TM.spent);if(TM.left>0)startTimer()}else TM.left=Math.max(0,TM.total-TM.spent)}catch(e){}}
function cmdkItems(){
 const q=String(S.cmdq||"").trim().toLowerCase(),L=[];
 [["Go to Dashboard","page","Dashboard","Home"],["Go to All areas","page","All areas","Areas"],["Go to Money","page","Money","Finance"],["Go to Money Forecast","msec","forecast","Finance"],["Go to Routine & Special days","page","Routine","Schedule"],["Go to Roadmap","page","Roadmap","Goals"],["Go to Reviews","page","Reviews","Reflect"],["Go to Weekly summary","summary",key(monday(today())),"Reflect"],["Go to Patterns","page","Patterns","Insights"],["Go to Unfinished","page","Unfinished","Archive"],["Go to Settings","set","1","App"],["Notifications & Water alerts","set","notif","Alerts"],["Calendar sync (.ics export)","set","sync","Calendar"],["Toggle Dark / Light mode","flip","","Theme"],["Download backup","export","","Data"]].forEach(([t,a,v,g])=>L.push([t,a,v,g]));
 if(me&&live()){L.unshift(["Evening check-in","checkin",key(nowDay()),"Today"],["Tight day mode","tight",key(nowDay()),"Today"])}
 T("areas").forEach(a=>L.push([a.name,"area",a.id,"Area"]));
 T("goals").forEach(g=>L.push([g.name,"goal",g.id,"Goal"]));
 return q?L.filter(([t,_,__,g])=>t.toLowerCase().includes(q)||g.toLowerCase().includes(q)).slice(0,16):L.slice(0,14)}
function cmdkPanel(){
 const items=cmdkItems();
 return`<div class="cmdk" data-act="cmdclose"><div class="cmdbox" role="dialog" aria-modal="true" aria-label="Quick jump"><input type="text" id="cmdq" name="cmdq" placeholder="Jump to a page, goal, area, or action…" value="${esc(S.cmdq||"")}" autocomplete="off"><div class="cmdlist">${items.map(([t,a,v,g])=>`<button type="button" data-act="cmdgo" data-c="${esc(a)}" data-v="${esc(v)}"><span>${esc(t)}</span><small>${esc(g)}</small></button>`).join("")||`<p class="empty" style="padding:12px">No matches found.</p>`}</div></div></div>`}
Object.assign(ACT,{
 setgyear(v,b){Store.set("goals",b.dataset.id,{date:v,year:v.slice(0,4)});toast("Target date set to 31 Dec "+v.slice(0,4))},
 viewas(){S.viewAsUser=!S.viewAsUser;if(S.viewAsUser&&["questions","starters","care"].includes(S.set))S.set="account";toast(S.viewAsUser?"Previewing as a regular member":"Back to Owner view")},
 hardreload(){Store.flush();const go=()=>window.location.reload();try{if(globalThis.caches&&caches.keys){caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))).finally(go);return 1}}catch(e){}go();return 1},
 gcaltog(v){const cur=ans(v)!=="Off";setAns(v,cur?"Off":"On")},
 gcalpause(){const next=ans("gcal_paused")==="Yes"?"No":"Yes";setAns("gcal_paused",next);toast(next==="Yes"?"Calendar sync paused":"Calendar sync resumed")},
 gcalclear(){T("tasks").forEach(x=>{if(x.gcalEventId)Store.set("tasks",x.id,{gcalEventId:""})});toast("Calendar sync flags reset")},
 exportics(){const blob=new Blob([buildIcs()],{type:"text/calendar;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="qadam-calendar-"+key(nowDay())+".ics";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast("Calendar .ics downloaded — import into Google or Apple Calendar!")},
 addpreset(v){const c=CHALLENGE_LIB.find(x=>x.name===v);if(!c)return;Store.add("challenges",{name:c.name,start:newChStart(),days:c.days,list:c.list});toast(c.name+" added!")},
 async enablenotif(){if(typeof Notification==="undefined"){toast("Notifications are not supported in this browser.");return}const res=await Notification.requestPermission();if(res!=="granted"){toast("Permission not granted.");render();return}toast("Notifications enabled!");try{const vapid=import.meta.env.VITE_PUBLIC_VAPID_KEY;if(vapid&&navigator.serviceWorker&&cloudEnabled()&&me&&me.cloud){const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapid});await cloudSavePushSub(me.id,sub.toJSON())}}catch(e){}render()},
 testnotif(){if(typeof Notification==="undefined"||Notification.permission!=="granted"){toast("Click 'Enable push alerts' first.");return}try{new Notification("Qadam",{body:"Notifications are working! Stay steady, one step at a time.",icon:"/icon-192.png"})}catch(e){toast("Could not show alert in this browser.")}},
 tmpre(v){stopTimer();const n=+v||25;newTimer({total:n*60,name:TM.name||""});saveTimerState();toast(`Timer set to ${n} min`)},
 cmdclose(v,b){if(b&&b.classList&&!b.classList.contains("cmdk"))return 1;S.cmdk=false;S.cmdq=""},
 cmdgo(v,b){const a=b.dataset.c;S.cmdk=false;S.cmdq="";if(ACT[a])ACT[a](v,b)}});
document.addEventListener("change",e=>{const t=e.target,d=t.dataset;
 if(d.act2==="tgcal"){Store.set("tasks",d.id,{gcal:t.checked});later()}
 if(d.act2==="notifset"){setAns(d.v,t.value);toast("Saved");later()}
 if(d.act2==="fcopt"){const k={raise:"fcRaise",step:"fcStep",ret:"fcRet",inf:"fcInf"}[d.v];if(k){S[k]=Math.max(0,+t.value||0);later()}}
 if(d.act2==="zkin"){setAns(d.v,Math.max(0,+t.value||0));later()}});
document.addEventListener("input",e=>{if(e.target.id==="cmdq"){S.cmdq=e.target.value;const l=$(".cmdlist");if(l)l.innerHTML=cmdkItems().map(([t,a,v,g])=>`<button type="button" data-act="cmdgo" data-c="${esc(a)}" data-v="${esc(v)}"><span>${esc(t)}</span><small>${esc(g)}</small></button>`).join("")||`<p class="empty" style="padding:12px">No matches found.</p>`}});
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"&&me&&S.screen==="app"){e.preventDefault();S.cmdk=!S.cmdk;S.cmdq="";render();if(S.cmdk)setTimeout(()=>{const i=$("#cmdq");if(i)i.focus()},0)}else if(e.key==="Escape"&&S.cmdk){S.cmdk=false;S.cmdq="";render()}});
const _startTimerOrig=startTimer,_stopTimerOrig=stopTimer,_newTimerOrig=newTimer;
startTimer=function(){_startTimerOrig();saveTimerState()};
stopTimer=function(){_stopTimerOrig();saveTimerState()};
newTimer=function(o){_newTimerOrig(o);saveTimerState()};
/* ===== Activity 4: Cloud hydration & 4-digit PIN quick login ===== */
function hydrateCloudUser(authUser,cd){
 const p=cd&&cd.profile||{};
 const id=authUser.id;
 let u=Store.db.users.find(x=>x.id===id);
 const base={id,name:p.name||authUser.user_metadata?.name||String(authUser.email||"").split("@")[0],email:mail(authUser.email),adult:true,role:p.role||"user",step:Number(p.step)||1,stepsDone:arr(p.steps_done).length?p.steps_done:[0],setup:!!p.setup,hidden:arr(p.hidden),backup:p.backup_at||"",created:p.created_at||new Date().toISOString(),cloud:true};
 if(u)Object.assign(u,base);else{u=base;Store.db.users.push(u)}
 if(cd){
  TABLES.forEach(t=>{if(cd.rows[t]){Store.db.rows[t]=Store.db.rows[t].filter(r=>r.user!==id).concat(cd.rows[t])}});
  Store.db.answers[id]=cd.answers||{};
  Store.db.log[id]=cd.log||{};
  if(cd.config&&cd.config.starters&&Object.keys(cd.config.starters).length)Store.db.starters=cd.config.starters;
  if(cd.config&&Array.isArray(cd.config.questions)&&cd.config.questions.length){
   const mineQ=Store.db.questions.filter(q=>q.by!=="all");
   Store.db.questions=[...cd.config.questions,...mineQ];
   QUESTIONS.forEach(q=>{if(!Store.db.questions.some(x=>x.id===q.id))Store.db.questions.push({...q})});
  }
 }
 tidy(Store.db);return u}
let _syncBusy=false,_syncRetry=0;
async function pullCloudNow(){
 if(!cloudEnabled()||!me||!me.cloud)return;
 if(_syncBusy||Store.state==="saving"||busyTyping()){clearTimeout(_syncRetry);_syncRetry=setTimeout(pullCloudNow,1200);return}
 _syncBusy=true;
 try{
  const cd=await cloudLoadUserData(me.id);
  if(!cd)return;
  hydrateCloudUser({id:me.id,email:me.email,user_metadata:{name:me.name}},cd);
  Store.rev++;
  await adapter.save(Store.db);
  const st=await cloudLatestStamp(me.id);setLastCloudStamp(st);
  render();
 }catch(e){}
 finally{_syncBusy=false}}
function startRealtimeSync(){
 if(!cloudEnabled()||!me||!me.cloud)return;
 cloudSubscribe(me.id,()=>pullCloudNow())}
window.addEventListener("focus",()=>{if(me&&me.cloud&&!document.hidden)pullCloudNow()});
window.addEventListener("online",()=>{if(me&&me.cloud){if(Store.state==="offline"){Store.state="saving";Store.flush()}else pullCloudNow()}});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&me&&me.cloud)pullCloudNow()});
const pinKeyOf=id=>"theapp.pin."+id;
const pinKey=()=>me?pinKeyOf(me.id):"";
const readPinByUser=id=>{if(!id)return null;try{const r=localStorage.getItem(pinKeyOf(id));return r?JSON.parse(r):null}catch(e){return null}};
const readPin=()=>me?readPinByUser(me.id):null;
const readPinUser=()=>{try{const r=localStorage.getItem("theapp.pinUser");return r?JSON.parse(r):null}catch(e){return null}};
const hasPin=()=>!!(readPin()&&readPin().hash);
const hasDevicePin=()=>{const u=readPinUser();return!!(u&&u.id&&readPinByUser(u.id)&&readPinByUser(u.id).hash)};
const savePinByUser=(id,o)=>{try{if(o)localStorage.setItem(pinKeyOf(id),JSON.stringify(o));else localStorage.removeItem(pinKeyOf(id))}catch(e){}};
const savePin=o=>{if(!me)return;savePinByUser(me.id,o);try{if(o)localStorage.setItem("theapp.pinUser",JSON.stringify({id:me.id,email:me.email,name:me.name}));else{const u=readPinUser();if(u&&u.id===me.id)localStorage.removeItem("theapp.pinUser")}}catch(e){}};
async function setPinForUser(id,pin,meta){const salt=newSalt(),hash=await scramble(pin,salt),old=readPinByUser(id);savePinByUser(id,{hash,salt,autoMin:old?old.autoMin:15,tries:0});try{if(meta)localStorage.setItem("theapp.pinUser",JSON.stringify(meta))}catch(e){}}
function pinLoginCard(){
 const pu=readPinUser()||{},p=readPinByUser(pu.id)||{},b=String(S.pinBuf||""),left=5-(p.tries||0);
 return`<div style="text-align:center;padding:8px 0 4px"><p class="sub" style="margin-bottom:4px">Signing in as <b>${esc(pu.name||pu.email||"Member")}</b></p><p class="sub" style="font-size:12.5px">${S.pinErr?`<span class="err">${esc(S.pinErr)}</span>`:`Enter your 4-digit PIN (${left} ${left===1?"try":"tries"} left)`}</p><div class="pindots" aria-hidden="true">${[0,1,2,3].map(i=>`<i class="${i<b.length?"on":""}"></i>`).join("")}</div><div class="pinkeys">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-act="pinkey" data-v="${n}">${n}</button>`).join("")}<button type="button" class="ghost" data-act="pinclear">Clear</button><button type="button" data-act="pinkey" data-v="0">0</button><button type="button" class="ghost" data-act="pinbk" aria-label="Backspace">⌫</button></div><button type="button" class="link" data-act="togglepinlogin">Use email &amp; password instead</button></div>`}
function pinSettings(){
 const p=readPin(),cur=p?p.autoMin??15:15;
 return`<div class="q"><span class="lb">4-Digit PIN quick login</span><p class="help">Quickly unlock Qadam on this device without re-typing your full password. Stored as a salted PBKDF2 hash.</p>${p?`<div class="acts" style="margin:6px 0 8px"><span class="syncbadge">PIN active</span><label class="f" style="font-size:12.5px">Auto-lock <select data-act2="pinauto" aria-label="Auto-lock timeout">${opt([["0","Off"],["-1","Immediately when minimized"],["5","After 5 min"],["15","After 15 min"],["60","After 1 hour"]],String(cur),null)}</select></label><button type="button" class="btn2" data-act="pinlock">Lock now</button><button type="button" class="btn2 danger" data-act="pinrm">Remove PIN</button></div>`:""}<form data-form="setpin" class="pwd" style="margin-top:6px"><input type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" id="pin-new" placeholder="${p?"New 4-digit PIN":"Enter 4-digit PIN"}" aria-label="4-digit PIN" autocomplete="off" required><button class="btn2">${p?"Change PIN":"Set PIN"}</button></form></div>`}
function pinOverlay(){
 const b=String(S.pinBuf||""),p=readPin(),left=5-(p&&p.tries||0);
 return`<div class="pinlock" role="dialog" aria-modal="true" aria-label="Unlock Qadam with PIN"><div class="pincard">${mark}<h2>Welcome back, ${esc((me.name||"").split(" ")[0])}</h2><p class="sub">${S.pinErr?`<span class="err">${esc(S.pinErr)}</span>`:`Enter your 4-digit PIN (${left} ${left===1?"try":"tries"} left)`}</p><div class="pindots" aria-hidden="true">${[0,1,2,3].map(i=>`<i class="${i<b.length?"on":""}"></i>`).join("")}</div><div class="pinkeys">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-act="pinkey" data-v="${n}">${n}</button>`).join("")}<button type="button" class="ghost" data-act="pinclear">Clear</button><button type="button" data-act="pinkey" data-v="0">0</button><button type="button" class="ghost" data-act="pinbk" aria-label="Backspace">⌫</button></div><button type="button" class="link" data-act="signout">Forgot PIN? Sign in with password</button></div></div>`}
let hiddenAt=0;
document.addEventListener("visibilitychange",()=>{if(!me||S.screen!=="app"||!hasPin())return;const p=readPin();if(!p||!p.autoMin)return;if(document.hidden){hiddenAt=Date.now();if(p.autoMin===-1){S.pinLocked=true;S.pinBuf="";S.pinErr="";render()}}else if(p.autoMin>0&&hiddenAt&&Date.now()-hiddenAt>=p.autoMin*6e4){S.pinLocked=true;S.pinBuf="";S.pinErr="";render()}});
async function checkPinEntry(){
 const pu=!me&&S.pinLogin?readPinUser():null;
 const uid=me?me.id:pu&&pu.id;
 const p=readPinByUser(uid);if(!p||String(S.pinBuf||"").length!==4)return;
 const h=await scramble(S.pinBuf,p.salt);
 if(h===p.hash){
  p.tries=0;savePinByUser(uid,p);S.pinBuf="";S.pinErr="";
  if(me){S.pinLocked=false;render();return}
  if(cloudEnabled()){
   const sess=await cloudGetSession();
   if(sess&&sess.user&&sess.user.id===uid){const cd=await cloudLoadUserData(uid);const u=hydrateCloudUser(sess.user,cd);enter(u,true);render();return}
   S.pinLogin=false;S.err={form:"Session expired. Sign in once with your email and password to re-enable PIN."};render();return}
  const u=Store.db.users.find(x=>x.id===uid);if(u){enter(u,true);render();return}
  S.pinLogin=false;S.err={form:"Account not found on this device. Sign in with email and password."};render();return}
 p.tries=(p.tries||0)+1;S.pinBuf="";
 if(p.tries>=5){p.tries=0;savePinByUser(uid,p);if(me)ACT.signout();else S.pinLogin=false;toast("Too many wrong PIN tries. Sign in with your password.");render();return}
 savePinByUser(uid,p);S.pinErr="Wrong PIN. Try again.";render()}
function dpdpSettings(){
 const an=ans("consent_analytics")==="Yes",em=ans("consent_emails")==="Yes",nm=ans("nominee_name")||"",nr=ans("nominee_rel")||"";
 return`<div class="q"><span class="lb">Privacy &amp; consent (DPDP)</span><p class="help">Control optional permissions separately. Changes are recorded in your consent log.</p><div class="chips" style="margin-bottom:8px"><button type="button" class="pill" data-act="consent" data-v="consent_analytics" aria-pressed="${an}">${an?"✓ ":""}Anonymous usage stats</button><button type="button" class="pill" data-act="consent" data-v="consent_emails" aria-pressed="${em}">${em?"✓ ":""}Optional reminder emails</button></div><div class="fg" style="gap:8px"><label class="fl"><span>Nominee name (optional)</span><input type="text" name="nominee_name" data-act2="nominee" data-v="nominee_name" maxlength="80" placeholder="Who can manage your account if needed" value="${esc(nm)}"></label><label class="fl"><span>Relationship</span><input type="text" name="nominee_rel" data-act2="nominee" data-v="nominee_rel" maxlength="40" placeholder="e.g. Spouse, Parent" value="${esc(nr)}"></label></div></div>`}
document.addEventListener("change",e=>{const t=e.target;if(t.dataset.act2==="nominee"){setAns(t.dataset.v,t.value.trim());toast("Nominee saved")}});
function whatsNewBox(){
 return`<div class="q"><span class="lb">What's new · v1.0.0</span><ul style="font-size:12.5px;color:var(--ink2);line-height:1.55;margin:4px 0 8px;padding-left:18px;list-style:disc"><li>Live two-way cloud sync across laptop &amp; phone</li><li>4-digit PIN quick login + privacy blur</li><li>8-8-8 Daily Balance bar &amp; 7-day Sleep Debt</li><li>Challenge Library (75 Soft, Project 50, Winter Arc, Monk Mode &amp; 30-day presets)</li><li>Calendar <code>.ics</code> export &amp; smart notification preferences</li></ul><button type="button" class="btn2" data-act="copydiag">Copy safe diagnostics</button></div>`}
const QUICK_TPLS=[
 {id:"muslim",name:"Working Muslim",desc:"5 daily prayers + Ramazan fasts, daily walk, water, reading, sleep & expense note."},
 {id:"balanced",name:"Balanced Life (8-8-8)",desc:"Water, walk, reading, sleep on time & daily expense note — clean and calm."},
 {id:"student",name:"Student / Skill Builder",desc:"Study/skill habit, workout, reading 10 pages, water & sleep on time."},
 {id:"blank",name:"Start Blank",desc:"Clean slate — add only what you want inside the app."}];
function quickPickMarkup(){
 const cur=S.qtpl||"muslim";
 return`<p class="sub" style="margin-bottom:10px">Pick a starting template (you can change everything later inside <b>Routine</b>, <b>Money</b>, and <b>Settings</b>).</p><div class="chlib">${QUICK_TPLS.map(t=>`<button type="button" class="chcard" data-act="picktpl" data-v="${t.id}" aria-pressed="${cur===t.id}" style="text-align:left;cursor:pointer;${cur===t.id?"box-shadow:0 0 0 2px var(--e);background:rgb(var(--t))":""}"><b>${cur===t.id?"✓ ":""}${esc(t.name)}</b><small>${esc(t.desc)}</small></button>`).join("")}</div>`}
function applyQuickTemplate(id){
 const addH=(g,n,u,a)=>{if(!Store.rows("habits").some(h=>h.group===g&&String(h.name||"").toLowerCase()===n.toLowerCase()))Store.add("habits",{...fromNow(),group:g,name:n,...(u?{unit:u}:{}),...(a?{amt:a}:{})})};
 if(id==="blank")return;
 if(!ans("water"))setAns("water",2.5);
 if(!ans("sleep"))setAns("sleep",8);
 if(id==="muslim"){
  if(!arr(ans("practice")).length){setAns("practice",["Namaz"]);PRAY.forEach(n=>{if(!Store.rows("habits").some(h=>h.group==="Prayer"&&h.name===n))Store.add("habits",{...fromNow(),group:"Prayer",set:"Namaz",name:n,calc:n})})}
  if(!arr(ans("fasting")).length)setAns("fasting",["Ramazan"]);
  addH("Workout","Walk","min",30);addH("Habits","Drink water","L",2.5);addH("Habits","Read 10 pages","pages",10);addH("Habits","Note expenses");addH("Habits","Sleep on time");
 }else if(id==="balanced"){
  addH("Workout","Walk","min",30);addH("Habits","Drink water","L",2.5);addH("Habits","Read 10 pages","pages",10);addH("Habits","Note expenses");addH("Habits","Sleep on time");
 }else if(id==="student"){
  addH("Workout","Indoor workout","min",30);addH("Habits","Professional skill","min",60);addH("Habits","Read 10 pages","pages",10);addH("Habits","Drink water","L",2.5);addH("Habits","Sleep on time");
 }}
Object.assign(ACT,{
 picktpl(v){S.qtpl=v},
 copydiag(){const info=`Qadam v1.0.0\nSync: ${cloudEnabled()?"Supabase":"Local"}\nScreen: ${innerWidth}x${innerHeight}\nPWA: ${window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches?"Yes":"No"}\nErrors logged: ${arr(Store.db&&Store.db.errors).length}\nTZ: ${Intl.DateTimeFormat().resolvedOptions().timeZone||""}`;navigator.clipboard?.writeText(info).then(()=>toast("Diagnostics copied (no personal data included).")).catch(()=>toast("Could not copy automatically."))},
 setcur(v){setAns("currency",v);toast("Currency set to "+v)},
 exemp(){const next=ans("exemption")==="Yes"?"No":"Yes";setAns("exemption",next);toast(next==="Yes"?"Smart pause mode ON":"Smart pause mode OFF")},
 exportcsv(){const rows=[["Date","Item","Kind","Amount"].join(","),...T("entries").map(e=>[e.date,`"${String(e.name||"").replace(/"/g,'""')}"`,e.kind,e.amount].join(","))];const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv"}));a.download="qadam-money-"+key(nowDay())+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast("Money CSV exported!")},
 printpack(){const ls=T("lists").filter(l=>/polic|document|vendor/i.test(l.name)),rows=ls.flatMap(l=>Store.rows("listrows").filter(r=>r.list===l.id).map(r=>`<tr><td>${esc(l.name)}</td><td>${esc(arr(r.v).join(" · "))}</td></tr>`)).join("");const w=window.open("","_blank");if(!w){toast("Allow pop-ups to print.");return}w.document.write(`<!doctype html><html><head><title>Qadam Life Admin Pack</title><style>body{font:14px/1.5 system-ui;padding:24px;max-width:780px;margin:auto}table{width:100%;border-collapse:collapse;margin-top:12px}td,th{border:1px solid #ccc;padding:8px;text-align:left}</style></head><body><h1>Qadam — Emergency Life Admin Pack</h1><p>Generated ${show(nowDay())} · Nominee: ${esc(ans("nominee_name")||"Not set")} ${ans("nominee_rel")?"("+esc(ans("nominee_rel"))+")":""}</p><p><em>No PAN, Aadhaar, card, or bank numbers are stored here.</em></p><table><tr><th>List</th><th>Details</th></tr>${rows||"<tr><td colspan='2'>No policies or documents listed yet.</td></tr>"}</table><script>window.print()</script></body></html>`);w.document.close()},
 consent(v){const next=ans(v)==="Yes"?"No":"Yes";setAns(v,next);if(cloudEnabled()&&me&&me.cloud)cloudLogConsent(me.id,v,"v1",next==="Yes");toast("Privacy preference updated")},
 resendcode(){if(!S.verifyEmail)return;cloudResendSignupCode(S.verifyEmail).then(()=>toast("New code sent to "+S.verifyEmail)).catch(e=>toast(e.message||"Could not resend code"));return 1},
 togglepinlogin(){S.pinLogin=!S.pinLogin;S.pinBuf="";S.pinErr=""},
 pinlock(){if(!hasPin())return;S.pop=null;S.pinLocked=true;S.pinBuf="";S.pinErr=""},
 pinrm(){savePin(null);S.pinLocked=false;toast("PIN removed")},
 pinclear(){S.pinBuf="";S.pinErr=""},
 pinbk(){S.pinBuf=String(S.pinBuf||"").slice(0,-1);S.pinErr=""},
 pinkey(v){if(String(S.pinBuf||"").length>=4)return 1;S.pinBuf=String(S.pinBuf||"")+v;S.pinErr="";if(S.pinBuf.length===4){setTimeout(checkPinEntry,60)}}});
FORM.setpin=async()=>{const v=String(($("#pin-new")||{}).value||"").trim();if(!/^\d{4}$/.test(v)){toast("Enter exactly 4 digits.");return}await setPinForUser(me.id,v,{id:me.id,email:me.email,name:me.name});toast("4-digit PIN saved")};
document.addEventListener("change",e=>{if(e.target.dataset.act2==="pinauto"){const p=readPin();if(p){p.autoMin=+e.target.value;savePin(p);toast("Auto-lock updated")}}});
document.addEventListener("keydown",e=>{if(e.target&&e.target.matches&&e.target.matches("input[type=number]")&&/^Arrow(Up|Down)$/.test(e.key)){e.stopPropagation();return}if(!((S.pinLocked&&S.screen==="app")||(S.pinLogin&&!me&&hasDevicePin())))return;if(e.target&&e.target.matches&&e.target.matches("input,textarea,select"))return;if(/^\d$/.test(e.key)){e.preventDefault();ACT.pinkey(e.key);render()}else if(e.key==="Backspace"){e.preventDefault();ACT.pinbk();render()}});
document.addEventListener("input",async e=>{const t=e.target;if(t.dataset.act2!=="pincode")return;const v=String(t.value||"").replace(/\D/g,"").slice(0,6);if(t.value!==v)t.value=v;setAns("pincode",v);if(v.length===6){S.pinCityMsg="Looking up cities for PIN "+v+"…";S.pinCities=[];try{const res=await fetch("https://api.postalpincode.in/pincode/"+v);const j=await res.json();if(Array.isArray(j)&&j[0]&&j[0].Status==="Success"&&Array.isArray(j[0].PostOffice)){const list=[...new Set(j[0].PostOffice.map(po=>po.Name+(po.District&&po.District!==po.Name?", "+po.District:"")))].slice(0,25);S.pinCities=list;const dist=j[0].PostOffice[0].District||"";S.pinCityMsg=list.length+" areas found for "+v+(dist?" ("+dist+")":"")+". Choose below."}else{S.pinCityMsg="No Indian city found for PIN "+v+". You can type your city manually."}}catch(err){S.pinCityMsg="Could not look up PIN offline. Type your city manually."}render()}else{S.pinCities=[];S.pinCityMsg=""}});

(async()=>{
 await Store.open();
 if(cloudEnabled()){
  const sess=await cloudGetSession();
  if(sess&&sess.user){
   try{const cd=await cloudLoadUserData(sess.user.id);me=hydrateCloudUser(sess.user,cd);restoreTimerState();startRealtimeSync();const ready=me.setup||me.stepsDone.includes(1);if(hasPin()&&ready){S.pinLocked=true;S.pinBuf="";S.pinErr=""}if(ready)openApp();else S.screen="signup";render();return}catch(e){}
  }
 }
 const u=Store.db.users.find(x=>x.id===session.get());
 if(u){me=u;restoreTimerState();const ready=u.setup||u.stepsDone.includes(1);if(hasPin()&&ready){S.pinLocked=true;S.pinBuf="";S.pinErr=""}if(ready)openApp();else S.screen="signup"}
 else if(hasDevicePin())S.pinLogin=true;
 render()})();
}
