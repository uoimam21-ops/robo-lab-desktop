import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css            */import{s as An}from"./split-DJAd-vnY.js";import{e as _n}from"./err-ar-CZO2Ztgw.js";import{T as _,i as I,a as dn}from"./i18n-JTer1C2S.js";import{m as In}from"./py-editor-Dn3_COww.js";import{u as Mn,p as Bn,a as Pn}from"./projio-BCCn1OfU.js";import"./common-CE0ZBIOz.js";import"./lab-tours-B5BQtMLr.js";import"./kbfix-DXdTXjVo.js";import"./labui-U_yh5XTp.js";import"./index-CKqX49xf.js";import"./index-BLSzdm_9.js";import"./cm-debug-Dn0BTBCF.js";import"./cm-complete-IysfAfti.js";const He={coin:.35,jump:.3,hit:.2,laser:.25,explosion:.8,powerup:.6,click:.05,lose:.9},Qe=512,Le=400*1024,Ne=2.5*1024*1024,qe=(e,n)=>I?n:e,pn=e=>String(e||"").split(/[\\/]/).pop().trim(),Je=e=>pn(e).toLowerCase().replace(/\.(wav|mp3|ogg|m4a)$/,"");let U=null;const K=()=>{try{U=U||new(window.AudioContext||window.webkitAudioContext),U.state==="suspended"&&U.resume()}catch{}return U},ve=new Map;function Rn(e,n){const t=K(),r=t.currentTime,i=t.createOscillator(),p=t.createGain();i.connect(p),p.connect(n);const c=(m,v)=>{p.gain.setValueAtTime(1e-4,r),p.gain.exponentialRampToValueAtTime(m,r+.01),p.gain.exponentialRampToValueAtTime(1e-4,r+v)},l=(m,v)=>i.frequency.setValueAtTime(m,r+v),d=(m,v)=>i.frequency.exponentialRampToValueAtTime(m,r+v);let u=He[e];switch(e){case"coin":i.type="square",l(988,0),l(1319,.08),c(.25,u);break;case"jump":i.type="square",l(220,0),d(660,.22),c(.25,u);break;case"hit":i.type="sawtooth",l(200,0),d(60,.18),c(.35,u);break;case"laser":i.type="sawtooth",l(1600,0),d(200,.22),c(.2,u);break;case"powerup":i.type="square",[523,659,784,1047,1319].forEach((m,v)=>l(m,v*.1)),c(.22,u);break;case"click":i.type="square",l(1500,0),c(.2,u);break;case"lose":i.type="triangle",[392,370,349,262].forEach((m,v)=>l(m,v*.2)),c(.3,u);break;case"explosion":{i.disconnect();const m=t.createBufferSource(),v=t.createBuffer(1,Math.floor(t.sampleRate*u),t.sampleRate),f=v.getChannelData(0);for(let E=0;E<f.length;E++)f[E]=(Math.random()*2-1)*Math.pow(1-E/f.length,2);const w=t.createBiquadFilter();return w.type="lowpass",w.frequency.setValueAtTime(1200,r),w.frequency.exponentialRampToValueAtTime(120,r+u),m.buffer=v,m.connect(w),w.connect(p),p.gain.setValueAtTime(.9,r),m.start(r),m}}return i.start(r),i.stop(r+u+.02),i}function un(e){const n=new Map;let t=null,r=1;async function i(l){const d=e(),u=d&&d[l];if(!u)return null;if(ve.has(u.u))return ve.get(u.u);try{const m=await fetch(u.u),v=await K().decodeAudioData(await m.arrayBuffer());return ve.set(u.u,v),v}catch{return null}}async function p(l,d,u,m,v,f){const w=K();if(!w)return;const E=w.createGain();E.gain.value=Math.max(0,Math.min(1,u)),E.connect(w.destination);const S=e()||{},R=S[d]?d:Object.keys(S).find(k=>k.toLowerCase()===d.toLowerCase());let a=null;if(R){const k=await i(R);if(!k)return;a=w.createBufferSource(),a.buffer=k,a.connect(E),m===-1?a.loop=!0:m>0&&(a.loop=!0,a.loopEnd=k.duration,setTimeout(()=>{try{a.loop=!1}catch{}},k.duration*1e3*m)),a.start()}else if(He[Je(d)]!=null){const k=Je(d),s=()=>Rn(k,E);if(a=s(),m){let g=m===-1?1e9:m;const b=()=>{const x=n.get(l);!x||g--<=0||(x.src=s(),x.src.onended=b)};a.onended=b}}else return;const h={src:a,gain:E,sid:v,music:!!f};a.addEventListener&&a.addEventListener("ended",()=>{const k=n.get(l);k&&k.src===a&&!(m&&m!==0&&!R)&&n.delete(l)}),n.set(l,h),f&&(t=l)}const c=l=>{const d=n.get(l);if(d){n.delete(l);try{d.src.onended=null,d.src.stop()}catch{}try{d.gain.disconnect()}catch{}}};return{cmd(l,d){if(l==="play")p(d.pid,d.name,d.vol,d.loops|0,d.sid,!1);else if(l==="stop")for(const[u,m]of n)m.sid===d.sid&&!m.music&&c(u);else if(l==="vol")for(const u of n.values())u.sid===d.sid&&(u.gain.gain.value=d.vol);else if(l==="stopall")for(const[u,m]of n)m.music||c(u);else if(l==="mplay")t!=null&&c(t),p(d.pid,d.name,r,d.loops|0,"music",!0);else if(l==="mstop")t!=null&&c(t),t=null;else if(l==="mvol"){r=d.vol;const u=n.get(t);u&&(u.gain.gain.value=d.vol)}else if(l==="mpause")try{K().suspend()}catch{}else if(l==="mresume")try{K().resume()}catch{}},unlock(){K()},stopAll(){for(const l of[...n.keys()])c(l);t=null;try{U&&U.state==="suspended"&&U.resume()}catch{}}}}const Ze=new Map;function $e(e){let n=Ze.get(e);return n||(n=new Image,n.decoding="async",n.src=e,Ze.set(e,n),n)}const mn=e=>new Promise((n,t)=>{const r=new FileReader;r.onload=()=>n(r.result),r.onerror=t,r.readAsDataURL(e)}),X=e=>e<1024*1024?Math.round(e/1024)+" KB":(e/1048576).toFixed(1)+" MB",Ln=e=>Object.values(e||{}).reduce((n,t)=>n+(t.u?t.u.length*.75:0),0);async function Nn(e){const n=await mn(e),t=$e(n);await t.decode();let r=t.naturalWidth,i=t.naturalHeight;if(Math.max(r,i)<=Qe&&e.size<300*1024)return{u:n,w:r,h:i,k:"img"};const p=Math.min(1,Qe/Math.max(r,i));r=Math.max(1,Math.round(r*p)),i=Math.max(1,Math.round(i*p));const c=document.createElement("canvas");c.width=r,c.height=i,c.getContext("2d").drawImage(t,0,0,r,i);let l=c.toDataURL("image/webp",.85);return l.startsWith("data:image/webp")||(l=c.toDataURL("image/png")),{u:l,w:r,h:i,k:"img"}}async function Fn(e){if(e.size>Le)throw new Error(qe("الصوت ده كبير ("+X(e.size)+"): الحد "+X(Le)+". اختار صوت أقصر.","This sound is too big ("+X(e.size)+"): the limit is "+X(Le)+". Pick a shorter one."));const n=await mn(e);let t=0;try{const r=await K().decodeAudioData(await(await fetch(n)).arrayBuffer());t=Math.round(r.duration*100)/100,ve.set(n,r)}catch{throw new Error(qe("مقدرناش نقرا الصوت ده. جرّب ملف mp3 أو wav.","We couldn't read this sound. Try an mp3 or wav file."))}return{u:n,s:t,k:"snd"}}function Dn({btn:e,get:n,save:t,toast:r}){const i=document.createElement("div");i.className="modal",i.hidden=!0,i.id="mediaModal",i.innerHTML='<div class="mcard" role="dialog" aria-modal="true" aria-labelledby="mdT"><div class="mHead"><h2 id="mdT"></h2><button class="x" aria-label="✕">✕</button></div><p class="sub"></p><div class="mdAdd"><button class="btn run small" data-add>➕ '+_("ضيف صورة أو صوت")+'</button><input type="file" accept="image/*,audio/*" multiple hidden></div><ul class="plist mdList"></ul><details class="mdBuilt"><summary></summary><p class="sub" dir="ltr"></p></details></div>',document.body.appendChild(i);const p=f=>i.querySelector(f),c=p(".mdList"),l=p("input");p("#mdT").textContent=_("🖼 صور وأصوات اللعبة"),p(".sub").textContent=_("الملفات دي بتتحفظ جوه المشروع. في الكود اكتب اسمها زي ما هو:"),p(".mdBuilt summary").textContent=_("🔊 أصوات جاهزة من غير ملفات"),p(".mdBuilt p").textContent=Object.keys(He).map(f=>'pygame.mixer.Sound("'+f+'")').join(`
`),p(".mdBuilt p").style.whiteSpace="pre-line";const d=()=>{i.hidden=!0,e.focus()};p(".x").onclick=d,i.addEventListener("click",f=>{f.target===i&&d()}),i.addEventListener("keydown",f=>{f.key==="Escape"&&d()});const u=f=>String(f).replace(/[&<>"]/g,w=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[w]);function m(){const f=n(),w=f&&f.assets||{},E=Object.keys(w).sort();c.innerHTML=E.length?E.map(S=>{const R=w[S],a=R.k==="img"?'pygame.image.load("'+S+'")':'pygame.mixer.Sound("'+S+'")';return'<li data-n="'+u(S)+'">'+(R.k==="img"?'<img src="'+R.u+'" alt="" class="mdTh">':'<button class="btn ghost small" data-play title="'+_("اسمع")+'">▶</button>')+'<span class="nm"><b dir="ltr">'+u(S)+'</b><small dir="ltr">'+(R.k==="img"?R.w+"×"+R.h:R.s+"s")+" · "+X(R.u.length*.75)+'</small><code dir="ltr">'+u(a)+'</code></span><button class="btn ghost small" data-copy title="'+_("انسخ السطر")+'">📋</button><button class="btn ghost small" data-del title="'+_("امسح")+'">🗑</button></li>'}).join(""):'<li class="empty">'+_("لسه مفيش ملفات. ضيف صورة شخصية أو خلفية، أو صوت.")+"</li>",e.dataset.n=E.length||""}let v=null;return c.onclick=async f=>{const w=f.target.closest("li[data-n]");if(!w)return;const E=w.dataset.n,S=n();if(S&&S.assets&&S.assets[E]){if(f.target.closest("[data-del]")){delete S.assets[E],Object.keys(S.assets).length||delete S.assets,t(),m();return}if(f.target.closest("[data-copy]")){const a=w.querySelector("code").textContent;try{await navigator.clipboard.writeText(a),r(_("📋 اتنسخ"))}catch{}return}f.target.closest("[data-play]")&&(v||(v=un(()=>(n()||{}).assets)),v.stopAll(),v.cmd("play",{pid:1,name:E,vol:1,loops:0,sid:0}))}},p("[data-add]").onclick=()=>l.click(),l.onchange=async()=>{const f=n();if(!f)return;const w=[...l.files];l.value="";for(const E of w)try{const S=/^image\//.test(E.type),R=/^audio\//.test(E.type)||/\.(wav|mp3|ogg|m4a)$/i.test(E.name);if(!S&&!R){r(_("الملف ده مش صورة ولا صوت"));continue}const a=S?await Nn(E):await Fn(E);let h=pn(E.name).replace(/\s+/g,"_").replace(/[^\w.\-؀-ۿ]/g,"")||(S?"image.png":"sound.wav");S&&a.u.startsWith("data:image/webp")&&!/\.webp$/i.test(h)&&(h=h.replace(/\.[^.]*$/,"")+".png");const k=Object.assign({},f.assets);if(delete k[h],Ln(k)+a.u.length*.75>Ne){r(qe("المشروع اتملى (الحد "+X(Ne)+"). امسح ملف الأول.","The project is full ("+X(Ne)+" limit). Delete a file first."));continue}f.assets=Object.assign(k,{[h]:a}),t()||(delete f.assets[h],r(_("مفيش مكان على الجهاز للملف ده")))}catch(S){r(String(S&&S.message||S).slice(0,140))}m()},e.onclick=()=>{m(),i.hidden=!1,p(".x").focus()},{render:m}}const qn=768,Fe=769,Wn=1024,jn=1025,On=1026,Un=1027,en={ArrowUp:1073741906,ArrowDown:1073741905,ArrowLeft:1073741904,ArrowRight:1073741903,Enter:13,NumpadEnter:13,Escape:27,Backspace:8,Tab:9,Delete:127,Space:32,ShiftLeft:1073742049,ShiftRight:1073742053,ControlLeft:1073742048,ControlRight:1073742052,AltLeft:1073742050,AltRight:1073742054,Home:1073741898,End:1073741901,PageUp:1073741899,PageDown:1073741902,Minus:45,Equal:61,Period:46,Comma:44,Slash:47};function nn(e){if(en[e.code])return en[e.code];let n=/^Key([A-Z])$/.exec(e.code);return n?n[1].toLowerCase().charCodeAt(0):(n=/^(?:Digit|Numpad)(\d)$/.exec(e.code),n?48+ +n[1]:(n=/^F(\d{1,2})$/.exec(e.code),n?1073741881+ +n[1]:e.key&&e.key.length===1?e.key.toLowerCase().codePointAt(0):0))}const tn=e=>(e.shiftKey?3:0)|(e.ctrlKey?192:0)|(e.altKey?768:0);function Gn({canvas:e,cap:n,buf:t,asset:r}){const i=t?new Int32Array(t):null,p=e.getContext("2d");let c=new Map,l=new Map,d=!1,u=new Set;const m=a=>a===0?p:(c.get(a)||{}).x,v=a=>a===0?e:(c.get(a)||{}).c,f=(a,h,k,s)=>{if(!i||!d)return;const g=i[0],b=16+g%256*4;i[b]=a,i[b+1]=h|0,i[b+2]=k|0,i[b+3]=s|0,Atomics.store(i,0,g+1)};function w(a,h,k,s){a.beginPath(),s(),k>0?(a.lineWidth=k,a.strokeStyle=h,a.stroke()):(a.fillStyle=h,a.fill())}function E(a){const[h,k]=a,s=m(k);if(h==="S"){const g=document.createElement("canvas");g.width=Math.max(1,a[2]),g.height=Math.max(1,a[3]),c.set(k,{c:g,x:g.getContext("2d")});return}if(h==="I"){const g=c.get(k),b=r&&r(a[2]);if(!g||!b)return;const x=$e(b),C=()=>{try{g.x.clearRect(0,0,g.c.width,g.c.height),g.x.drawImage(x,0,0,g.c.width,g.c.height)}catch{}};x.complete&&x.naturalWidth?C():x.addEventListener("load",C,{once:!0});return}if(h==="D"){c.delete(k),l.delete(k);return}if(s){s.save();try{switch(h){case"F":s.clearRect(0,0,s.canvas.width,s.canvas.height),s.fillStyle=a[2],s.fillRect(0,0,s.canvas.width,s.canvas.height);break;case"R":{const[,,g,b,x,C,A,M,W]=a;M>0?w(s,g,M,()=>W&&s.roundRect?s.roundRect(b+M/2,x+M/2,C-M,A-M,W):s.rect(b+M/2,x+M/2,C-M,A-M)):w(s,g,0,()=>W&&s.roundRect?s.roundRect(b,x,C,A,W):s.rect(b,x,C,A));break}case"C":{const[,,g,b,x,C,A]=a;w(s,g,A,()=>s.arc(b,x,Math.max(0,A>0?C-A/2:C),0,Math.PI*2));break}case"E":{const[,,g,b,x,C,A,M]=a;w(s,g,M,()=>s.ellipse(b+C/2,x+A/2,Math.max(0,C/2-(M>0?M/2:0)),Math.max(0,A/2-(M>0?M/2:0)),0,0,Math.PI*2));break}case"L":{const[,,g,b,x,C]=a;if(b.length<2)break;s.lineCap="round",s.lineJoin="round",w(s,g,Math.max(1,C),()=>{s.moveTo(b[0][0],b[0][1]);for(const A of b.slice(1))s.lineTo(A[0],A[1]);x&&s.closePath()});break}case"P":{const[,,g,b,x]=a;if(b.length<2)break;s.lineJoin="round",w(s,g,x,()=>{s.moveTo(b[0][0],b[0][1]);for(const C of b.slice(1))s.lineTo(C[0],C[1]);s.closePath()});break}case"Q":{const[,,g,b,x,C,A,M,W,Cn]=a;w(s,g,Math.max(1,Cn),()=>s.ellipse(b+C/2,x+A/2,C/2,A/2,0,-W,-M));break}case"T":{const[,,g,b,x,C]=a,A=s.canvas;C&&(s.fillStyle=C,s.fillRect(0,0,A.width,A.height)),s.font=b,s.direction="ltr",s.textAlign="left",s.textBaseline="middle",s.fillStyle=x,s.fillText(g,0,A.height/2+1);break}case"B":{const g=v(a[2]);if(!g||!g.width)break;if(s.globalAlpha=(l.has(a[2])?l.get(a[2]):255)/255,a.length>5){const[,,,b,x,C,A,M,W]=a;M>0&&W>0&&s.drawImage(g,C,A,M,W,b,x,M,W)}else s.drawImage(g,a[3],a[4]);break}case"A":l.set(k,a[2]);break;case"X":{const g=v(a[2]);if(!g)break;const b=s.canvas,x=a[3];x==="s"?s.drawImage(g,0,0,b.width,b.height):x==="r"?(s.translate(b.width/2,b.height/2),s.rotate(-a[4]*Math.PI/180),s.drawImage(g,-g.width/2,-g.height/2)):x==="f"&&(s.translate(a[4]?b.width:0,a[5]?b.height:0),s.scale(a[4]?-1:1,a[5]?-1:1),s.drawImage(g,0,0));break}}}finally{s.restore()}}}const S=a=>{const h=e.getBoundingClientRect();return[Math.floor((a.clientX-h.left)*e.width/h.width),Math.floor((a.clientY-h.top)*e.height/h.height)]},R=a=>{if(!i)return;const[h,k]=S(a);i[1]=h,i[2]=k,i[3]=a.buttons|0};return e.addEventListener("pointermove",a=>{d&&(R(a),f(Wn,i?i[1]:0,i?i[2]:0,a.buttons))}),e.addEventListener("pointerdown",a=>{if(e.focus(),!!d){a.preventDefault();try{e.setPointerCapture(a.pointerId)}catch{}R(a),f(jn,i?i[1]:0,i?i[2]:0,a.button+1)}}),e.addEventListener("pointerup",a=>{d&&(R(a),f(On,i?i[1]:0,i?i[2]:0,a.button+1))}),e.addEventListener("wheel",a=>{d&&(a.preventDefault(),f(Un,a.deltaY<0?1:-1,0,0))},{passive:!1}),e.addEventListener("contextmenu",a=>{d&&a.preventDefault()}),e.addEventListener("keydown",a=>{if(!d||a.ctrlKey&&/^[cvxzy]$/i.test(a.key))return;const h=nn(a);h&&(a.preventDefault(),!a.repeat&&(u.add(h),f(qn,h,a.key&&[...a.key].length===1?a.key.codePointAt(0):h<256?h:0,tn(a))))}),e.addEventListener("keyup",a=>{if(!d)return;const h=nn(a);h&&(a.preventDefault(),u.delete(h),f(Fe,h,0,tn(a)))}),e.addEventListener("blur",()=>{for(const a of u)f(Fe,a,0,0);u.clear()}),{open(a,h,k){c=new Map,l=new Map,e.width=a,e.height=h,p.clearRect(0,0,a,h),p.fillStyle="#000",p.fillRect(0,0,a,h),d=!0,this.cap(k),e.hidden=!1;try{e.focus({preventScroll:!0})}catch{}},cap(a){n&&(n.textContent=a||"")},frame(a){let h;try{h=JSON.parse(a)}catch{return}for(const k of h)E(k)},stop(){if(d){d=!1;for(const a of u)f(Fe,a,0,0);u.clear(),c=new Map}},quit(){f(256,0,0,0)},cursor(a){e.style.cursor=a?"":"none"},get on(){return d}}}const Te={1:{ar:"🟢 البداية",en:"🟢 Beginner"},2:{ar:"🟡 المستوى المتوسط",en:"🟡 Intermediate"},3:{ar:"🔴 للمحترفين",en:"🔴 Advanced"}},Ee=[{k:"hello",icon:"👋",level:1,ar:"أهلًا يا عالم",en:"Hello world",dar:"أول برنامج: print يكتب على الشاشة سطرًا بعد سطر.",den:"Your first program: print writes on the screen, line after line.",code:`print("Hello, Robo Egypt! 🤖")
print("Python is fun")
print("I am learning to code 🚀")
`},{k:"card",icon:"🪪",level:1,ar:"بطاقة تعريف",en:"ID card",dar:"متغيرات تحفظ الاسم والعمر، و f-string يضعها داخل الجملة.",den:"Variables keep the name and the age, and an f-string puts them inside a sentence.",code:`# المتغير صندوق له اسم يحفظ قيمة
name = "Robo"
age = 10
city = "Cairo"

print("=" * 24)
print(f"Name: {name}")
print(f"Age:  {age}")
print(f"City: {city}")
print(f"Next year I will be {age + 1}")
print("=" * 24)
`,codeEn:`# A variable is a box with a name that keeps a value
name = "Robo"
age = 10
city = "Cairo"

print("=" * 24)
print(f"Name: {name}")
print(f"Age:  {age}")
print(f"City: {city}")
print(f"Next year I will be {age + 1}")
print("=" * 24)
`},{k:"calc",icon:"🧮",level:1,ar:"آلة حاسبة",en:"Calculator",dar:"تسأل عن رقمين وتحسب الجمع والطرح والضرب والقسمة.",den:"Asks for two numbers and works out adding, taking away, multiplying and dividing.",code:`# input يعطينا نصًّا، فنحوّله إلى رقم بـ float
a = float(input("First number: "))
b = float(input("Second number: "))

print("a + b =", a + b)
print("a - b =", a - b)
print("a × b =", a * b)
if b != 0:
    print("a ÷ b =", a / b)
else:
    print("You can't divide by zero")
`,codeEn:`# input gives us text, so we turn it into a number with float
a = float(input("First number: "))
b = float(input("Second number: "))

print("a + b =", a + b)
print("a - b =", a - b)
print("a × b =", a * b)
if b != 0:
    print("a ÷ b =", a / b)
else:
    print("You can't divide by zero")
`},{k:"days",icon:"🎂",level:1,ar:"عمرك بالأيام",en:"Your age in days",dar:"تكتب عمرك، فيحسب كم شهرًا ويومًا وساعة عشت تقريبًا.",den:"Type your age, and it works out about how many months, days and hours you have lived.",code:`age = int(input("How old are you? "))

months = age * 12
days = age * 365
hours = days * 24

print(f"About {months} months")
print(f"About {days} days")
print(f"About {hours} hours! ⏰")
`},{k:"evenodd",icon:"⚖️",level:1,ar:"زوجي أم فردي؟",en:"Even or odd?",dar:"باقي القسمة على 2 يخبرنا: صفر يعني زوجي.",den:"The remainder after dividing by 2 tells us: zero means even.",code:`n = int(input("Type a number: "))

# % تعطي باقي القسمة
if n % 2 == 0:
    print(n, "is even ✅")
else:
    print(n, "is odd 🔸")
`,codeEn:`n = int(input("Type a number: "))

# % gives the remainder of the division
if n % 2 == 0:
    print(n, "is even ✅")
else:
    print(n, "is odd 🔸")
`},{k:"grade",icon:"🏅",level:1,ar:"التقدير من الدرجة",en:"The grade from the mark",dar:"if و elif و else: البرنامج يختار أول شرط صحيح.",den:"if, elif and else: the program picks the first condition that is true.",code:`mark = int(input("Your mark out of 100: "))

if mark >= 90:
    print("Excellent 🌟")
elif mark >= 75:
    print("Very good 👍")
elif mark >= 50:
    print("Pass ✅")
else:
    print("Try again 💪")
`},{k:"table",icon:"✖️",level:1,ar:"جدول الضرب",en:"Times table",dar:"تختار رقمًا، و for تكتب جدوله من 1 إلى 10.",den:"Pick a number, and for writes its table from 1 to 10.",code:`n = int(input("Which table? "))

for i in range(1, 11):
    print(f"{n} x {i} = {n * i}")
`},{k:"launch",icon:"🚀",level:1,ar:"العدّ التنازلي",en:"Countdown",dar:"range تعدّ من 10 إلى 1 للخلف، و time.sleep تنتظر بين كل رقم وآخر.",den:"range counts back from 10 to 1, and time.sleep waits between the numbers.",code:`import time

# range(البداية، النهاية، الخطوة): الخطوة -1 تعني للخلف
for i in range(10, 0, -1):
    print(i)
    time.sleep(0.3)

print("Launch! 🚀")
`,codeEn:`import time

# range(start, end, step): a step of -1 means backwards
for i in range(10, 0, -1):
    print(i)
    time.sleep(0.3)

print("Launch! 🚀")
`},{k:"guess",icon:"🎲",level:1,ar:"خمّن الرقم",en:"Guess the number",dar:"الكمبيوتر يختار رقمًا سرّيًّا، وأنت تخمّن حتى تصل إليه.",den:"The computer picks a secret number, and you guess until you find it.",code:`import random

secret = random.randint(1, 10)
tries = 0
while True:
    guess = int(input("Guess 1 to 10: "))
    tries += 1
    if guess == secret:
        print(f"Correct! 🎉 in {tries} tries")
        break
    elif guess < secret:
        print("Higher ⬆️")
    else:
        print("Lower ⬇️")
`},{k:"password",icon:"🔐",level:1,ar:"حارس كلمة السر",en:"The password guard",dar:"ثلاث محاولات فقط لكلمة السر، ثم يُقفل الباب.",den:"Only three tries for the password, then the door locks.",code:`password = "robo123"

for try_number in range(1, 4):
    word = input(f"Try {try_number}: password? ")
    if word == password:
        print("Welcome! 🔓")
        break
    print("Wrong ❌")
else:
    # هذا الجزء يعمل فقط إذا انتهت المحاولات بلا break
    print("Locked 🔒 Try later")
`,codeEn:`password = "robo123"

for try_number in range(1, 4):
    word = input(f"Try {try_number}: password? ")
    if word == password:
        print("Welcome! 🔓")
        break
    print("Wrong ❌")
else:
    # This part runs only if the tries ran out without a break
    print("Locked 🔒 Try later")
`},{k:"shop",icon:"🛒",level:1,ar:"فاتورة المشتريات",en:"The shopping bill",dar:"قائمة بالأسعار، و sum و max و min تحسب المجموع والأغلى والأرخص.",den:"A list of prices, and sum, max and min work out the total, the dearest and the cheapest.",code:`items = ["bread", "milk", "eggs", "apples"]
prices = [10, 25, 40, 30]

for i in range(len(items)):
    print(f"{items[i]:<8} {prices[i]:>4} EGP")

print("-" * 17)
print(f"Total:   {sum(prices):>4} EGP")
print("Dearest:", max(prices), "EGP")
print("Cheapest:", min(prices), "EGP")
`},{k:"pyramid",icon:"🔺",level:1,ar:"هرم النجوم",en:"Star pyramid",dar:"كل سطر فيه مسافات ثم نجوم، فتصنع النجوم هرمًا.",den:"Each line has some spaces, then some stars, so the stars make a pyramid.",code:`rows = int(input("How many rows? "))

for i in range(1, rows + 1):
    spaces = " " * (rows - i)
    stars = "⭐" * i
    print(spaces + stars)
`},{k:"square",icon:"🐢",level:1,ar:"مربع بالسلحفاة",en:"A square with the turtle",dar:"السلحفاة تمشي وترسم: forward للأمام، و left تلف بالدرجات.",den:"The turtle draws as it walks: forward moves on, and left turns by degrees.",code:`import turtle
t = turtle.Turtle()
t.color("blue")
t.pensize(4)

# 4 أضلاع، و 90 درجة في كل لفة
for i in range(4):
    t.forward(150)
    t.left(90)
`,codeEn:`import turtle
t = turtle.Turtle()
t.color("blue")
t.pensize(4)

# 4 sides, and 90 degrees at every turn
for i in range(4):
    t.forward(150)
    t.left(90)
`},{k:"forever",icon:"🔁",level:1,ar:"حلقة بلا نهاية (جرّب إيقاف)",en:"A loop that never ends (try Stop)",dar:"while True لا تتوقف وحدها، فاضغط «إيقاف» لتوقفها.",den:"while True never stops by itself, so click «Stop» to stop it.",code:`# هذا البرنامج لن ينتهي وحده!
# اضغط «إيقاف» لتوقفه
count = 0
while True:
    count += 1
    if count % 100000 == 0:
        print("still running...", count)
`,codeEn:`# This program will not finish by itself!
# Click «Stop» to stop it
count = 0
while True:
    count += 1
    if count % 100000 == 0:
        print("still running...", count)
`},{k:"words",icon:"📝",level:2,ar:"عدّاد الكلمات",en:"Word counter",dar:"split تقسّم الجملة إلى كلمات، والقاموس يعدّ كل كلمة.",den:"split cuts the sentence into words, and a dictionary counts each word.",code:`text = input("Write a sentence: ").lower()
words = text.split()

counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1

print("Words:", len(words))
for w, n in counts.items():
    print(f"{w}: {'#' * n} {n}")
`},{k:"dict",icon:"📖",level:2,ar:"قاموس صغير",en:"A little dictionary",dar:"قاموس يترجم كلمات إنجليزية إلى العربية، ويخبرك إذا لم يعرف الكلمة.",den:"A dictionary that translates English words into Arabic, and tells you when it doesn't know a word.",code:`words = {"sun": "شمس", "moon": "قمر", "cat": "قطة", "book": "كتاب", "water": "ماء"}

while True:
    w = input("A word (or stop): ").lower()
    if w == "stop":
        break
    # get تعطي قيمة بديلة إذا لم يكن المفتاح موجودًا
    print(w, "=", words.get(w, "? I don't know it"))
`,codeEn:`words = {"sun": "شمس", "moon": "قمر", "cat": "قطة", "book": "كتاب", "water": "ماء"}

while True:
    w = input("A word (or stop): ").lower()
    if w == "stop":
        break
    # get gives another value when the key isn't there
    print(w, "=", words.get(w, "? I don't know it"))
`},{k:"cipher",icon:"🕵️",level:2,ar:"الرسالة السرية",en:"The secret message",dar:"شفرة قيصر: كل حرف يتحرك 3 أماكن في الأبجدية، ثم نرجعه.",den:"Caesar's code: every letter moves 3 places in the alphabet, then we move it back.",code:`def shift(text, n):
    result = ""
    for ch in text:
        if ch.isalpha():
            # ord تعطي رقم الحرف، و chr ترجع الحرف من رقمه
            result += chr((ord(ch.lower()) - 97 + n) % 26 + 97)
        else:
            result += ch
    return result

msg = input("Your message: ")
secret = shift(msg, 3)
print("Secret:", secret)
print("Back:  ", shift(secret, -3))
`,codeEn:`def shift(text, n):
    result = ""
    for ch in text:
        if ch.isalpha():
            # ord gives the letter's number, and chr gives the letter back from its number
            result += chr((ord(ch.lower()) - 97 + n) % 26 + 97)
        else:
            result += ch
    return result

msg = input("Your message: ")
secret = shift(msg, 3)
print("Secret:", secret)
print("Back:  ", shift(secret, -3))
`},{k:"palindrome",icon:"🔄",level:2,ar:"كلمة تُقرأ من الجهتين",en:"A word that reads both ways",dar:"word[::-1] تقلب الكلمة، فنقارنها بالأصل.",den:"word[::-1] turns the word round, so we compare it with the original.",code:`word = input("A word: ").lower()
back = word[::-1]

print("Backwards:", back)
if word == back:
    print("It reads the same both ways! 🔄")
else:
    print("Not the same")
`},{k:"todo",icon:"✅",level:2,ar:"قائمة المهام",en:"To-do list",dar:"append تضيف مهمة، و remove تحذفها، و enumerate ترقّمها.",den:"append adds a task, remove deletes it, and enumerate numbers them.",code:`tasks = []

while True:
    cmd = input("add / done / show / quit: ")
    if cmd == "add":
        tasks.append(input("Task: "))
    elif cmd == "done":
        t = input("Which task is done? ")
        if t in tasks:
            tasks.remove(t)
            print("Well done! 🎉")
    elif cmd == "show":
        for i, t in enumerate(tasks, 1):
            print(i, t)
    elif cmd == "quit":
        break
`},{k:"dice",icon:"🎯",level:2,ar:"إحصاء النرد",en:"Dice statistics",dar:"نرمي النرد 6000 مرة ونرسم عمودًا لكل وجه. هل النرد عادل؟",den:"We roll the dice 6000 times and draw a bar for every face. Is the dice fair?",code:`import random

count = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0}
for i in range(6000):
    count[random.randint(1, 6)] += 1

for face, n in count.items():
    # كل # = 50 رمية
    print(face, "#" * (n // 50), n)
`,codeEn:`import random

count = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0}
for i in range(6000):
    count[random.randint(1, 6)] += 1

for face, n in count.items():
    # every # = 50 rolls
    print(face, "#" * (n // 50), n)
`},{k:"rps",icon:"✊",level:2,ar:"حجر ورقة مقص",en:"Rock, paper, scissors",dar:"تلعب ضد الكمبيوتر ثلاث جولات، والقاموس يعرف من يغلب من.",den:"Play three rounds against the computer, and a dictionary knows who beats whom.",code:`import random

beats = {"rock": "scissors", "paper": "rock", "scissors": "paper"}
me = pc = 0
for r in range(3):
    you = input("rock, paper or scissors? ")
    comp = random.choice(list(beats))
    print("Computer:", comp)
    if you == comp:
        print("Draw 🤝")
    elif beats.get(you) == comp:
        print("You win! 🎉"); me += 1
    else:
        print("Computer wins 🤖"); pc += 1
print(f"Score: you {me} - {pc} computer")
`},{k:"shapes",icon:"📐",level:2,ar:"دوال المساحات",en:"Area functions",dar:"def تصنع دالة، و return ترجع النتيجة لنستخدمها.",den:"def makes a function, and return gives back the result for us to use.",code:`import math

def rect_area(w, h):
    return w * h

def circle_area(r):
    return round(math.pi * r * r, 2)

def triangle_area(base, height):
    return base * height / 2

print("Rectangle 6 x 4:", rect_area(6, 4))
print("Circle r = 3:", circle_area(3))
print("Triangle 10, 5:", triangle_area(10, 5))
print("Two rectangles:", rect_area(6, 4) + rect_area(2, 3))
`},{k:"robot",icon:"🤖",level:2,ar:"صنف الروبوت (class)",en:"The Robot class",dar:"class تصنع نوعًا جديدًا: لكل روبوت اسم وبطارية، ويتحرك ويشحن.",den:"class makes a new type: every robot has a name and a battery, and it moves and charges.",code:`class Robot:
    def __init__(self, name, battery=100):
        self.name = name
        self.battery = battery

    def move(self, steps):
        if steps > self.battery:
            print(self.name, "needs charging 🔋")
            return
        self.battery -= steps
        print(f"{self.name} moved {steps} steps, battery {self.battery}")

    def charge(self):
        self.battery = 100
        print(self.name, "is full again ⚡")

r1 = Robot("Robo")
r2 = Robot("Mini", 30)
r1.move(40)
r2.move(50)
r2.charge()
r2.move(50)
`},{k:"bank",icon:"🏦",level:2,ar:"حساب البنك",en:"Bank account",dar:"صنف فيه إيداع وسحب، ولا يسمح بسحب أكثر من الرصيد.",den:"A class with deposit and withdraw, and it won't let you take out more than you have.",code:`class Account:
    def __init__(self, owner):
        self.owner = owner
        self.balance = 0
        self.history = []

    def deposit(self, amount):
        self.balance += amount
        self.history.append(f"+{amount}")

    def withdraw(self, amount):
        if amount > self.balance:
            print("Not enough money ❌")
            return
        self.balance -= amount
        self.history.append(f"-{amount}")

a = Account("Mona")
a.deposit(100)
a.withdraw(30)
a.withdraw(500)
print(a.owner, "has", a.balance, "EGP")
print("History:", a.history)
`},{k:"star",icon:"🌟",level:2,ar:"نجمة ملوّنة",en:"Colourful star",dar:"36 خطًّا بستة ألوان تتبادل، و % تعيدنا إلى أول لون.",den:"36 lines in six colours that take turns, and % takes us back to the first colour.",code:`import turtle
t = turtle.Turtle()
t.speed(8)
colors = ["red", "orange", "gold", "green", "blue", "purple"]

for i in range(36):
    t.color(colors[i % 6])
    t.forward(180)
    t.left(170)
`},{k:"spiral",icon:"🌀",level:2,ar:"دوامة",en:"Spiral",dar:"كل خط أطول من الذي قبله، واللفة 91 درجة بدل 90.",den:"Every line is longer than the one before, and the turn is 91 degrees, not 90.",code:`import turtle
t = turtle.Turtle()
t.speed(0)
t.pensize(2)

for i in range(120):
    t.color(["#5B3DF5", "#1E7BFF", "#18B37E", "#FF8A1F"][i % 4])
    t.forward(i * 2)
    t.left(91)
`},{k:"flower",icon:"🌸",level:2,ar:"وردة من الدوائر",en:"A flower of circles",dar:"circle ترسم دائرة، ونكررها 18 مرة ونحن نلف.",den:"circle draws a circle, and we repeat it 18 times as we turn.",code:`import turtle
t = turtle.Turtle()
t.speed(0)
colors = ["#FF5C8A", "#FF9F1C", "#7B61FF"]

for i in range(18):
    t.color(colors[i % 3])
    t.circle(70)
    t.left(20)
`},{k:"safe",icon:"🛟",level:2,ar:"قسمة لا تتوقف",en:"Division that never crashes",dar:"try و except: إذا حدث خطأ نتعامل معه بدل أن يتوقف البرنامج.",den:"try and except: if an error happens we deal with it instead of the program stopping.",code:`while True:
    try:
        a = int(input("A number: "))
        b = int(input("Divide it by: "))
        print("Answer:", a / b)
        break
    except ValueError:
        print("Please type a number 🔢")
    except ZeroDivisionError:
        print("You can't divide by zero 🚫")
`},{k:"tree",icon:"🌳",level:3,ar:"شجرة بالاستدعاء الذاتي",en:"A tree by recursion",dar:"الدالة ترسم فرعًا ثم تستدعي نفسها لترسم فرعين أصغر.",den:"The function draws a branch, then calls itself to draw two smaller branches.",code:`import turtle
t = turtle.Turtle()
t.speed(0)
t.left(90)
t.penup(); t.goto(0, -150); t.pendown()

def branch(length, level):
    if level == 0:
        return
    t.pensize(level)
    t.color("green" if level <= 2 else "saddlebrown")
    t.forward(length)
    t.left(25)
    branch(length * 0.7, level - 1)
    t.right(50)
    branch(length * 0.7, level - 1)
    t.left(25)
    t.backward(length)

branch(90, 7)
`},{k:"snow",icon:"❄️",level:3,ar:"ندفة الثلج",en:"Snowflake",dar:"منحنى كوخ: كل خط يصبح أربعة خطوط أصغر، مرة بعد مرة.",den:"The Koch curve: every line becomes four smaller lines, again and again.",code:`import turtle
t = turtle.Turtle()
t.speed(0)
t.color("#1E7BFF")
t.penup(); t.goto(-150, 90); t.pendown()

def koch(length, depth):
    if depth == 0:
        t.forward(length)
        return
    for angle in (60, -120, 60, 0):
        koch(length / 3, depth - 1)
        t.left(angle)

for i in range(3):
    koch(300, 3)
    t.right(120)
`},{k:"ball",icon:"🏀",level:3,ar:"كرة تقفز (pygame)",en:"Bouncing ball (pygame)",dar:"حلقة اللعبة: نحرّك الكرة ونعكس سرعتها عند الحافة، 60 مرة في الثانية.",den:"The game loop: we move the ball and turn its speed round at the edge, 60 times a second.",code:`import pygame

pygame.init()
screen = pygame.display.set_mode((480, 360))
pygame.display.set_caption("Bouncing ball")
clock = pygame.time.Clock()

x, y = 240, 100
dx, dy = 4, 3
running = True
while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
    x += dx
    y += dy
    # عند الحافة نعكس الاتجاه
    if x < 20 or x > 460:
        dx = -dx
    if y < 20 or y > 340:
        dy = -dy
    screen.fill((20, 24, 48))
    pygame.draw.circle(screen, (255, 140, 30), (x, y), 20)
    pygame.display.flip()
    clock.tick(60)
`,codeEn:`import pygame

pygame.init()
screen = pygame.display.set_mode((480, 360))
pygame.display.set_caption("Bouncing ball")
clock = pygame.time.Clock()

x, y = 240, 100
dx, dy = 4, 3
running = True
while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
    x += dx
    y += dy
    # at the edge we turn the direction round
    if x < 20 or x > 460:
        dx = -dx
    if y < 20 or y > 340:
        dy = -dy
    screen.fill((20, 24, 48))
    pygame.draw.circle(screen, (255, 140, 30), (x, y), 20)
    pygame.display.flip()
    clock.tick(60)
`},{k:"catch",icon:"⭐",level:3,ar:"لعبة: امسك النجوم (pygame)",en:"Game: catch the stars (pygame)",dar:"حرّك السلة بالأسهم، وكل نجمة تمسكها نقطة.",den:"Move the basket with the arrows, and every star you catch is a point.",code:`import pygame
import random

pygame.init()
screen = pygame.display.set_mode((480, 400))
pygame.display.set_caption("Catch the stars ⭐")
clock = pygame.time.Clock()
font = pygame.font.Font(None, 36)

px = 200
sx, sy = random.randint(20, 460), 0
score = 0
running = True
while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
    keys = pygame.key.get_pressed()
    if keys[pygame.K_LEFT] and px > 0:
        px -= 7
    if keys[pygame.K_RIGHT] and px < 400:
        px += 7
    sy += 5
    # هل لمست النجمة السلة؟
    if sy > 350 and px < sx < px + 80:
        score += 1
        sx, sy = random.randint(20, 460), 0
    elif sy > 400:
        sx, sy = random.randint(20, 460), 0
    screen.fill((15, 20, 45))
    pygame.draw.circle(screen, (255, 215, 0), (sx, sy), 12)
    pygame.draw.rect(screen, (90, 200, 120), (px, 360, 80, 20))
    screen.blit(font.render(f"Score: {score}", True, (255, 255, 255)), (10, 10))
    pygame.display.flip()
    clock.tick(60)
`,codeEn:`import pygame
import random

pygame.init()
screen = pygame.display.set_mode((480, 400))
pygame.display.set_caption("Catch the stars ⭐")
clock = pygame.time.Clock()
font = pygame.font.Font(None, 36)

px = 200
sx, sy = random.randint(20, 460), 0
score = 0
running = True
while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
    keys = pygame.key.get_pressed()
    if keys[pygame.K_LEFT] and px > 0:
        px -= 7
    if keys[pygame.K_RIGHT] and px < 400:
        px += 7
    sy += 5
    # did the star touch the basket?
    if sy > 350 and px < sx < px + 80:
        score += 1
        sx, sy = random.randint(20, 460), 0
    elif sy > 400:
        sx, sy = random.randint(20, 460), 0
    screen.fill((15, 20, 45))
    pygame.draw.circle(screen, (255, 215, 0), (sx, sy), 12)
    pygame.draw.rect(screen, (90, 200, 120), (px, 360, 80, 20))
    screen.blit(font.render(f"Score: {score}", True, (255, 255, 255)), (10, 10))
    pygame.display.flip()
    clock.tick(60)
`},{k:"snake",icon:"🐍",level:3,ar:"لعبة الثعبان (pygame)",en:"Snake game (pygame)",dar:"الثعبان قائمة من المربعات: نضيف رأسًا ونحذف الذيل، ويطول عندما يأكل.",den:"The snake is a list of squares: we add a head and remove the tail, and it grows when it eats.",code:`import pygame
import random

pygame.init()
S = 20                       # حجم المربع
screen = pygame.display.set_mode((400, 400))
pygame.display.set_caption("Snake 🐍")
clock = pygame.time.Clock()

snake = [(10, 10), (9, 10), (8, 10)]
d = (1, 0)
food = (15, 10)
running = True
while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_UP and d != (0, 1): d = (0, -1)
            if event.key == pygame.K_DOWN and d != (0, -1): d = (0, 1)
            if event.key == pygame.K_LEFT and d != (1, 0): d = (-1, 0)
            if event.key == pygame.K_RIGHT and d != (-1, 0): d = (1, 0)
    head = ((snake[0][0] + d[0]) % 20, (snake[0][1] + d[1]) % 20)
    if head in snake:
        # الثعبان عضّ نفسه: نبدأ من جديد
        snake, d = [(10, 10), (9, 10), (8, 10)], (1, 0)
        continue
    snake.insert(0, head)
    if head == food:
        food = (random.randint(0, 19), random.randint(0, 19))
    else:
        snake.pop()
    screen.fill((16, 22, 40))
    pygame.draw.rect(screen, (255, 80, 90), (food[0] * S, food[1] * S, S, S))
    for x, y in snake:
        pygame.draw.rect(screen, (90, 220, 120), (x * S + 1, y * S + 1, S - 2, S - 2))
    pygame.display.flip()
    clock.tick(8)
`,codeEn:`import pygame
import random

pygame.init()
S = 20                       # the size of a square
screen = pygame.display.set_mode((400, 400))
pygame.display.set_caption("Snake 🐍")
clock = pygame.time.Clock()

snake = [(10, 10), (9, 10), (8, 10)]
d = (1, 0)
food = (15, 10)
running = True
while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_UP and d != (0, 1): d = (0, -1)
            if event.key == pygame.K_DOWN and d != (0, -1): d = (0, 1)
            if event.key == pygame.K_LEFT and d != (1, 0): d = (-1, 0)
            if event.key == pygame.K_RIGHT and d != (-1, 0): d = (1, 0)
    head = ((snake[0][0] + d[0]) % 20, (snake[0][1] + d[1]) % 20)
    if head in snake:
        # the snake bit itself: we start again
        snake, d = [(10, 10), (9, 10), (8, 10)], (1, 0)
        continue
    snake.insert(0, head)
    if head == food:
        food = (random.randint(0, 19), random.randint(0, 19))
    else:
        snake.pop()
    screen.fill((16, 22, 40))
    pygame.draw.rect(screen, (255, 80, 90), (food[0] * S, food[1] * S, S, S))
    for x, y in snake:
        pygame.draw.rect(screen, (90, 220, 120), (x * S + 1, y * S + 1, S - 2, S - 2))
    pygame.display.flip()
    clock.tick(8)
`},{k:"bars",icon:"📊",level:3,ar:"رسم بياني بالأعمدة",en:"Bar chart",dar:"matplotlib يحوّل الأرقام إلى رسم: درجات الحرارة في أسبوع.",den:"matplotlib turns numbers into a picture: the temperatures in a week.",code:`import matplotlib.pyplot as plt

days = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"]
temps = [24, 26, 29, 31, 28, 25, 23]
# الأيام الحارّة باللون الأحمر
colors = ["tomato" if t >= 28 else "skyblue" for t in temps]

plt.bar(days, temps, color=colors)
plt.title("Temperature this week")
plt.ylabel("°C")
plt.show()
`,codeEn:`import matplotlib.pyplot as plt

days = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"]
temps = [24, 26, 29, 31, 28, 25, 23]
# the hot days in red
colors = ["tomato" if t >= 28 else "skyblue" for t in temps]

plt.bar(days, temps, color=colors)
plt.title("Temperature this week")
plt.ylabel("°C")
plt.show()
`},{k:"waves",icon:"〰️",level:3,ar:"موجات sin و cos",en:"sin and cos waves",dar:"numpy يحسب 200 نقطة مرة واحدة، و plot يرسم خطًّا لكل موجة.",den:"numpy works out 200 points at once, and plot draws a line for every wave.",code:`import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 4 * np.pi, 200)
plt.plot(x, np.sin(x), label="sin")
plt.plot(x, np.cos(x), label="cos")
plt.axhline(0, color="gray", linewidth=0.8)
plt.legend()
plt.title("Waves")
plt.show()
`},{k:"sort",icon:"📶",level:3,ar:"الترتيب بالفقاعات",en:"Bubble sort",dar:"نقارن كل رقمين متجاورين ونبدّلهما، ونطبع القائمة بعد كل جولة.",den:"We compare each pair of neighbours and swap them, and print the list after every round.",code:`nums = [5, 1, 4, 2, 8, 3]
print("Start: ", nums)

for r in range(len(nums) - 1):
    swapped = False
    for i in range(len(nums) - 1 - r):
        if nums[i] > nums[i + 1]:
            nums[i], nums[i + 1] = nums[i + 1], nums[i]
            swapped = True
    print(f"Round {r + 1}:", nums)
    # إذا لم نبدّل شيئًا فالقائمة مرتبة
    if not swapped:
        break

print("Sorted:", nums)
`,codeEn:`nums = [5, 1, 4, 2, 8, 3]
print("Start: ", nums)

for r in range(len(nums) - 1):
    swapped = False
    for i in range(len(nums) - 1 - r):
        if nums[i] > nums[i + 1]:
            nums[i], nums[i + 1] = nums[i + 1], nums[i]
            swapped = True
    print(f"Round {r + 1}:", nums)
    # if we swapped nothing, the list is sorted
    if not swapped:
        break

print("Sorted:", nums)
`},{k:"binary",icon:"🔎",level:3,ar:"الكمبيوتر يخمّن رقمك",en:"The computer guesses your number",dar:"البحث الثنائي: كل سؤال يقسم المجال نصفين، فيكفي 7 أسئلة لأي رقم حتى 100.",den:"Binary search: every question cuts the range in half, so 7 questions are enough for any number up to 100.",code:`print("Think of a number from 1 to 100 🤔")
low, high = 1, 100
tries = 0
while low <= high:
    mid = (low + high) // 2
    tries += 1
    ans = input(f"Is it {mid}? (yes / higher / lower) ")
    if ans == "yes":
        print(f"Found it in {tries} tries! 🎯")
        break
    elif ans == "higher":
        low = mid + 1
    else:
        high = mid - 1
`},{k:"primes",icon:"🔢",level:3,ar:"الأعداد الأولية",en:"Prime numbers",dar:"غربال إراتوستينس: نشطب مضاعفات كل عدد، فيبقى الأوّلي.",den:"The sieve of Eratosthenes: we cross out the multiples of each number, and the primes are left.",code:`N = 100
is_prime = [True] * (N + 1)
is_prime[0] = is_prime[1] = False

for n in range(2, int(N ** 0.5) + 1):
    if is_prime[n]:
        # نشطب 2n و 3n و 4n ...
        for m in range(n * n, N + 1, n):
            is_prime[m] = False

primes = [n for n in range(N + 1) if is_prime[n]]
print(primes)
print("There are", len(primes), "primes up to", N)
`,codeEn:`N = 100
is_prime = [True] * (N + 1)
is_prime[0] = is_prime[1] = False

for n in range(2, int(N ** 0.5) + 1):
    if is_prime[n]:
        # we cross out 2n, 3n, 4n ...
        for m in range(n * n, N + 1, n):
            is_prime[m] = False

primes = [n for n in range(N + 1) if is_prime[n]]
print(primes)
print("There are", len(primes), "primes up to", N)
`},{k:"fib",icon:"🐚",level:3,ar:"فيبوناتشي والنسبة الذهبية",en:"Fibonacci and the golden ratio",dar:"كل رقم هو مجموع الرقمين قبله، والقسمة بينهما تقترب من 1.618.",den:"Every number is the sum of the two before it, and dividing them gets close to 1.618.",code:`a, b = 1, 1
for i in range(15):
    print(f"{b:>4}   {b / a:.4f}")
    a, b = b, a + b
`},{k:"passgen",icon:"🔑",level:3,ar:"صانع كلمات السر",en:"Password maker",dar:"random.choice تختار حروفًا وأرقامًا ورموزًا، فتصنع كلمة سر قوية.",den:"random.choice picks letters, digits and symbols to make a strong password.",code:`import random
import string

chars = string.ascii_letters + string.digits + "!@#$%"
n = int(input("How long? "))

for i in range(3):
    pw = "".join(random.choice(chars) for _ in range(n))
    print(pw)
`},{k:"knn",icon:"🍎",level:3,ar:"ذكاء اصطناعي: فاكهة أم ماذا؟",en:"AI: which fruit is it?",dar:"أقرب جار (k-NN): البرنامج يقارن الفاكهة الجديدة بأمثلة يعرفها ويختار الأقرب.",den:"Nearest neighbour (k-NN): the program compares the new fruit with examples it knows and picks the closest.",code:`# (الوزن بالجرام، القطر بالسنتيمتر) والاسم
examples = [((150, 7), "apple"), ((170, 8), "apple"), ((120, 7), "orange"),
            ((130, 7.5), "orange"), ((10, 2), "grape"), ((12, 2.2), "grape")]

def distance(a, b):
    return ((a[0] - b[0]) ** 2 + ((a[1] - b[1]) * 20) ** 2) ** 0.5

w = float(input("Weight in grams: "))
d = float(input("Width in cm: "))
best = min(examples, key=lambda e: distance(e[0], (w, d)))
print("I think it is:", best[1])
`,codeEn:`# (weight in grams, width in cm) and the name
examples = [((150, 7), "apple"), ((170, 8), "apple"), ((120, 7), "orange"),
            ((130, 7.5), "orange"), ((10, 2), "grape"), ((12, 2.2), "grape")]

def distance(a, b):
    return ((a[0] - b[0]) ** 2 + ((a[1] - b[1]) * 20) ** 2) ** 0.5

w = float(input("Weight in grams: "))
d = float(input("Width in cm: "))
best = min(examples, key=lambda e: distance(e[0], (w, d)))
print("I think it is:", best[1])
`},{k:"perceptron",icon:"🧠",level:3,ar:"خلية عصبية تتعلّم",en:"A neuron that learns",dar:"خلية عصبية واحدة تتعلّم «و» (AND) من الأمثلة: تخطئ فتعدّل أوزانها.",den:"One neuron learns AND from examples: when it is wrong it changes its weights.",code:`data = [((0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)]
w1, w2, bias = 0.0, 0.0, 0.0
rate = 0.2

for epoch in range(10):
    errors = 0
    for (a, b), target in data:
        out = 1 if a * w1 + b * w2 + bias > 0 else 0
        err = target - out
        if err:
            errors += 1
            # نحرّك الأوزان قليلًا في اتجاه الإجابة الصحيحة
            w1 += rate * err * a
            w2 += rate * err * b
            bias += rate * err
    print(f"Round {epoch + 1}: {errors} mistakes")
    if errors == 0:
        break

for (a, b), _ in data:
    print(a, "AND", b, "=", 1 if a * w1 + b * w2 + bias > 0 else 0)
`,codeEn:`data = [((0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)]
w1, w2, bias = 0.0, 0.0, 0.0
rate = 0.2

for epoch in range(10):
    errors = 0
    for (a, b), target in data:
        out = 1 if a * w1 + b * w2 + bias > 0 else 0
        err = target - out
        if err:
            errors += 1
            # we move the weights a little towards the right answer
            w1 += rate * err * a
            w2 += rate * err * b
            bias += rate * err
    print(f"Round {epoch + 1}: {errors} mistakes")
    if errors == 0:
        break

for (a, b), _ in data:
    print(a, "AND", b, "=", 1 if a * w1 + b * w2 + bias > 0 else 0)
`},{k:"quiz",icon:"❓",level:3,ar:"مسابقة كاملة",en:"A complete quiz",dar:"قائمة من (السؤال، الإجابة)، ونحسب النتيجة والنسبة في النهاية.",den:"A list of (question, answer) pairs, and we work out the score and the percentage at the end.",code:`questions = [("5 + 7", "12"), ("Capital of Egypt", "cairo"), ("9 x 3", "27"), ("Colour of the sky", "blue")]
score = 0

for q, right in questions:
    ans = input(q + " = ? ").strip().lower()
    if ans == right:
        print("✅ Right")
        score += 1
    else:
        print("❌ The answer is", right)

percent = score * 100 // len(questions)
print(f"Score: {score}/{len(questions)} ({percent}%)")
print("Excellent! 🏆" if percent == 100 else "Good try 💪")
`}];dn({"🖼 صور وأصوات":"🖼 Images & sounds","صور وأصوات للعبة (pygame)":"Images and sounds for the game (pygame)","ضيف صورة أو صوت":"Add an image or sound","🖼 صور وأصوات اللعبة":"🖼 Game images & sounds","الملفات دي بتتحفظ جوه المشروع. في الكود اكتب اسمها زي ما هو:":"These files are saved inside the project. In the code, write the name as it is:","🔊 أصوات جاهزة من غير ملفات":"🔊 Built-in sounds (no file needed)",اسمع:"Listen","انسخ السطر":"Copy the line","📋 اتنسخ":"📋 Copied","لسه مفيش ملفات. ضيف صورة شخصية أو خلفية، أو صوت.":"No files yet. Add a character or background image, or a sound.","الملف ده مش صورة ولا صوت":"This file is not an image or a sound","مفيش مكان على الجهاز للملف ده":"No room on this device for this file","🎮 اللعبة":"🎮 Game","اضغط على الشاشة عشان تلعب بالكيبورد":"Click the screen to play with the keyboard","شاشة اللعبة":"Game screen","🏀 كورة بتنط (pygame)":"🏀 Bouncing ball (pygame)","🎮 لعبة: امسك النجوم (pygame)":"🎮 Game: catch the stars (pygame)","روبو بايثون: تعلم بايثون للأطفال أونلاين بالعربي وارسم بـ Python turtle":"Robo Python: learn Python online for kids and draw with Python turtle","كورس بايثون":"Python course",شغّل:"Run","▶ شغّل":"▶ Run",إيقاف:"Stop","بيجهّز بايثون…":"Getting Python ready…","اسم المشروع":"Project name","💾 حفظ":"💾 Save","⋯ المزيد":"⋯ More","📄 مشروع جديد":"📄 New project","📂 فتح ملف .py":"📂 Open a .py file","⬇ تحميل الكود (.py)":"⬇ Download the code (.py)","🔠 تكبير الخط":"🔠 Bigger text","🔡 تصغير الخط":"🔡 Smaller text","أمثلة جاهزة":"Ready examples","✨ أمثلة جاهزة":"✨ Ready examples",الكود:"Code","Ctrl + Enter = شغّل":"Ctrl + Enter = Run","🖥 النتيجة":"🖥 Output","🐢 الرسم":"🐢 Drawing","🧹 امسح":"🧹 Clear","إدخال ↵":"Enter ↵","المشاريع محفوظة على الجهاز ده. (الحفظ في حسابك على أي جهاز جاي قريب.)":"Projects are saved on this device. (Saving to your account on any device is coming soon.)","أدوات المحرر":"Editor tools",النتيجة:"Output","امسح النتيجة":"Clear the output","اكتب إجابتك":"Type your answer","رسم السلحفاة":"Turtle drawing",'# أهلًا بيك في محرر بايثون من Robo Egypt 🐍\n# اكتب الكود هنا ودوس «شغّل» (أو Ctrl + Enter)\n\nname = input("What\'s your name? ")\nprint("Hello", name, "👋")\n\nfor i in range(1, 4):\n    print("Robo step", i, "🚀")\n':`# Welcome to the Robo Egypt Python editor 🐍
# Write your code here and click «Run» (or Ctrl + Enter)

name = input("What's your name? ")
print("Hello", name, "👋")

for i in range(1, 4):
    print("Robo step", i, "🚀")
`,"👋 أهلًا يا عالم":"👋 Hello world","🧮 آلة حاسبة":"🧮 Calculator","🎲 خمّن الرقم":"🎲 Guess the number","✖️ جدول الضرب":"✖️ Times table","🐢 مربع بالسلحفاة":"🐢 Turtle square","🌟 نجمة ملوّنة":"🌟 Colourful star","🌀 دوامة":"🌀 Spiral","🔁 لوب مالوش آخر (جرّب إيقاف)":"🔁 A loop that never ends (try Stop)",'# بايثون بياخد الإدخال كلام، فبنحوّله رقم بـ int()\na = int(input("First number: "))\nb = int(input("Second number: "))\nprint("Sum =", a + b)\nprint("Product =", a * b)\n':`# Python reads input as text, so we turn it into a number with int()
a = int(input("First number: "))
b = int(input("Second number: "))
print("Sum =", a + b)
print("Product =", a * b)
`,'# البرنامج ده مش هيخلص لوحده!\n# دوس «إيقاف» عشان توقفه\ncount = 0\nwhile True:\n    count += 1\n    if count % 100000 == 0:\n        print("still running...", count)\n':`# This program never ends by itself!
# Click «Stop» to stop it
count = 0
while True:
    count += 1
    if count % 100000 == 0:
        print("still running...", count)
`,مشروع:"Project",مشروعي:"My project","💾 اتحفظ:":"💾 Saved:","مقدرتش أحفظ على الجهاز ده":"Could not save on this device","لسه مفيش مشاريع":"No projects yet",افتح:"Open","متأكد؟":"Sure?","# مشروع جديد 🐍":"# New project 🐍","الملف كبير أوي":"The file is too big","📂 اتفتح:":"📂 Opened:",'فيه غلطة في كتابة السطر: يمكن قوس ) أو علامة " ناقصة، أو : ناقصة في آخر if أو for أو while.':'There is a typing mistake in this line: maybe a ) or a " is missing, or a : at the end of if, for or while.',"المسافات في أول السطر مش مظبوطة: السطور اللي جوه if أو for لازم تبدأ بـ 4 مسافات (زرار Tab).":"The spaces at the start of the line are wrong: lines inside if or for must start with 4 spaces (the Tab key).","خلطت Tab ومسافات في أول السطر. استخدم 4 مسافات بس.":"You mixed Tab and spaces at the start of the line. Use 4 spaces only.",'بايثون مش عارف الكلمة دي. اتأكد من الكتابة (Print غير print)، أو إنك عملت المتغير الأول، أو إن الكلام بين " ".':'Python does not know this word. Check the spelling (Print is not print), that you made the variable first, or that text is between " ".',"بتخلط نوعين مع بعض، زي رقم وكلام. استخدم int() للأرقام اللي جاية من input، أو str() عشان تحوّل الرقم لكلام.":"You are mixing two types, like a number and text. Use int() for numbers from input, or str() to turn a number into text.","القيمة مش مناسبة: مثلًا int() محتاج رقم، مش كلام.":"The value does not fit: for example int() needs a number, not text.","مينفعش تقسم على صفر!":"You can’t divide by zero!","بتطلب عنصر مش موجود في الليستة. أول عنصر رقمه 0، وآخر عنصر رقمه len - 1.":"You asked for an item that is not in the list. The first item is 0 and the last is len - 1.","المفتاح ده مش موجود في القاموس (dict).":"This key is not in the dictionary (dict).","الحاجة دي معندهاش الأمر ده. اتأكد من اسم الأمر بعد النقطة.":"This thing does not have that command. Check the name after the dot.","المكتبة دي مش موجودة هنا. جرّب random أو math أو turtle.":"This library is not available here. Try random, math or turtle.","مقدرناش نجيب الحاجة دي من المكتبة.":"Could not import that from the library.","الدالة بتنادي نفسها من غير ما تقف.":"The function keeps calling itself without stopping.","حصلت غلطة:":"An error happened:","حصلت مشكلة في تحميل بايثون. حدّث الصفحة.":"Python failed to load. Refresh the page.","بيجهّز بايثون… (أول مرة بتاخد شوية)":"Getting Python ready… (the first time takes a little while)","بايثون جاهز ✓":"Python is ready ✓","مقدرناش نحمّل بايثون. اتأكد من النت وحدّث الصفحة.":"Could not load Python. Check the internet and refresh the page.","شغّال…":"Running…","خلص ✓":"Done ✓","(البرنامج خلص ومطبعش حاجة. استخدم print عشان تشوف نتيجة)":"(The program finished without printing anything. Use print to see a result)","⏹ وقّفت البرنامج.":"⏹ You stopped the program.",اتوقف:"Stopped","input() مش شغالة في المتصفح ده":"input() does not work in this browser","جرّب Chrome أو Edge أو Firefox جديد، أو حدّث الصفحة مرة.":"Try a recent Chrome, Edge or Firefox, or refresh the page once.","فيه مشكلة":"There is a problem","فيه غلطة":"There is an error","مستني إجابتك ⌨":"Waiting for your answer ⌨","✏️ الكود":"✏️ Code","👁 النتيجة":"👁 Output"});dn({"re:^مقدرناش نحمّل بايثون\\. اتأكد من النت وحدّث الصفحة\\.(.*)$":"Could not load Python. Check the internet and refresh the page.$1"});const o=e=>document.getElementById(e);let Y=!1;if(!self.crossOriginIsolated&&"serviceWorker"in navigator&&location.protocol!=="file:"){let e=!1;try{e=sessionStorage.getItem("coi-tried")==="1"}catch{}if(!e){try{sessionStorage.setItem("coi-tried","1")}catch{}Y=!0,setTimeout(()=>{Y&&(Y=!1,Ie())},4e3),navigator.serviceWorker.register("/coi-sw.js",{scope:"/"}).then(n=>{n.active&&!navigator.serviceWorker.controller?location.reload():navigator.serviceWorker.ready.then(()=>location.reload())}).catch(()=>{Y&&(Y=!1,Ie())})}}const re=!!self.crossOriginIsolated;let fn="/vendor/pyodide/";const De=new URLSearchParams(location.search).get("pyo");De&&/^\/[^/]/.test(De)&&(fn=location.origin+De.replace(/\/?$/,"/"));const Me=_(`# أهلًا بيك في محرر بايثون من Robo Egypt 🐍
# اكتب الكود هنا ودوس «شغّل» (أو Ctrl + Enter)

name = input("What's your name? ")
print("Hello", name, "👋")

for i in range(1, 4):
    print("Robo step", i, "🚀")
`),Se=e=>I?e.en:e.ar,Hn=e=>I?e.den:e.dar,$n=e=>I&&e.codeEn?e.codeEn:e.code;let We=0;const N=In(o("editor"),{debug:!0,onRun:()=>ke(),onSave:()=>F(!0),onChange:()=>{clearTimeout(We),We=setTimeout(()=>F(!1),600)}}),le=N.view,G=N.get,je=N.set,hn=N.mark;let H=17;try{H=+localStorage.getItem("robo-lab-fs")||17}catch{}const Ke=()=>{o("editor").style.setProperty("--fs",H+"px"),o("out").style.fontSize=H-2+"px";try{localStorage.setItem("robo-lab-fs",H)}catch{}le.requestMeasure()};Ke();const gn="robo-lab-py",Kn=()=>{try{return JSON.parse(localStorage.getItem(gn))||null}catch{return null}};let T=Kn()||{cur:null,list:[]};const ee=()=>{Pn(T.cur);try{return localStorage.setItem(gn,JSON.stringify(T)),!0}catch{return!1}},Ye=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6),ye=()=>T.list.find(e=>e.id===T.cur);function ae(e,n){const t={id:Ye(),name:e||_("مشروع")+" "+(T.list.length+1),code:n??Me,t:Date.now()};T.list.unshift(t),T.cur=t.id,ee(),ue(t.id)}function ue(e){const n=T.list.find(t=>t.id===e);n&&(T.cur=e,ee(),o("pname").value=n.name,je(n.code),clearTimeout(We),setTimeout(()=>{try{En.render()}catch{}}))}function F(e){let n=ye();n||(n={id:Ye(),name:o("pname").value||_("مشروعي"),code:"",t:0},T.list.unshift(n),T.cur=n.id),n.code=G(),n.name=(o("pname").value||"").trim()||_("مشروعي"),n.t=Date.now();const t=ee();e&&me(t?_("💾 اتحفظ:")+" "+n.name:_("مقدرتش أحفظ على الجهاز ده"))}{const e=r=>r.code,n=Mn();T.list=T.list.filter(r=>r.id===n||!(r.blank&&r.blank===e(r))),T.list.forEach(r=>{r.id!==n&&delete r.blank}),T.cur=null;let t=null;try{const r=location.hash.match(/^#code=([\s\S]*)$/);r&&(t=decodeURIComponent(r[1]))}catch{}if(!t&&n&&T.list.some(r=>r.id===n))ue(n);else if(t&&!Y)history.replaceState(null,"",location.pathname+location.search),ae(_("من الدرس"),t);else{ae(_("مشروع")+" "+(T.list.length+1),Me);{const r=ye();r&&(r.blank=e(r),ee())}}}o("pname").addEventListener("change",()=>F(!1));function yn(){const e=o("projList");if(!T.list.length){e.innerHTML='<li class="empty">لسه مفيش مشاريع</li>';return}e.innerHTML=T.list.map(n=>`<li class="${n.id===T.cur?"cur":""}"><span class="nm"><b dir="auto"></b><small>${new Date(n.t).toLocaleString(I?"en-GB":"ar-EG",{dateStyle:"medium",timeStyle:"short"})}</small></span>
    <button class="btn ghost small" data-open="${n.id}">افتح</button><button class="btn ghost small" data-del="${n.id}" aria-label="امسح">🗑</button></li>`).join(""),e.querySelectorAll("li b").forEach((n,t)=>{n.textContent=T.list[t].name}),e.querySelectorAll("[data-open]").forEach(n=>n.onclick=()=>{F(!1),ue(n.dataset.open),Be()}),e.querySelectorAll("[data-del]").forEach(n=>n.onclick=()=>{const t=T.list.find(r=>r.id===n.dataset.del);if(n.dataset.sure!=="1"){n.dataset.sure="1",n.textContent="متأكد؟";return}T.list=T.list.filter(r=>r!==t),T.cur===t.id&&(T.list.length?ue(T.list[0].id):ae(_("مشروعي"),Me)),ee(),yn()})}const Be=()=>{o("projModal").hidden=!0,o("myBtn").focus()};o("myBtn").onclick=()=>{F(!1),yn(),o("projModal").hidden=!1,o("pmClose").focus()};o("pmClose").onclick=Be;o("projModal").addEventListener("click",e=>{e.target.id==="projModal"&&Be()});const Ce=o("moreList"),ce=e=>{Ce.hidden=!e,o("moreBtn").setAttribute("aria-expanded",String(e))};o("moreBtn").onclick=e=>{e.stopPropagation(),ce(Ce.hidden)};document.addEventListener("click",e=>{!Ce.hidden&&!Ce.contains(e.target)&&ce(!1)});addEventListener("keydown",e=>{e.key==="Escape"&&(ce(!1),o("projModal").hidden||Be())});o("newBtn").onclick=()=>{ce(!1),F(!1),ae(null,_("# مشروع جديد 🐍")+`

`),le.focus()};o("dlBtn").onclick=()=>{ce(!1);const e=((o("pname").value||"robo").trim().replace(/[\\/:*?"<>|]+/g,"").replace(/\s+/g,"_")||"robo")+".py",n=document.createElement("a");n.href=URL.createObjectURL(new Blob([G()],{type:"text/x-python"})),n.download=e,document.body.appendChild(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(n.href),2e3)};o("openBtn").onclick=()=>{ce(!1),o("fileIn").click()};o("fileIn").onchange=async()=>{const e=o("fileIn").files[0];if(e){if(e.size>5e5){me("الملف كبير أوي");return}F(!1),ae(e.name.replace(/\.(py|txt)$/i,""),await e.text()),o("fileIn").value="",me(_("📂 اتفتح:")+" "+e.name)}};o("fontUp").onclick=()=>{H=Math.min(28,H+2),Ke()};o("fontDn").onclick=()=>{H=Math.max(12,H-2),Ke()};for(const e of[1,2,3]){const n=document.createElement("optgroup");n.label=I?Te[e].en:Te[e].ar,Ee.forEach((t,r)=>{if(t.level!==e)return;const i=document.createElement("option");i.value=r,i.textContent=t.icon+" "+Se(t),n.appendChild(i)}),o("examples").appendChild(n)}function bn(e){const n=Ee[e];n&&(F(!1),ae(Se(n),$n(n)),le.focus(),me("✨ "+Se(n)+(I?": click ▶ Run":": اضغط ▶ شغّل")))}o("examples").onchange=()=>{const e=o("examples").value;o("examples").value="",e!==""&&bn(+e)};function Yn(){var n;let e=o("exDlg");if(!e){e=document.createElement("dialog"),e.id="exDlg",e.className="pyExDlg",e.innerHTML=`<div class="pxHead"><h2>📚 ${I?"Ready examples":"أمثلة جاهزة"}</h2><span class="grow"></span><button type="button" class="pxX" aria-label="${I?"Close":"إغلاق"}">✕</button></div>
      <p class="pxNote">${I?"Pick an example and it opens as a new project (yours stays in «My projects»). Then click ▶ Run, change the code and try again.":"اختر مثالًا فيفتح في مشروع جديد (ومشروعك يبقى في «مشاريعي»). ثم اضغط ▶ شغّل، وغيّر الكود وجرّب من جديد."}</p><div class="pxGrid"></div>`;let t="";for(const r of[1,2,3])t+=`<div class="pxLvl">${I?Te[r].en:Te[r].ar}</div>`,Ee.forEach((i,p)=>{i.level===r&&(t+=`<button type="button" class="pxCard" data-i="${p}"><span class="t"><span class="ic">${i.icon}</span><span></span></span><span class="d"></span></button>`)});e.querySelector(".pxGrid").innerHTML=t,e.querySelectorAll(".pxCard").forEach(r=>{const i=Ee[+r.dataset.i];r.querySelector(".t span:last-child").textContent=Se(i),r.querySelector(".d").textContent=Hn(i),r.onclick=()=>{e.close(),bn(+r.dataset.i)}}),e.querySelector(".pxX").onclick=()=>e.close(),e.addEventListener("click",r=>{r.target===e&&e.close()}),document.body.appendChild(e)}e.showModal(),(n=e.querySelector(".pxCard"))==null||n.focus()}{const e=o("examples"),n=()=>matchMedia("(max-width:760px)").matches||!!window.Capacitor||window.parent&&window.parent!==window||/Electron/i.test(navigator.userAgent),t=r=>{n()||(r.preventDefault(),r.stopPropagation(),e.blur(),Yn())};e.addEventListener("mousedown",t),e.addEventListener("keydown",r=>{(r.key==="Enter"||r.key===" ")&&t(r)})}let rn=0;function me(e){const n=o("toast");n.textContent=e,n.hidden=!1,clearTimeout(rn),rn=setTimeout(()=>n.hidden=!0,2200)}const z=o("out");let fe=[],Oe=0,pe=0;function te(e,n){fe.push([e,n]),Oe||(Oe=requestAnimationFrame(zn))}function zn(){Oe=0;const e=document.createDocumentFragment();for(const[n,t]of fe){if(t==="img"){e.appendChild(n),pe+=2e3;continue}if(pe+=n.length,t){const r=document.createElement("span");r.className=t,r.textContent=n,e.appendChild(r)}else e.appendChild(document.createTextNode(n))}for(fe=[],z.appendChild(e);pe>6e4&&z.firstChild;){const n=z.firstChild;pe-=n.nodeName==="IMG"?2e3:n.textContent.length,n.remove()}z.scrollTop=z.scrollHeight}function Vn(e){const n=document.createElement("img");return n.className="plot",n.alt="رسم بياني",n.src=URL.createObjectURL(new Blob([e],{type:"image/png"})),n}function wn(){fe=[],z.textContent="",pe=0,o("errBox").hidden=!0}o("clrBtn").onclick=wn;const an={SyntaxError:'فيه غلطة في كتابة السطر: يمكن قوس ) أو علامة " ناقصة، أو : ناقصة في آخر if أو for أو while.',IndentationError:"المسافات في أول السطر مش مظبوطة: السطور اللي جوه if أو for لازم تبدأ بـ 4 مسافات (زرار Tab).",TabError:"خلطت Tab ومسافات في أول السطر. استخدم 4 مسافات بس.",NameError:'بايثون مش عارف الكلمة دي. اتأكد من الكتابة (Print غير print)، أو إنك عملت المتغير الأول، أو إن الكلام بين " ".',TypeError:"بتخلط نوعين مع بعض، زي رقم وكلام. استخدم int() للأرقام اللي جاية من input، أو str() عشان تحوّل الرقم لكلام.",ValueError:"القيمة مش مناسبة: مثلًا int() محتاج رقم، مش كلام.",ZeroDivisionError:"مينفعش تقسم على صفر!",IndexError:"بتطلب عنصر مش موجود في الليستة. أول عنصر رقمه 0، وآخر عنصر رقمه len - 1.",KeyError:"المفتاح ده مش موجود في القاموس (dict).",AttributeError:"الحاجة دي معندهاش الأمر ده. اتأكد من اسم الأمر بعد النقطة.",ModuleNotFoundError:"المكتبة دي مش موجودة هنا. جرّب random أو math أو turtle.",ImportError:"مقدرناش نجيب الحاجة دي من المكتبة.",RecursionError:"الدالة بتنادي نفسها من غير ما تقف.",other:"حصلت غلطة:"};function Xn(e){const n=e.msg||"",t=n.trim().split(`
`).filter(l=>l.trim()),r=(t[t.length-1]||"").replace(/^PythonError:\s*/,""),i=[...n.matchAll(/\b(\w+(?:Error|Exception|Interrupt))\b/g)].map(l=>l[1]).filter(l=>l!=="PythonError"),p=e.type||i[i.length-1]||"",c=[...n.matchAll(/File "<exec>", line (\d+)/g)].pop()||n.match(/\(<exec>, line (\d+)\)/)||n.match(/detected at line (\d+)/);return{name:p,line:c?+c[1]:0,last:r,text:_n({lang:"py",msg:n,code:G()})||an[p]||an.other}}const ze=o("cv"),P=ze.getContext("2d"),be=ze.width,we=ze.height,Pe=document.createElement("canvas");Pe.width=be;Pe.height=we;const B=Pe.getContext("2d"),Q=e=>be/2+e,J=e=>we/2-e;let y,q=[],Ae=0,_e=!1;function kn(){y={x:0,y:0,h:0,down:!0,c:"black",w:1,v:!0,speed:6,bg:"#fff",fill:null,cur:null},q=[],B.clearRect(0,0,be,we),_e=!1,vn()}function vn(){P.fillStyle=y.bg,P.fillRect(0,0,be,we),P.drawImage(Pe,0,0),y.v&&(P.save(),P.translate(Q(y.x),J(y.y)),P.rotate(-y.h*Math.PI/180),P.fillStyle="#18B37E",P.strokeStyle="#0E5E41",P.lineWidth=1.5,P.beginPath(),P.ellipse(0,0,9,7,0,0,Math.PI*2),P.fill(),P.stroke(),P.beginPath(),P.arc(11,0,4,0,Math.PI*2),P.fill(),P.stroke(),[[-5,-7],[5,-7],[-5,7],[5,7]].forEach(([e,n])=>{P.beginPath(),P.arc(e,n,2.6,0,Math.PI*2),P.fill()}),P.restore())}const Qn={1:2,2:3,3:4,4:6,5:8,6:10,7:14,8:20,9:30,10:45};function on(e,n,t,r){B.strokeStyle=y.c,B.lineWidth=y.w,B.lineCap="round",B.beginPath(),B.moveTo(Q(e),J(n)),B.lineTo(Q(t),J(r)),B.stroke()}function xn(){Ae=0;let e=y.speed===0?1/0:(Qn[Math.round(y.speed)]||10)*(q.length>400?6:q.length>120?2:1),n=0;for(;q.length&&e>0&&n<4e3;){const t=q[0];if(n++,!Array.isArray(t)){q.shift(),t.cmd==="speed"?y.speed=t.a:t.cmd==="bg"?y.bg=t.a:t.cmd==="clear"?B.clearRect(0,0,be,we):t.cmd==="bfill"?y.fill=[[y.x,y.y]]:t.cmd==="efill"&&y.fill?(B.fillStyle=t.a,B.beginPath(),y.fill.forEach(([v,f],w)=>w?B.lineTo(Q(v),J(f)):B.moveTo(Q(v),J(f))),B.closePath(),B.fill(),y.fill=null):t.cmd==="dot"?(B.fillStyle=t.b,B.beginPath(),B.arc(Q(y.x),J(y.y),t.a/2,0,Math.PI*2),B.fill()):t.cmd==="write"&&(B.fillStyle=t.b,B.font="600 16px Tahoma, sans-serif",B.fillText(t.a,Q(y.x),J(y.y)));continue}const[r,i,p,c,l,d,u]=t,m=Math.hypot(r-y.x,i-y.y);if(y.h=p,y.c=l,y.w=d,y.v=u,m<=e||m<.5)c&&m>0&&on(y.x,y.y,r,i),y.x=r,y.y=i,y.down=c,e-=Math.max(m,.5),q.shift(),y.fill&&y.fill.push([r,i]);else{const v=e/m,f=y.x+(r-y.x)*v,w=y.y+(i-y.y)*v;c&&on(y.x,y.y,f,w),y.x=f,y.y=w,e=0}}vn(),q.length&&(Ae=requestAnimationFrame(xn))}function Jn(e){_e||(_e=!0,j("tur"));for(const n of e)q.push(n);Ae||(Ae=requestAnimationFrame(xn))}function j(e){for(const[n,t,r]of[["tabCon","conBox","con"],["tabTur","turBox","tur"],["tabGame","gameBox","game"]])o(n).setAttribute("aria-selected",String(e===r)),o(t).hidden=e!==r;if(e==="game"){o("tabGame").hidden=!1;try{o("gcv").focus({preventScroll:!0})}catch{}}}o("tabCon").onclick=()=>j("con");o("tabTur").onclick=()=>j("tur");o("tabGame").onclick=()=>j("game");kn();let ne=null,Re=!1,$=!1,Z=null,Ue=null,Tn=0,ie=null,D=!1;const oe=re?new SharedArrayBuffer(16*4+256*16):null,Ve=()=>(ye()||{}).assets||{},O=Gn({canvas:o("gcv"),cap:o("gCap"),buf:oe,asset:e=>(Ve()[e]||{}).u}),he=un(Ve),En=Dn({btn:o("mediaBtn"),get:()=>(F(!1),ye()),save:()=>ee(),toast:me});En.render();o("gMedia").onclick=()=>o("mediaBtn").click();oe||(o("gHint").textContent=I?"Keys and mouse need a newer browser (Chrome, Edge or Firefox)":"المفاتيح والماوس محتاجين متصفح أحدث (Chrome أو Edge أو Firefox)");function L(e,n){const t=o("status");t.textContent=e,t.className="status "+(n||"")}function Ie(){Re=!1,o("runBtn").disabled=!0,re&&(Z=new SharedArrayBuffer(12),Ue=new SharedArrayBuffer(16384),ie=new SharedArrayBuffer(8)),ne=new Worker(new URL("/assets/py-worker-Ci2YzqY4.js",import.meta.url),{type:"module"}),ne.onmessage=Zn,ne.onerror=()=>{L("حصلت مشكلة في تحميل بايثون. حدّث الصفحة.","")},ne.postMessage({type:"init",url:fn,ctl:Z,inp:Ue,dbg:ie,gam:oe}),L("بيجهّز بايثون… (أول مرة بتاخد شوية)","busy")}function Zn(e){const n=e.data;if(n.type==="ready"){Re=!0,o("runBtn").disabled=!1,o("dbgBtn").disabled=!1,L("بايثون جاهز ✓","ok"),Ge&&(Ge=!1,ke());return}if(n.type==="fail"){L("مقدرناش نحمّل بايثون. اتأكد من النت وحدّث الصفحة."+(n.msg?" ("+String(n.msg).slice(0,90)+")":""),""),console.warn("pyodide",n.msg);return}if(n.type==="out"){te(n.s,n.err?"e":"");return}if(n.type==="turtle"){Jn(n.steps);return}if(n.type==="gframe"){O.frame(n.ops);return}if(n.type==="gopen"){O.open(n.w,n.h,n.cap),j("game");return}if(n.type==="gcap"){O.cap(n.cap);return}if(n.type==="gcursor"){O.cursor(n.v);return}if(n.type==="gsound"){he.cmd(n.cmd,n.a||{});return}if(n.type==="img"){te(Vn(n.png),"img");return}if(n.type==="input"){tt(n.prompt,n.id);return}if(n.type==="pause"){et(n);return}if(n.type==="resume"){D=!1,de(),L("شغّال…","busy");return}n.type==="done"&&nt(n.error)}let Ge=!1;function ke(e){if($)return;if(!Re){Ge=!0;return}F(!1),wn(),kn(),N.mark(0),$=!0,o("runBtn").disabled=!0,o("stopBtn").disabled=!1,o("dbgBtn").disabled=!0,L("شغّال…","busy"),o("varBox").hidden=!0,N.cur(0),D=!1,/^[ \t]*(?:import|from)[ \t]+pygame\b/m.test(G())?j("game"):/\bturtle\b/.test(G())?j("tur"):j("con");const n=N.bps(),t=e===!0?re?"step":"slow":n.length&&re?"bp":null,r=Ve(),i={};for(const[p,c]of Object.entries(r))i[p]={k:c.k,w:c.w,h:c.h,s:c.s},c.k==="img"&&$e(c.u);he.stopAll(),he.unlock(),ne.postMessage({type:"run",code:G(),dbg:t?{mode:t,bps:n}:null,assets:i})}function et(e){N.cur(e.line),D=!!e.wait,de();let n=[];try{n=JSON.parse(e.vars||"[]")}catch{}const t=o("varBox"),r=c=>String(c).replace(/[&<>"]/g,l=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[l]),i=t._v||{},p={};t.hidden=!1,t.innerHTML='<div class="vbH">🐞 '+(I?"Line ":"السطر ")+e.line+(e.wait?I?" · waiting":" · مستني":"")+"</div>"+(n.length?'<table dir="ltr"><tr><th>'+(I?"name":"الاسم")+"</th><th>"+(I?"value":"القيمة")+"</th><th>"+(I?"type":"النوع")+"</th></tr>"+n.map(([c,l,d,u])=>{const m=u+":"+c;return p[m]=d,"<tr"+(m in i&&i[m]!==d?' class="chg"':!(m in i)&&t._v?' class="new"':"")+"><td>"+r(c)+(u?" <small>("+r(u)+")</small>":"")+"</td><td>"+r(d)+"</td><td>"+r(l)+"</td></tr>"}).join("")+"</table>":"<small>"+(I?"No variables yet":"لسه مفيش متغيرات")+"</small>"),t._v=p,e.wait&&L((I?"Stopped at line ":"واقف عند السطر ")+e.line+(I?" — ⏭ step or ▶ go on":" — ⏭ خطوة أو ▶ كمّل"),"busy")}function de(){o("dbgCtl").hidden=!D}function se(e){if(!D||!ie)return;D=!1,de();const n=new Int32Array(ie,0,1);Atomics.store(n,0,e),Atomics.notify(n,0)}o("dbgBtn").onclick=()=>ke(!0);o("stepBtn").onclick=()=>se(1);o("contBtn").onclick=()=>se(2);addEventListener("keydown",e=>{D&&(e.key==="F10"?(e.preventDefault(),se(1)):e.key==="F8"&&(e.preventDefault(),se(2)))});function nt(e){clearTimeout(Tn),$=!1,ge(),D=!1,de(),N.cur(0);const n=O.on;O.stop(),he.stopAll(),clearTimeout(V),V=0,o("runBtn").disabled=!1,o("stopBtn").disabled=!0,o("dbgBtn").disabled=!1;{const r=o("varBox"),i=r.querySelector(".vbH");!r.hidden&&i&&(i.textContent=I?"🐞 The program ended — the variables at the last stop":"🐞 البرنامج خلص — دي المتغيرات عند آخر وقفة"),r._v=null}if(!e){L("خلص ✓","ok"),!z.textContent&&!fe.length&&!_e&&!n&&te(`(البرنامج خلص ومطبعش حاجة. استخدم print عشان تشوف نتيجة)
`,"sys");return}const t=Xn(e);if(t.name==="KeyboardInterrupt"){te(`
⏹ وقّفت البرنامج.
`,"sys"),L("اتوقف",""),q=[];return}if(/NO_INPUT/.test(e.msg)){sn("input() مش شغالة في المتصفح ده","جرّب Chrome أو Edge أو Firefox جديد، أو حدّث الصفحة مرة.",0,""),L("فيه مشكلة","");return}te(`
`+t.last+`
`,"e"),sn((t.line?(I?"Line ":"السطر رقم ")+t.line+": ":"")+_(t.text),"",t.line,t.last),hn(t.line),L("فيه غلطة",""),j("con")}function sn(e,n,t,r){const i=o("errBox");i.hidden=!1,i.innerHTML="";const p=document.createElement("b");if(p.textContent="🤔 "+e,i.appendChild(p),n&&i.appendChild(document.createTextNode(n)),r){const c=document.createElement("code");c.textContent=r,i.appendChild(c)}if(t){const c=document.createElement("button");c.className="go",c.textContent=I?" → go to line "+t:" ← روح للسطر "+t,c.onclick=()=>{hn(t),le.focus()},i.appendChild(document.createTextNode(" ")),i.appendChild(c)}}let V=0;function Sn(){if($){if(O.on&&oe&&!D&&!V){O.quit(),V=setTimeout(()=>{V=0,$&&ln()},800);return}clearTimeout(V),V=0,ln()}}function ln(){if($)if(q=[],re&&Z){new Uint8Array(Z,0,1)[0]=2;const e=new Int32Array(Z,4,1);if(Atomics.store(e,0,2),Atomics.notify(e,0),ie){const n=new Int32Array(ie,0,1);Atomics.store(n,0,3),Atomics.notify(n,0)}oe&&Atomics.notify(new Int32Array(oe,16,1),0),ge(),D=!1,de(),Tn=setTimeout(cn,1500)}else cn()}function cn(){try{ne.terminate()}catch{}te(`
⏹ وقّفت البرنامج.
`,"sys"),$=!1,ge(),o("stopBtn").disabled=!0,D=!1,de(),N.cur(0),O.stop(),he.stopAll(),Ie()}let Xe=!1,xe=null;function tt(e,n){Xe=!0,xe=n||null,j("con"),o("inPrompt").textContent=e,o("inForm").hidden=!1,o("inField").value="",o("inField").focus(),L("مستني إجابتك ⌨","busy")}function ge(){Xe=!1,o("inForm").hidden=!0}o("inForm").onsubmit=e=>{if(e.preventDefault(),!Xe)return;if(xe){const r=o("inField").value.slice(0,4e3),i=navigator.serviceWorker&&navigator.serviceWorker.controller;if(window.RoboInput)try{window.RoboInput.answer(xe,r)}catch{}i&&i.postMessage({type:"robo-input",id:xe,text:r}),ge(),L("شغّال…","busy");return}const n=new TextEncoder().encode(o("inField").value.slice(0,4e3));new Uint8Array(Ue).set(n),Atomics.store(new Int32Array(Z,8,1),0,n.length);const t=new Int32Array(Z,4,1);Atomics.store(t,0,1),Atomics.notify(t,0),ge(),L("شغّال…","busy")};o("runBtn").onclick=ke;o("stopBtn").onclick=Sn;Y||Ie();addEventListener("beforeunload",()=>F(!1));window.__lab={ED:N,step:()=>se(1),cont:()=>se(2),get paused(){return D},demo:()=>{G().replace(/^\s*#.*$/gm,"").trim()||je(Me)},run:ke,stop:Sn,setCode:je,getCode:G,get running(){return $},get ready(){return Re},ISO:re};(function(){const e=document.querySelector(".panes");if(!e)return;const n=document.createElement("div");n.className="viewSw",n.setAttribute("role","tablist"),n.innerHTML='<button role="tab" data-v="code">✏️ الكود</button><button role="tab" data-v="out">👁 النتيجة</button>',e.before(n);const t=i=>{document.body.dataset.view=i,n.querySelectorAll("button").forEach(p=>p.setAttribute("aria-selected",String(p.dataset.v===i)))};n.onclick=i=>{const p=i.target.closest("[data-v]");p&&t(p.dataset.v)},t("code");const r=document.getElementById("runBtn");r&&r.addEventListener("click",()=>{matchMedia("(max-width: 760px)").matches&&t("out")})})();o("undoBtn").onclick=()=>{N.undo(),le.focus()};o("redoBtn").onclick=()=>{N.redo(),le.focus()};An({box:document.querySelector(".panes"),a:document.querySelector(".edPane"),b:document.querySelector(".outPane"),cssVar:"--pA",key:"robo-split-python",min:260,minB:260});{const e=document.querySelector("#projModal .mcard");Bn({bar:document.getElementById("myBtn"),lab:"python",host:e,before:e&&e.querySelector(".sub"),get:()=>(F(!1),ye()),put:n=>{n.id=Ye(),n.t=Date.now(),T.list.unshift(n),ee(),ue(n.id),o("projModal").hidden=!0}})}
