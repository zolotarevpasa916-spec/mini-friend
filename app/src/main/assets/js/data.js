const D = {
    characters: [
        {
            id:"kuroko",name:"Куроко",number:"11",
            base:[1,0,10],color:"#8ec5ef"
        },
        {
            id:"kagami",name:"Кагами",number:"10",
            base:[6,6,4],color:"#e58a82"
        },
        {
            id:"aomine",name:"Аомине",number:"5",
            base:[6,8,4],color:"#8ba2ed"
        },
        {
            id:"akashi",name:"Акаши",number:"4",
            base:[8,8,8],color:"#ef8197"
        },
        {
            id:"kaneki",name:"Канэки",number:"K",
            base:[5,5,5],color:"#d4d7e3",price:200
        }
    ],

    rooms:[
        ["Без ремонта",0],
        ["Черновой ремонт",40],
        ["Уютная комната",90],
        ["Современная комната",160],
        ["Комната мечты",260]
    ],

    items:[
        ["rug","Ковёр",20,"▰"],
        ["plant","Растение",25,"🪴"],
        ["poster","Постер",30,"▣"],
        ["lamp","Торшер",45,"💡"],
        ["desk","Стол",55,"▤"],
        ["bed","Кровать",75,"🛏"]
    ],

    modes:[
        ["shots","Броски в кольцо",8,"🏀"],
        ["dribble","Дриблинг",10,"↔"],
        ["passes","Пасы",8,"⇢"]
    ],

    statNames:["Броски","Дриблинг","Пасы"],

    rules:[
        "Стартовый персонаж",
        "8 точных бросков",
        "Кагами + 16 обводок",
        "Аомине + 15 бросков, 20 обводок и 24 паса",
        "200 FC"
    ]
};

if (typeof module !== "undefined") module.exports = D;
