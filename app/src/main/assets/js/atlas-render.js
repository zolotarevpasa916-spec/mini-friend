const legacyDrawSprite = drawSprite;

const blinkFrames = {
    kuroko:4,
    kagami:6,
    aomine:6,
    akashi:6,
    kaneki:4
};

drawSprite = function(
    ctx,id,row,frame,x,y,w,h
){
    const atlas=window.MF_ATLAS[id];
    const image=assets[id];

    if(!atlas || !image ||
        image.width!==atlas.width ||
        image.height!==atlas.height){
        legacyDrawSprite(
            ctx,id,row,frame,x,y,w,h);
        return;
    }

    row=Math.max(0,Math.min(
        atlas.frames.length-1,row));

    const frames=atlas.frames[row];

    let index=frame%frames.length;

    if(row===0){
        const phase=frame%42;

        index=phase>=30&&phase<=31
            ?blinkFrames[id]
            :phase>=37&&phase<=39?1:0;
    }

    const f=frames[index%frames.length];

    const [sx,sy,sw,sh,ax,ay]=f;

    const scale=Math.min(
        h/atlas.ref,
        w/(atlas.ref*.9)
    )*.95;

    const dx=x+w/2-ax*scale;
    const dy=y+h-4-ay*scale;

    ctx.drawImage(
        image,
        sx,sy,sw,sh,
        dx,dy,sw*scale,sh*scale
    );
};
