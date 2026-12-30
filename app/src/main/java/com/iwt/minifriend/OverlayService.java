package com.iwt.minifriend;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.os.*;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.*;
import java.util.Random;

public class OverlayService extends Service {

    static volatile boolean running=false;

    private static final String CHANNEL="mini_friend_pet";
    private static final String STOP="stop_friend";

    private final Handler handler =
        new Handler(Looper.getMainLooper());

    private final Random random=new Random();

    private WindowManager manager;
    private WindowManager.LayoutParams params;
    private PetView pet;
    private SpriteAtlas atlas;

    private String character="kuroko";
    private String speech="";

    private long speechUntil;
    private long nextAction;
    private long actionStart;
    private long previousTick;

    private int row=0;
    private int targetX;

    private boolean walking=false;
    private boolean dragging=false;

    private float downX,downY;
    private int initialX,initialY;
    private boolean moved;

    private int dp(float v){
        return Math.round(v*getResources()
            .getDisplayMetrics().density);
    }

    @Override
    public IBinder onBind(Intent intent){
        return null;
    }

    @Override
    public int onStartCommand(
        Intent intent,int flags,int startId
    ){
        if(intent!=null && STOP.equals(intent.getAction())){
            stopSelf();
            return START_NOT_STICKY;
        }

        if(intent!=null &&
            intent.getStringExtra("character")!=null){
            character=Personality.valid(
                intent.getStringExtra("character"));
        }

        showNotification();

        if(!Settings.canDrawOverlays(this)){
            stopSelf();
            return START_NOT_STICKY;
        }

        if(pet==null){
            createPet();
        }else{
            walking=false;
            row=0;
            say();
            nextAction=SystemClock.uptimeMillis()+2000;
            pet.invalidate();
        }

        return START_NOT_STICKY;
    }

    private void showNotification(){

        NotificationManager nm=getSystemService(
            NotificationManager.class);

        NotificationChannel channel=
            new NotificationChannel(
                CHANNEL,
                "Экранный друг",
                NotificationManager.IMPORTANCE_LOW
            );

        nm.createNotificationChannel(channel);

        PendingIntent open=PendingIntent.getActivity(
            this,1,
            new Intent(this,MainActivity.class),
            PendingIntent.FLAG_IMMUTABLE |
            PendingIntent.FLAG_UPDATE_CURRENT
        );

        Intent stop=new Intent(
            this,OverlayService.class);

        stop.setAction(STOP);

        PendingIntent stopAction=PendingIntent.getService(
            this,2,stop,
            PendingIntent.FLAG_IMMUTABLE |
            PendingIntent.FLAG_UPDATE_CURRENT
        );

        Notification notification=
            new Notification.Builder(this,CHANNEL)
                .setSmallIcon(android.R.drawable.ic_menu_myplaces)
                .setContentTitle("Mini Friend")
                .setContentText("Твой друг на экране")
                .setContentIntent(open)
                .addAction(
                    android.R.drawable.ic_menu_close_clear_cancel,
                    "Остановить",stopAction)
                .setOngoing(true)
                .build();

        startForeground(501,notification);
    }

    private void createPet(){
        manager=(WindowManager)getSystemService(
            WINDOW_SERVICE);

        atlas=new SpriteAtlas(this);
        pet=new PetView();

        params=new WindowManager.LayoutParams(
            dp(140),dp(178),
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        );

        params.gravity=Gravity.TOP|Gravity.START;

        DisplayMetrics dm=new DisplayMetrics();
        manager.getDefaultDisplay().getMetrics(dm);

        params.x=Math.max(0,dm.widthPixels-dp(150));
        params.y=Math.max(0,dm.heightPixels-dp(270));

        pet.setOnTouchListener((v,e)->handleTouch(e));

        try{
            manager.addView(pet,params);
        }catch(Exception e){
            pet=null;
            stopSelf();
            return;
        }

        running=true;

        long now=SystemClock.uptimeMillis();
        previousTick=actionStart=now;
        nextAction=now+2000;

        say();

        handler.removeCallbacks(tick);
        handler.post(tick);
    }

    private int maxX(){
        DisplayMetrics dm=new DisplayMetrics();
        manager.getDefaultDisplay().getMetrics(dm);
        return Math.max(0,dm.widthPixels-params.width);
    }

    private int maxY(){
        DisplayMetrics dm=new DisplayMetrics();
        manager.getDefaultDisplay().getMetrics(dm);
        return Math.max(0,dm.heightPixels-params.height);
    }

    private void place(int x,int y){
        if(pet==null)return;

        params.x=Math.max(0,Math.min(maxX(),x));
        params.y=Math.max(0,Math.min(maxY(),y));

        try{
            manager.updateViewLayout(pet,params);
        }catch(Exception ignored){}
    }

    private void say(){
        speech=Personality.phrase(character,random);
        speechUntil=SystemClock.uptimeMillis()+2200;
    }

    private void decide(long now){
        int choice=Personality.action(
            character,random);

        actionStart=now;

        if(choice==-1){
            targetX=random.nextInt(maxX()+1);

            walking=Math.abs(targetX-params.x)>dp(12);

            row=walking?
                (targetX>params.x?1:2):0;

            if(!walking)nextAction=now+2000;

        }else{
            walking=false;
            row=choice;

            nextAction=now+
                (choice==0?2500+random.nextInt(3000):1500);

            if(random.nextInt(4)==0)say();
        }
    }

    private final Runnable tick=new Runnable(){
        @Override
        public void run(){
            if(pet==null)return;

            long now=SystemClock.uptimeMillis();

            float dt=Math.min(.12f,
                (now-previousTick)/1000f);

            previousTick=now;

            if(!dragging){
                if(walking){
                    int remaining=targetX-params.x;

                    int step=Math.max(1,
                        Math.round(dp(95)*dt));

                    if(Math.abs(remaining)<=step){
                        place(targetX,params.y);

                        walking=false;
                        row=0;
                        actionStart=now;
                        nextAction=now+1800;
                    }else{
                        place(
                            params.x+
                                (remaining>0?step:-step),
                            params.y);
                    }

                }else if(now>=nextAction){
                    decide(now);
                }
            }

            pet.invalidate();
            handler.postDelayed(this,85);
        }
    };

    private boolean handleTouch(MotionEvent event){
        switch(event.getActionMasked()){

            case MotionEvent.ACTION_DOWN:
                dragging=true;
                moved=false;
                walking=false;
                row=0;

                downX=event.getRawX();
                downY=event.getRawY();

                initialX=params.x;
                initialY=params.y;
                return true;

            case MotionEvent.ACTION_MOVE:
                float dx=event.getRawX()-downX;
                float dy=event.getRawY()-downY;

                if(Math.abs(dx)+Math.abs(dy)>dp(7))
                    moved=true;

                if(moved){
                    place(initialX+(int)dx,
                        initialY+(int)dy);
                }

                return true;

            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                dragging=false;

                long now=SystemClock.uptimeMillis();
                actionStart=now;

                row=moved?0:3;
                nextAction=now+(moved?2000:1000);

                if(!moved)say();

                return true;
        }

        return true;
    }

    private final class PetView extends View {
        private final Paint paint=
            new Paint(Paint.ANTI_ALIAS_FLAG);

        PetView(){
            super(OverlayService.this);
        }

        @Override
        protected void onDraw(Canvas canvas){
            super.onDraw(canvas);

            long now=SystemClock.uptimeMillis();

            int frame=(int)((now-actionStart)/120);

            atlas.draw(
                canvas,character,row,frame,
                0,dp(22),
                getWidth(),
                getHeight()-dp(22)
            );

            if(now<speechUntil){
                paint.setColor(0xe6222731);
                paint.setTextSize(dp(11));
                paint.setTypeface(Typeface.DEFAULT_BOLD);

                float width=Math.min(
                    getWidth()-dp(8),
                    paint.measureText(speech)+dp(16)
                );

                float left=(getWidth()-width)/2;

                canvas.drawRoundRect(
                    left,dp(2),left+width,dp(24),
                    dp(10),dp(10),paint
                );

                paint.setColor(Color.WHITE);
                paint.setTextAlign(Paint.Align.CENTER);

                canvas.drawText(
                    speech,getWidth()/2f,dp(17),paint
                );
            }
        }
    }

    @Override
    public void onDestroy(){
        running=false;

        handler.removeCallbacksAndMessages(null);

        if(pet!=null&&manager!=null){
            try{
                manager.removeView(pet);
            }catch(Exception ignored){}
        }

        pet=null;

        stopForeground(STOP_FOREGROUND_REMOVE);

        super.onDestroy();
    }
}
