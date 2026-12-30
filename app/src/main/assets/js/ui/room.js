let friendX=50;
let walkTimer;

function roomView(s){
    const c=D.characters[s.active];
    const next=D.rooms[s.room+1];

    return `
        <small>МОЯ КОМНАТА</small>
        <h1>${D.rooms[s.room][0]}</h1>

        <div id="room-scene" class="room"
             data-level="${s.room}">
            <div class="wall"></div>
            <div class="floor"></div>

            ${s.room>=3?
              '<div class="room-window"></div>':''}

            ${s.placed.map(id=>
                '<div class="furniture '+id+'">'+
                (id==="plant"?"🪴":id==="lamp"?"💡":"")+
                '</div>'
            ).join("")}

            <div class="room-label">${c.name}</div>

            <div class="friend" style="left:${friendX}%">
                <canvas width="290" height="380"
                        data-sprite="${c.id}"
                        data-row="0"></canvas>
            </div>
        </div>

        <div class="card">
            <div class="row">
                ${portrait(s.active)}
                <div class="grow">
                    <h2>${c.name}</h2>
                    ${statBars(s,s.active)}
                </div>
            </div>
        </div>

        <div class="card">
            <div class="row between">
                <div>
                    <small>РЕМОНТ</small>
                    <h3>${next?next[0]:"Максимальный уровень"}</h3>
                </div>
                ${next?`
                    <button class="primary"
                        data-action="renovate"
                        ${s.coins<next[1]?"disabled":""}>
                        ${next[1]} FC
                    </button>
                `:"✓"}
            </div>

            <div class="bar" style="margin-top:14px">
                <i style="width:${(s.room+1)*20}%"></i>
            </div>
        </div>

        <button class="primary wide"
            data-action="nav" data-id="games">
            На тренировку
        </button>
    `;
}

function bindRoom(){
    const room=document.getElementById("room-scene");
    if(!room)return;

    room.onpointerdown=e=>{
        const buddy=room.querySelector(".friend");
        const canvas=buddy.querySelector("canvas");

        clearTimeout(walkTimer);

        if(e.target.closest(".friend")){
            canvas.dataset.row="3";
        }else{
            const rect=room.getBoundingClientRect();

            const x=Math.min(82,Math.max(18,
                (e.clientX-rect.left)/rect.width*100));

            canvas.dataset.row=x>friendX?"1":"2";
            friendX=x;
            buddy.style.left=x+"%";
        }

        walkTimer=setTimeout(()=>{
            canvas.dataset.row="0";
        },900);
    };
}
