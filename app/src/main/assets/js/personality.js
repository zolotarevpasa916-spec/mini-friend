const PERSONALITIES={
    kuroko:{
        title:"Спокойный",
        actions:[0,0,0,0,3,7,7,-1],
        phrases:[
            "Я рядом.",
            "Привет.",
            "Всё хорошо."
        ]
    },
    kagami:{
        title:"Энергичный",
        actions:[0,3,4,4,4,-1,-1,-1],
        phrases:[
            "Погнали играть!",
            "Не расслабляйся!",
            "Ещё тренировку!"
        ]
    },
    aomine:{
        title:"Ленивый",
        actions:[0,0,0,0,0,8,8,-1],
        phrases:[
            "Лень...",
            "Потом.",
            "Дай отдохнуть."
        ]
    },
    akashi:{
        title:"Уверенный",
        actions:[0,0,3,8,8,7,-1,-1],
        phrases:[
            "Всё под контролем.",
            "Продолжай.",
            "Отличная работа."
        ]
    },
    kaneki:{
        title:"Замкнутый",
        actions:[0,0,0,7,7,8,-1,3],
        phrases:[
            "Я здесь.",
            "Просто задумался.",
            "Всё нормально."
        ]
    }
};

function randomItem(list){
    return list[Math.floor(Math.random()*list.length)];
}
