package com.iwt.minifriend;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

final class OverlayController {
    private final Activity activity;
    private final WebView web;

    private String pending;

    OverlayController(Activity activity,WebView web){
        this.activity=activity;
        this.web=web;
    }

    @JavascriptInterface
    public boolean running(){
        return OverlayService.running;
    }

    @JavascriptInterface
    public void start(String id){
        activity.runOnUiThread(()->{
            String character=Personality.valid(id);

            if(!Settings.canDrawOverlays(activity)){
                pending=character;

                Intent permission=new Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:"+
                        activity.getPackageName())
                );

                activity.startActivity(permission);
            }else{
                launch(character);
            }
        });
    }

    private void launch(String id){
        Intent service=new Intent(
            activity,OverlayService.class);

        service.putExtra("character",id);

        activity.startForegroundService(service);

        if(Build.VERSION.SDK_INT>=33 &&
            activity.checkSelfPermission(
                "android.permission.POST_NOTIFICATIONS")
                !=PackageManager.PERMISSION_GRANTED){

            activity.requestPermissions(
                new String[]{
                    "android.permission.POST_NOTIFICATIONS"
                },903
            );
        }
    }

    void resume(){
        if(pending!=null){
            String id=pending;
            pending=null;

            if(Settings.canDrawOverlays(activity))
                launch(id);
        }

        web.evaluateJavascript(
            "window.companionStatus && window.companionStatus()",
            null
        );
    }

    @JavascriptInterface
    public void change(String id){
        activity.runOnUiThread(()->{
            if(!OverlayService.running)return;

            Intent intent=new Intent(
                activity,OverlayService.class);

            intent.putExtra(
                "character",Personality.valid(id));

            activity.startService(intent);
        });
    }

    @JavascriptInterface
    public void stop(){
        activity.runOnUiThread(()->{
            pending=null;
            activity.stopService(
                new Intent(activity,OverlayService.class)
            );
        });
    }
}
