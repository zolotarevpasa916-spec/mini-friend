let cleanupRoomAI;

bindRoom=function(){
    if(cleanupRoomAI)cleanupRoomAI();

    const room=document.getElementById("room-scene");
    if(!room)return;

    const buddy=room.querySelector(".friend");
    const canvas=buddy.querySelector("canvas");
    const profile=PERSONALITIES[S.active!==undefined
        ?D.characters[S.active].id:"kuroko"];

    let moveTimer,decisionTimer,speechTimer;

    const bubble=document.createElement("div");
    bubble.className="friend-speech";
    room.appendChild(bubble);

    function say(){
        bubble.textContent=randomItem(profile.phrases);
        bubble.classList.add("visible");

        clearTimeout(speechTimer);
        speechTimer=setTimeout(
            ()=>bubble.classList.remove("visible"),2300);
    }

    function stopMoving(){
        clearTimeout(moveTimer);

        const r=room.getBoundingClientRect();
        const b=buddy.getBoundingClientRect();

        friendX=(b.left+b.width/2-r.left)/r.width*100;

        buddy.style.transition="none";
        buddy.style.left=friendX+"%";
        canvas.dataset.row="0";

        void buddy.offsetWidth;
    }

    function schedule(delay){
        clearTimeout(decisionTimer);

        decisionTimer=setTimeout(()=>{
            if(!room.isConnected)return;

            const action=randomItem(profile.actions);

            if(action===-1){
                walk(17+Math.random()*66);
            }else{
                canvas.dataset.row=String(action);

                // Idle animations only; conversation uses the local model.

                moveTimer=setTimeout(()=>{
                    canvas.dataset.row="0";
                    schedule(1600+Math.random()*4000);
                },action===0?2500:1500);
            }
        },delay);
    }

    function walk(target){
        stopMoving();
        clearTimeout(decisionTimer);

        target=Math.max(17,Math.min(83,target));

        const duration=Math.max(
            450,Math.abs(target-friendX)*28
        );

        canvas.dataset.row=target>friendX?"1":"2";

        buddy.style.transition=
            "left "+duration+"ms linear";

        buddy.style.left=target+"%";

        moveTimer=setTimeout(()=>{
            friendX=target;
            canvas.dataset.row="0";
            schedule(1800+Math.random()*3500);
        },duration+30);
    }

    room.onpointerdown=e=>{
        clearTimeout(decisionTimer);
        stopMoving();

        if(e.target.closest(".friend")){
            canvas.dataset.row="3";
            navigate("chat");
            return;
        }else{
            const rect=room.getBoundingClientRect();

            walk(
                (e.clientX-rect.left)/rect.width*100
            );
        }
    };

    cleanupRoomAI=()=>{
        clearTimeout(moveTimer);
        clearTimeout(decisionTimer);
        clearTimeout(speechTimer);
    };

    schedule(2000);
};
