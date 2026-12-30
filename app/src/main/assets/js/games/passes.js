class PassGame extends Training {
    controls(){
        return [0,1,2].map(i=>
            '<button data-answer="'+i+'">Игрок '+(i+1)+'</button>'
        ).join("");
    }

    prepare(t){
        this.open=Math.floor(Math.random()*3);
        this.duration=1200+this.skill*150;
        this.deadline=t+this.duration;
        this.choice=-1;
    }

    update(t){
        if(!this.timer(t))this.resolve(false,"Время вышло");
    }

    answer(index){
        if(this.resolved)return;
        this.choice=index;

        const hit=index===this.open;
        this.resolve(hit,hit?"Точный пас!":"Мяч перехвачен");
    }

    onCourt(x){
        this.answer(Math.min(2,Math.floor(x*3)));
    }

    paint(t){
        drawHoop(this.ctx);

        const points=[65,180,295];

        points.forEach((x,i)=>{
            const open=i===this.open;

            this.ctx.fillStyle=open?"#427e58":"#60636e";
            this.ctx.beginPath();
            this.ctx.arc(x,115,23,0,Math.PI*2);
            this.ctx.fill();

            this.ctx.fillStyle="white";
            this.ctx.textAlign="center";
            this.ctx.font="bold 20px sans-serif";
            this.ctx.fillText(String(i+1),x,122);

            this.ctx.font="bold 10px sans-serif";
            this.ctx.fillText(
                open?"СВОБОДЕН":"ЗАКРЫТ",x,151);
        });

        this.player(
            this.resolved?3:0,
            Math.floor(t/120),130,174,100,120
        );

        let x=195,y=244;

        if(this.resolved&&this.choice>=0){
            const p=Math.min(1,(t-this.resolvedAt)/500);
            x+=(points[this.choice]-195)*p;
            y+=(115-244)*p-35*Math.sin(Math.PI*p);
        }

        drawBall(this.ctx,x,y,10);
    }
}
