const assets = {};
const assetKeys = [
    ...D.characters.map(c=>c.id),"splash","logo"
];

function loadAsset(id){
    return new Promise(resolve=>{
        const image=new Image();

        image.onload=()=>{
            assets[id]=image;
            resolve(true);
        };

        image.onerror=()=>resolve(false);
        image.src="sprites/"+id+".png?t="+Date.now();
    });
}

function drawSprite(ctx,id,row,frame,x,y,w,h){
    ctx.save();

    const image=assets[id];

    if(image){
        const bounds=[
            0,.102,.197,.292,.386,.485,
            .578,.664,.75,.832,.919,1
        ];
        const counts=[7,8,8,4,5,8,6,6,6,8,8];

        row=Math.max(0,Math.min(10,row));
        frame=frame%counts[row];

        const sw=image.width/8;
        const sh=image.height*
            (bounds[row+1]-bounds[row]);

        const sx=frame*sw;
        const sy=bounds[row]*image.height;

        const scale=Math.min(w/sw,h/sh);
        const dw=sw*scale;
        const dh=sh*scale;

        ctx.drawImage(image,sx,sy,sw,sh,
            x+(w-dw)/2,y+h-dh,dw,dh);

    }else{
        const c=D.characters.find(a=>a.id===id);

        if(c){
            ctx.fillStyle="#313b4b";
            ctx.fillRect(x+w*.16,y+h*.12,w*.68,h*.76);

            ctx.textAlign="center";
            ctx.fillStyle=c.color;
            ctx.font="bold "+Math.floor(w*.32)+"px sans-serif";
            ctx.fillText(c.number,x+w/2,y+h*.49);

            ctx.fillStyle="#bcc5d4";
            ctx.font="11px sans-serif";
            ctx.fillText(c.name,x+w/2,y+h*.65);
        }
    }

    ctx.restore();
}

function portrait(index){
    const c=D.characters[index];

    return '<div class="portrait">'+
        '<canvas width="144" height="200" '+
        'data-sprite="'+c.id+'" data-static="1"></canvas>'+
        '</div>';
}

let spriteFrame=0;

function animateSprites(){
    spriteFrame++;

    document.querySelectorAll("canvas[data-sprite]")
        .forEach(canvas=>{
            const ctx=canvas.getContext("2d");
            ctx.clearRect(0,0,canvas.width,canvas.height);

            drawSprite(
                ctx,
                canvas.dataset.sprite,
                Number(canvas.dataset.row||0),
                canvas.dataset.static?0:spriteFrame,
                0,0,canvas.width,canvas.height
            );
        });
}

setInterval(animateSprites,120);

let splashTimer;

function showSplash(){
    clearInterval(splashTimer);
    const host=document.getElementById("splash");
    host.classList.remove("hidden");
    host.innerHTML='<canvas width="480" height="480"></canvas>';

    const canvas=host.querySelector("canvas");
    const ctx=canvas.getContext("2d");
    let frame=0;

    function tick(){
        if(frame>=16){
            clearInterval(splashTimer);
            host.classList.add("hidden");
            return;
        }

        ctx.fillStyle="#000";
        ctx.fillRect(0,0,480,480);

        if(assets.splash){
            const im=assets.splash;
            const w=im.width/4;
            const h=im.height/4;

            ctx.drawImage(im,
                (frame%4)*w,
                Math.floor(frame/4)*h,
                w,h,0,0,480,480);

        }else if(assets.logo){
            ctx.drawImage(assets.logo,0,0,480,480);
        }else{
            ctx.fillStyle="white";
            ctx.textAlign="center";
            ctx.font="900 125px sans-serif";
            ctx.fillText("DG",240,245);
            ctx.font="bold 35px sans-serif";
            ctx.fillText("DOXY GAMES",240,310);
        }

        frame++;
    }

    tick();
    splashTimer=setInterval(tick,120);

    host.onclick=()=>{
        clearInterval(splashTimer);
        host.classList.add("hidden");
    };
}
