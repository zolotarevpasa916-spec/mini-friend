class DribbleGame extends Training {
    controls(){
        return '<button data-answer="0">← Влево</button>'+
               '<button data-answer="1">Вправо →</button>';
    }

    prepare(t){
        this.direction=Math.random()<.5?0:1;
        this.duration=1400+this.skill*110;
        this.deadline=t+this.duration;
        this.choice=-1;
    }

    update(t){
        if(!this.timer(t))this.resolve(false,"Не успел!");
    }

    answer(dir){
        if(this.resolved)return;
        this.choice=dir;

        const hit=dir===this.direction;
        this.resolve(hit,hit?"Отличная обводка!":"Потеря мяча");
    }

    onCourt(x){this.answer(x<.5?0:1)}

    paint(t){
        drawHoop(this.ctx);

        const defenderX=this.direction===0?235:125;

        this.ctx.fillStyle="#444f60";
        this.ctx.beginPath();
        this.ctx.arc(defenderX,137,19,0,Math.PI*2);
        this.ctx.fill();
        this.ctx.fillRect(defenderX-15,154,30,35);

        this.ctx.textAlign="center";
        this.ctx.font="bold 52px sans-serif";
        this.ctx.fillStyle="#f7ffef";
        this.ctx.fillText(
            this.direction===0?"←":"→",
            this.direction===0?86:274,123);

        let x=130,y=174;

        if(this.resolved && this.choice!==-1){
            const p=Math.min(1,(t-this.resolvedAt)/600);
            x+=(this.choice===0?-65:65)*p;
            y-=45*p;
        }

        this.player(
            this.resolved?(this.choice===0?2:1):0,
            Math.floor(t/90),x,y,100,120
        );

        drawBall(this.ctx,x+67,
            y+110-22*Math.abs(Math.sin(t/125)),11);
    }
}
