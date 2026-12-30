function statBars(s,index){
    return s.stats[index].map((n,i)=>`
        <div class="stat">
            <span>${D.statNames[i]}</span>
            <div class="bar">
                <i style="width:${n*10}%"></i>
            </div>
            <b>${n}/10</b>
        </div>
    `).join("");
}

function collectionView(s){
    return `
        <small>КОЛЛЕКЦИЯ</small>
        <h1>Мои друзья · ${s.unlocked.length}/5</h1>

        ${D.characters.map((c,i)=>{
            const owned=s.unlocked.includes(i);

            return `
                <div class="card ${owned?"":"locked"}">
                    <div class="row">
                        ${portrait(i)}
                        <div class="grow">
                            <h2>${c.name}</h2>
                            ${statBars(s,i)}
                            <p class="muted">
                                ${owned?
                                s.xp[i].map((v,j)=>
                                    s.stats[i][j]===10?
                                    "MAX":v+"/5"
                                ).join(" · "):
                                D.rules[i]}
                            </p>
                            ${owned?
                                i===s.active?
                                '<p class="good">Выбран</p>':
                                '<button data-action="select" data-id="'+i+'">Выбрать</button>':
                                c.price?
                                '<button class="primary" data-action="skin" data-id="'+i+'" '+(s.coins<c.price?"disabled":"")+'>200 FC</button>':
                                '<p>Закрыт</p>'
                            }
                        </div>
                    </div>
                </div>
            `;
        }).join("")}
    `;
}
