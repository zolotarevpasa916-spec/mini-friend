function settingsView(){
    const names={
        kuроко:"Куроко",
        kuroko:"Куроко",
        kagami:"Кагами",
        aomine:"Аомине",
        akashi:"Акаши",
        kaneki:"Канэки",
        splash:"Заставка 4×4",
        logo:"Логотип DOXY GAMES"
    };

    return `
        <h1>Настройки</h1>

        <div class="card">
            <h2>Графические ресурсы</h2>
            <p class="muted">
                Загрузи оригинальные PNG персонажей и заставки.
            </p>

            ${assetKeys.map(id=>`
                <div class="row between asset">
                    <div>
                        <h3>${names[id]}</h3>
                        <p class="${assets[id]?"good":"muted"}">
                            ${assets[id]?"Подключён":"Не загружен"}
                        </p>
                    </div>
                    <button data-action="import" data-id="${id}">
                        Выбрать PNG
                    </button>
                </div>
            `).join("")}

            <button class="wide" data-action="splash">
                Посмотреть заставку
            </button>
        </div>

        <div class="card">
            <h3>Сброс прогресса</h3>
            <p class="muted">
                Изображения останутся сохранёнными.
            </p>
            <button data-action="reset">Сбросить</button>
        </div>

        <p class="muted">Mini Friend 6.0 AI Alpha · DOXY GAMES</p>
    `;
}
