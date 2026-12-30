package com.iwt.minifriend;

import java.util.Random;

final class Personality {
    static final String[] IDS={
        "kuroko","kagami","aomine","akashi","kaneki"
    };

    private static final int[][] ACTIONS={
        {0,0,0,0,3,7,7,-1},
        {0,3,4,4,4,-1,-1,-1},
        {0,0,0,0,0,8,8,-1},
        {0,0,3,8,8,7,-1,-1},
        {0,0,0,7,7,8,-1,3}
    };

    private static final String[][] PHRASES={
        {"Я рядом.","Привет.","Всё хорошо."},
        {"Погнали!","Не расслабляйся!","Ещё тренировку!"},
        {"Лень...","Потом.","Дай отдохнуть."},
        {"Всё под контролем.","Продолжай.","Отлично."},
        {"Я здесь.","Задумался.","Всё нормально."}
    };

    static int index(String id){
        for(int i=0;i<IDS.length;i++){
            if(IDS[i].equals(id))return i;
        }
        return 0;
    }

    static String valid(String id){
        return IDS[index(id)];
    }

    static int action(String id,Random random){
        int[] list=ACTIONS[index(id)];
        return list[random.nextInt(list.length)];
    }

    static String phrase(String id,Random random){
        String[] list=PHRASES[index(id)];
        return list[random.nextInt(list.length)];
    }
}
