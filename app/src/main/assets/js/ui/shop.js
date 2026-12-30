function shopView(s){
    return `
        <small>ОБУСТРОЙСТВО</small>
        <h1>Магазин</h1>

        <div class="card">
            <h2>Ремонт комнаты</h2>
            <p class="muted">${D.rooms[s.room][0]}</p>

            ${D.rooms[s.room+1]?`
                <button class="primary wide"
                    data-action="renovate"
                    ${s.coins<D.rooms[s.room+1][1]?
                    "disabled":""}>
                    Улучшить · ${D.rooms[s.room+1][1]} FC
                </button>
            `:"Максимальный уровень"}
        </div>

        <div class="grid">
            ${D.items.map(item=>{
                const [id,name,price,icon]=item;
                const owned=s.owned.includes(id);
                const placed=s.placed.includes(id);

                return `
                    <div class="card">
                        <div style="font-size:45px;text-align:center;padding:15px">
                            ${icon}
                        </div>
                        <h3>${name}</h3>
                        <p class="coin">
                            ${owned?"Куплено":price+" FC"}
                        </p>
                        <button class="wide ${owned?"":"primary"}"
                            data-action="item"
                            data-id="${id}"
                            ${!owned&&s.coins<price?
                            "disabled":""}>
                            ${owned?(placed?"Убрать":"Разместить"):"Купить"}
                        </button>
                    </div>
                `;
            }).join("")}
        </div>
    `;
}
