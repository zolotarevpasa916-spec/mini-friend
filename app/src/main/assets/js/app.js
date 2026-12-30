let S=loadState(D);
let page="room";
let game=null;
let result=null;
let toastTimeout;

const content=document.getElementById("content");

const tabs=[
    ["room","⌂","Комната"],
    ["chat","💬","Общение"],
    ["collection","♙","Друзья"],
    ["games","◎","Игры"],
    ["shop","▧","Магазин"],
    ["settings","⚙","Настройки"]
];

function toast(text){
    const host=document.getElementById("toast");
    host.textContent=text;
    host.style.display="block";

    clearTimeout(toastTimeout);
    toastTimeout=setTimeout(()=>{
        host.style.display="none";
    },2200);
}

function gamesView(){
    if(result){
        return `
            <div class="card reward">
                <small>ТРЕНИРОВКА ЗАВЕРШЕНА</small>
                <h1>${result.score}/${result.cap}</h1>
                <div class="big">+${result.reward} FC</div>
                <p>FriendCoins получены</p>
            </div>

            <div class="card">
                <h2>${D.statNames[result.mode]}</h2>
                <p>${result.before} → ${result.after}</p>
                <div class="bar">
                    <i style="width:${result.after*10}%"></i>
                </div>
            </div>

            ${result.newSkins.map(i=>`
                <div class="card good">
                    Открыт новый персонаж: ${D.characters[i].name}!
                </div>
            `).join("")}

            <button class="primary wide"
                data-action="game" data-id="${result.mode}">
                Играть снова
            </button>

            <button class="wide" style="margin-top:10px"
                data-action="nav" data-id="games">
                Другие тренировки
            </button>
        `;
    }

    return `
        <small>БАСКЕТБОЛ</small>
        <h1>Тренировки</h1>

        ${D.modes.map((m,i)=>`
            <div class="card row">
                <div style="font-size:42px;width:55px;text-align:center">
                    ${m[3]}
                </div>
                <div class="grow">
                    <h2>${m[1]}</h2>
                    <p class="muted">
                        Навык: ${S.stats[S.active][i]}/10
                    </p>
                    <button class="primary"
                        data-action="game" data-id="${i}">
                        Играть
                    </button>
                </div>
            </div>
        `).join("")}

        <div class="card">
            <h3>Всего тренировок: ${S.games}</h3>
            <p>Броски: ${S.totals[0]}</p>
            <p>Обводки: ${S.totals[1]}</p>
            <p>Пасы: ${S.totals[2]}</p>
        </div>
    `;
}

function render(){
    document.getElementById("wallet").textContent=S.coins+" FC";

    document.getElementById("navigation").innerHTML=
        tabs.map(([id,icon,label])=>`
            <button class="${page===id?"active":""}"
                data-action="nav" data-id="${id}">
                <b>${icon}</b>${label}
            </button>
        `).join("");

    const views={
        room:()=>roomView(S),
        chat:()=>localFriendView(S),
        collection:()=>collectionView(S),
        shop:()=>shopView(S),
        settings:()=>settingsView(),
        games:()=>gamesView()
    };

    content.innerHTML=views[page]();
    content.scrollTop=0;

    if(page==="room")bindRoom();
    if(page==="chat")bindLocalFriend();

    animateSprites();
}

function navigate(id){
    if(page==="room"&&cleanupRoomAI)cleanupRoomAI();
    if(game)game.stop();
    game=null;
    result=null;
    page=id;
    render();
}

function startGame(mode){
    if(game)game.stop();

    page="games";
    result=null;
    render();

    const Type=[ShotGame,DribbleGame,PassGame][mode];

    game=new Type(
        mode,
        content,
        S.stats[S.active][mode],
        D.characters[S.active].id,
        score=>{
            result=finish(D,S,mode,score);
            saveState(S);
            game=null;
            render();
        }
    );

    game.start();
}

document.addEventListener("click",event=>{
    const button=event.target.closest("[data-action]");

    if(!button||button.disabled)return;

    const action=button.dataset.action;
    const id=button.dataset.id;

    if(action==="nav"){navigate(id);return;}

    if(action==="game"){startGame(Number(id));return;}

    if(action==="select"){
        const index=Number(id);

        if(S.unlocked.includes(index)){
            S.active=index;
            toast("Персонаж выбран");
        }
    }

    if(action==="skin"){
        const index=Number(id);

        if(index===4&&!S.unlocked.includes(4)){
            if(purchase(S,200)){
                S.unlocked.push(4);
                S.active=4;
                toast("Канэки разблокирован!");
            }
        }
    }

    if(action==="renovate"){
        const next=D.rooms[S.room+1];

        if(next&&purchase(S,next[1])){
            S.room++;
            toast("Ремонт завершён!");
        }
    }

    if(action==="item"){
        const item=D.items.find(x=>x[0]===id);

        if(item){
            if(!S.owned.includes(id)){
                if(purchase(S,item[2])){
                    S.owned.push(id);
                    S.placed.push(id);
                    toast("Предмет куплен");
                }
            }else if(S.placed.includes(id)){
                S.placed=S.placed.filter(x=>x!==id);
            }else{
                S.placed.push(id);
            }
        }
    }

    if(action==="import"){
        if(window.NativeArt)NativeArt.pick(id);
        return;
    }

    if(action==="splash"){showSplash();return;}

    if(action==="reset"){
        if(confirm("Удалить весь игровой прогресс?")){
            S=fresh(D);
        }
    }

    saveState(S);
    render();
});

window.assetImported=async(id,ok)=>{
    if(ok){
        await loadAsset(id);
        if(!game)render();
        toast("Изображение подключено!");
    }else{
        toast("Не удалось загрузить PNG");
    }
};

window.goBack=()=>{
    if(game||page!=="room"){
        navigate("room");
        return true;
    }
    return false;
};

render();

Promise.all(assetKeys.map(loadAsset)).then(()=>{
    render();
    showSplash();
});
