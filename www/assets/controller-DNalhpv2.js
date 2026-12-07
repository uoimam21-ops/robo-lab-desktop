import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css            */const o=t=>document.getElementById(t),A=t=>String(t).replace(/[0-9]/g,e=>"٠١٢٣٤٥٦٧٨٩"[e]),R=t=>String(t).replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]);function N(t,e,a){const n=i=>{const d=(i+t/60)%6;return Math.round(255*(a-a*e*Math.max(0,Math.min(d,4-d,1))))};return[n(5),n(3),n(1)]}function J([t,e,a],n){t/=255,e/=255,a/=255;const i=Math.max(t,e,a),d=Math.min(t,e,a),s=i-d;let l=n||0;return s&&(l=i===t?60*((e-a)/s%6):i===e?60*((a-t)/s+2):60*((t-e)/s+4)),[(l+360)%360,i?s/i:0,i]}const k=(()=>{const t=()=>window.RoboBT&&typeof window.RoboBT.connect=="function"?window.RoboBT:null;let e=!1,a="",n=null,i=new TextEncoder,d=new TextDecoder,s="";const l=new Set,m=new Set,L=(r,p)=>{e=!!r,p!==void 0&&(a=p||""),l.forEach(g=>g(e,a))},C=r=>m.forEach(p=>p(r));window.__btState=(r,p)=>L(r,p),window.__btRecv=r=>C(String(r));const q=()=>t()?"app":navigator.serial?"serial":navigator.bluetooth?"ble":null,E="6e400001-b5a3-f393-e0a9-e50e24dcca9e",P="6e400002-b5a3-f393-e0a9-e50e24dcca9e",W="6e400003-b5a3-f393-e0a9-e50e24dcca9e";async function H(){const r=await navigator.bluetooth.requestDevice({acceptAllDevices:!0,optionalServices:[65504,E]}),p=await r.gatt.connect();let g,v;try{g=v=await(await p.getPrimaryService(65504)).getCharacteristic(65505)}catch{const B=await p.getPrimaryService(E);g=await B.getCharacteristic(P),v=await B.getCharacteristic(W)}await v.startNotifications(),v.addEventListener("characteristicvaluechanged",y=>{s+=d.decode(y.target.value);const B=s.split(/\r?\n|\r/);s=B.pop(),B.filter(Boolean).forEach(C),s.length>60&&(C(s),s="")}),r.addEventListener("gattserverdisconnected",()=>{n=null,L(!1)}),n={dev:r,wr:g,q:Promise.resolve()},L(!0,r.name||"BLE")}let u=null;async function f(){const r=await navigator.serial.requestPort();try{await r.open({baudRate:9600})}catch(y){if(!y||y.name!=="InvalidStateError")throw y;try{await r.close()}catch{}await r.open({baudRate:9600})}const p=r.writable.getWriter(),g=r.readable.getReader(),v=r.getInfo?r.getInfo():{};u={port:r,w:p,r:g},L(!0,v.usbVendorId?"USB":"COM"),(async()=>{try{for(;;){const{value:y,done:B}=await g.read();if(B)break;s+=d.decode(y);const X=s.split(/\r?\n|\r/);s=X.pop(),X.filter(Boolean).forEach(C),s.length>60&&(C(s),s="")}}catch{}u&&u.port===r&&h()})()}navigator.serial&&navigator.serial.addEventListener&&navigator.serial.addEventListener("disconnect",r=>{u&&r.target===u.port&&(h(),F("الكابل اتفصل. وصّله تاني ودوس «وصّل»."))});async function h(){const r=u;if(u=null,L(!1),!!r){try{await r.r.cancel()}catch{}try{r.r.releaseLock()}catch{}try{await r.w.abort()}catch{}try{r.w.releaseLock()}catch{}try{await r.port.close()}catch{}}}const S=async r=>{try{await r()}catch(p){p&&p.name!=="NotFoundError"&&p.name!=="NotAllowedError"&&F("مقدرناش نوصل: "+(p.message||p)),L(!1)}};return{kind:q,get on(){return e},get name(){return a},onState:r=>(l.add(r),()=>l.delete(r)),onLine:r=>(m.add(r),()=>m.delete(r)),async connect(){const r=t();if(r){r.connect();return}const p=!!navigator.serial,g=!!navigator.bluetooth;if(p&&g){et(v=>{v==="s"?S(f):v==="b"?S(H):L(!1)});return}if(p)return S(f);if(g)return S(H);nt()},close(){const r=t();if(r&&r.close&&r.close(),n){try{n.dev.gatt.disconnect()}catch{}n=null}u&&h(),L(!1)},send(r){if(!e||!r)return!1;const p=t();if(p)return p.send(r),!0;if(n){const g=i.encode(r);for(let v=0;v<g.length;v+=20){const y=g.slice(v,v+20);n.q=n.q.then(()=>(n.wr.writeValueWithoutResponse||n.wr.writeValue).call(n.wr,y)).catch(()=>{})}return!0}return u?(u.w.write(i.encode(r)).catch(()=>h()),!0):!1}}})(),U={led:{on:"1",off:"0"},car:{F:"F",B:"B",L:"L",R:"R",S:"S"},sw:{A1:"A",A0:"a",B1:"B",B0:"b",C1:"C",C0:"c",D1:"D",D0:"d"},pad:{F:"F",B:"B",L:"L",R:"R",S:"S",T:"T",C:"C",X:"X",Q:"Q",P:"P",E:"E"},term:{nl:!0,quick:["led on","led off","temp"]}},K="robo-ctl-v1";let c=(()=>{try{return Object.assign(JSON.parse(JSON.stringify(U)),JSON.parse(localStorage.getItem(K)||"{}"))}catch{return JSON.parse(JSON.stringify(U))}})();const D=()=>{try{localStorage.setItem(K,JSON.stringify(c))}catch{}},$={car:{F:"⬆️ قدّام",B:"⬇️ ورا",L:"⬅️ شمال",R:"➡️ يمين",S:"⏹ وقوف"},pad:{F:"▲ فوق",B:"▼ تحت",L:"◀ شمال",R:"▶ يمين",S:"لما تشيل صباعك",T:"△",C:"○",X:"✕",Q:"□",P:"START",E:"SELECT"},led:{on:"💡 نوّر",off:"⚫ اطفي"},sw:{A1:"مفتاح ١ شغّال",A0:"مفتاح ١ مطفي",B1:"مفتاح ٢ شغّال",B0:"مفتاح ٢ مطفي",C1:"مفتاح ٣ شغّال",C0:"مفتاح ٣ مطفي",D1:"مفتاح ٤ شغّال",D0:"مفتاح ٤ مطفي"}};let Q=0;function F(t){let e=o("rcToast");e||(e=document.createElement("div"),e.id="rcToast",e.className="rcToast",document.body.appendChild(e)),e.textContent=t,e.hidden=!1,clearTimeout(Q),Q=setTimeout(()=>{e.hidden=!0},2600)}function I(t){const e=document.createElement("div");return e.className="rcSheet",e.innerHTML='<div class="rcCard" role="dialog" aria-modal="true">'+t+"</div>",e.addEventListener("click",a=>{(a.target===e||a.target.closest("[data-x]"))&&e.remove()}),document.body.appendChild(e),e}function et(t){let e=!1;const a=I('<h3>🔗 هتوصّل الأردوينو إزاي؟</h3><button class="rcWay" data-w="s"><i>🔌</i><b>كابل USB أو HC-05 متقرن بالكمبيوتر</b><small>اختار الـ COM بتاع الأردوينو. الـ HC-05 بيظهر باسم «Standard Serial over Bluetooth link» بعد ما تقرنه من إعدادات البلوتوث في الويندوز (الرقم السري غالبًا 1234).</small></button><button class="rcWay" data-w="b"><i>📶</i><b>بلوتوث BLE</b><small>موديول HM-10 أو ESP32</small></button><button class="rcBtn g" data-x>إلغاء</button>');a.addEventListener("click",n=>{const i=n.target.closest("[data-w]");i&&(e=!0,a.remove(),t(i.dataset.w))}),new MutationObserver((n,i)=>{a.isConnected||(i.disconnect(),e||t(null))}).observe(document.body,{childList:!0})}function nt(){I('<h3>📱 افتحه من تطبيق رحلة روبو</h3><p>موديول البلوتوث بتاع الأردوينو (HC-05 أو HC-06) بيتوصّل من <b>تطبيق رحلة روبو على موبايل أندرويد</b>، لأن المتصفح مش بيقدر يكلّمه.</p><p class="rcMut">ومن اللابتوب: افتح الصفحة دي من Chrome أو Edge، وتقدر توصّل بكابل USB، أو بالـ HC-05 بعد ما تقرنه بالويندوز.</p><button class="rcBtn" data-x>تمام</button>')}let V=0;function at(t){const e=document.querySelector(".rcSent");if(!e)return;const a=t===`
`?"⏎":t.replace(/\n$/," ⏎");e.textContent="اتبعت: "+a,e.classList.add("hit"),clearTimeout(V),V=setTimeout(()=>e.classList.remove("hit"),160)}function w(t){if(!k.on)return z(),!1;if(k.send(t)){at(t);try{navigator.vibrate&&navigator.vibrate(12)}catch{}return!0}return!1}function z(){const t=o("conn");t.classList.remove("shake"),t.offsetWidth,t.classList.add("shake"),F("وصّل الأردوينو الأول 🔗")}function _(t,e,a){let n=0,i=!1;const d=l=>{if(l.preventDefault(),!i){i=!0,t.classList.add("hit");try{t.setPointerCapture(l.pointerId)}catch{}e(),n=setInterval(e,150)}},s=()=>{i&&(i=!1,clearInterval(n),t.classList.remove("hit"),a&&a())};t.addEventListener("pointerdown",d),["pointerup","pointercancel","lostpointercapture"].forEach(l=>t.addEventListener(l,s)),t.addEventListener("contextmenu",l=>l.preventDefault()),t.addEventListener("keydown",l=>{(l.key==="Enter"||l.key===" ")&&!l.repeat&&(l.preventDefault(),d({preventDefault(){},pointerId:0}))}),t.addEventListener("keyup",l=>{(l.key==="Enter"||l.key===" ")&&s()})}const G=[{k:"led",ic:"💡",n:"لمبة",s:"تشغيل / إطفاء"},{k:"rgb",ic:"🌈",n:"ألوان RGB",s:"اختار لون"},{k:"car",ic:"🚗",n:"عربية",s:"أسهم + سرعة"},{k:"sw",ic:"🎚️",n:"مفاتيح",s:"٤ مفاتيح"},{k:"pad",ic:"🕹️",n:"جيم باد",s:"أسهم + △ ○ ✕ □"},{k:"term",ic:"⌨️",n:"ترمينال",s:"ابعت واستقبل"},{k:"voice",ic:"🎙️",n:"أوامر بالصوت",s:"قول «امشي»"},{k:"keys",ic:"🔢",n:"كيباد ٤×٤",s:"أرقام وحروف"}];let j=null,O=[];const x=t=>'<a class="rcCode" href="/lab/arduino.html#code='+encodeURIComponent(Z[t]())+'" target="_blank" rel="noopener">📄 كود الأردوينو ← افتحه في روبو ميكر</a>';function T(t){O.forEach(n=>n()),O=[],j=t;const e=G.find(n=>n.k===t),a=o("view");document.body.classList.toggle("rcPadOn",t==="pad"),o("back").hidden=!t,o("home").hidden=!!t,o("set").hidden=!(t&&["led","car","sw","pad","term"].includes(t)),o("clear").hidden=t!=="term",o("title").textContent=t?e.ic+" "+e.n:"🎮 روبو كنترولر";try{history.replaceState(null,"",t?"#"+t:location.pathname+location.search)}catch{}if(!t){a.innerHTML='<div class="rcGrid">'+G.map(n=>'<button class="rcTool" type="button" data-k="'+n.k+'"><i>'+n.ic+"</i><b>"+n.n+"</b><small>"+n.s+"</small></button>").join("")+'</div><p class="rcMut rcFoot">من تطبيق رحلة روبو على الأندرويد: HC-05 أو HC-06. ومن اللابتوب (Chrome أو Edge): كابل USB، أو HC-05 متقرن بالويندوز.</p>',a.querySelectorAll("[data-k]").forEach(n=>n.onclick=()=>T(n.dataset.k));return}it[t](a)}const it={led(t){let e=!1;t.innerHTML='<div class="rcPad1"><button class="rcBulb" id="bulb" type="button" aria-pressed="false">💡</button><b id="bulbTx">مطفية</b><div class="rcRow"><button class="rcBtn" id="lOn" type="button">نوّر <code></code></button><button class="rcBtn g" id="lOff" type="button">اطفي <code></code></button></div><div class="rcSent">اتبعت: —</div>'+x("led")+"</div>";const a=()=>{o("bulb").classList.toggle("on",e),o("bulb").setAttribute("aria-pressed",e),o("bulbTx").textContent=e?"منوّرة":"مطفية",o("lOn").querySelector("code").textContent=c.led.on,o("lOff").querySelector("code").textContent=c.led.off},n=i=>{w(i?c.led.on:c.led.off)&&(e=i,a())};o("bulb").onclick=()=>n(!e),o("lOn").onclick=()=>n(!0),o("lOff").onclick=()=>n(!1),a()},rgb(t){let e=20,a=1,n=1;t.innerHTML='<div class="rcPad1"><div class="rcWheel" id="wh"><canvas width="560" height="560"></canvas><i id="whDot"></i></div><label class="rcBr" aria-label="النور">🌑<input type="range" min="0" max="100" id="br">☀️</label><div class="rcNow"><span id="sw"></span><b id="swTx"></b><small>اللي بيتبعت</small></div><div class="rcHues" id="hues"></div><details class="rcNums"><summary>🔢 الأرقام (من ٠ لـ ٢٥٥)</summary>'+[["r","🔴 أحمر"],["g","🟢 أخضر"],["b","🔵 أزرق"]].map(([u,f],h)=>'<label class="rcSl '+u+'">'+f+'<input type="range" min="0" max="255" data-i="'+h+'"><output></output></label>').join("")+'</details><div class="rcSent">اتبعت: —</div><p class="rcMut">بيبعت الألوان التلاتة كده: <code dir="ltr">255,80,0</code> وبعدها سطر جديد.</p>'+x("rgb")+"</div>";const i=t.querySelector("canvas"),d=i.getContext("2d"),s=i.width/2,l=d.createImageData(i.width,i.height);for(let u=0;u<i.height;u++)for(let f=0;f<i.width;f++){const h=f-s,S=u-s,r=Math.hypot(h,S)/s,p=(u*i.width+f)*4;if(r>1)continue;const[g,v,y]=N((Math.atan2(S,h)*180/Math.PI+360)%360,r,1);l.data[p]=g,l.data[p+1]=v,l.data[p+2]=y,l.data[p+3]=255}d.putImageData(l,0,0);const m=()=>N(e,a,n),L=[[255,0,0],[255,120,0],[255,220,0],[0,200,60],[0,200,255],[0,60,255],[160,0,255],[255,0,160],[255,255,255]];o("hues").innerHTML=L.map((u,f)=>'<button type="button" aria-label="لون" data-h="'+f+'" style="background:rgb('+u+')"></button>').join("");let C=0;const q=()=>{clearTimeout(C),C=setTimeout(()=>w(m().join(",")+`
`),70)},E=()=>{const u=m(),f=N(e,a,1),h=e*Math.PI/180;o("sw").style.background="rgb("+u+")",o("swTx").textContent=u.join(",");const S=o("whDot");S.style.left=50+50*a*Math.cos(h)+"%",S.style.top=50+50*a*Math.sin(h)+"%",S.style.background="rgb("+f+")",o("br").value=Math.round(n*100),o("br").parentElement.style.setProperty("--c","rgb("+f+")"),t.querySelectorAll("[data-i]").forEach(r=>{r.value=u[r.dataset.i],r.nextElementSibling.textContent=A(u[r.dataset.i])})},P=u=>{const f=i.getBoundingClientRect(),h=u.clientX-f.left-f.width/2,S=u.clientY-f.top-f.height/2;e=(Math.atan2(S,h)*180/Math.PI+360)%360,a=Math.min(1,Math.hypot(h,S)/(f.width/2)),n<.05&&(n=1),E(),q()},W=o("wh");let H=!1;W.addEventListener("pointerdown",u=>{H=!0;try{W.setPointerCapture(u.pointerId)}catch{}P(u)}),W.addEventListener("pointermove",u=>{H&&P(u)}),["pointerup","pointercancel"].forEach(u=>W.addEventListener(u,()=>{H=!1})),o("br").oninput=()=>{n=o("br").value/100,E(),q()},t.querySelectorAll("[data-i]").forEach(u=>u.oninput=()=>{const f=m();f[u.dataset.i]=+u.value,[e,a,n]=J(f,e),E(),q()}),o("hues").onclick=u=>{const f=u.target.closest("[data-h]");f&&([e,a,n]=J(L[f.dataset.h],e),E(),q())},E()},car(t){t.innerHTML='<div class="rcPad1"><div class="rcDp" dir="ltr">'+["F","L","S","R","B"].map(a=>'<button type="button" class="rcK k'+a+(a==="S"?" st":"")+'" data-d="'+a+'" aria-label="'+$.car[a]+'">'+{F:"⬆️",L:"⬅️",S:"⏹",R:"➡️",B:"⬇️"}[a]+"<small></small></button>").join("")+'</div><label class="rcSl">🐢<input type="range" min="0" max="9" value="6" id="spd">🐇<output id="spdO"></output></label><div class="rcSent">اتبعت: —</div><p class="rcMut">خلّي صباعك على السهم والعربية تفضل ماشية، وأول ما تشيله بتبعت وقوف.</p>'+x("car")+"</div>",t.querySelectorAll("[data-d]").forEach(a=>{a.querySelector("small").textContent=c.car[a.dataset.d];const n=a.dataset.d;n==="S"?a.onclick=()=>w(c.car.S):_(a,()=>w(c.car[n]),()=>w(c.car.S))});const e=o("spd");e.oninput=()=>{o("spdO").textContent=A(e.value),w(e.value)},o("spdO").textContent=A(e.value)},sw(t){const e=[!1,!1,!1,!1],a=["A","B","C","D"];t.innerHTML='<div class="rcPad1"><div class="rcSws">'+a.map((i,d)=>'<button type="button" class="rcSw" data-i="'+d+'" role="switch" aria-checked="false"><span>مفتاح '+A(d+1)+"</span><i></i><code></code></button>").join("")+'</div><div class="rcSent">اتبعت: —</div>'+x("sw")+"</div>";const n=()=>t.querySelectorAll("[data-i]").forEach(i=>{const d=+i.dataset.i;i.classList.toggle("on",e[d]),i.setAttribute("aria-checked",e[d]),i.querySelector("code").textContent=c.sw[a[d]+(e[d]?"1":"0")]});t.querySelectorAll("[data-i]").forEach(i=>i.onclick=()=>{const d=+i.dataset.i;w(c.sw[a[d]+(e[d]?"0":"1")])&&(e[d]=!e[d],n())}),n()},pad(t){t.innerHTML='<div class="rcGp" id="gp"><div class="rcGpIn" dir="ltr"><div class="gTop" dir="rtl"><button type="button" class="gIc" id="gpBack" aria-label="رجوع">→</button><b>🕹️ جيم باد</b><span class="gPill" id="gpSt"></span><button type="button" class="gIc" id="gpSet" aria-label="الإعدادات">⚙️</button></div><div class="gRow"><div class="gDp">'+["F","L","R","B"].map(n=>'<button type="button" class="gA ga'+n+'" data-d="'+n+'" aria-label="'+$.pad[n]+'">'+{F:"▲",L:"◀",R:"▶",B:"▼"}[n]+"<small></small></button>").join("")+'<span class="gCen"></span></div><div class="gMid"><b>ROBO PAD</b><div class="gSm"><button type="button" data-b="E">SELECT<small></small></button><button type="button" data-b="P">START<small></small></button></div><div class="rcSent">اتبعت: —</div></div><div class="gBt">'+[["T","△"],["Q","□"],["C","○"],["X","✕"]].map(([n,i])=>'<button type="button" class="gB gb'+n+'" data-b="'+n+'" aria-label="'+i+'">'+i+"<small></small></button>").join("")+'</div></div></div></div><div class="rcGpCode">'+x("pad")+"</div>",t.querySelectorAll("[data-d]").forEach(n=>{const i=n.dataset.d;n.querySelector("small").textContent=c.pad[i],_(n,()=>w(c.pad[i]),()=>w(c.pad.S))}),t.querySelectorAll("[data-b]").forEach(n=>{const i=n.dataset.b;n.querySelector("small").textContent=c.pad[i],_(n,()=>w(c.pad[i]))}),o("gpBack").onclick=()=>T(null),o("gpSet").onclick=Y;const e=(n,i)=>{const d=o("gpSt");d&&(d.className="gPill"+(n?" on":""),d.textContent=n?"🟢 "+(i||"متوصّل"):"🔴 وصّل الأردوينو",d.onclick=n?null:()=>{d.textContent="⏳ بيدوّر…",k.connect()})};e(k.on,k.name),O.push(k.onState(e));const a=()=>{const n=o("gp");if(!n)return;const i=matchMedia("(pointer:coarse)").matches||innerWidth<760||innerHeight<480,d=i&&innerHeight>innerWidth;n.classList.toggle("full",i),n.classList.toggle("turn",d),document.body.classList.toggle("rcGpFull",i),n.style.setProperty("--W",innerWidth+"px"),n.style.setProperty("--H",innerHeight+"px")};a(),addEventListener("resize",a),O.push(()=>{removeEventListener("resize",a),document.body.classList.remove("rcGpFull")});try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock("landscape").catch(()=>{})}catch{}O.push(()=>{try{screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock()}catch{}})},term(t){t.innerHTML='<div class="rcTerm"><div class="rcLog" id="log" dir="ltr" aria-live="polite"><p class="rcMut" dir="rtl">اللي هتبعته هيظهر هنا بالأخضر، واللي الأردوينو يرد بيه بالأصفر.</p></div><div class="rcQk" id="qk"></div><form class="rcIn" id="tf"><input id="ti" dir="auto" autocomplete="off" placeholder="اكتب رسالة للأردوينو…" aria-label="الرسالة"><button class="rcBtn" type="submit">ابعت</button></form>'+x("term")+"</div>";const e=o("log"),a=(s,l)=>{const m=document.createElement("div");for(m.className=l?"me":"ar",m.textContent=(l?"→ ":"← ")+s,e.appendChild(m);e.children.length>300;)e.firstChild.remove();e.scrollTop=e.scrollHeight},n=s=>{s&&w(s+(c.term.nl?`
`:""))&&a(s,!0)},i=()=>{o("qk").innerHTML=c.term.quick.map((s,l)=>'<button type="button" data-q="'+l+'" dir="auto">'+R(s)+"</button>").join("")+'<button type="button" data-add aria-label="زرار جديد">➕</button>'};o("qk").onclick=s=>{const l=s.target.closest("button");if(l){if(l.hasAttribute("data-add")){d();return}n(c.term.quick[+l.dataset.q])}};const d=()=>{const s=I('<h3>➕ زرار جديد</h3><p class="rcMut">الكلمة اللي الزرار هيبعتها:</p><input id="qn" dir="auto" maxlength="30"><div class="rcRow"><button class="rcBtn" id="qOk">ضيف</button><button class="rcBtn g" data-x>إلغاء</button></div>'),l=s.querySelector("#qn");setTimeout(()=>l.focus(),50),s.querySelector("#qOk").onclick=()=>{const m=l.value.trim();m&&(c.term.quick.push(m),D(),i()),s.remove()}};o("tf").onsubmit=s=>{s.preventDefault();const l=o("ti");n(l.value.trim()),l.value=""},o("clear").onclick=()=>{e.innerHTML=""},i(),O.push(k.onLine(s=>a(s,!1)))},voice(t){t.innerHTML='<div class="rcPad1"><button class="rcMic" id="mic" type="button" aria-label="اتكلم">🎙️</button><b id="vTx">دوس على المايك واتكلم</b><div class="rcRow" id="vLang"><button type="button" class="rcChip on" data-l="ar-EG">عربي</button><button type="button" class="rcChip" data-l="en-US">English</button></div><div class="rcSent">اتبعت: —</div><p class="rcMut">الكلمة اللي بتقولها بتتبعت للأردوينو زي ما هي، وبعدها سطر جديد. جرّب: امشي، ارجع، يمين، شمال، اقف.</p>'+x("voice")+"</div>";let e="ar-EG";o("vLang").onclick=n=>{const i=n.target.closest("[data-l]");i&&(e=i.dataset.l,o("vLang").querySelectorAll("[data-l]").forEach(d=>d.classList.toggle("on",d===i)))};const a=n=>{if(o("mic").classList.remove("hit"),n=(n||"").trim(),!n){o("vTx").textContent="مسمعتش حاجة، جرّب تاني";return}o("vTx").textContent="«"+n+"»",w(n+`
`)};window.__heard=a,o("mic").onclick=()=>{if(!k.on){z();return}if(o("mic").classList.add("hit"),o("vTx").textContent="سامعك…",window.RoboBT&&window.RoboBT.listen){window.RoboBT.listen(e);return}const n=window.SpeechRecognition||window.webkitSpeechRecognition;if(!n){o("mic").classList.remove("hit"),o("vTx").textContent="المتصفح ده مش بيسمع الصوت. جرّبه من التطبيق أو Chrome.";return}const i=new n;i.lang=e,i.interimResults=!1,i.maxAlternatives=1,i.onresult=d=>a(d.results[0][0].transcript),i.onerror=()=>a(""),i.onend=()=>o("mic").classList.remove("hit"),i.start()},O.push(()=>{window.__heard===a&&(window.__heard=null)})},keys(t){const e=["1","2","3","A","4","5","6","B","7","8","9","C","*","0","#","D"];t.innerHTML='<div class="rcPad1"><div class="rcKp" dir="ltr">'+e.map(a=>'<button type="button" class="'+(/[A-D]/.test(a)?"l":/[*#]/.test(a)?"s":"")+'" data-k="'+R(a)+'">'+R(a)+"</button>").join("")+'</div><div class="rcSent">اتبعت: —</div><p class="rcMut">كل زرار بيبعت الحرف أو الرقم المكتوب عليه.</p>'+x("keys")+"</div>",t.querySelectorAll("[data-k]").forEach(a=>a.onclick=()=>{a.classList.add("hit"),setTimeout(()=>a.classList.remove("hit"),140),w(a.dataset.k)})}};function Y(){const t=j;if(!t)return;if(t==="term"){const a=I('<h3>⚙️ الترمينال</h3><label class="rcChk"><input type="checkbox" id="nl"'+(c.term.nl?" checked":"")+'> ابعت سطر جديد (⏎) بعد كل رسالة</label><p class="rcMut">الأزرار السريعة (امسح الكلمة عشان تشيل الزرار):</p>'+c.term.quick.map((n,i)=>'<input data-q="'+i+'" dir="auto" maxlength="30" value="'+R(n)+'">').join("")+'<div class="rcRow"><button class="rcBtn" id="sOk">احفظ</button><button class="rcBtn g" data-x>إلغاء</button></div>');a.querySelector("#sOk").onclick=()=>{c.term.nl=a.querySelector("#nl").checked,c.term.quick=[...a.querySelectorAll("[data-q]")].map(n=>n.value.trim()).filter(Boolean),D(),a.remove(),T(t)};return}const e=I('<h3>⚙️ كل زرار بيبعت إيه</h3><p class="rcMut">حرف أو أكتر. لو غيّرته، غيّره في كود الأردوينو كمان.</p><div class="rcSetG">'+Object.keys(c[t]).map(a=>"<label><span>"+($[t][a]||a)+'</span><input data-s="'+a+'" maxlength="12" dir="ltr" value="'+R(c[t][a])+'"></label>').join("")+'</div><div class="rcRow"><button class="rcBtn" id="sOk">احفظ</button><button class="rcBtn g" id="sDef">رجّع الأصلي</button><button class="rcBtn g" data-x>إلغاء</button></div>');e.querySelector("#sOk").onclick=()=>{e.querySelectorAll("[data-s]").forEach(a=>{a.value&&(c[t][a.dataset.s]=a.value)}),D(),e.remove(),T(t)},e.querySelector("#sDef").onclick=()=>{c[t]=JSON.parse(JSON.stringify(U[t])),D(),e.remove(),T(t)}}const M=t=>"// روبو كنترولر: "+t+`
// وصّل HC-05: VCC ← 5V، GND ← GND، TXD ← pin 0 (RX)، RXD ← pin 1 (TX)
// وانت بترفع الكود شيل سلك pin 0، ورجّعه بعد الرفع

`,b=t=>t.replace(/\\/g,"\\\\").replace(/'/g,"\\'"),Z={led:()=>M("لمبة")+`void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == '${b(c.led.on[0])}') digitalWrite(13, HIGH);   // نوّر
    if (c == '${b(c.led.off[0])}') digitalWrite(13, LOW);    // اطفي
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
    if (c == '${b(c.car.F[0])}') motors(1, 0, 1, 0);   // قدّام
    if (c == '${b(c.car.B[0])}') motors(0, 1, 0, 1);   // ورا
    if (c == '${b(c.car.L[0])}') motors(0, 1, 1, 0);   // شمال
    if (c == '${b(c.car.R[0])}') motors(1, 0, 0, 1);   // يمين
    if (c == '${b(c.car.S[0])}') motors(0, 0, 0, 0);   // وقوف
  }
}
`,sw:()=>M("٤ مفاتيح (ريليه أو لمبات على 4 و 5 و 6 و 7)")+`void setup() {
  Serial.begin(9600);
  for (int p = 4; p <= 7; p++) pinMode(p, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == '${b(c.sw.A1[0])}') digitalWrite(4, HIGH);
    if (c == '${b(c.sw.A0[0])}') digitalWrite(4, LOW);
    if (c == '${b(c.sw.B1[0])}') digitalWrite(5, HIGH);
    if (c == '${b(c.sw.B0[0])}') digitalWrite(5, LOW);
    if (c == '${b(c.sw.C1[0])}') digitalWrite(6, HIGH);
    if (c == '${b(c.sw.C0[0])}') digitalWrite(6, LOW);
    if (c == '${b(c.sw.D1[0])}') digitalWrite(7, HIGH);
    if (c == '${b(c.sw.D0[0])}') digitalWrite(7, LOW);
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
      case '${b(c.pad.F[0])}': Serial.println("up");    break;
      case '${b(c.pad.B[0])}': Serial.println("down");  break;
      case '${b(c.pad.L[0])}': Serial.println("left");  break;
      case '${b(c.pad.R[0])}': Serial.println("right"); break;
      case '${b(c.pad.S[0])}': break;                       // سبت السهم
      case '${b(c.pad.T[0])}': digitalWrite(13, HIGH); break; // △
      case '${b(c.pad.X[0])}': digitalWrite(13, LOW);  break; // ✕
      case '${b(c.pad.C[0])}': Serial.println("circle"); break;
      case '${b(c.pad.Q[0])}': Serial.println("square"); break;
      case '${b(c.pad.P[0])}': Serial.println("start");  break;
      case '${b(c.pad.E[0])}': Serial.println("select"); break;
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
`};function tt(t,e){const a=o("conn");a.classList.toggle("on",t),a.classList.toggle("off",!t),o("connTx").textContent=t?"🟢 متوصّل"+(e?" بـ "+e:""):"🔴 مش متوصّل",o("connBtn").textContent=t?"افصل":"🔗 وصّل الأردوينو"}k.onState(tt);o("connBtn").onclick=()=>{k.on?k.close():(o("connTx").textContent="⏳ بيدوّر…",k.connect())};o("back").onclick=()=>T(null);o("set").onclick=Y;addEventListener("keydown",t=>{if(t.key==="Escape"){const e=document.querySelector(".rcSheet");e?e.remove():j&&T(null)}});tt(!1,"");T(G.some(t=>"#"+t.k===location.hash)?location.hash.slice(1):null);window.__rc={BT:k,open:T,CFG:c,CODE:Z};
