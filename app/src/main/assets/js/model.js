function fresh(D) {
    return {
        coins:0,
        active:0,
        unlocked:[0],
        room:0,
        owned:[],
        placed:[],
        games:0,
        totals:[0,0,0],
        stats:D.characters.map(c=>c.base.slice()),
        xp:D.characters.map(()=>[0,0,0])
    };
}

function finish(D,s,mode,score) {
    const cap=D.modes[mode][2];
    const n=Math.max(0,Math.min(cap,Math.floor(score||0)));
    const a=s.active;
    const before=s.stats[a][mode];
    const reward=2+3*n;

    s.coins+=reward;
    s.games++;
    s.totals[mode]+=n;

    if(s.stats[a][mode]<10){
        s.xp[a][mode]+=n;

        while(s.xp[a][mode]>=5 && s.stats[a][mode]<10){
            s.stats[a][mode]++;
            s.xp[a][mode]-=5;
        }

        if(s.stats[a][mode]===10)
            s.xp[a][mode]=0;
    }

    const rules=[
        s.totals[0]>=8,
        s.totals[1]>=16,
        s.totals[0]>=15 &&
        s.totals[1]>=20 &&
        s.totals[2]>=24
    ];

    const newSkins=[];

    rules.forEach((v,i)=>{
        if(v && s.unlocked.includes(i) &&
            !s.unlocked.includes(i+1)){
            s.unlocked.push(i+1);
            newSkins.push(i+1);
        }
    });

    return {
        reward,score:n,cap,before,
        after:s.stats[a][mode],
        mode,newSkins
    };
}

function purchase(s,price){
    if(s.coins<price)return false;
    s.coins-=price;
    return true;
}

function loadState(D){
    try{
        const old=JSON.parse(
            localStorage.getItem("mf-v4")||"null");
        if(old && old.unlocked &&
            old.unlocked.includes(0))return old;
    }catch(e){}
    return fresh(D);
}

function saveState(s){
    localStorage.setItem("mf-v4",JSON.stringify(s));
}

if(typeof module!=="undefined"){
    module.exports={fresh,finish,purchase};
}
