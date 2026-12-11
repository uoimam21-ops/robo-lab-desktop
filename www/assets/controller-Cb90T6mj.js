import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css            */const l=t=>document.getElementById(t),q=t=>String(t).replace(/[0-9]/g,e=>"٠١٢٣٤٥٦٧٨٩"[e]),x=t=>String(t).replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]);function F(t,e,i){const n=a=>{const s=(a+t/60)%6;return Math.round(255*(i-i*e*Math.max(0,Math.min(s,4-s,1))))};return[n(5),n(3),n(1)]}function V([t,e,i],n){t/=255,e/=255,i/=255;const a=Math.max(t,e,i),s=Math.min(t,e,i),c=a-s;let d=n||0;return c&&(d=a===t?60*((e-i)/c%6):a===e?60*((i-t)/c+2):60*((t-e)/c+4)),[(d+360)%360,a?c/a:0,a]}const E=(()=>{const t=()=>{try{if(window.RoboBT&&typeof window.RoboBT.connect=="function")return window.RoboBT}catch{}try{if(window.parent&&window.parent!==window&&window.parent.RoboBT&&typeof window.parent.RoboBT.connect=="function")return window.parent.RoboBT}catch{}try{if(window.top&&window.top!==window&&window.top.RoboBT&&typeof window.top.RoboBT.connect=="function")return window.top.RoboBT}catch{}return null};let e=!1,i="",n=null,a=new TextEncoder,s=new TextDecoder,c="";const d=new Set,g=new Set,v=(r,p)=>{e=!!r,p!==void 0&&(i=p||""),d.forEach(m=>m(e,i))},I=r=>g.forEach(p=>p(r));window.__btState=(r,p)=>v(r,p),window.__btRecv=r=>I(String(r)),setTimeout(()=>{const r=t();if(r&&typeof r.connected=="function"&&r.connected()&&!e){let p="";try{p=typeof r.deviceName=="function"?r.deviceName():""}catch{}v(!0,p)}},0);const W=()=>t()?"app":navigator.serial?"serial":navigator.bluetooth?"ble":null,P="6e400001-b5a3-f393-e0a9-e50e24dcca9e",R="6e400002-b5a3-f393-e0a9-e50e24dcca9e",_="6e400003-b5a3-f393-e0a9-e50e24dcca9e";async function $(){const r=await navigator.bluetooth.requestDevice({acceptAllDevices:!0,optionalServices:[65504,P]}),p=await r.gatt.connect();let m,h;try{m=h=await(await p.getPrimaryService(65504)).getCharacteristic(65505)}catch{const k=await p.getPrimaryService(P);m=await k.getCharacteristic(R),h=await k.getCharacteristic(_)}await h.startNotifications(),h.addEventListener("characteristicvaluechanged",T=>{c+=s.decode(T.target.value);const k=c.split(/\r?\n|\r/);c=k.pop(),k.filter(Boolean).forEach(I),c.length>60&&(I(c),c="")}),r.addEventListener("gattserverdisconnected",()=>{n=null,v(!1)}),n={dev:r,wr:m,q:Promise.resolve()},v(!0,r.name||"BLE")}let u=null;async function f(){const r=await navigator.serial.requestPort();try{await r.open({baudRate:9600})}catch(T){if(!T||T.name!=="InvalidStateError")throw T;try{await r.close()}catch{}await r.open({baudRate:9600})}const p=r.writable.getWriter(),m=r.readable.getReader(),h=r.getInfo?r.getInfo():{};u={port:r,w:p,r:m},v(!0,h.usbVendorId?"USB":"COM"),(async()=>{try{for(;;){const{value:T,done:k}=await m.read();if(k)break;c+=s.decode(T);const Q=c.split(/\r?\n|\r/);c=Q.pop(),Q.filter(Boolean).forEach(I),c.length>60&&(I(c),c="")}}catch{}u&&u.port===r&&w()})()}navigator.serial&&navigator.serial.addEventListener&&navigator.serial.addEventListener("disconnect",r=>{u&&r.target===u.port&&(w(),D("الكابل اتفصل. وصّله تاني ودوس «وصّل»."))});async function w(){const r=u;if(u=null,v(!1),!!r){try{await r.r.cancel()}catch{}try{r.r.releaseLock()}catch{}try{await r.w.abort()}catch{}try{r.w.releaseLock()}catch{}try{await r.port.close()}catch{}}}const y=async r=>{try{await r()}catch(p){p&&p.name!=="NotFoundError"&&p.name!=="NotAllowedError"&&D("مقدرناش نوصل: "+(p.message||p)),v(!1)}};return{kind:W,get on(){return e},get name(){return i},onState:r=>(d.add(r),()=>d.delete(r)),onLine:r=>(g.add(r),()=>g.delete(r)),async connect(){const r=t();if(r){r.connect();return}const p=!!navigator.serial,m=!!navigator.bluetooth;if(p&&m){rt(h=>{h==="s"?y(f):h==="b"?y($):v(!1)});return}if(p)return y(f);if(m)return y($);st()},close(){const r=t();if(r&&r.close&&r.close(),n){try{n.dev.gatt.disconnect()}catch{}n=null}u&&w(),v(!1)},send(r){if(!e||!r)return!1;const p=t();if(p)return p.send(r),!0;if(n){const m=a.encode(r);for(let h=0;h<m.length;h+=20){const T=m.slice(h,h+20);n.q=n.q.then(()=>(n.wr.writeValueWithoutResponse||n.wr.writeValue).call(n.wr,T)).catch(()=>{})}return!0}return u?(u.w.write(a.encode(r)).catch(()=>w()),!0):!1}}})(),H={led:{on:"1",off:"0"},car:{F:"F",B:"B",L:"L",R:"R",S:"S"},sw:{A1:"A",A0:"a",B1:"B",B0:"b",C1:"C",C0:"c",D1:"D",D0:"d"},pad:{F:"F",B:"B",L:"L",R:"R",S:"S",T:"T",C:"C",X:"X",Q:"Q",P:"P",E:"E"},term:{nl:!0,quick:["led on","led off","temp"]},pins:{led:{pin:"13"},rgb:{r:"9",g:"10",b:"11"},car:{ena:"5",in1:"7",in2:"8",in3:"9",in4:"10",enb:"6"},sw:{a:"4",b:"5",c:"6",d:"7"},pad:{pin:"13"},term:{pin:"13",temp:"A0"},voice:{ena:"5",in1:"7",in2:"8",in3:"9",in4:"10",enb:"6"},keys:{pin:"13"}}},Z="robo-ctl-v1";let o=(()=>{const t=JSON.parse(JSON.stringify(H));try{const e=JSON.parse(localStorage.getItem(Z)||"{}");for(const i of Object.keys(t))if(i==="pins"&&e.pins)for(const n of Object.keys(t.pins))t.pins[n]=Object.assign({},t.pins[n],e.pins[n]||{});else e[i]&&typeof e[i]=="object"&&(t[i]=Object.assign({},t[i],e[i]))}catch{}return t})();const U=()=>{try{localStorage.setItem(Z,JSON.stringify(o))}catch{}},S=["2","3","4","5","6","7","8","9","10","11","12","13","A0","A1","A2","A3","A4","A5"],M=["3","5","6","9","10","11"],at=["A0","A1","A2","A3","A4","A5"],tt={led:[["pin","💡 اللمبة",S]],rgb:[["r","🔴 R (PWM)",M],["g","🟢 G (PWM)",M],["b","🔵 B (PWM)",M]],car:[["ena","ENA (PWM)",M],["in1","IN1",S],["in2","IN2",S],["in3","IN3",S],["in4","IN4",S],["enb","ENB (PWM)",M]],sw:[["a","مفتاح ١",S],["b","مفتاح ٢",S],["c","مفتاح ٣",S],["d","مفتاح ٤",S]],pad:[["pin","💡 Pin المخرج",S]],term:[["pin","💡 Pin اللمبة",S],["temp","🌡️ الحساس",at]],voice:[["ena","ENA (PWM)",M],["in1","IN1",S],["in2","IN2",S],["in3","IN3",S],["in4","IN4",S],["enb","ENB (PWM)",M]],keys:[["pin","🔐 Pin القفل",S]]};function ot(t){const e=tt[t];if(!e)return"";const i=o.pins[t]||{};return'<div class="rcPins" data-pk="'+t+'"><b>🔌 أرقام الأرجل (Pins) على الأردوينو:</b>'+e.map(([n,a,s])=>"<label><span>"+a+'</span><select data-pf="'+n+'" dir="ltr">'+s.map(c=>'<option value="'+c+'"'+(String(i[n])===String(c)?" selected":"")+">"+c+"</option>").join("")+"</select></label>").join("")+"</div>"}function ct(t,e){const i=t.querySelector('.rcPins[data-pk="'+e+'"]');i&&i.addEventListener("change",n=>{const a=n.target.closest("select[data-pf]");if(!a)return;o.pins[e][a.dataset.pf]=a.value,U();const s=t.querySelector(".rcCode");s&&(s.href="/lab/arduino.html#code="+encodeURIComponent(K[e]())),D("✅ تم حفظ Pin "+a.value+" وتحديث كود الأردوينو")})}const j={car:{F:"⬆️ قدّام",B:"⬇️ ورا",L:"⬅️ شمال",R:"➡️ يمين",S:"⏹ وقوف"},pad:{F:"▲ فوق",B:"▼ تحت",L:"◀ شمال",R:"▶ يمين",S:"لما تشيل صباعك",T:"△",C:"○",X:"✕",Q:"□",P:"START",E:"SELECT"},led:{on:"💡 نوّر",off:"⚫ اطفي"},sw:{A1:"مفتاح ١ شغّال",A0:"مفتاح ١ مطفي",B1:"مفتاح ٢ شغّال",B0:"مفتاح ٢ مطفي",C1:"مفتاح ٣ شغّال",C0:"مفتاح ٣ مطفي",D1:"مفتاح ٤ شغّال",D0:"مفتاح ٤ مطفي"}};let z=0;function D(t){let e=l("rcToast");e||(e=document.createElement("div"),e.id="rcToast",e.className="rcToast",document.body.appendChild(e)),e.textContent=t,e.hidden=!1,clearTimeout(z),z=setTimeout(()=>{e.hidden=!0},2600)}function A(t){const e=document.createElement("div");return e.className="rcSheet",e.innerHTML='<div class="rcCard" role="dialog" aria-modal="true">'+t+"</div>",e.addEventListener("click",i=>{(i.target===e||i.target.closest("[data-x]"))&&e.remove()}),document.body.appendChild(e),e}function rt(t){let e=!1;const i=A('<h3>🔗 هتوصّل الأردوينو إزاي؟</h3><button class="rcWay" data-w="s"><i>🔌</i><b>كابل USB أو HC-05 متقرن بالكمبيوتر</b><small>اختار الـ COM بتاع الأردوينو. الـ HC-05 بيظهر باسم «Standard Serial over Bluetooth link» بعد ما تقرنه من إعدادات البلوتوث في الويندوز (الرقم السري غالبًا 1234).</small></button><button class="rcWay" data-w="b"><i>📶</i><b>بلوتوث BLE</b><small>موديول HM-10 أو ESP32</small></button><button class="rcBtn g" data-x>إلغاء</button>');i.addEventListener("click",n=>{const a=n.target.closest("[data-w]");a&&(e=!0,i.remove(),t(a.dataset.w))}),new MutationObserver((n,a)=>{i.isConnected||(a.disconnect(),e||t(null))}).observe(document.body,{childList:!0})}function st(){A('<h3>📱 افتحه من تطبيق رحلة روبو</h3><p>موديول البلوتوث بتاع الأردوينو (HC-05 أو HC-06) بيتوصّل من <b>تطبيق رحلة روبو على موبايل أندرويد</b>، لأن المتصفح مش بيقدر يكلّمه.</p><p class="rcMut">ومن اللابتوب: افتح الصفحة دي من Chrome أو Edge، وتقدر توصّل بكابل USB، أو بالـ HC-05 بعد ما تقرنه بالويندوز.</p><button class="rcBtn" data-x>تمام</button>')}let Y=0;function lt(t){const e=document.querySelector(".rcSent");if(!e)return;const i=t===`
`?"⏎":t.replace(/\n$/," ⏎");e.textContent="اتبعت: "+i,e.classList.add("hit"),clearTimeout(Y),Y=setTimeout(()=>e.classList.remove("hit"),160)}function N(t){if(!E.on)return et(),!1;if(E.send(t)){lt(t);try{navigator.vibrate&&navigator.vibrate(12)}catch{}return!0}return!1}function et(){const t=l("conn");t.classList.remove("shake"),t.offsetWidth,t.classList.add("shake"),D("وصّل الأردوينو الأول 🔗")}function G(t,e,i){let n=0,a=!1;const s=d=>{if(d.preventDefault(),!a){a=!0,t.classList.add("hit");try{t.setPointerCapture(d.pointerId)}catch{}e(),n=setInterval(e,150)}},c=()=>{a&&(a=!1,clearInterval(n),t.classList.remove("hit"),i&&i())};t.addEventListener("pointerdown",s),["pointerup","pointercancel","lostpointercapture"].forEach(d=>t.addEventListener(d,c)),t.addEventListener("contextmenu",d=>d.preventDefault()),t.addEventListener("keydown",d=>{(d.key==="Enter"||d.key===" ")&&!d.repeat&&(d.preventDefault(),s({preventDefault(){},pointerId:0}))}),t.addEventListener("keyup",d=>{(d.key==="Enter"||d.key===" ")&&c()})}const X=[{k:"led",ic:"💡",n:"لمبة",s:"تشغيل / إطفاء"},{k:"rgb",ic:"🌈",n:"ألوان RGB",s:"اختار لون"},{k:"car",ic:"🚗",n:"عربية",s:"أسهم + سرعة"},{k:"sw",ic:"🎚️",n:"مفاتيح",s:"٤ مفاتيح"},{k:"pad",ic:"🕹️",n:"جيم باد",s:"أسهم + △ ○ ✕ □"},{k:"term",ic:"⌨️",n:"ترمينال",s:"ابعت واستقبل"},{k:"voice",ic:"🎙️",n:"أوامر بالصوت",s:"قول «امشي»"},{k:"keys",ic:"🔢",n:"كيباد ٤×٤",s:"أرقام وحروف"}];let J=null,O=[];const C=t=>ot(t)+'<a class="rcCode" href="/lab/arduino.html#code='+encodeURIComponent(K[t]())+'" target="_blank" rel="noopener">📄 كود الأردوينو ← افتحه في روبو ميكر</a>';function L(t){O.forEach(n=>n()),O=[],J=t;const e=X.find(n=>n.k===t),i=l("view");document.body.classList.toggle("rcPadOn",t==="pad"),l("back").hidden=!t,l("home").hidden=!!t,l("set").hidden=!t,l("clear").hidden=t!=="term",l("title").textContent=t?e.ic+" "+e.n:"🎮 روبو كنترولر";try{history.replaceState(null,"",t?"#"+t:location.pathname+location.search)}catch{}if(!t){i.innerHTML='<div class="rcGrid">'+X.map(n=>'<button class="rcTool" type="button" data-k="'+n.k+'"><i>'+n.ic+"</i><b>"+n.n+"</b><small>"+n.s+"</small></button>").join("")+'</div><p class="rcMut rcFoot">من تطبيق رحلة روبو على الأندرويد: HC-05 أو HC-06. ومن اللابتوب (Chrome أو Edge): كابل USB، أو HC-05 متقرن بالويندوز.</p>',i.querySelectorAll("[data-k]").forEach(n=>n.onclick=()=>L(n.dataset.k));return}dt[t](i),ct(i,t)}const dt={led(t){let e=!1;t.innerHTML='<div class="rcPad1"><button class="rcBulb" id="bulb" type="button" aria-pressed="false">💡</button><b id="bulbTx">مطفية</b><div class="rcRow"><button class="rcBtn" id="lOn" type="button">نوّر <code></code></button><button class="rcBtn g" id="lOff" type="button">اطفي <code></code></button></div><div class="rcSent">اتبعت: —</div>'+C("led")+"</div>";const i=()=>{l("bulb").classList.toggle("on",e),l("bulb").setAttribute("aria-pressed",e),l("bulbTx").textContent=e?"منوّرة":"مطفية",l("lOn").querySelector("code").textContent=o.led.on,l("lOff").querySelector("code").textContent=o.led.off},n=a=>{N(a?o.led.on:o.led.off)&&(e=a,i())};l("bulb").onclick=()=>n(!e),l("lOn").onclick=()=>n(!0),l("lOff").onclick=()=>n(!1),i()},rgb(t){let e=20,i=1,n=1;t.innerHTML='<div class="rcPad1"><div class="rcWheel" id="wh"><canvas width="560" height="560"></canvas><i id="whDot"></i></div><label class="rcBr" aria-label="النور">🌑<input type="range" min="0" max="100" id="br">☀️</label><div class="rcNow"><span id="sw"></span><b id="swTx"></b><small>اللي بيتبعت</small></div><div class="rcHues" id="hues"></div><details class="rcNums"><summary>🔢 الأرقام (من ٠ لـ ٢٥٥)</summary>'+[["r","🔴 أحمر"],["g","🟢 أخضر"],["b","🔵 أزرق"]].map(([u,f],w)=>'<label class="rcSl '+u+'">'+f+'<input type="range" min="0" max="255" data-i="'+w+'"><output></output></label>').join("")+'</details><div class="rcSent">اتبعت: —</div><p class="rcMut">بيبعت الألوان التلاتة كده: <code dir="ltr">255,80,0</code> وبعدها سطر جديد.</p>'+C("rgb")+"</div>";const a=t.querySelector("canvas"),s=a.getContext("2d"),c=a.width/2,d=s.createImageData(a.width,a.height);for(let u=0;u<a.height;u++)for(let f=0;f<a.width;f++){const w=f-c,y=u-c,r=Math.hypot(w,y)/c,p=(u*a.width+f)*4;if(r>1)continue;const[m,h,T]=F((Math.atan2(y,w)*180/Math.PI+360)%360,r,1);d.data[p]=m,d.data[p+1]=h,d.data[p+2]=T,d.data[p+3]=255}s.putImageData(d,0,0);const g=()=>F(e,i,n),v=[[255,0,0],[255,120,0],[255,220,0],[0,200,60],[0,200,255],[0,60,255],[160,0,255],[255,0,160],[255,255,255]];l("hues").innerHTML=v.map((u,f)=>'<button type="button" aria-label="لون" data-h="'+f+'" style="background:rgb('+u+')"></button>').join("");let I=0;const W=()=>{clearTimeout(I),I=setTimeout(()=>N(g().join(",")+`
`),70)},P=()=>{const u=g(),f=F(e,i,1),w=e*Math.PI/180;l("sw").style.background="rgb("+u+")",l("swTx").textContent=u.join(",");const y=l("whDot");y.style.left=50+50*i*Math.cos(w)+"%",y.style.top=50+50*i*Math.sin(w)+"%",y.style.background="rgb("+f+")",l("br").value=Math.round(n*100),l("br").parentElement.style.setProperty("--c","rgb("+f+")"),t.querySelectorAll("[data-i]").forEach(r=>{r.value=u[r.dataset.i],r.nextElementSibling.textContent=q(u[r.dataset.i])})},R=u=>{const f=a.getBoundingClientRect(),w=u.clientX-f.left-f.width/2,y=u.clientY-f.top-f.height/2;e=(Math.atan2(y,w)*180/Math.PI+360)%360,i=Math.min(1,Math.hypot(w,y)/(f.width/2)),n<.05&&(n=1),P(),W()},_=l("wh");let $=!1;_.addEventListener("pointerdown",u=>{$=!0;try{_.setPointerCapture(u.pointerId)}catch{}R(u)}),_.addEventListener("pointermove",u=>{$&&R(u)}),["pointerup","pointercancel"].forEach(u=>_.addEventListener(u,()=>{$=!1})),l("br").oninput=()=>{n=l("br").value/100,P(),W()},t.querySelectorAll("[data-i]").forEach(u=>u.oninput=()=>{const f=g();f[u.dataset.i]=+u.value,[e,i,n]=V(f,e),P(),W()}),l("hues").onclick=u=>{const f=u.target.closest("[data-h]");f&&([e,i,n]=V(v[f.dataset.h],e),P(),W())},P()},car(t){t.innerHTML='<div class="rcPad1"><div class="rcDp" dir="ltr">'+["F","L","S","R","B"].map(i=>'<button type="button" class="rcK k'+i+(i==="S"?" st":"")+'" data-d="'+i+'" aria-label="'+j.car[i]+'">'+{F:"⬆️",L:"⬅️",S:"⏹",R:"➡️",B:"⬇️"}[i]+"<small></small></button>").join("")+'</div><label class="rcSl">🐢<input type="range" min="0" max="9" value="6" id="spd">🐇<output id="spdO"></output></label><div class="rcSent">اتبعت: —</div><p class="rcMut">خلّي صباعك على السهم والعربية تفضل ماشية، وأول ما تشيله بتبعت وقوف.</p>'+C("car")+"</div>",t.querySelectorAll("[data-d]").forEach(i=>{i.querySelector("small").textContent=o.car[i.dataset.d];const n=i.dataset.d;n==="S"?i.onclick=()=>N(o.car.S):G(i,()=>N(o.car[n]),()=>N(o.car.S))});const e=l("spd");e.oninput=()=>{l("spdO").textContent=q(e.value),N(e.value)},l("spdO").textContent=q(e.value)},sw(t){const e=[!1,!1,!1,!1],i=["A","B","C","D"];t.innerHTML='<div class="rcPad1"><div class="rcSws">'+i.map((a,s)=>'<button type="button" class="rcSw" data-i="'+s+'" role="switch" aria-checked="false"><span>مفتاح '+q(s+1)+"</span><i></i><code></code></button>").join("")+'</div><div class="rcSent">اتبعت: —</div>'+C("sw")+"</div>";const n=()=>t.querySelectorAll("[data-i]").forEach(a=>{const s=+a.dataset.i;a.classList.toggle("on",e[s]),a.setAttribute("aria-checked",e[s]),a.querySelector("code").textContent=o.sw[i[s]+(e[s]?"1":"0")]});t.querySelectorAll("[data-i]").forEach(a=>a.onclick=()=>{const s=+a.dataset.i;N(o.sw[i[s]+(e[s]?"0":"1")])&&(e[s]=!e[s],n())}),n()},pad(t){t.innerHTML='<div class="rcGp" id="gp"><div class="rcGpIn" dir="ltr"><div class="gTop" dir="rtl"><button type="button" class="gIc" id="gpBack" aria-label="رجوع">→</button><b>🕹️ جيم باد</b><span class="gPill" id="gpSt"></span><button type="button" class="gIc" id="gpSet" aria-label="الإعدادات">⚙️</button></div><div class="gRow"><div class="gDp">'+["F","L","R","B"].map(n=>'<button type="button" class="gA ga'+n+'" data-d="'+n+'" aria-label="'+j.pad[n]+'">'+{F:"▲",L:"◀",R:"▶",B:"▼"}[n]+"<small></small></button>").join("")+'<span class="gCen"></span></div><div class="gMid"><b>ROBO PAD</b><div class="gSm"><button type="button" data-b="E">SELECT<small></small></button><button type="button" data-b="P">START<small></small></button></div><div class="rcSent">اتبعت: —</div></div><div class="gBt">'+[["T","△"],["Q","□"],["C","○"],["X","✕"]].map(([n,a])=>'<button type="button" class="gB gb'+n+'" data-b="'+n+'" aria-label="'+a+'">'+a+"<small></small></button>").join("")+'</div></div></div></div><div class="rcGpCode">'+C("pad")+"</div>",t.querySelectorAll("[data-d]").forEach(n=>{const a=n.dataset.d;n.querySelector("small").textContent=o.pad[a],G(n,()=>N(o.pad[a]),()=>N(o.pad.S))}),t.querySelectorAll("[data-b]").forEach(n=>{const a=n.dataset.b;n.querySelector("small").textContent=o.pad[a],G(n,()=>N(o.pad[a]))}),l("gpBack").onclick=()=>L(null),l("gpSet").onclick=nt;const e=(n,a)=>{const s=l("gpSt");s&&(s.className="gPill"+(n?" on":""),s.textContent=n?"🟢 "+(a||"متوصّل"):"🔴 وصّل الأردوينو",s.onclick=n?null:()=>{s.textContent="⏳ بيدوّر…",E.connect()})};e(E.on,E.name),O.push(E.onState(e));const i=()=>{const n=l("gp");if(!n)return;const a=matchMedia("(pointer:coarse)").matches||innerWidth<760||innerHeight<480,s=a&&innerHeight>innerWidth;n.classList.toggle("full",a),n.classList.toggle("turn",s),document.body.classList.toggle("rcGpFull",a),n.style.setProperty("--W",innerWidth+"px"),n.style.setProperty("--H",innerHeight+"px")};i(),addEventListener("resize",i),O.push(()=>{removeEventListener("resize",i),document.body.classList.remove("rcGpFull")});try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock("landscape").catch(()=>{})}catch{}O.push(()=>{try{screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock()}catch{}})},term(t){t.innerHTML='<div class="rcTerm"><div class="rcLog" id="log" dir="ltr" aria-live="polite"><p class="rcMut" dir="rtl">اللي هتبعته هيظهر هنا بالأخضر، واللي الأردوينو يرد بيه بالأصفر.</p></div><div class="rcQk" id="qk"></div><form class="rcIn" id="tf"><input id="ti" dir="auto" autocomplete="off" placeholder="اكتب رسالة للأردوينو…" aria-label="الرسالة"><button class="rcBtn" type="submit">ابعت</button></form>'+C("term")+"</div>";const e=l("log"),i=(c,d)=>{const g=document.createElement("div");for(g.className=d?"me":"ar",g.textContent=(d?"→ ":"← ")+c,e.appendChild(g);e.children.length>300;)e.firstChild.remove();e.scrollTop=e.scrollHeight},n=c=>{c&&N(c+(o.term.nl?`
`:""))&&i(c,!0)},a=()=>{l("qk").innerHTML=o.term.quick.map((c,d)=>'<button type="button" data-q="'+d+'" dir="auto">'+x(c)+"</button>").join("")+'<button type="button" data-add aria-label="زرار جديد">➕</button>'};l("qk").onclick=c=>{const d=c.target.closest("button");if(d){if(d.hasAttribute("data-add")){s();return}n(o.term.quick[+d.dataset.q])}};const s=()=>{const c=A('<h3>➕ زرار جديد</h3><p class="rcMut">الكلمة اللي الزرار هيبعتها:</p><input id="qn" dir="auto" maxlength="30"><div class="rcRow"><button class="rcBtn" id="qOk">ضيف</button><button class="rcBtn g" data-x>إلغاء</button></div>'),d=c.querySelector("#qn");setTimeout(()=>d.focus(),50),c.querySelector("#qOk").onclick=()=>{const g=d.value.trim();g&&(o.term.quick.push(g),U(),a()),c.remove()}};l("tf").onsubmit=c=>{c.preventDefault();const d=l("ti");n(d.value.trim()),d.value=""},l("clear").onclick=()=>{e.innerHTML=""},a(),O.push(E.onLine(c=>i(c,!1)))},voice(t){t.innerHTML='<div class="rcPad1"><button class="rcMic" id="mic" type="button" aria-label="اتكلم">🎙️</button><b id="vTx">دوس على المايك واتكلم</b><div class="rcRow" id="vLang"><button type="button" class="rcChip on" data-l="ar-EG">عربي</button><button type="button" class="rcChip" data-l="en-US">English</button></div><div class="rcSent">اتبعت: —</div><p class="rcMut">الكلمة اللي بتقولها بتتبعت للأردوينو زي ما هي، وبعدها سطر جديد. جرّب: امشي، ارجع، يمين، شمال، اقف.</p>'+C("voice")+"</div>";let e="ar-EG";l("vLang").onclick=n=>{const a=n.target.closest("[data-l]");a&&(e=a.dataset.l,l("vLang").querySelectorAll("[data-l]").forEach(s=>s.classList.toggle("on",s===a)))};const i=n=>{if(l("mic").classList.remove("hit"),n=(n||"").trim(),!n){l("vTx").textContent="مسمعتش حاجة، جرّب تاني";return}l("vTx").textContent="«"+n+"»",N(n+`
`)};window.__heard=i,l("mic").onclick=()=>{if(!E.on){et();return}if(l("mic").classList.add("hit"),l("vTx").textContent="سامعك…",window.RoboBT&&window.RoboBT.listen){window.RoboBT.listen(e);return}const n=window.SpeechRecognition||window.webkitSpeechRecognition;if(!n){l("mic").classList.remove("hit"),l("vTx").textContent="المتصفح ده مش بيسمع الصوت. جرّبه من التطبيق أو Chrome.";return}const a=new n;a.lang=e,a.interimResults=!1,a.maxAlternatives=1,a.onresult=s=>i(s.results[0][0].transcript),a.onerror=()=>i(""),a.onend=()=>l("mic").classList.remove("hit"),a.start()},O.push(()=>{window.__heard===i&&(window.__heard=null)})},keys(t){const e=["1","2","3","A","4","5","6","B","7","8","9","C","*","0","#","D"];t.innerHTML='<div class="rcPad1"><div class="rcKp" dir="ltr">'+e.map(i=>'<button type="button" class="'+(/[A-D]/.test(i)?"l":/[*#]/.test(i)?"s":"")+'" data-k="'+x(i)+'">'+x(i)+"</button>").join("")+'</div><div class="rcSent">اتبعت: —</div><p class="rcMut">كل زرار بيبعت الحرف أو الرقم المكتوب عليه.</p>'+C("keys")+"</div>",t.querySelectorAll("[data-k]").forEach(i=>i.onclick=()=>{i.classList.add("hit"),setTimeout(()=>i.classList.remove("hit"),140),N(i.dataset.k)})}};function nt(){const t=J;if(!t)return;const e=tt[t]||[],i=e.length?'<h4 style="margin:6px 0 2px;font-size:14px">🔌 أرقام الأرجل (Pins)</h4><div class="rcSetG">'+e.map(([c,d,g])=>"<label><span>"+d+'</span><select data-pf="'+c+'" dir="ltr" style="border:1.5px solid var(--line);border-radius:10px;padding:7px 8px;font:700 14px var(--f-mono)">'+g.map(v=>'<option value="'+v+'"'+(String(o.pins[t][c])===String(v)?" selected":"")+">"+v+"</option>").join("")+"</select></label>").join("")+"</div>":"";if(t==="term"){const c=A('<h3>⚙️ الترمينال</h3><label class="rcChk"><input type="checkbox" id="nl"'+(o.term.nl?" checked":"")+'> ابعت سطر جديد (⏎) بعد كل رسالة</label><p class="rcMut">الأزرار السريعة (امسح الكلمة عشان تشيل الزرار):</p>'+o.term.quick.map((d,g)=>'<input data-q="'+g+'" dir="auto" maxlength="30" value="'+x(d)+'">').join("")+i+'<div class="rcRow"><button class="rcBtn" id="sOk">احفظ</button><button class="rcBtn g" data-x>إلغاء</button></div>');c.querySelector("#sOk").onclick=()=>{o.term.nl=c.querySelector("#nl").checked,o.term.quick=[...c.querySelectorAll("[data-q]")].map(d=>d.value.trim()).filter(Boolean),c.querySelectorAll("[data-pf]").forEach(d=>{o.pins[t][d.dataset.pf]=d.value}),U(),c.remove(),L(t)};return}const n=!!o[t],a=n?'<p class="rcMut">حرف أو أكتر. لو غيّرته، بيتحدّث في كود الأردوينو تلقائيًا.</p><div class="rcSetG">'+Object.keys(o[t]).map(c=>"<label><span>"+(j[t][c]||c)+'</span><input data-s="'+c+'" maxlength="12" dir="ltr" value="'+x(o[t][c])+'"></label>').join("")+"</div>":"",s=A("<h3>⚙️ إعدادات الأداة والأرجل (Pins)</h3>"+a+i+'<div class="rcRow"><button class="rcBtn" id="sOk">احفظ</button><button class="rcBtn g" id="sDef">رجّع الأصلي</button><button class="rcBtn g" data-x>إلغاء</button></div>');s.querySelector("#sOk").onclick=()=>{n&&s.querySelectorAll("[data-s]").forEach(c=>{c.value&&(o[t][c.dataset.s]=c.value)}),s.querySelectorAll("[data-pf]").forEach(c=>{o.pins[t][c.dataset.pf]=c.value}),U(),s.remove(),L(t)},s.querySelector("#sDef").onclick=()=>{n&&(o[t]=JSON.parse(JSON.stringify(H[t]))),H.pins[t]&&(o.pins[t]=JSON.parse(JSON.stringify(H.pins[t]))),U(),s.remove(),L(t)}}const B=t=>"// روبو كنترولر: "+t+`
// وصّل HC-05: VCC ← 5V، GND ← GND، TXD ← pin 0 (RX)، RXD ← pin 1 (TX)
// وانت بترفع الكود شيل سلك pin 0، ورجّعه بعد الرفع

`,b=t=>t.replace(/\\/g,"\\\\").replace(/'/g,"\\'"),K={led:()=>{const t=o.pins.led.pin;return B("لمبة على Pin "+t)+`const int LED_PIN = ${t};

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == '${b(o.led.on[0])}') {
      digitalWrite(LED_PIN, HIGH); // نوّر
    }
    if (c == '${b(o.led.off[0])}') {
      digitalWrite(LED_PIN, LOW); // اطفي
    }
  }
}
`},rgb:()=>{const{r:t,g:e,b:i}=o.pins.rgb;return B(`ألوان RGB (كاثود مشترك على R=${t}، G=${e}، B=${i})`)+`const int PIN_R = ${t};
const int PIN_G = ${e};
const int PIN_B = ${i};

void setup() {
  Serial.begin(9600);
  pinMode(PIN_R, OUTPUT);
  pinMode(PIN_G, OUTPUT);
  pinMode(PIN_B, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    int r = Serial.parseInt(); // الرسالة: 255,80,0
    int g = Serial.parseInt();
    int b = Serial.parseInt();
    if (Serial.read() == '\\n') {
      analogWrite(PIN_R, r);
      analogWrite(PIN_G, g);
      analogWrite(PIN_B, b);
    }
  }
}
`},car:()=>{const{ena:t,in1:e,in2:i,in3:n,in4:a,enb:s}=o.pins.car;return B(`عربية (L298N: ENA=${t}، IN1=${e}، IN2=${i}، IN3=${n}، IN4=${a}، ENB=${s})`)+`const int ENA = ${t};
const int IN1 = ${e};
const int IN2 = ${i};
const int IN3 = ${n};
const int IN4 = ${a};
const int ENB = ${s};
int speed = 180;

void motors(int a1, int a2, int b1, int b2) {
  digitalWrite(IN1, a1);
  digitalWrite(IN2, a2);
  digitalWrite(IN3, b1);
  digitalWrite(IN4, b2);
  analogWrite(ENA, speed);
  analogWrite(ENB, speed);
}

void setup() {
  Serial.begin(9600);
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);
  pinMode(ENB, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c >= '0' && c <= '9') {
      speed = map(c - '0', 0, 9, 0, 255); // السرعة
    }
    if (c == '${b(o.car.F[0])}') {
      motors(1, 0, 1, 0); // قدّام
    }
    if (c == '${b(o.car.B[0])}') {
      motors(0, 1, 0, 1); // ورا
    }
    if (c == '${b(o.car.L[0])}') {
      motors(0, 1, 1, 0); // شمال
    }
    if (c == '${b(o.car.R[0])}') {
      motors(1, 0, 0, 1); // يمين
    }
    if (c == '${b(o.car.S[0])}') {
      motors(0, 0, 0, 0); // وقوف
    }
  }
}
`},sw:()=>{const{a:t,b:e,c:i,d:n}=o.pins.sw;return B(`٤ مفاتيح (ريليه أو لمبات على ${t} و ${e} و ${i} و ${n})`)+`const int SW1 = ${t};
const int SW2 = ${e};
const int SW3 = ${i};
const int SW4 = ${n};

void setup() {
  Serial.begin(9600);
  pinMode(SW1, OUTPUT);
  pinMode(SW2, OUTPUT);
  pinMode(SW3, OUTPUT);
  pinMode(SW4, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == '${b(o.sw.A1[0])}') { digitalWrite(SW1, HIGH); }
    if (c == '${b(o.sw.A0[0])}') { digitalWrite(SW1, LOW); }
    if (c == '${b(o.sw.B1[0])}') { digitalWrite(SW2, HIGH); }
    if (c == '${b(o.sw.B0[0])}') { digitalWrite(SW2, LOW); }
    if (c == '${b(o.sw.C1[0])}') { digitalWrite(SW3, HIGH); }
    if (c == '${b(o.sw.C0[0])}') { digitalWrite(SW3, LOW); }
    if (c == '${b(o.sw.D1[0])}') { digitalWrite(SW4, HIGH); }
    if (c == '${b(o.sw.D0[0])}') { digitalWrite(SW4, LOW); }
  }
}
`},pad:()=>{const t=o.pins.pad.pin;return B("جيم باد على Pin "+t)+`const int OUT_PIN = ${t};

void setup() {
  Serial.begin(9600);
  pinMode(OUT_PIN, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    switch (c) {
      case '${b(o.pad.F[0])}': { Serial.println("up"); break; }
      case '${b(o.pad.B[0])}': { Serial.println("down"); break; }
      case '${b(o.pad.L[0])}': { Serial.println("left"); break; }
      case '${b(o.pad.R[0])}': { Serial.println("right"); break; }
      case '${b(o.pad.S[0])}': { break; } // سبت السهم
      case '${b(o.pad.T[0])}': { digitalWrite(OUT_PIN, HIGH); break; } // △
      case '${b(o.pad.X[0])}': { digitalWrite(OUT_PIN, LOW); break; } // ✕
      case '${b(o.pad.C[0])}': { Serial.println("circle"); break; }
      case '${b(o.pad.Q[0])}': { Serial.println("square"); break; }
      case '${b(o.pad.P[0])}': { Serial.println("start"); break; }
      case '${b(o.pad.E[0])}': { Serial.println("select"); break; }
    }
  }
}
`},term:()=>{const{pin:t,temp:e}=o.pins.term;return B(`ترمينال (لمبة على ${t} وحساس حرارة على ${e})`)+`const int LED_PIN = ${t};
const int TEMP_PIN = ${e};

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    String msg = Serial.readStringUntil('\\n');
    msg.trim();
    if (msg == "led on") {
      digitalWrite(LED_PIN, HIGH);
      Serial.println("LED is ON");
    } else if (msg == "led off") {
      digitalWrite(LED_PIN, LOW);
      Serial.println("LED is OFF");
    } else if (msg == "temp") {
      Serial.println(analogRead(TEMP_PIN) * 0.488);
    } else {
      Serial.print("I got: ");
      Serial.println(msg);
    }
  }
}
`},voice:()=>{const{ena:t,in1:e,in2:i,in3:n,in4:a,enb:s}=o.pins.voice;return B(`أوامر بالصوت (L298N: ENA=${t}، IN1=${e}، IN2=${i}، IN3=${n}، IN4=${a}، ENB=${s})`)+`const int ENA = ${t};
const int IN1 = ${e};
const int IN2 = ${i};
const int IN3 = ${n};
const int IN4 = ${a};
const int ENB = ${s};

void motors(int a1, int a2, int b1, int b2) {
  digitalWrite(IN1, a1);
  digitalWrite(IN2, a2);
  digitalWrite(IN3, b1);
  digitalWrite(IN4, b2);
  analogWrite(ENA, 180);
  analogWrite(ENB, 180);
}

void setup() {
  Serial.begin(9600);
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);
  pinMode(ENB, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\\n');
    cmd.trim();
    if (cmd == "امشي" || cmd == "forward") {
      motors(1, 0, 1, 0);
    } else if (cmd == "ارجع" || cmd == "back") {
      motors(0, 1, 0, 1);
    } else if (cmd == "شمال" || cmd == "left") {
      motors(0, 1, 1, 0);
    } else if (cmd == "يمين" || cmd == "right") {
      motors(1, 0, 0, 1);
    } else if (cmd == "اقف" || cmd == "stop") {
      motors(0, 0, 0, 0);
    }
  }
}
`},keys:()=>{const t=o.pins.keys.pin;return B("كيباد ٤×٤ (قفل على Pin "+t+")")+`const int LOCK_PIN = ${t};
String typed = "";
String password = "1234";

void setup() {
  Serial.begin(9600);
  pinMode(LOCK_PIN, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == '#') { // # = خلصت
      if (typed == password) {
        digitalWrite(LOCK_PIN, HIGH);
        Serial.println("OPEN");
      } else {
        Serial.println("WRONG");
      }
      typed = "";
    } else if (c == '*') { // * = امسح
      typed = "";
      digitalWrite(LOCK_PIN, LOW);
    } else {
      typed += c;
    }
  }
}
`}};function it(t,e){const i=l("conn");i.classList.toggle("on",t),i.classList.toggle("off",!t),l("connTx").textContent=t?"🟢 متوصّل"+(e?" بـ "+e:""):"🔴 مش متوصّل",l("connBtn").textContent=t?"افصل":"🔗 وصّل الأردوينو"}E.onState(it);l("connBtn").onclick=()=>{E.on?E.close():(l("connTx").textContent="⏳ بيدوّر…",E.connect())};l("back").onclick=()=>L(null);l("set").onclick=nt;if(l("rcFull")){let t=null;try{window.top!==window&&window.top.__roboFull&&(t=window.top)}catch{}l("rcFull").onclick=()=>{var i,n,a;const e=!document.body.classList.contains("labFull");if(document.body.classList.toggle("labFull",e),l("rcFull").classList.toggle("on",e),l("rcFull").textContent=e?"✕":"⛶",t)try{t.__roboFull(e)}catch{}else try{e&&!document.fullscreenElement?(n=(i=document.documentElement).requestFullscreen)==null||n.call(i).catch(()=>{}):!e&&document.fullscreenElement&&((a=document.exitFullscreen)==null||a.call(document))}catch{}}}addEventListener("keydown",t=>{if(t.key==="Escape"){const e=document.querySelector(".rcSheet");e?e.remove():J&&L(null)}});it(!1,"");L(X.some(t=>"#"+t.k===location.hash)?location.hash.slice(1):null);window.__rc={BT:E,open:L,CFG:o,CODE:K};
