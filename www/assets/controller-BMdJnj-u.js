import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css            */const r=t=>document.getElementById(t),D=t=>String(t).replace(/[0-9]/g,e=>"٠١٢٣٤٥٦٧٨٩"[e]),R=t=>String(t).replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]);function N(t,e,a){const n=i=>{const d=(i+t/60)%6;return Math.round(255*(a-a*e*Math.max(0,Math.min(d,4-d,1))))};return[n(5),n(3),n(1)]}function j([t,e,a],n){t/=255,e/=255,a/=255;const i=Math.max(t,e,a),d=Math.min(t,e,a),s=i-d;let l=n||0;return s&&(l=i===t?60*((e-a)/s%6):i===e?60*((a-t)/s+2):60*((t-e)/s+4)),[(l+360)%360,i?s/i:0,i]}const w=(()=>{const t=()=>window.RoboBT&&typeof window.RoboBT.connect=="function"?window.RoboBT:null;let e=!1,a="",n=null,i=new TextEncoder,d=new TextDecoder,s="";const l=new Set,v=new Set,k=(c,p)=>{e=!!c,p!==void 0&&(a=p||""),l.forEach(m=>m(e,a))},C=c=>v.forEach(p=>p(c));window.__btState=(c,p)=>k(c,p),window.__btRecv=c=>C(String(c));const q=()=>t()?"app":navigator.serial?"serial":navigator.bluetooth?"ble":null,E="6e400001-b5a3-f393-e0a9-e50e24dcca9e",A="6e400002-b5a3-f393-e0a9-e50e24dcca9e",W="6e400003-b5a3-f393-e0a9-e50e24dcca9e";async function H(){const c=await navigator.bluetooth.requestDevice({acceptAllDevices:!0,optionalServices:[65504,E]}),p=await c.gatt.connect();let m,g;try{m=g=await(await p.getPrimaryService(65504)).getCharacteristic(65505)}catch{const B=await p.getPrimaryService(E);m=await B.getCharacteristic(A),g=await B.getCharacteristic(W)}await g.startNotifications(),g.addEventListener("characteristicvaluechanged",L=>{s+=d.decode(L.target.value);const B=s.split(/\r?\n|\r/);s=B.pop(),B.filter(Boolean).forEach(C),s.length>60&&(C(s),s="")}),c.addEventListener("gattserverdisconnected",()=>{n=null,k(!1)}),n={dev:c,wr:m,q:Promise.resolve()},k(!0,c.name||"BLE")}let u=null;async function f(){const c=await navigator.serial.requestPort();await c.open({baudRate:9600});const p=c.writable.getWriter(),m=c.readable.getReader();u={port:c,w:p,r:m},k(!0,"COM"),(async()=>{try{for(;;){const{value:g,done:L}=await m.read();if(L)break;s+=d.decode(g);const B=s.split(/\r?\n|\r/);s=B.pop(),B.filter(Boolean).forEach(C),s.length>60&&(C(s),s="")}}catch{}u&&u.port===c&&h()})()}async function h(){const c=u;if(u=null,k(!1),!!c){try{await c.r.cancel()}catch{}try{c.r.releaseLock()}catch{}try{c.w.releaseLock()}catch{}try{await c.port.close()}catch{}}}const S=async c=>{try{await c()}catch(p){p&&p.name!=="NotFoundError"&&p.name!=="NotAllowedError"&&V("مقدرناش نوصل: "+(p.message||p)),k(!1)}};return{kind:q,get on(){return e},get name(){return a},onState:c=>(l.add(c),()=>l.delete(c)),onLine:c=>(v.add(c),()=>v.delete(c)),async connect(){const c=t();if(c){c.connect();return}const p=!!navigator.serial,m=!!navigator.bluetooth;if(p&&m){tt(g=>{g==="s"?S(f):g==="b"?S(H):k(!1)});return}if(p)return S(f);if(m)return S(H);et()},close(){const c=t();if(c&&c.close&&c.close(),n){try{n.dev.gatt.disconnect()}catch{}n=null}u&&h(),k(!1)},send(c){if(!e||!c)return!1;const p=t();if(p)return p.send(c),!0;if(n){const m=i.encode(c);for(let g=0;g<m.length;g+=20){const L=m.slice(g,g+20);n.q=n.q.then(()=>(n.wr.writeValueWithoutResponse||n.wr.writeValue).call(n.wr,L)).catch(()=>{})}return!0}return u?(u.w.write(i.encode(c)).catch(()=>h()),!0):!1}}})(),U={led:{on:"1",off:"0"},car:{F:"F",B:"B",L:"L",R:"R",S:"S"},sw:{A1:"A",A0:"a",B1:"B",B0:"b",C1:"C",C0:"c",D1:"D",D0:"d"},pad:{F:"F",B:"B",L:"L",R:"R",S:"S",T:"T",C:"C",X:"X",Q:"Q",P:"P",E:"E"},term:{nl:!0,quick:["led on","led off","temp"]}},Q="robo-ctl-v1";let o=(()=>{try{return Object.assign(JSON.parse(JSON.stringify(U)),JSON.parse(localStorage.getItem(Q)||"{}"))}catch{return JSON.parse(JSON.stringify(U))}})();const I=()=>{try{localStorage.setItem(Q,JSON.stringify(o))}catch{}},$={car:{F:"⬆️ قدّام",B:"⬇️ ورا",L:"⬅️ شمال",R:"➡️ يمين",S:"⏹ وقوف"},pad:{F:"▲ فوق",B:"▼ تحت",L:"◀ شمال",R:"▶ يمين",S:"لما تشيل صباعك",T:"△",C:"○",X:"✕",Q:"□",P:"START",E:"SELECT"},led:{on:"💡 نوّر",off:"⚫ اطفي"},sw:{A1:"مفتاح ١ شغّال",A0:"مفتاح ١ مطفي",B1:"مفتاح ٢ شغّال",B0:"مفتاح ٢ مطفي",C1:"مفتاح ٣ شغّال",C0:"مفتاح ٣ مطفي",D1:"مفتاح ٤ شغّال",D0:"مفتاح ٤ مطفي"}};let X=0;function V(t){let e=r("rcToast");e||(e=document.createElement("div"),e.id="rcToast",e.className="rcToast",document.body.appendChild(e)),e.textContent=t,e.hidden=!1,clearTimeout(X),X=setTimeout(()=>{e.hidden=!0},2600)}function P(t){const e=document.createElement("div");return e.className="rcSheet",e.innerHTML='<div class="rcCard" role="dialog" aria-modal="true">'+t+"</div>",e.addEventListener("click",a=>{(a.target===e||a.target.closest("[data-x]"))&&e.remove()}),document.body.appendChild(e),e}function tt(t){let e=!1;const a=P('<h3>🔗 هتوصّل الأردوينو إزاي؟</h3><button class="rcWay" data-w="s"><i>🔌</i><b>كابل USB أو HC-05 متقرن بالكمبيوتر</b><small>اختار الـ COM بتاع الأردوينو. الـ HC-05 بيظهر باسم «Standard Serial over Bluetooth link» بعد ما تقرنه من إعدادات البلوتوث في الويندوز (الرقم السري غالبًا 1234).</small></button><button class="rcWay" data-w="b"><i>📶</i><b>بلوتوث BLE</b><small>موديول HM-10 أو ESP32</small></button><button class="rcBtn g" data-x>إلغاء</button>');a.addEventListener("click",n=>{const i=n.target.closest("[data-w]");i&&(e=!0,a.remove(),t(i.dataset.w))}),new MutationObserver((n,i)=>{a.isConnected||(i.disconnect(),e||t(null))}).observe(document.body,{childList:!0})}function et(){P('<h3>📱 افتحه من تطبيق رحلة روبو</h3><p>موديول البلوتوث بتاع الأردوينو (HC-05 أو HC-06) بيتوصّل من <b>تطبيق رحلة روبو على موبايل أندرويد</b>، لأن المتصفح مش بيقدر يكلّمه.</p><p class="rcMut">ومن اللابتوب: افتح الصفحة دي من Chrome أو Edge، وتقدر توصّل بكابل USB، أو بالـ HC-05 بعد ما تقرنه بالويندوز.</p><button class="rcBtn" data-x>تمام</button>')}let J=0;function nt(t){const e=document.querySelector(".rcSent");if(!e)return;const a=t===`
`?"⏎":t.replace(/\n$/," ⏎");e.textContent="اتبعت: "+a,e.classList.add("hit"),clearTimeout(J),J=setTimeout(()=>e.classList.remove("hit"),160)}function y(t){if(!w.on)return K(),!1;if(w.send(t)){nt(t);try{navigator.vibrate&&navigator.vibrate(12)}catch{}return!0}return!1}function K(){const t=r("conn");t.classList.remove("shake"),t.offsetWidth,t.classList.add("shake"),V("وصّل الأردوينو الأول 🔗")}function _(t,e,a){let n=0,i=!1;const d=l=>{if(l.preventDefault(),!i){i=!0,t.classList.add("hit");try{t.setPointerCapture(l.pointerId)}catch{}e(),n=setInterval(e,150)}},s=()=>{i&&(i=!1,clearInterval(n),t.classList.remove("hit"),a&&a())};t.addEventListener("pointerdown",d),["pointerup","pointercancel","lostpointercapture"].forEach(l=>t.addEventListener(l,s)),t.addEventListener("contextmenu",l=>l.preventDefault()),t.addEventListener("keydown",l=>{(l.key==="Enter"||l.key===" ")&&!l.repeat&&(l.preventDefault(),d({preventDefault(){},pointerId:0}))}),t.addEventListener("keyup",l=>{(l.key==="Enter"||l.key===" ")&&s()})}const F=[{k:"led",ic:"💡",n:"لمبة",s:"تشغيل / إطفاء"},{k:"rgb",ic:"🌈",n:"ألوان RGB",s:"اختار لون"},{k:"car",ic:"🚗",n:"عربية",s:"أسهم + سرعة"},{k:"sw",ic:"🎚️",n:"مفاتيح",s:"٤ مفاتيح"},{k:"pad",ic:"🕹️",n:"جيم باد",s:"أسهم + △ ○ ✕ □"},{k:"term",ic:"⌨️",n:"ترمينال",s:"ابعت واستقبل"},{k:"voice",ic:"🎙️",n:"أوامر بالصوت",s:"قول «امشي»"},{k:"keys",ic:"🔢",n:"كيباد ٤×٤",s:"أرقام وحروف"}];let G=null,O=[];const x=t=>'<a class="rcCode" href="/lab/arduino.html#code='+encodeURIComponent(Y[t]())+'" target="_blank" rel="noopener">📄 كود الأردوينو ← افتحه في روبو ميكر</a>';function T(t){O.forEach(n=>n()),O=[],G=t;const e=F.find(n=>n.k===t),a=r("view");document.body.classList.toggle("rcPadOn",t==="pad"),r("back").hidden=!t,r("home").hidden=!!t,r("set").hidden=!(t&&["led","car","sw","pad","term"].includes(t)),r("clear").hidden=t!=="term",r("title").textContent=t?e.ic+" "+e.n:"🎮 روبو كنترولر";try{history.replaceState(null,"",t?"#"+t:location.pathname+location.search)}catch{}if(!t){a.innerHTML='<div class="rcGrid">'+F.map(n=>'<button class="rcTool" type="button" data-k="'+n.k+'"><i>'+n.ic+"</i><b>"+n.n+"</b><small>"+n.s+"</small></button>").join("")+'</div><p class="rcMut rcFoot">من تطبيق رحلة روبو على الأندرويد: HC-05 أو HC-06. ومن اللابتوب (Chrome أو Edge): كابل USB، أو HC-05 متقرن بالويندوز.</p>',a.querySelectorAll("[data-k]").forEach(n=>n.onclick=()=>T(n.dataset.k));return}at[t](a)}const at={led(t){let e=!1;t.innerHTML='<div class="rcPad1"><button class="rcBulb" id="bulb" type="button" aria-pressed="false">💡</button><b id="bulbTx">مطفية</b><div class="rcRow"><button class="rcBtn" id="lOn" type="button">نوّر <code></code></button><button class="rcBtn g" id="lOff" type="button">اطفي <code></code></button></div><div class="rcSent">اتبعت: —</div>'+x("led")+"</div>";const a=()=>{r("bulb").classList.toggle("on",e),r("bulb").setAttribute("aria-pressed",e),r("bulbTx").textContent=e?"منوّرة":"مطفية",r("lOn").querySelector("code").textContent=o.led.on,r("lOff").querySelector("code").textContent=o.led.off},n=i=>{y(i?o.led.on:o.led.off)&&(e=i,a())};r("bulb").onclick=()=>n(!e),r("lOn").onclick=()=>n(!0),r("lOff").onclick=()=>n(!1),a()},rgb(t){let e=20,a=1,n=1;t.innerHTML='<div class="rcPad1"><div class="rcWheel" id="wh"><canvas width="560" height="560"></canvas><i id="whDot"></i></div><label class="rcBr" aria-label="النور">🌑<input type="range" min="0" max="100" id="br">☀️</label><div class="rcNow"><span id="sw"></span><b id="swTx"></b><small>اللي بيتبعت</small></div><div class="rcHues" id="hues"></div><details class="rcNums"><summary>🔢 الأرقام (من ٠ لـ ٢٥٥)</summary>'+[["r","🔴 أحمر"],["g","🟢 أخضر"],["b","🔵 أزرق"]].map(([u,f],h)=>'<label class="rcSl '+u+'">'+f+'<input type="range" min="0" max="255" data-i="'+h+'"><output></output></label>').join("")+'</details><div class="rcSent">اتبعت: —</div><p class="rcMut">بيبعت الألوان التلاتة كده: <code dir="ltr">255,80,0</code> وبعدها سطر جديد.</p>'+x("rgb")+"</div>";const i=t.querySelector("canvas"),d=i.getContext("2d"),s=i.width/2,l=d.createImageData(i.width,i.height);for(let u=0;u<i.height;u++)for(let f=0;f<i.width;f++){const h=f-s,S=u-s,c=Math.hypot(h,S)/s,p=(u*i.width+f)*4;if(c>1)continue;const[m,g,L]=N((Math.atan2(S,h)*180/Math.PI+360)%360,c,1);l.data[p]=m,l.data[p+1]=g,l.data[p+2]=L,l.data[p+3]=255}d.putImageData(l,0,0);const v=()=>N(e,a,n),k=[[255,0,0],[255,120,0],[255,220,0],[0,200,60],[0,200,255],[0,60,255],[160,0,255],[255,0,160],[255,255,255]];r("hues").innerHTML=k.map((u,f)=>'<button type="button" aria-label="لون" data-h="'+f+'" style="background:rgb('+u+')"></button>').join("");let C=0;const q=()=>{clearTimeout(C),C=setTimeout(()=>y(v().join(",")+`
`),70)},E=()=>{const u=v(),f=N(e,a,1),h=e*Math.PI/180;r("sw").style.background="rgb("+u+")",r("swTx").textContent=u.join(",");const S=r("whDot");S.style.left=50+50*a*Math.cos(h)+"%",S.style.top=50+50*a*Math.sin(h)+"%",S.style.background="rgb("+f+")",r("br").value=Math.round(n*100),r("br").parentElement.style.setProperty("--c","rgb("+f+")"),t.querySelectorAll("[data-i]").forEach(c=>{c.value=u[c.dataset.i],c.nextElementSibling.textContent=D(u[c.dataset.i])})},A=u=>{const f=i.getBoundingClientRect(),h=u.clientX-f.left-f.width/2,S=u.clientY-f.top-f.height/2;e=(Math.atan2(S,h)*180/Math.PI+360)%360,a=Math.min(1,Math.hypot(h,S)/(f.width/2)),n<.05&&(n=1),E(),q()},W=r("wh");let H=!1;W.addEventListener("pointerdown",u=>{H=!0;try{W.setPointerCapture(u.pointerId)}catch{}A(u)}),W.addEventListener("pointermove",u=>{H&&A(u)}),["pointerup","pointercancel"].forEach(u=>W.addEventListener(u,()=>{H=!1})),r("br").oninput=()=>{n=r("br").value/100,E(),q()},t.querySelectorAll("[data-i]").forEach(u=>u.oninput=()=>{const f=v();f[u.dataset.i]=+u.value,[e,a,n]=j(f,e),E(),q()}),r("hues").onclick=u=>{const f=u.target.closest("[data-h]");f&&([e,a,n]=j(k[f.dataset.h],e),E(),q())},E()},car(t){t.innerHTML='<div class="rcPad1"><div class="rcDp" dir="ltr">'+["F","L","S","R","B"].map(a=>'<button type="button" class="rcK k'+a+(a==="S"?" st":"")+'" data-d="'+a+'" aria-label="'+$.car[a]+'">'+{F:"⬆️",L:"⬅️",S:"⏹",R:"➡️",B:"⬇️"}[a]+"<small></small></button>").join("")+'</div><label class="rcSl">🐢<input type="range" min="0" max="9" value="6" id="spd">🐇<output id="spdO"></output></label><div class="rcSent">اتبعت: —</div><p class="rcMut">خلّي صباعك على السهم والعربية تفضل ماشية، وأول ما تشيله بتبعت وقوف.</p>'+x("car")+"</div>",t.querySelectorAll("[data-d]").forEach(a=>{a.querySelector("small").textContent=o.car[a.dataset.d];const n=a.dataset.d;n==="S"?a.onclick=()=>y(o.car.S):_(a,()=>y(o.car[n]),()=>y(o.car.S))});const e=r("spd");e.oninput=()=>{r("spdO").textContent=D(e.value),y(e.value)},r("spdO").textContent=D(e.value)},sw(t){const e=[!1,!1,!1,!1],a=["A","B","C","D"];t.innerHTML='<div class="rcPad1"><div class="rcSws">'+a.map((i,d)=>'<button type="button" class="rcSw" data-i="'+d+'" role="switch" aria-checked="false"><span>مفتاح '+D(d+1)+"</span><i></i><code></code></button>").join("")+'</div><div class="rcSent">اتبعت: —</div>'+x("sw")+"</div>";const n=()=>t.querySelectorAll("[data-i]").forEach(i=>{const d=+i.dataset.i;i.classList.toggle("on",e[d]),i.setAttribute("aria-checked",e[d]),i.querySelector("code").textContent=o.sw[a[d]+(e[d]?"1":"0")]});t.querySelectorAll("[data-i]").forEach(i=>i.onclick=()=>{const d=+i.dataset.i;y(o.sw[a[d]+(e[d]?"0":"1")])&&(e[d]=!e[d],n())}),n()},pad(t){t.innerHTML='<div class="rcGp" id="gp"><div class="rcGpIn" dir="ltr"><div class="gTop" dir="rtl"><button type="button" class="gIc" id="gpBack" aria-label="رجوع">→</button><b>🕹️ جيم باد</b><span class="gPill" id="gpSt"></span><button type="button" class="gIc" id="gpSet" aria-label="الإعدادات">⚙️</button></div><div class="gRow"><div class="gDp">'+["F","L","R","B"].map(n=>'<button type="button" class="gA ga'+n+'" data-d="'+n+'" aria-label="'+$.pad[n]+'">'+{F:"▲",L:"◀",R:"▶",B:"▼"}[n]+"<small></small></button>").join("")+'<span class="gCen"></span></div><div class="gMid"><b>ROBO PAD</b><div class="gSm"><button type="button" data-b="E">SELECT<small></small></button><button type="button" data-b="P">START<small></small></button></div><div class="rcSent">اتبعت: —</div></div><div class="gBt">'+[["T","△"],["Q","□"],["C","○"],["X","✕"]].map(([n,i])=>'<button type="button" class="gB gb'+n+'" data-b="'+n+'" aria-label="'+i+'">'+i+"<small></small></button>").join("")+'</div></div></div></div><div class="rcGpCode">'+x("pad")+"</div>",t.querySelectorAll("[data-d]").forEach(n=>{const i=n.dataset.d;n.querySelector("small").textContent=o.pad[i],_(n,()=>y(o.pad[i]),()=>y(o.pad.S))}),t.querySelectorAll("[data-b]").forEach(n=>{const i=n.dataset.b;n.querySelector("small").textContent=o.pad[i],_(n,()=>y(o.pad[i]))}),r("gpBack").onclick=()=>T(null),r("gpSet").onclick=z;const e=(n,i)=>{const d=r("gpSt");d&&(d.className="gPill"+(n?" on":""),d.textContent=n?"🟢 "+(i||"متوصّل"):"🔴 وصّل الأردوينو",d.onclick=n?null:()=>{d.textContent="⏳ بيدوّر…",w.connect()})};e(w.on,w.name),O.push(w.onState(e));const a=()=>{const n=r("gp");if(!n)return;const i=matchMedia("(pointer:coarse)").matches||innerWidth<760||innerHeight<480,d=i&&innerHeight>innerWidth;n.classList.toggle("full",i),n.classList.toggle("turn",d),document.body.classList.toggle("rcGpFull",i),n.style.setProperty("--W",innerWidth+"px"),n.style.setProperty("--H",innerHeight+"px")};a(),addEventListener("resize",a),O.push(()=>{removeEventListener("resize",a),document.body.classList.remove("rcGpFull")});try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock("landscape").catch(()=>{})}catch{}O.push(()=>{try{screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock()}catch{}})},term(t){t.innerHTML='<div class="rcTerm"><div class="rcLog" id="log" dir="ltr" aria-live="polite"><p class="rcMut" dir="rtl">اللي هتبعته هيظهر هنا بالأخضر، واللي الأردوينو يرد بيه بالأصفر.</p></div><div class="rcQk" id="qk"></div><form class="rcIn" id="tf"><input id="ti" dir="auto" autocomplete="off" placeholder="اكتب رسالة للأردوينو…" aria-label="الرسالة"><button class="rcBtn" type="submit">ابعت</button></form>'+x("term")+"</div>";const e=r("log"),a=(s,l)=>{const v=document.createElement("div");for(v.className=l?"me":"ar",v.textContent=(l?"→ ":"← ")+s,e.appendChild(v);e.children.length>300;)e.firstChild.remove();e.scrollTop=e.scrollHeight},n=s=>{s&&y(s+(o.term.nl?`
`:""))&&a(s,!0)},i=()=>{r("qk").innerHTML=o.term.quick.map((s,l)=>'<button type="button" data-q="'+l+'" dir="auto">'+R(s)+"</button>").join("")+'<button type="button" data-add aria-label="زرار جديد">➕</button>'};r("qk").onclick=s=>{const l=s.target.closest("button");if(l){if(l.hasAttribute("data-add")){d();return}n(o.term.quick[+l.dataset.q])}};const d=()=>{const s=P('<h3>➕ زرار جديد</h3><p class="rcMut">الكلمة اللي الزرار هيبعتها:</p><input id="qn" dir="auto" maxlength="30"><div class="rcRow"><button class="rcBtn" id="qOk">ضيف</button><button class="rcBtn g" data-x>إلغاء</button></div>'),l=s.querySelector("#qn");setTimeout(()=>l.focus(),50),s.querySelector("#qOk").onclick=()=>{const v=l.value.trim();v&&(o.term.quick.push(v),I(),i()),s.remove()}};r("tf").onsubmit=s=>{s.preventDefault();const l=r("ti");n(l.value.trim()),l.value=""},r("clear").onclick=()=>{e.innerHTML=""},i(),O.push(w.onLine(s=>a(s,!1)))},voice(t){t.innerHTML='<div class="rcPad1"><button class="rcMic" id="mic" type="button" aria-label="اتكلم">🎙️</button><b id="vTx">دوس على المايك واتكلم</b><div class="rcRow" id="vLang"><button type="button" class="rcChip on" data-l="ar-EG">عربي</button><button type="button" class="rcChip" data-l="en-US">English</button></div><div class="rcSent">اتبعت: —</div><p class="rcMut">الكلمة اللي بتقولها بتتبعت للأردوينو زي ما هي، وبعدها سطر جديد. جرّب: امشي، ارجع، يمين، شمال، اقف.</p>'+x("voice")+"</div>";let e="ar-EG";r("vLang").onclick=n=>{const i=n.target.closest("[data-l]");i&&(e=i.dataset.l,r("vLang").querySelectorAll("[data-l]").forEach(d=>d.classList.toggle("on",d===i)))};const a=n=>{if(r("mic").classList.remove("hit"),n=(n||"").trim(),!n){r("vTx").textContent="مسمعتش حاجة، جرّب تاني";return}r("vTx").textContent="«"+n+"»",y(n+`
`)};window.__heard=a,r("mic").onclick=()=>{if(!w.on){K();return}if(r("mic").classList.add("hit"),r("vTx").textContent="سامعك…",window.RoboBT&&window.RoboBT.listen){window.RoboBT.listen(e);return}const n=window.SpeechRecognition||window.webkitSpeechRecognition;if(!n){r("mic").classList.remove("hit"),r("vTx").textContent="المتصفح ده مش بيسمع الصوت. جرّبه من التطبيق أو Chrome.";return}const i=new n;i.lang=e,i.interimResults=!1,i.maxAlternatives=1,i.onresult=d=>a(d.results[0][0].transcript),i.onerror=()=>a(""),i.onend=()=>r("mic").classList.remove("hit"),i.start()},O.push(()=>{window.__heard===a&&(window.__heard=null)})},keys(t){const e=["1","2","3","A","4","5","6","B","7","8","9","C","*","0","#","D"];t.innerHTML='<div class="rcPad1"><div class="rcKp" dir="ltr">'+e.map(a=>'<button type="button" class="'+(/[A-D]/.test(a)?"l":/[*#]/.test(a)?"s":"")+'" data-k="'+R(a)+'">'+R(a)+"</button>").join("")+'</div><div class="rcSent">اتبعت: —</div><p class="rcMut">كل زرار بيبعت الحرف أو الرقم المكتوب عليه.</p>'+x("keys")+"</div>",t.querySelectorAll("[data-k]").forEach(a=>a.onclick=()=>{a.classList.add("hit"),setTimeout(()=>a.classList.remove("hit"),140),y(a.dataset.k)})}};function z(){const t=G;if(!t)return;if(t==="term"){const a=P('<h3>⚙️ الترمينال</h3><label class="rcChk"><input type="checkbox" id="nl"'+(o.term.nl?" checked":"")+'> ابعت سطر جديد (⏎) بعد كل رسالة</label><p class="rcMut">الأزرار السريعة (امسح الكلمة عشان تشيل الزرار):</p>'+o.term.quick.map((n,i)=>'<input data-q="'+i+'" dir="auto" maxlength="30" value="'+R(n)+'">').join("")+'<div class="rcRow"><button class="rcBtn" id="sOk">احفظ</button><button class="rcBtn g" data-x>إلغاء</button></div>');a.querySelector("#sOk").onclick=()=>{o.term.nl=a.querySelector("#nl").checked,o.term.quick=[...a.querySelectorAll("[data-q]")].map(n=>n.value.trim()).filter(Boolean),I(),a.remove(),T(t)};return}const e=P('<h3>⚙️ كل زرار بيبعت إيه</h3><p class="rcMut">حرف أو أكتر. لو غيّرته، غيّره في كود الأردوينو كمان.</p><div class="rcSetG">'+Object.keys(o[t]).map(a=>"<label><span>"+($[t][a]||a)+'</span><input data-s="'+a+'" maxlength="12" dir="ltr" value="'+R(o[t][a])+'"></label>').join("")+'</div><div class="rcRow"><button class="rcBtn" id="sOk">احفظ</button><button class="rcBtn g" id="sDef">رجّع الأصلي</button><button class="rcBtn g" data-x>إلغاء</button></div>');e.querySelector("#sOk").onclick=()=>{e.querySelectorAll("[data-s]").forEach(a=>{a.value&&(o[t][a.dataset.s]=a.value)}),I(),e.remove(),T(t)},e.querySelector("#sDef").onclick=()=>{o[t]=JSON.parse(JSON.stringify(U[t])),I(),e.remove(),T(t)}}const M=t=>"// روبو كنترولر: "+t+`
// وصّل HC-05: VCC ← 5V، GND ← GND، TXD ← pin 0 (RX)، RXD ← pin 1 (TX)
// وانت بترفع الكود شيل سلك pin 0، ورجّعه بعد الرفع

`,b=t=>t.replace(/\\/g,"\\\\").replace(/'/g,"\\'"),Y={led:()=>M("لمبة")+`void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == '${b(o.led.on[0])}') digitalWrite(13, HIGH);   // نوّر
    if (c == '${b(o.led.off[0])}') digitalWrite(13, LOW);    // اطفي
  }
}
`,rgb:()=>M("ألوان RGB (لمبة RGB كاثود مشترك على 9 و 10 و 11)")+`void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(11, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    int r = Serial.parseInt();   // الرسالة: 255,80,0
    int g = Serial.parseInt();
    int b = Serial.parseInt();
    if (Serial.read() == '\\n') {
      analogWrite(9, r);
      analogWrite(10, g);
      analogWrite(11, b);
    }
  }
}
`,car:()=>M("عربية (L298N: ENA 5، IN1 7، IN2 8، IN3 9، IN4 10، ENB 6)")+`int speed = 180;

void motors(int a1, int a2, int b1, int b2) {
  digitalWrite(7, a1); digitalWrite(8, a2);
  digitalWrite(9, b1); digitalWrite(10, b2);
  analogWrite(5, speed); analogWrite(6, speed);
}

void setup() {
  Serial.begin(9600);
  for (int p = 5; p <= 10; p++) pinMode(p, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c >= '0' && c <= '9') speed = map(c - '0', 0, 9, 0, 255);   // السرعة
    if (c == '${b(o.car.F[0])}') motors(1, 0, 1, 0);   // قدّام
    if (c == '${b(o.car.B[0])}') motors(0, 1, 0, 1);   // ورا
    if (c == '${b(o.car.L[0])}') motors(0, 1, 1, 0);   // شمال
    if (c == '${b(o.car.R[0])}') motors(1, 0, 0, 1);   // يمين
    if (c == '${b(o.car.S[0])}') motors(0, 0, 0, 0);   // وقوف
  }
}
`,sw:()=>M("٤ مفاتيح (ريليه أو لمبات على 4 و 5 و 6 و 7)")+`void setup() {
  Serial.begin(9600);
  for (int p = 4; p <= 7; p++) pinMode(p, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == '${b(o.sw.A1[0])}') digitalWrite(4, HIGH);
    if (c == '${b(o.sw.A0[0])}') digitalWrite(4, LOW);
    if (c == '${b(o.sw.B1[0])}') digitalWrite(5, HIGH);
    if (c == '${b(o.sw.B0[0])}') digitalWrite(5, LOW);
    if (c == '${b(o.sw.C1[0])}') digitalWrite(6, HIGH);
    if (c == '${b(o.sw.C0[0])}') digitalWrite(6, LOW);
    if (c == '${b(o.sw.D1[0])}') digitalWrite(7, HIGH);
    if (c == '${b(o.sw.D0[0])}') digitalWrite(7, LOW);
  }
}
`,pad:()=>M("جيم باد")+`void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    switch (c) {
      case '${b(o.pad.F[0])}': Serial.println("up");    break;
      case '${b(o.pad.B[0])}': Serial.println("down");  break;
      case '${b(o.pad.L[0])}': Serial.println("left");  break;
      case '${b(o.pad.R[0])}': Serial.println("right"); break;
      case '${b(o.pad.S[0])}': break;                       // سبت السهم
      case '${b(o.pad.T[0])}': digitalWrite(13, HIGH); break; // △
      case '${b(o.pad.X[0])}': digitalWrite(13, LOW);  break; // ✕
      case '${b(o.pad.C[0])}': Serial.println("circle"); break;
      case '${b(o.pad.Q[0])}': Serial.println("square"); break;
      case '${b(o.pad.P[0])}': Serial.println("start");  break;
      case '${b(o.pad.E[0])}': Serial.println("select"); break;
    }
  }
}
`,term:()=>M("ترمينال")+`void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    String msg = Serial.readStringUntil('\\n');
    msg.trim();
    if (msg == "led on")  { digitalWrite(13, HIGH); Serial.println("LED is ON"); }
    else if (msg == "led off") { digitalWrite(13, LOW); Serial.println("LED is OFF"); }
    else if (msg == "temp") { Serial.println(analogRead(A0) * 0.488); }   // LM35 على A0
    else { Serial.print("I got: "); Serial.println(msg); }
  }
}
`,voice:()=>M("أوامر بالصوت (عربية L298N زي أداة العربية)")+`void motors(int a1, int a2, int b1, int b2) {
  digitalWrite(7, a1); digitalWrite(8, a2);
  digitalWrite(9, b1); digitalWrite(10, b2);
  analogWrite(5, 180); analogWrite(6, 180);
}

void setup() {
  Serial.begin(9600);
  for (int p = 5; p <= 10; p++) pinMode(p, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\\n');
    cmd.trim();
    if (cmd == "امشي" || cmd == "forward") motors(1, 0, 1, 0);
    else if (cmd == "ارجع" || cmd == "back") motors(0, 1, 0, 1);
    else if (cmd == "شمال" || cmd == "left") motors(0, 1, 1, 0);
    else if (cmd == "يمين" || cmd == "right") motors(1, 0, 0, 1);
    else if (cmd == "اقف" || cmd == "stop") motors(0, 0, 0, 0);
  }
}
`,keys:()=>M("كيباد ٤×٤ (باسورد يفتح القفل)")+`String typed = "";
String password = "1234";

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == '#') {                    // # = خلصت
      if (typed == password) { digitalWrite(13, HIGH); Serial.println("OPEN"); }
      else Serial.println("WRONG");
      typed = "";
    } else if (c == '*') {             // * = امسح
      typed = ""; digitalWrite(13, LOW);
    } else typed += c;
  }
}
`};function Z(t,e){const a=r("conn");a.classList.toggle("on",t),a.classList.toggle("off",!t),r("connTx").textContent=t?"🟢 متوصّل"+(e?" بـ "+e:""):"🔴 مش متوصّل",r("connBtn").textContent=t?"افصل":"🔗 وصّل الأردوينو"}w.onState(Z);r("connBtn").onclick=()=>{w.on?w.close():(r("connTx").textContent="⏳ بيدوّر…",w.connect())};r("back").onclick=()=>T(null);r("set").onclick=z;addEventListener("keydown",t=>{if(t.key==="Escape"){const e=document.querySelector(".rcSheet");e?e.remove():G&&T(null)}});Z(!1,"");T(F.some(t=>"#"+t.k===location.hash)?location.hash.slice(1):null);window.__rc={BT:w,open:T,CFG:o,CODE:Y};
