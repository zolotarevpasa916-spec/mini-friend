class ShotGame extends Training {
    controls(){
        return '<button class="primary" data-answer="0">Бросить</button>';
    }

    prepare(t){
        this.center=23+Math.random()*54;
        this.width=15+this.skill*1.6;
        this.pos=0;

        const zone=this.host.querySelector(".zone");
        zone.style.left=(this.center-this.width/2)+"%";
        zone.style.width=this.width+"%";
    }

    update(t){
        const phase=((t-this.begin)/(850+this.skill*45))%2;
        this.pos=(phase<=1?phase:2-phase)*100;

        this.host.querySelector(".needle").style.left=
            this.pos+"%";
    }

    answer(){
        if(this.resolved)return;

        const hit=Math.abs(this.pos-this.center)<=this.width/2;

        this.resolve(hit,hit?"Точно в кольцо!":"Мимо кольца");
    }

    onCourt(){this.answer()}

    paint(t){
        drawHoop(this.ctx);

        this.player(
            this.resolved?4:0,
            Math.floor(t/110),130,166,100,124
        );

        let x=193,y=244,r=12;

        if(this.resolved){
            const p=Math.min(1,(t-this.resolvedAt)/600);
            x=193+((this.hit?180:240)-193)*p;
            y=244+(65-244)*p-75*Math.sin(Math.PI*p);
            r=12-6*p;
        }

        drawBall(this.ctx,x,y,r);
    }
}
