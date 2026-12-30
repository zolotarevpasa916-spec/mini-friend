// Separate local AI chat; game scripts and economy remain untouched.
const LF_KEY="mf-local-friend-v1";
const LF_STYLE={
    kuroko:"спокойный, внимательный и немногословный",
    kagami:"энергичный, прямой и азартный",
    aomine:"расслабленный, дерзкий, шутливый",
    akashi:"уверенный, собранный, рассудительный",
    kaneki:"сдержанный, вдумчивый, доброжелательный"
};
let LF_DB={profiles:{},logs:{}};
try{
    const saved=JSON.parse(localStorage.getItem(LF_KEY)||"null");
    if(saved&&saved.profiles&&saved.logs) LF_DB=saved;
}catch(_){}
let lfPending=null, lfImport=false, lfListening=false, lfNotice="";
const LF_TEMP={};
function lfProfile(id){
    return LF_DB.profiles[id]||(LF_DB.profiles[id]={
        userName:"",style:LF_STYLE[id]||"дружелюбный",notes:"",
        memory:true,voice:false,pitch:1,speed:1
    });
}
function lfSave(){
    try{localStorage.setItem(LF_KEY,JSON.stringify(LF_DB));}
    catch(_){lfNotice="Не удалось сохранить память телефона.";}
}
function lfHistory(id){
    return lfProfile(id).memory?(LF_DB.logs[id]||(LF_DB.logs[id]=[])):
        (LF_TEMP[id]||(LF_TEMP[id]=[]));
}
function lfNative(){
    return typeof window.LocalFriend!=="undefined"?window.LocalFriend:null;
}
function lfReady(){try{return !!lfNative()&&lfNative().modelReady();}catch(_){return false;}}
function localFriendView(s){
    const c=D.characters[s.active];
    return '<section class="lf-screen">'+
        '<div class="lf-hero card"><canvas width="170" height="210" data-sprite="'+c.id+
        '" data-row="0" id="lf-sprite"></canvas>'+
        '<div><small>ЛОКАЛЬНЫЙ ИИ</small><h1>'+c.name+'</h1>'+
        '<p id="lf-model-status" class="muted"></p><span id="lf-state" role="status"></span></div></div>'+
        '<div class="card lf-setup" id="lf-setup"><h2>Подключение модели</h2>'+
        '<p class="muted">Один раз скачай файл .litertlm, затем выбери его здесь. После этого ответы создаются на телефоне.</p>'+
        '<div class="lf-buttons"><button data-lf="download">Gemma 3 1B · 584 МБ</button>'+
        '<button data-lf="alternative">Qwen 3 0.6B · 614 МБ</button></div>'+
        '<button class="primary wide" data-lf="import">Выбрать файл модели</button>'+
        '<p class="muted">Gemma может потребовать вход и принятие лицензии. Для импорта нужно дополнительное свободное место.</p></div>'+
        '<div class="card lf-dialog" id="lf-log" aria-live="polite"></div>'+
        '<form id="lf-compose" class="lf-compose">'+
        '<textarea id="lf-input" rows="2" maxlength="500" placeholder="Напиши другу…" aria-label="Сообщение"></textarea>'+
        '<div class="lf-buttons"><button type="button" data-lf="mic">🎙 Микрофон</button>'+
        '<button type="submit" class="primary" id="lf-send">Отправить</button></div></form>'+
        '<p class="lf-notice" id="lf-notice" role="status"></p>'+
        '<details class="card"><summary>Характер, голос и память</summary>'+
        '<label>Как обращаться к тебе<input id="lf-name" maxlength="50" placeholder="Имя"></label>'+
        '<label>Стиль общения<textarea id="lf-style" maxlength="300" rows="3"></textarea></label>'+
        '<label class="lf-check"><input type="checkbox" id="lf-memory"> Запоминать переписку на этом телефоне</label>'+
        '<label>Важные факты, которые друг должен помнить<textarea id="lf-notes" maxlength="400" rows="3"></textarea></label>'+
        '<label class="lf-check"><input type="checkbox" id="lf-voice"> Озвучивать ответы офлайн</label>'+
        '<label>Высота голоса <input id="lf-pitch" type="range" min="0.7" max="1.4" step="0.05"></label>'+
        '<label>Скорость речи <input id="lf-speed" type="range" min="0.7" max="1.4" step="0.05"></label>'+
        '<div class="lf-buttons"><button data-lf="silence">Остановить голос</button><button data-lf="clear">Очистить память</button></div>'+
        '<button class="wide" data-lf="import">Заменить модель</button>'+
        '<p class="muted">ИИ не является настоящим человеком. Может ошибаться. История и настройки хранятся локально. В контекст передаются последние реплики и заметки.</p>'+
        '</details></section>';
}
function lfUpdate(){
    if(typeof page==="undefined"||page!=="chat")return;
    const c=D.characters[S.active],h=document.getElementById("lf-log");
    if(!h)return;
    h.replaceChildren();
    const log=lfHistory(c.id);
    for(const entry of log){
        const el=document.createElement("div");
        el.className="lf-message "+(entry.role==="user"?"lf-user":"lf-buddy");
        el.textContent=entry.text;
        h.append(el);
    }
    if(lfPending&&lfPending.id===c.id){
        for(const [role,text] of [["user",lfPending.text],["assistant","Думаю…"]]){
            const el=document.createElement("div");
            el.className="lf-message "+(role==="user"?"lf-user":"lf-buddy");
            el.textContent=text;h.append(el);
        }
    }
    if(!h.children.length){
        const empty=document.createElement("p");empty.className="muted";
        empty.textContent="Начни разговор на любую тему.";h.append(empty);
    }
    h.scrollTop=h.scrollHeight;
    const engineReady=lfReady();
    document.getElementById("lf-model-status").textContent=engineReady?"Модель установлена · без облака":"Модель не подключена";
    document.getElementById("lf-setup").hidden=engineReady;
    document.getElementById("lf-notice").textContent=lfNotice;
    document.getElementById("lf-state").textContent=lfPending?"Думаю…":lfImport?"Импорт файла…":lfListening?"Слушаю…":"";
    document.getElementById("lf-send").disabled=!engineReady||!!lfPending||lfImport;
    document.querySelectorAll("[data-lf='import']").forEach(b=>b.disabled=!!lfPending||lfImport);
    const mic=document.querySelector("[data-lf='mic']");if(mic)mic.disabled=lfListening||!!lfPending||lfImport;
    const canvas=document.getElementById("lf-sprite");if(canvas)canvas.dataset.row=lfPending?"7":lfListening?"3":"0";
}
function bindLocalFriend(){
    const id=D.characters[S.active].id,p=lfProfile(id);
    const root=document.querySelector(".lf-screen");
    const fields={name:"userName",style:"style",notes:"notes",memory:"memory",voice:"voice",pitch:"pitch",speed:"speed"};
    for(const [key,field] of Object.entries(fields)){
        const control=document.getElementById("lf-"+key);
        if(control.type==="checkbox")control.checked=!!p[field];
        else control.value=p[field];
        control.addEventListener("change",()=>{
            const oldMemory=p.memory;
            p[field]=control.type==="checkbox"?control.checked:
                control.type==="range"?Number(control.value):control.value;
            if(field==="memory"&&oldMemory&&!p.memory){
                LF_TEMP[id]=[];delete LF_DB.logs[id];
            }
            if(field==="memory"&&!oldMemory&&p.memory) LF_DB.logs[id]=[];
            if(field==="voice"&&!p.voice)lfNative()?.stopSpeaking();
            lfSave();
            lfUpdate();
        });
    }
    root.addEventListener("click",e=>{
        const action=e.target.closest("[data-lf]")?.dataset.lf;
        if(!action)return;
        const native=lfNative();
        if(action==="clear"){
            if(lfPending){lfNotice="Сначала дождись ответа.";lfUpdate();return;}
            if(confirm("Удалить переписку и важные факты этого друга?")){
                delete LF_DB.logs[id];delete LF_TEMP[id];p.notes="";
                document.getElementById("lf-notes").value="";lfSave();lfUpdate();
            }return;
        }
        if(!native){lfNotice="Локальный ИИ доступен только в Android APK.";lfUpdate();return;}
        if(action==="download")native.modelPage(false);
        if(action==="alternative")native.modelPage(true);
        if(action==="import")native.pickModel();
        if(action==="mic")native.listen();
        if(action==="silence")native.stopSpeaking();
    });
    document.getElementById("lf-compose").addEventListener("submit",e=>{
        e.preventDefault();lfSend();
    });
    lfUpdate();
}
function lfSend(){
    const native=lfNative(), box=document.getElementById("lf-input"), text=box.value.trim();
    if(!text||!native||!lfReady()||lfPending||lfImport)return;
    const c=D.characters[S.active],p=lfProfile(c.id);
    const request=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
    const system="Ты виртуальный ИИ-друг в Mini Friend, выбранный персонаж "+c.name+
        ". Общайся по-русски, естественно, не повторяй готовые фразы. Стиль: "+p.style+
        ". Обращение: "+(p.userName||"друг")+
        ". Важные факты со слов пользователя: "+p.notes+
        ". Отвечай кратко, честно; не выдавай себя за настоящего человека. Начни ответ с одной метки [neutral], [happy], [think] или [sad] для анимации, затем текст.";
    const history=lfHistory(c.id).slice(-6);
    lfPending={id:c.id,request,text,voice:p.voice};
    lfNotice="";box.value="";lfUpdate();
    try{native.ask(JSON.stringify({request,text,system,history}));}
    catch(_){lfPending=null;box.value=text;lfNotice="Не удалось запустить локальный движок.";lfUpdate();}
}
window.localFriendEvent=function(event){
    if(event.event==="importing"){lfImport=true;lfNotice="Копирую файл модели…";}
    if(event.event==="model"){lfImport=false;lfNotice=event.message;}
    if(event.event==="listening"){lfListening=true;lfNotice="Говори.";}
    if(event.event==="listenEnd"){lfListening=false;}
    if(event.event==="transcript"){
        const box=document.getElementById("lf-input");
        if(box){box.value=event.text;box.focus();}
        lfNotice="Распознано. Проверь текст и отправь.";
    }
    if(event.event==="error"){
        lfNotice=event.message||"Неизвестная ошибка.";
        lfImport=false;
        if(lfPending&&event.request===lfPending.request){
            const box=document.getElementById("lf-input");
            if(box&&page==="chat"&&D.characters[S.active].id===lfPending.id)box.value=lfPending.text;
            lfPending=null;
        }
    }
    if(event.event==="answer"&&lfPending&&event.request===lfPending.request){
        const done=lfPending;lfPending=null;
        const p=lfProfile(done.id),log=lfHistory(done.id);
        const match=event.text.match(/^\s*\[(neutral|happy|think|sad)\]\s*/i);
        const answer=event.text.replace(/^\s*\[(neutral|happy|think|sad)\]\s*/i,"").trim()||event.text;
        log.push({role:"user",text:done.text},{role:"assistant",text:answer});
        if(log.length>80)log.splice(0,log.length-80);
        if(p.memory)lfSave();
        lfNotice="";
        lfUpdate();
        if(page==="chat"&&D.characters[S.active].id===done.id){
            const sprite=document.getElementById("lf-sprite");
            if(sprite){
                const row={neutral:3,happy:4,think:7,sad:8}[(match?.[1]||"neutral").toLowerCase()];
                sprite.dataset.row=String(row);
                setTimeout(()=>{if(sprite.isConnected&&!lfPending)sprite.dataset.row="0";},2200);
            }
            if(done.voice&&p.voice)lfNative()?.speak(answer,p.pitch,p.speed);
        }
        return;
    }
    lfUpdate();
};
