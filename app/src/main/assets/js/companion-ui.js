function companionPanel(s){
    const c=D.characters[s.active];
    const p=PERSONALITIES[c.id];

    return `
        <div class="card">
            <small>ХАРАКТЕР</small>
            <h2>${p.title}</h2>
            <button class="primary wide" data-action="nav" data-id="chat">Поговорить с другом</button>
            <p class="muted">
                ${c.name} самостоятельно выбирает действия.
            </p>
        </div>

        <div class="card">
            <h2>Экранный друг</h2>

            <p class="muted" data-overlay-status>
                Проверка...
            </p>

            <button class="primary wide"
                data-companion="start">
                На экран телефона
            </button>

            <button class="wide"
                style="margin-top:8px"
                data-companion="stop">
                Убрать с экрана
            </button>
        </div>
    `;
}

const oldRoomView=roomView;

roomView=function(s){
    return oldRoomView(s)+companionPanel(s);
};

const oldSettingsView=settingsView;

settingsView=function(){
    return oldSettingsView()+companionPanel(S);
};

const oldCollectionView=collectionView;

collectionView=function(s){
    let html=oldCollectionView(s);

    D.characters.forEach(c=>{
        html=html.replace(
            "<h2>"+c.name+"</h2>",
            "<h2>"+c.name+"</h2>"+
            '<p class="muted">'+
            PERSONALITIES[c.id].title+"</p>"
        );
    });

    return html;
};

window.companionStatus=function(){
    let running=false;

    try{
        running=window.Companion&&Companion.running();
    }catch(e){}

    document.querySelectorAll("[data-overlay-status]")
        .forEach(el=>{
            el.textContent=running
                ?"Друг находится на экране"
                :"Друг находится в комнате";
        });
};

setInterval(window.companionStatus,700);

document.addEventListener("click",e=>{
    const button=e.target.closest("[data-companion]");

    if(button&&window.Companion){
        if(button.dataset.companion==="start"){
            Companion.start(D.characters[S.active].id);
        }else{
            Companion.stop();
        }

        return;
    }

    const select=e.target.closest("[data-action]");

    if(select&&["select","skin"].includes(
        select.dataset.action
    )){
        setTimeout(()=>{
            if(window.Companion&&Companion.running()){
                Companion.change(D.characters[S.active].id);
            }
        },0);
    }
});
