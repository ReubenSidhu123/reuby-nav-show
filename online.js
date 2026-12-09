// Private two-seat multiplayer. Public Firebase client configuration is not an admin credential.
const config={apiKey:"AIzaSyBkFFQvCkWmDIOgdMTpBO4bZX3SSumHrvo",authDomain:"reuby-nav-show.firebaseapp.com",projectId:"reuby-nav-show",databaseURL:"https://reuby-nav-show-default-rtdb.europe-west1.firebasedatabase.app/",storageBucket:"reuby-nav-show.firebasestorage.app",messagingSenderId:"222510971365",appId:"1:222510971365:web:1096751c1e67ff3503170c"};
const version="13.4.0";
let sdk,auth,db,user,state=null,connected=false,loaded=false,off=[],busy=false,error="",ready=false,offset=0,clockTimer=null,api;
const key=i=>"p"+i, other=i=>1-i;
const el=()=>document.getElementById("online-panel");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const now=()=>Date.now()+offset;
const ROUND_LEAD=2000,ANSWER_GRACE=1000;
const roundDuration=r=>r.type==="trivia"?25000:r.type==="escape"?0:45000;
const timed=m=>m.timingVersion===1&&m.kind!=="escape";
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function beginRound(m,at){if(!timed(m))return;let duration=roundDuration(m.rounds[m.round]);m.roundStart=at+ROUND_LEAD;m.roundEnd=m.roundStart+duration}
function roundScore(m,r,q){const ans=m.answers||{},both=ans.p0>=0&&ans.p1>=0;let earned={p0:0,p1:0};
 if(r.type==="trivia"){for(let i of [0,1]){let k=key(i);if(ans[k]===q[2])earned[k]=timed(m)?100+Math.round(50*(1-clamp((m.answerTimes?.[k]??m.roundEnd)-m.roundStart,0,25000)/25000)):1}}
 else if(both&&ans.p0===ans.p1){if(r.type==="match"){earned.p0=earned.p1=timed(m)?100:1;m.team++}else earned[key(other(r.target))]=timed(m)?100:1}
 m.scores.p0+=earned.p0;m.scores.p1+=earned.p1;m.earned=earned;m.phase="reveal";
}
function clockText(m){if(now()<m.roundStart)return "Starting in "+Math.ceil((m.roundStart-now())/1000)+"…";return Math.max(0,Math.ceil((m.roundEnd-now())/1000))+"s"}
function roundClock(m,i){const waiting=now()<m.roundStart,locked=m.answers?.[key(i)]!==undefined,remaining=clamp((m.roundEnd-now())/(m.roundEnd-m.roundStart),0,1);return '<div class="round-clock" role="group" aria-label="Question timer"><div class="row"><span>'+ (locked?"Answer locked ♡":waiting?"Get ready":"Time remaining")+'</span><b id="live-round-clock">'+clockText(m)+'</b></div><div class="soft-countdown"><i id="live-round-fill" style="width:'+remaining*100+'%"></i></div></div>'}

const seat=()=>user&&state?.seats?.p0===user.uid?0:user&&state?.seats?.p1===user.uid?1:-1;
const name=i=>esc(api.getPack().names[i]||"Player "+(i+1));
const button=(label,method,args="",cls="primary")=>'<button class="'+cls+' wide" onclick="live.'+method+'('+args+')" '+(busy?"disabled":"")+'>'+label+'</button>';
const notice=()=>error?'<div class="feedback" role="alert">'+esc(error)+'</div>':"";
const box=(title,body)=>'<div class="panel stack"><h3>'+title+'</h3>'+body+'</div>';
const pick=(n,count)=>{let a=Array.from({length:n},(_,i)=>i);for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,count)};
const modes={show:"Main Event",trivia:"Memory Lane",predict:"Mind Reader",match:"Telepathy",escape:"Midnight Escape"};
const hash=async p=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([p.names,p.trivia,p.prompts,p.puzzles])))),b=>b.toString(16).padStart(2,"0")).join("");
let packHash="",packRef=null;
async function checkPack(){let p=api.getPack();if(!p.loaded){packHash="";packRef=null;return}if(p.trivia!==packRef){packRef=p.trivia;packHash=await hash(p)}}
function plan(kind,p){let r=[];const add=(type,idx)=>idx.forEach((index,i)=>r.push({type,index,target:i%2,order:type==="trivia"?pick(p.trivia[index][1].length,p.trivia[index][1].length):[0,1,2,3]}));
if(kind==="show"){add("trivia",pick(p.trivia.length,4));let q=pick(p.prompts.length,4);add("predict",q.slice(0,2));add("match",q.slice(2));}
if(kind==="trivia")add("trivia",pick(p.trivia.length,8));
if(kind==="predict"||kind==="match")add(kind,pick(p.prompts.length,6));
if(kind==="escape")add("escape",pick(p.puzzles.length,3));
return r}
function finish(root,m){m.status="finished";m.finishedAt=now();root.totals=root.totals||{p0:0,p1:0,w0:0,w1:0,played:0,ties:0};let t=root.totals;if(t.pointsScale!==100){t.p0=100*(t.p0||0);t.p1=100*(t.p1||0);t.pointsScale=100}const scale=m.timingVersion===1?1:100;t.p0+=scale*(m.scores.p0||0);t.p1+=scale*(m.scores.p1||0);t.played++;if(m.kind!=="escape"&&m.kind!=="match"){if(m.scores.p0>m.scores.p1)t.w0++;else if(m.scores.p1>m.scores.p0)t.w1++;else t.ties++}root.history=root.history||{};root.history[m.id]={kind:m.kind,scores:m.scores,team:m.team,finishedAt:m.finishedAt,timingVersion:m.timingVersion||0};let entries=Object.keys(root.history).sort((a,b)=>root.history[b].finishedAt-root.history[a].finishedAt);entries.slice(50).forEach(k=>delete root.history[k]);return root}
function reduce(root,action,actor,p){root=root||{};root.seats=root.seats||{};const m=root.match;let a=key(actor),b=key(other(actor));
if(action.type==="seat"){if(Object.values(root.seats).includes(action.uid)||root.seats[key(action.i)])return;root.seats[key(action.i)]=action.uid;return root}
if(actor<0||root.seats[a]!==action.uid)return;
if(action.type==="invite"){if(!root.seats[b]||m&&["invited","playing"].includes(m.status))return;root.match={id:action.id,kind:action.kind,host:actor,status:"invited",packHash:action.packHash,rounds:action.rounds,round:0,phase:"question",scores:{p0:0,p1:0},team:0,createdAt:action.at,timingVersion:1};return root}
if(!m||m.id!==action.id)return;
if(action.type==="cancel"&&m.status==="invited"){m.status="cancelled";return root}
if(action.type==="accept"&&m.status==="invited"&&m.host!==actor&&m.packHash===action.packHash){m.status="playing";m.startedAt=action.at;if(m.kind==="escape")m.deadline=action.at+300000;else beginRound(m,action.at);return root}
if(action.type==="leave"&&m.status==="playing"){m.status="cancelled";return root}
if(m.status!=="playing"||m.round!==action.round||m.packHash!==action.packHash)return;
const r=m.rounds[m.round];if(!r)return;
if(action.type==="timeout"&&m.kind==="escape"&&action.at>=m.deadline)return finish(root,m);
if(r.type!=="escape"&&m.phase==="question"&&(action.type==="answer"||action.type==="timeout")){
 const q=r.type==="trivia"?p.trivia[r.index]:p.prompts[r.index],limit=r.type==="trivia"?q[1].length:4;
 if(action.type==="timeout"){
  if(!timed(m)||action.at<m.roundEnd+ANSWER_GRACE)return;
  m.answers=m.answers||{};for(const k of ["p0","p1"])if(m.answers[k]===undefined)m.answers[k]=-1;
  roundScore(m,r,q);return root
 }
 if(!Number.isInteger(action.choice)||action.choice<0||action.choice>=limit)return;
 if(timed(m)&&(!Number.isFinite(action.at)||action.at<m.roundStart||action.at>=m.roundEnd))return;
 m.answers=m.answers||{};if(m.answers[a]!==undefined)return;m.answers[a]=action.choice;
 if(timed(m)){m.answerTimes=m.answerTimes||{};m.answerTimes[a]=action.at}
 if(m.answers[b]!==undefined)roundScore(m,r,q);return root
}
if(action.type==="solve"&&r.type==="escape"&&m.phase==="question"&&action.at<m.deadline){m.team++;m.phase="reveal";m.solved=true;return root}
if(action.type==="skip"&&r.type==="escape"&&m.phase==="question"){m.phase="reveal";m.solved=false;return root}
if(action.type==="next"&&m.phase==="reveal"){m.acks=m.acks||{};m.acks[a]=true;if(!m.acks[b])return root;if(m.round+1===m.rounds.length)return finish(root,m);m.round++;m.phase="question";delete m.answers;delete m.answerTimes;delete m.earned;delete m.acks;delete m.solved;beginRound(m,action.at);return root}
}
async function tx(action){if(busy||!connected||!loaded||!user)return;busy=true;error="";draw();try{await checkPack();let i=seat(),p=api.getPack();let full={...action,uid:user.uid,packHash,at:action.at??now()};let res=await sdk.runTransaction(sdk.ref(db,"show/online-v1"),root=>reduce(root,full,i,p),{applyLocally:false});if(!res.committed)error="That action is no longer available. Check the current match."}catch(e){error="Could not sync: "+(e.code||e.message)}finally{busy=false;draw()}}
function attach(){off.forEach(f=>f());off=[];state=null;loaded=false;connected=false;if(!user){draw();return}
off.push(sdk.onValue(sdk.ref(db,".info/connected"),s=>{connected=s.val()===true;draw()}));
off.push(sdk.onValue(sdk.ref(db,".info/serverTimeOffset"),s=>{offset=Number(s.val())||0}));
off.push(sdk.onValue(sdk.ref(db,"show/online-v1"),s=>{state=s.val()||{};loaded=true;error="";draw()},e=>{loaded=false;error="Access denied. Check that you signed into one of the two approved accounts.";draw()}));
}
async function init(a){api=a;try{let [app,authmod,dbmod]=await Promise.all(["app","auth","database"].map(x=>import("https://www.gstatic.com/firebasejs/"+version+"/firebase-"+x+".js")));sdk={...app,...authmod,...dbmod};const f=sdk.initializeApp(config);auth=sdk.getAuth(f);db=sdk.getDatabase(f);await sdk.setPersistence(auth,sdk.browserLocalPersistence);sdk.onAuthStateChanged(auth,u=>{user=u;ready=true;attach()});clockTimer=setInterval(()=>{
const m=state?.match;if(!m||m.status!=="playing"||!el()||packHash!==m.packHash)return;
const c=document.getElementById("live-clock");
if(c&&m.deadline){let s=Math.max(0,Math.ceil((m.deadline-now())/1000));c.textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0");if(s===0&&!busy&&connected)act("timeout")}
if(!timed(m)||m.phase!=="question")return;
const clock=document.getElementById("live-round-clock"),fill=document.getElementById("live-round-fill");
if(document.getElementById("round-wait")&&now()>=m.roundStart){draw();return}
if(clock)clock.textContent=clockText(m);if(fill)fill.style.width=100*clamp((m.roundEnd-now())/(m.roundEnd-m.roundStart),0,1)+"%";
if(now()>=m.roundEnd){document.querySelectorAll("#online-panel .option").forEach(b=>b.disabled=true);if(now()>=m.roundEnd+ANSWER_GRACE&&!busy&&connected)act("timeout")}
},200)}catch(e){error="Online services could not load. Check your internet connection and reopen the app.";ready=true;draw()}}
async function login(ev){ev.preventDefault();if(busy)return;const f=new FormData(ev.target);busy=true;error="";draw();try{await sdk.signInWithEmailAndPassword(auth,String(f.get("email")).trim(),String(f.get("password")))}catch(e){error="Sign-in failed. Check your email and password."}finally{busy=false;draw()}}
async function logout(){if(auth)await sdk.signOut(auth);error="";draw()}
function claim(i){tx({type:"seat",i})}
async function invite(kind){await checkPack();if(!packHash)return;tx({type:"invite",kind,id:crypto.randomUUID(),rounds:plan(kind,api.getPack())})}
function act(type,choice){const m=state?.match;if(!m)return;const at=now();if(type==="answer"&&timed(m)&&(at<m.roundStart||at>=m.roundEnd)){draw();return}tx({type,id:m.id,round:m.round,choice,at})}
function solve(ev){ev.preventDefault();let m=state.match,q=api.getPack().puzzles[m.rounds[m.round].index];let v=String(new FormData(ev.target).get("guess")).toLowerCase().replace(/\s/g,"");if(v!==String(q.answer).toLowerCase().replace(/\s/g,"")){error="Not quite, try again together!";draw();return}act("solve")}
function scoreboard(m){return '<div class="scoreboard">'+[0,1].map(i=>'<div class="score '+(seat()===i?"active":"")+'"><span class="animal">'+api.avatar(i)+'</span><div><small>'+name(i)+'</small><b>'+Number(m?.scores?.[key(i)]||0)+'</b></div></div>').join("")+'</div>'}
function totals(){const t=state?.totals||{},scale=t.pointsScale===100?1:100;return box("Our show progress",'<div class="statgrid"><div class="stat"><b>'+Number(t.w0||0)+'</b><small>'+name(0)+' wins</small></div><div class="stat"><b>'+Number(t.played||0)+'</b><small>Live shows</small></div><div class="stat"><b>'+Number(t.w1||0)+'</b><small>'+name(1)+' wins</small></div></div><p class="sub center">Lifetime points: '+scale*Number(t.p0||0)+' ♡ '+scale*Number(t.p1||0)+'</p>')}
function draw(){const out=el();if(!out||!api)return;let i=seat(),m=state?.match,p=api.getPack();let h='<div class="eyebrow">♡ THE TWO OF YOU, WHEREVER YOU ARE</div><h2 style="margin:8px 0">Play online</h2>';
if(!ready){out.innerHTML=h+box("Connecting…",'<p class="sub">Opening your private game room.</p>');return}
if(!sdk){out.innerHTML=h+notice()+button("Return to lobby","home","","secondary");return}
if(!user){out.innerHTML=h+notice()+box("Sign in to your little world",'<form class="stack" onsubmit="live.login(event)"><label>Email<input type="email" name="email" autocomplete="username" required></label><label>Password<input type="password" name="password" autocomplete="current-password" required></label><button class="primary wide" '+(busy?"disabled":"")+'>Sign in ♡</button></form><p class="sub">Use the account created for you. Your password is sent only to Firebase Authentication.</p>');return}
h+='<div class="row"><span class="tag">'+(connected?"● Connected":"○ Offline")+'</span><button class="chip" onclick="live.logout()">Sign out</button></div>'+notice();
if(!loaded){out.innerHTML=h+box("Connecting to your room",'<p class="sub">Waiting for Firebase access.</p>');return}
if(!p.loaded){out.innerHTML=h+box("Import your question pack first",'<p class="sub">Both phones must use the same private JSON.</p>'+button("Import in Backstage","backstage","","secondary"));return}
if(i<0){out.innerHTML=h+box("Which player are you?",'<p class="sub">Choose your own name once. Your partner chooses theirs.</p>'+[0,1].map(j=>state.seats?.[key(j)]?'<p class="sub">'+name(j)+' is paired.</p>':button(name(j),"claim",String(j))).join(""));return}
h+='<p class="sub">Signed in as '+name(i)+'</p>';
if(!state.seats?.[key(other(i))]){out.innerHTML=h+box("Waiting for your partner",'<p class="sub">Ask '+name(other(i))+' to open the app, choose Online, sign in and select their own name.</p>');return}
if(!m||["finished","cancelled"].includes(m.status)){
 if(m?.status==="finished")h+=box(m.kind==="escape"?"Escape complete!":m.scores.p0===m.scores.p1?"It’s a tie, ji!":name(m.scores.p0>m.scores.p1?0:1)+" takes the crown!",scoreboard(m)+'<p class="sub center">Team matches / locks: '+Number(m.team||0)+'</p>');
 h+=totals()+box("Invite your partner",Object.entries(modes).map(([k,v])=>button(esc(v),"invite","'"+k+"'","secondary")).join(""));out.innerHTML=h;return}
if(m.packHash!==packHash){out.innerHTML=h+box("Your question packs differ",'<p class="sub">Import the same original JSON on both devices, then reopen Online.</p>'+button("Backstage","backstage","","secondary")+(m.status==="invited"?button("Cancel invitation","act","'cancel'","secondary"):button("Leave match","act","'leave'","secondary")));return}
if(m.status==="invited"){out.innerHTML=h+box(m.host===i?"Invitation sent ♡":name(m.host)+" invited you!",'<h2>'+esc(modes[m.kind])+'</h2><p class="sub">'+(m.host===i?"Waiting for your partner to accept on their phone.":"Ready to play together?")+'</p>'+(m.host===i?"":button("Accept & play","act","'accept'"))+button("Cancel invitation","act","'cancel'","secondary"));return}
const r=m.rounds[m.round], q=r.type==="trivia"?p.trivia[r.index]:r.type==="escape"?p.puzzles[r.index]:p.prompts[r.index];if(!q){out.innerHTML=h+box("Pack mismatch","<p>Reimport your original pack.</p>");return}
h+='<div class="row"><span class="tag">'+esc(modes[m.kind])+' · '+(m.round+1)+'/'+m.rounds.length+'</span>'+(m.deadline?'<b class="timer" id="live-clock">5:00</b>':"")+'</div>'+scoreboard(m)+'<div class="bar"><i style="width:'+((m.round+1)/m.rounds.length*100)+'%"></i></div>';
if(timed(m)&&m.phase==="question"){
 h+=roundClock(m,i);
 if(now()<m.roundStart){out.innerHTML=h+'<div id="round-wait" class="panel handoff"><div class="eyebrow">♡ BOTH READY</div><h2>Here we go…</h2><p class="sub">Your question will appear together.</p></div>'+button("Leave match","leave","","secondary");return}
}
if(r.type==="escape"){h+=box(esc(q.q),m.phase==="reveal"?'<div class="feedback">'+(m.solved?"Lock opened!":"Skipped: "+esc(q.answer))+'</div>': '<p class="sub">Only you can see this clue on your screen. Tell your partner!</p><div class="clue">'+esc(i===0?q.a:q.b)+'</div><form class="stack" onsubmit="live.solve(event)"><input name="guess" required autocomplete="off" placeholder="Enter the code"><button class="primary">Unlock</button></form><details><summary>Hint</summary><p>'+esc(q.hint)+'</p></details>'+button("Skip lock","act","'skip'","secondary"))}
else{let opts=r.type==="trivia"?q[1]:q.slice(1),ans=m.answers||{},locked=ans[key(i)]!==undefined,opp=ans[key(other(i))]!==undefined;let text=r.type==="predict"?(i===r.target?"Choose your own answer secretly.":"Predict "+name(r.target)+"’s answer."):"Choose your answer secretly.";let body='<p class="sub">'+text+(timed(m)&&r.type==="trivia"?' · 100 points + up to 50 for speed.':'')+'</p><h2>'+esc(q[0])+'</h2>';
if(m.phase==="reveal"){let both=ans.p0>=0&&ans.p1>=0;body+='<div class="reveal">'+[0,1].map(j=>{let k=key(j),answered=ans[k]>=0,elapsed=m.answerTimes?.[k]-m.roundStart;return '<div><small>'+name(j)+'</small>'+esc(answered?opts[ans[k]]:"Time’s up")+(timed(m)?'<small style="margin-top:8px">'+(answered&&Number.isFinite(elapsed)?(elapsed/1000).toFixed(1)+'s · ':'')+'+'+Number(m.earned?.[k]||0)+' pts</small>':'')+'</div>'}).join("")+'</div><div class="feedback">'+(r.type==="trivia"?"Correct: "+esc(opts[q[2]])+"<br>"+esc(q[3]):!both?"One or both answers timed out.":ans.p0===ans.p1?"You matched! ♡":"Different choices, a new conversation!")+'</div>';
if(timed(m)&&r.type==="trivia"&&ans.p0===q[2]&&ans.p1===q[2]){let delta=(m.answerTimes?.p0||0)-(m.answerTimes?.p1||0);body+='<p class="sub center">'+(Math.abs(delta)<100?"Almost perfectly in sync! ♡":name(delta<0?0:1)+" answered first! ✧")+'</p>'}}
else if(locked)body+='<div class="feedback">Answer locked ♡ '+(opp?"Revealing…":"Waiting for "+name(other(i))+".")+'</div>';
else body+='<div class="options">'+r.order.map((j,k)=>'<button class="option" '+(busy||!connected||(timed(m)&&now()>=m.roundEnd)?"disabled":"")+' onclick="live.act(\'answer\','+j+')"><span class="letter">'+"ABCD"[k]+'</span>'+esc(opts[j])+'</button>').join("")+'</div>'+(opp?'<p class="sub">Your partner has locked in.</p>':"");
h+=box(r.type==="predict"?"Mind Reader":r.type==="match"?"Telepathy":"Memory Lane",body)}
if(m.phase==="reveal")h+=m.acks?.[key(i)]?'<div class="panel sub">Ready! Waiting for your partner…</div>':button(m.round===m.rounds.length-1?"See final scores":"Next round","act","'next'");
h+=button("Leave match","leave","","secondary");out.innerHTML=h;
}
function leave(){if(confirm("Leave this live match for both players?"))act("leave")}
function home(){api.go("home")}function backstage(){api.go("help")}
export function setup(apiRef){window.live={login,logout,claim,invite,act,solve,leave,home,backstage,draw,refresh:async()=>{await checkPack();draw()}};init(apiRef);return window.live}
export {reduce,plan,hash};