function drawBall(ctx,x,y,r){
    ctx.save();
    ctx.fillStyle="#da873a";
    ctx.strokeStyle="#603c24";
    ctx.lineWidth=2;

    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x-r,y);
    ctx.lineTo(x+r,y);
    ctx.moveTo(x,y-r);
    ctx.quadraticCurveTo(x-r*.8,y,x,y+r);
    ctx.moveTo(x,y-r);
    ctx.quadraticCurveTo(x+r*.8,y,x,y+r);
    ctx.stroke();
    ctx.restore();
}

function courtBackground(ctx){
    ctx.fillStyle="#c49363";
    ctx.fillRect(0,0,360,300);

    for(let i=0;i<360;i+=30){
        ctx.fillStyle=i%60===0?"#bc8859":"#d1a175";
        ctx.fillRect(i,0,29,300);
    }

    ctx.strokeStyle="#fff0d6";
    ctx.lineWidth=2;
    ctx.strokeRect(12,12,336,276);
    ctx.strokeRect(115,12,130,110);
    ctx.beginPath();
    ctx.arc(180,123,65,0,Math.PI);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(180,15,155,0,Math.PI);
    ctx.stroke();
}

function drawHoop(ctx){
    ctx.fillStyle="#e9e9e9";
    ctx.fillRect(145,23,70,37);

    ctx.strokeStyle="#7d7770";
    ctx.lineWidth=2;
    ctx.strokeRect(164,34,32,19);

    ctx.strokeStyle="#d75c34";
    ctx.lineWidth=5;

    ctx.beginPath();
    ctx.ellipse(180,65,22,6,0,0,Math.PI*2);
    ctx.stroke();

    ctx.strokeStyle="#eee";
    ctx.lineWidth=1.5;
    for(let i=0;i<5;i++){
        ctx.beginPath();
        ctx.moveTo(160+i*10,66);
        ctx.lineTo(168+i*6,85);
        ctx.stroke();
    }
}

class Training {
    constructor(mode,host,skill,character,done){
        this.mode=mode;
        this.host=host;
        this.skill=skill;
        this.character=character;
        this.done=done;
        this.round=1;
        this.score=0;
        this.total=D.modes[mode][2];
        this.dead=false;
        this.resolved=false;
    }

    start(){
        this.host.innerHTML=`
            <div class="row between">
                <h2>${D.modes[this.mode][1]}</h2>
                <button data-action="nav" data-id="games">
                    Выход
                </button>
            </div>

            <div class="card row between">
                <div>
                    <small>РЕЗУЛЬТАТ</small>
                    <div id="score" class="big">0</div>
                </div>
                <b id="round">1/${this.total}</b>
            </div>

            <canvas class="court" width="720" height="600"></canvas>
            <div id="meter" class="meter">
                <div class="zone"></div>
                <div class="needle"></div>
            </div>

            <div class="game-controls">${this.controls()}</div>
            <p id="feedback" class="muted" style="text-align:center">
                Готов?
            </p>
        `;

        this.canvas=this.host.querySelector("canvas");
        this.ctx=this.canvas.getContext("2d");

        this.host.querySelectorAll("[data-answer]")
            .forEach(b=>b.onclick=()=>{
                this.answer(Number(b.dataset.answer));
            });

        this.canvas.onpointerdown=e=>{
            const r=this.canvas.getBoundingClientRect();
            this.onCourt((e.clientX-r.left)/r.width);
        };

        this.newRound(performance.now());
        this.raf=requestAnimationFrame(t=>this.loop(t));
    }

    newRound(t){
        this.begin=t;
        this.resolved=false;
        this.prepare(t);

        this.host.querySelector("#round").textContent=
            this.round+"/"+this.total;

        this.host.querySelectorAll("[data-answer]")
            .forEach(b=>b.disabled=false);
    }

    resolve(hit,message){
        if(this.dead||this.resolved)return;

        this.resolved=true;
        this.resolvedAt=performance.now();
        this.hit=hit;

        if(hit)this.score++;

        this.host.querySelector("#score").textContent=
            this.score;

        this.host.querySelector("#feedback").textContent=
            message;

        this.host.querySelector("#feedback").style.color=
            hit?"#88d3ae":"#edaaa0";

        this.host.querySelectorAll("[data-answer]")
            .forEach(b=>b.disabled=true);
    }

    loop(t){
        if(this.dead)return;

        if(this.resolved && t-this.resolvedAt>=760){
            if(++this.round>this.total){
                this.dead=true;
                this.done(this.score);
                return;
            }
            this.newRound(t);
        }

        if(!this.resolved)this.update(t);

        this.ctx.setTransform(2,0,0,2,0,0);
        courtBackground(this.ctx);
        this.paint(t);

        this.raf=requestAnimationFrame(n=>this.loop(n));
    }

    player(row,frame,x,y,w=100,h=125){
        drawSprite(this.ctx,this.character,
            row,frame,x,y,w,h);
    }

    timer(t){
        const remain=Math.max(0,this.deadline-t);

        const zone=this.host.querySelector(".zone");
        zone.style.left="0";
        zone.style.width=(remain/this.duration*100)+"%";

        this.host.querySelector(".needle").style.display="none";

        return remain;
    }

    stop(){
        this.dead=true;
        cancelAnimationFrame(this.raf);
    }
}
