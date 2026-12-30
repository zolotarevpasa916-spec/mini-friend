package com.iwt.minifriend;

import android.content.Context;
import android.graphics.*;
import org.json.*;
import java.io.*;
import java.util.HashMap;

final class SpriteAtlas {
    private final Context context;
    private final JSONObject atlas;

    private final HashMap<String,Bitmap> images =
        new HashMap<>();

    private final Paint paint =
        new Paint(Paint.ANTI_ALIAS_FLAG |
                  Paint.FILTER_BITMAP_FLAG);

    SpriteAtlas(Context context) {
        this.context=context;

        JSONObject result;

        try(InputStream in=context.getAssets()
                .open("atlas.json")){

            ByteArrayOutputStream out =
                new ByteArrayOutputStream();

            byte[] buf=new byte[8192];
            int n;

            while((n=in.read(buf))!=-1)
                out.write(buf,0,n);

            result=new JSONObject(
                out.toString("UTF-8"));

        }catch(Exception e){
            result=new JSONObject();
        }

        atlas=result;
    }

    private Bitmap image(String id){
        if(images.containsKey(id))
            return images.get(id);

        Bitmap bitmap=null;

        try{
            File file=new File(
                context.getFilesDir(),
                "sprites/"+id+".png");

            if(file.exists()){
                bitmap=BitmapFactory.decodeFile(
                    file.getAbsolutePath());
            }else{
                try(InputStream in=context.getAssets()
                        .open("sprites/"+id+".png")){
                    bitmap=BitmapFactory.decodeStream(in);
                }
            }
        }catch(Exception ignored){}

        if(bitmap!=null)images.put(id,bitmap);

        return bitmap;
    }

    void draw(
        Canvas canvas,String id,int row,int frame,
        float x,float y,float width,float height
    ){
        try{
            Bitmap bitmap=image(id);
            JSONObject meta=atlas.getJSONObject(id);

            if(bitmap==null)return;

            if(bitmap.getWidth()!=meta.getInt("width") ||
               bitmap.getHeight()!=meta.getInt("height"))
                return;

            JSONArray rows=meta.getJSONArray("frames");

            row=Math.max(0,
                Math.min(rows.length()-1,row));

            JSONArray frames=rows.getJSONArray(row);

            int index=frame%frames.length();

            if(row==0){
                int phase=frame%42;

                int blink=id.equals("kuroko") ||
                    id.equals("kaneki")?4:6;

                index=phase>=30&&phase<=31?blink:
                    phase>=37&&phase<=39?1:0;
            }

            JSONArray f=frames.getJSONArray(
                index%frames.length());

            int sx=f.getInt(0);
            int sy=f.getInt(1);
            int sw=f.getInt(2);
            int sh=f.getInt(3);

            float ax=(float)f.getDouble(4);
            float ay=(float)f.getDouble(5);
            float ref=(float)meta.getDouble("ref");

            float scale=Math.min(
                height/ref,
                width/(ref*.9f)
            )*.95f;

            float dx=x+width/2-ax*scale;
            float dy=y+height-4-ay*scale;

            Rect source=new Rect(
                sx,sy,sx+sw,sy+sh);

            RectF dest=new RectF(
                dx,dy,dx+sw*scale,dy+sh*scale);

            canvas.drawBitmap(bitmap,source,dest,paint);

        }catch(Exception ignored){}
    }
}
