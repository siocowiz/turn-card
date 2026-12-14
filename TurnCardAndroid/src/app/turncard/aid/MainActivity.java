package app.turncard.aid;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Bundle;
import android.util.AtomicFile;
import android.util.Base64;
import android.view.View;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;
import java.util.Iterator;
import java.util.Map;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;
import org.json.JSONArray;

public final class MainActivity extends Activity {
  private static final String HOST="turncard.app.invalid", ORIGIN="https://"+HOST;
  private static final String UPDATE="https://turn-card.devotedbuttercup32.chatgpt.site/update/";
  private static final int PICK=642, SAVE_BACKUP=643, OPEN_BACKUP=644, PICK_COVER=645, LIMIT=38*1024*1024, BACKUP_LIMIT=8*1024*1024;
  private WebView view;
  private PublicKey key;
  private AtomicFile saved;
  private final ExecutorService io=Executors.newSingleThreadExecutor();
  // AI drafts: the only network use in the app. Java alone talks to this one host, with the user's own key.
  private final ExecutorService net=Executors.newSingleThreadExecutor();
  private static final String AI_URL="https://api.venice.ai/api/v1/chat/completions", AI_MODEL="gemini-3-8-flash", AI_PREFS="turncard.ai", AI_KEY="venice-key";
  private volatile boolean drafting=false;
  private static final String AI_PROMPT="You write player aids for Turn Card, a phone app a Filipino-Chinese board-game group uses at the table.\n"+
    "Write in clear, natural English. No American slang, idioms, jokes or rules-lawyer wording. Use the exact names printed on the cards and board.\n"+
    "Be correct above all. Follow the official rulebook. If the user gives rulebook text, use only that text. Otherwise, use web search to find the publisher's rules. Never invent a rule. If you are unsure about something, leave it out and add it to \"unsure\".\n"+
    "Return JSON only, matching the schema. Each step is a short title, then \": \", then one or two plain sentences. Keep numbers as digits.\n"+
    "- teach: 3 to 5 steps that explain the goal and the flow in about one minute.\n"+
    "- setup: every setup step in order for the given player range; note player-count differences inside the step.\n"+
    "- turn: what a player does on a turn, in order, including choices and limits.\n"+
    "- finish: when the game ends, then each way to score, then tie-breakers.\n"+
    "- rulings: 4 to 8 questions players often ask, each written as \"Question?: Answer.\"\n"+
    "- unsure: short notes on anything you could not confirm (may be empty).";
  private volatile Guide stored;
  private String pendingBackup;
  static final class Guide {
    final long version;
    final String data;
    final Map<String,byte[]> images;
    final Set<String> sources;
    Guide(long v,String p,Map<String,byte[]> i,Set<String> s){version=v;data=p;images=Collections.unmodifiableMap(i);sources=Collections.unmodifiableSet(s);}
  }
  private static byte[] read(InputStream in,int limit)throws IOException{
    try(InputStream i=in;ByteArrayOutputStream b=new ByteArrayOutputStream()){
      byte[] buf=new byte[8192]; int n;
      while((n=i.read(buf))!=-1){if(b.size()+n>limit)throw new IOException("File too large");b.write(buf,0,n);}
      return b.toByteArray();
    }
  }
  private Guide decode(byte[] bytes)throws Exception{
    JSONObject e=new JSONObject(new String(bytes,StandardCharsets.UTF_8));
    if(!"turncard-v1".equals(e.optString("format")))throw new IOException("Wrong format");
    byte[] payload=Base64.decode(e.getString("payload"),Base64.NO_WRAP);
    byte[] sig=Base64.decode(e.getString("signature"),Base64.NO_WRAP);
    if(payload.length>28*1024*1024||sig.length!=256)throw new IOException("Invalid package size");
    Signature check=Signature.getInstance("SHA256withRSA");check.initVerify(key);check.update(payload);
    if(!check.verify(sig))throw new IOException("Signature mismatch");
    String p=new String(payload,StandardCharsets.UTF_8);
    JSONObject content=new JSONObject(p);
    JSONArray games=content.getJSONArray("games");long v=content.getLong("version");
    if(v<1||games.length()<1||games.length()>150)throw new IOException("Invalid update");
    // Expose only verified, embedded image bytes as same-origin WebView resources.
    // No WebView data-URL loading or network access is needed for guide photos.
    Map<String,byte[]> images=new HashMap<>();
    Set<String> sources=new HashSet<>();
    for(int i=0;i<games.length();i++){
      JSONObject game=games.getJSONObject(i);
      for(String field:new String[]{"source","photoSource","faq","forum","variantSource"}){
        String safe=officialBase(game.optString(field));
        if(safe!=null)sources.add(safe);
      }
      if(game.has("art"))exposeImage(game,"art",v,images);
      JSONObject visuals=game.optJSONObject("visuals");
      if(visuals==null)continue;
      for(Iterator<String> keys=visuals.keys();keys.hasNext();){
        JSONArray frames=visuals.getJSONObject(keys.next()).getJSONArray("images");
        for(int j=0;j<frames.length();j++)exposeImage(frames.getJSONObject(j),"src",v,images);
      }
    }
    JSONArray collection=content.optJSONArray("collection");
    if(collection!=null)for(int i=0;i<collection.length();i++){
      JSONObject entry=collection.getJSONObject(i);
      if(entry.has("art"))exposeImage(entry,"art",v,images);
    }
    JSONObject stats=content.optJSONObject("bggStats");
    if(stats!=null)for(Iterator<String> ids=stats.keys();ids.hasNext();){
      JSONObject row=stats.optJSONObject(ids.next());
      long bggId=row==null?0:row.optLong("bggId",0);
      if(bggId>0&&bggId<10000000)sources.add("https://boardgamegeek.com/boardgame/"+bggId);
      if(row!=null&&row.optInt("minAge",0)>0){
        String ageSource=officialBase(row.optString("ageSource"));
        if(ageSource!=null)sources.add(ageSource);
      }
    }
    return new Guide(v,content.toString(),images,sources);
  }
  private static void exposeImage(JSONObject parent,String property,long version,Map<String,byte[]> images)throws Exception{
    final String prefix="data:image/webp;base64,";
    String source=parent.getString(property);
    if(!source.startsWith(prefix))throw new IOException("Missing embedded guide image");
    byte[] bytes=Base64.decode(source.substring(prefix.length()),Base64.NO_WRAP);
    if(bytes.length<12||bytes[0]!='R'||bytes[1]!='I'||bytes[2]!='F'||bytes[3]!='F'||
       bytes[8]!='W'||bytes[9]!='E'||bytes[10]!='B'||bytes[11]!='P')throw new IOException("Invalid guide image");
    String path="/guide-photo/"+version+"/"+images.size()+".webp";
    images.put(path,bytes);parent.put(property,path);
  }
  @Override public void onCreate(Bundle state){
    super.onCreate(state);
    // Game Night (the default palette) is dark; the page switches the bars if another palette is saved.
    int paper=Color.rgb(13,15,19);
    getWindow().setStatusBarColor(paper);getWindow().setNavigationBarColor(paper);
    getWindow().getDecorView().setSystemUiVisibility(0);
    saved=new AtomicFile(new File(getFilesDir(),"content.turncard"));
    try{
      key=KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(read(getAssets().open("content-key.der"),2048)));
      stored=decode(read(getAssets().open("bundled.turncard"),LIMIT));
      try{Guide old=decode(read(saved.openRead(),LIMIT));if(old.version>stored.version)stored=old;}catch(Exception ignored){}
    }catch(Exception e){
      new AlertDialog.Builder(this).setTitle("Turn Card").setMessage("The bundled guides could not be read. Reinstall this copy of Turn Card.").setPositiveButton("Close",(d,n)->finish()).show();
      return;
    }
    view=new WebView(this);view.setBackgroundColor(paper);setContentView(view);
    WebView.setWebContentsDebuggingEnabled(false);
    WebSettings w=view.getSettings();w.setJavaScriptEnabled(true);w.setDomStorageEnabled(true);
    w.setAllowFileAccess(false);w.setAllowContentAccess(false);w.setSupportMultipleWindows(false);
    w.setJavaScriptCanOpenWindowsAutomatically(false);w.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    CookieManager.getInstance().setAcceptCookie(false);
    view.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView web,WebResourceRequest r){
        Uri u=r.getUrl();return !(r.isForMainFrame()&&ORIGIN.equals(u.getScheme()+"://"+u.getEncodedAuthority())&&"/".equals(u.getPath()));
      }
      @Override public WebResourceResponse shouldInterceptRequest(WebView web,WebResourceRequest r){
        Uri u=r.getUrl();
        if(!"GET".equals(r.getMethod())||!ORIGIN.equals(u.getScheme()+"://"+u.getEncodedAuthority()))return empty();
        String p=u.getEncodedPath(), f,m;
        if(p==null)return empty();
        Guide current=stored;
        if(p.startsWith("/guide-photo/")){
          byte[] image=current.images.get(p);
          if(image==null)return empty();
          return new WebResourceResponse("image/webp",null,200,"OK",
            Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(image));
        }
        if(p.startsWith("/covers/")){
          // Straightened box covers shipped inside the APK; names are checked before opening.
          if(!p.matches("/covers/[a-z0-9]+(-[a-z0-9]+)*\\.webp")||p.length()>120)return empty();
          HashMap<String,String> ch=new HashMap<>();ch.put("X-Content-Type-Options","nosniff");ch.put("Cache-Control","no-store");
          try{return new WebResourceResponse("image/webp",null,200,"OK",ch,getAssets().open(p.substring(1)));}
          catch(Exception e){return empty();}
        }
        switch(p){
          case "/":f="index.html";m="text/html";break;
          case "/app.js":f="app.js";m="application/javascript";break;
          case "/shelf-search.js":f="shelf-search.js";m="application/javascript";break;
          case "/plays.js":f="plays.js";m="application/javascript";break;
          case "/my-games.js":f="my-games.js";m="application/javascript";break;
          case "/styles.css":f="styles.css";m="text/css";break;
          case "/noto-regular.woff":f="noto-regular.woff";m="font/woff";break;
          case "/noto-bold.woff":f="noto-bold.woff";m="font/woff";break;
          case "/turncard-mark.png":f="turncard-mark.png";m="image/png";break;
          case "/icon.svg":f="icon.svg";m="image/svg+xml";break;
          case "/bg-equal.webp":f="bg-equal.webp";m="image/webp";break;
          case "/bg-midnight.webp":f="bg-midnight.webp";m="image/webp";break;
          case "/bg-classic.webp":f="bg-classic.webp";m="image/webp";break;
          case "/bg-sea-glass.webp":f="bg-sea-glass.webp";m="image/webp";break;
          case "/bg-terracotta.webp":f="bg-terracotta.webp";m="image/webp";break;
          case "/siocowiz-dark.webp":f="siocowiz-dark.webp";m="image/webp";break;
          case "/siocowiz-light.webp":f="siocowiz-light.webp";m="image/webp";break;
          case "/guides.json":f=null;m="application/json";break;
          case "/guide-text.json":f="guide-text.json";m="application/json";break;
          default:return empty();
        }
        HashMap<String,String> h=new HashMap<>();
        h.put("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; frame-ancestors 'none'");
        h.put("X-Content-Type-Options","nosniff");h.put("Cache-Control","no-store");
        try{
          InputStream in=f==null?new ByteArrayInputStream(current.data.getBytes(StandardCharsets.UTF_8)):getAssets().open(f);
          return new WebResourceResponse(m,"UTF-8",200,"OK",h,in);
        }catch(Exception e){return empty();}
      }
    });
    view.addJavascriptInterface(new Actions(),"TurnCardNative");
    // If Android recreated the activity (e.g. after reclaiming memory), reopen the same screen.
    String route=state==null?null:state.getString("route");
    view.loadUrl(route!=null&&route.startsWith(ORIGIN+"/#")&&route.length()<400?route:ORIGIN+"/");
  }
  private WebResourceResponse empty(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
  public final class Actions {
    @JavascriptInterface public void appearance(String name){
      final int color; final boolean dark;
      if("equal".equals(name)){color=0xff0d0f13;dark=true;}
      else if("midnight".equals(name)){color=0xff0a1020;dark=true;}
      else if("sea-glass".equals(name)){color=0xffebf4f2;dark=false;}
      else if("terracotta".equals(name)){color=0xfff7eee7;dark=false;}
      else if("classic".equals(name)){color=0xfff4f1ea;dark=false;}
      else return;
      runOnUiThread(()->{if(view==null)return;view.setBackgroundColor(color);getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(color);
        getWindow().getDecorView().setSystemUiVisibility(dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);});
    }
    @JavascriptInterface public void sync(){runOnUiThread(()->showSync());}
    // Play-history backup: the user picks where the file goes and which file to restore.
    @JavascriptInterface public void saveBackup(String json,String name){
      if(json==null||json.isEmpty()||json.length()>BACKUP_LIMIT)return;
      final String title=name!=null&&name.matches("[A-Za-z0-9._-]{1,80}")?name:"turn-card-plays.json";
      runOnUiThread(()->{
        pendingBackup=json;
        Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
          .setType("application/json").putExtra(Intent.EXTRA_TITLE,title);
        try{startActivityForResult(i,SAVE_BACKUP);}
        catch(Exception e){pendingBackup=null;Toast.makeText(MainActivity.this,"The Android file picker is unavailable.",Toast.LENGTH_SHORT).show();}
      });
    }
    @JavascriptInterface public void restoreBackup(){
      runOnUiThread(()->{
        Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        try{startActivityForResult(i,OPEN_BACKUP);}
        catch(Exception e){Toast.makeText(MainActivity.this,"The Android file picker is unavailable.",Toast.LENGTH_SHORT).show();}
      });
    }
    // Box photo for a game the user adds: picked from the gallery, shrunk on this device, never uploaded.
    @JavascriptInterface public void pickCover(){
      runOnUiThread(()->{
        Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
        try{startActivityForResult(i,PICK_COVER);}
        catch(Exception e){Toast.makeText(MainActivity.this,"The Android photo picker is unavailable.",Toast.LENGTH_SHORT).show();}
      });
    }
    // Venice key: kept in this app's private storage, never handed back to the page.
    @JavascriptInterface public boolean hasAiKey(){return aiKey()!=null;}
    @JavascriptInterface public boolean saveAiKey(String key){
      String k=key==null?"":key.trim();
      if(!k.matches("[A-Za-z0-9._\\-]{16,200}"))return false;
      return getSharedPreferences(AI_PREFS,MODE_PRIVATE).edit().putString(AI_KEY,k).commit();
    }
    @JavascriptInterface public void forgetAiKey(){getSharedPreferences(AI_PREFS,MODE_PRIVATE).edit().remove(AI_KEY).commit();}
    @JavascriptInterface public boolean aiDraft(String request){
      final String key=aiKey();
      if(key==null||drafting||request==null||request.length()>260000)return false;
      final JSONObject body;
      try{
        JSONObject in=new JSONObject(request);
        String name=in.optString("name","").trim(),edition=in.optString("edition","").trim(),rules=in.optString("rules","").trim();
        int min=in.optInt("min",0),max=in.optInt("max",0);
        if(name.isEmpty()||name.length()>60||edition.length()>60||min<1||max<min||max>20||rules.length()>200000)return false;
        String user="Game: "+name+"\nEdition: "+(edition.isEmpty()?"not given":edition)+"\nPlayers: "+min+" to "+max+"\n"+
          (rules.isEmpty()?"\nNo rulebook text was given. Search the web for the official rules.":"\nRulebook text:\n"+rules);
        JSONObject list=new JSONObject().put("type","array").put("items",new JSONObject().put("type","string"));
        JSONObject props=new JSONObject();JSONArray req=new JSONArray();
        for(String s:new String[]{"teach","setup","turn","finish","rulings","unsure"}){props.put(s,list);req.put(s);}
        JSONObject schema=new JSONObject().put("type","object").put("additionalProperties",false).put("required",req).put("properties",props);
        body=new JSONObject().put("model",AI_MODEL).put("temperature",0.2)
          .put("messages",new JSONArray().put(new JSONObject().put("role","system").put("content",AI_PROMPT)).put(new JSONObject().put("role","user").put("content",user)))
          .put("response_format",new JSONObject().put("type","json_schema").put("json_schema",new JSONObject().put("name","player_aid").put("strict",true).put("schema",schema)))
          .put("venice_parameters",new JSONObject().put("enable_web_search",rules.isEmpty()?"auto":"off").put("include_venice_system_prompt",false));
      }catch(Exception e){return false;}
      drafting=true;
      net.execute(()->{
        JSONObject reply=new JSONObject();
        try{
          javax.net.ssl.HttpsURLConnection c=(javax.net.ssl.HttpsURLConnection)new java.net.URL(AI_URL).openConnection();
          c.setConnectTimeout(20000);c.setReadTimeout(180000);c.setRequestMethod("POST");c.setDoOutput(true);c.setInstanceFollowRedirects(false);
          c.setRequestProperty("Authorization","Bearer "+key);c.setRequestProperty("Content-Type","application/json");
          try(OutputStream o=c.getOutputStream()){o.write(body.toString().getBytes(StandardCharsets.UTF_8));}
          int code=c.getResponseCode();
          if(code==401||code==403)throw new IOException("Venice did not accept your key. Check it in Venice settings.");
          if(code==402)throw new IOException("Your Venice account needs more credit.");
          if(code==429)throw new IOException("Venice is busy. Try again in a minute.");
          if(code!=200)throw new IOException("Venice could not make a draft (error "+code+"). Try again.");
          String text;try(InputStream i=c.getInputStream()){text=new String(read(i,4*1024*1024),StandardCharsets.UTF_8);}
          String content=new JSONObject(text).getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content").trim();
          int a=content.indexOf('{'),b=content.lastIndexOf('}');
          if(a<0||b<a)throw new IOException("Venice sent a draft the app could not read. Try again.");
          reply.put("ok",true).put("draft",new JSONObject(content.substring(a,b+1)));
        }catch(java.net.UnknownHostException|java.net.SocketTimeoutException|java.net.ConnectException e){
          try{reply.put("ok",false).put("error","No connection to Venice. Check your internet and try again.");}catch(Exception ignored){}
        }catch(Exception e){
          String m=e instanceof IOException&&e.getMessage()!=null&&e.getMessage().length()<200?e.getMessage():"Venice could not make a draft. Try again.";
          try{reply.put("ok",false).put("error",m);}catch(Exception ignored){}
        }finally{drafting=false;}
        final String js="window.TurnCardAiResult&&window.TurnCardAiResult("+JSONObject.quote(reply.toString())+")";
        runOnUiThread(()->{if(view!=null)view.evaluateJavascript(js,null);});
      });
      return true;
    }
    @JavascriptInterface public void openOfficial(String raw){
      Guide active=stored;
      String safe=officialBase(raw);
      if(active!=null&&safe!=null&&active.sources.contains(safe))
        runOnUiThread(()->openBrowser(raw));
    }
  }
  private static String officialBase(String raw){
    if(raw==null||raw.length()>800)return null;
    Uri u=Uri.parse(raw);String h=u.getHost();
    if(!"https".equals(u.getScheme())||h==null||h.isEmpty()||u.getPort()!=-1||u.getEncodedUserInfo()!=null)return null;
    return u.buildUpon().fragment(null).build().toString();
  }
  private void openBrowser(String link){
    try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(link)));}
    catch(Exception e){Toast.makeText(this,"No browser is available.",Toast.LENGTH_SHORT).show();}
  }
  private void showSync(){
    new AlertDialog.Builder(this).setTitle("Update guides")
      .setMessage("Get the latest guide pack from your private Turn Card site. Then come back and import the downloaded file. Your current guides work offline.")
      .setNeutralButton("Cancel",null).setNegativeButton("Get update",(d,n)->openBrowser(UPDATE))
      .setPositiveButton("Import file",(d,n)->{
        Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        try{startActivityForResult(i,PICK);}
        catch(Exception e){Toast.makeText(this,"The Android file picker is unavailable.",Toast.LENGTH_SHORT).show();}
      }).show();
  }
  @Override protected void onActivityResult(int req,int result,Intent data){
    super.onActivityResult(req,result,data);
    if(req==SAVE_BACKUP||req==OPEN_BACKUP){backupResult(req,result,data);return;}
    if(req==PICK_COVER){coverResult(result,data);return;}
    if(req!=PICK||result!=RESULT_OK||data==null||data.getData()==null)return;
    Uri uri=data.getData();
    if(!"content".equals(uri.getScheme()))return;
    io.execute(()->{
      String message;boolean changed=false;
      try{
        InputStream i=getContentResolver().openInputStream(uri);
        if(i==null)throw new IOException("No file");
        byte[] bytes=read(i,LIMIT);Guide update=decode(bytes);
        if(update.version<stored.version)message="That file is older than your current guides.";
        else if(update.version==stored.version)message="Your guides are already up to date.";
        else{
          FileOutputStream f=saved.startWrite();
          try{f.write(bytes);saved.finishWrite(f);}catch(Exception e){saved.failWrite(f);throw e;}
          stored=update;changed=true;message="Guides updated.";
        }
      }catch(Exception e){message="That isn’t a valid signed Turn Card update.";}
      final String reply=message;final boolean reload=changed;
      runOnUiThread(()->{if(reload&&view!=null)view.reload();Toast.makeText(this,reply,Toast.LENGTH_LONG).show();});
    });
  }
  private String aiKey(){
    String k=getSharedPreferences(AI_PREFS,MODE_PRIVATE).getString(AI_KEY,null);
    return k==null||k.isEmpty()?null:k;
  }
  private void coverResult(int result,Intent data){
    if(result!=RESULT_OK||data==null||data.getData()==null)return;
    final Uri uri=data.getData();
    if(!"content".equals(uri.getScheme()))return;
    io.execute(()->{
      String url=null;
      try{
        BitmapFactory.Options bounds=new BitmapFactory.Options();bounds.inJustDecodeBounds=true;
        try(InputStream i=getContentResolver().openInputStream(uri)){BitmapFactory.decodeStream(i,null,bounds);}
        if(bounds.outWidth<=0||bounds.outHeight<=0)throw new IOException("Not an image");
        int sample=1;while(Math.max(bounds.outWidth,bounds.outHeight)/(sample*2)>=720)sample*=2;
        BitmapFactory.Options opts=new BitmapFactory.Options();opts.inSampleSize=sample;
        Bitmap bmp;try(InputStream i=getContentResolver().openInputStream(uri)){bmp=BitmapFactory.decodeStream(i,null,opts);}
        if(bmp==null)throw new IOException("Not an image");
        int degrees=0;
        try(InputStream i=getContentResolver().openInputStream(uri)){
          int o=new ExifInterface(i).getAttributeInt(ExifInterface.TAG_ORIENTATION,ExifInterface.ORIENTATION_NORMAL);
          degrees=o==ExifInterface.ORIENTATION_ROTATE_90?90:o==ExifInterface.ORIENTATION_ROTATE_180?180:o==ExifInterface.ORIENTATION_ROTATE_270?270:0;
        }catch(Exception ignored){}
        float k=Math.min(1f,720f/Math.max(bmp.getWidth(),bmp.getHeight()));
        Matrix m=new Matrix();m.postScale(k,k);if(degrees!=0)m.postRotate(degrees);
        Bitmap out=Bitmap.createBitmap(bmp,0,0,bmp.getWidth(),bmp.getHeight(),m,true);
        byte[] bytes=null;
        for(int q:new int[]{78,62,45}){
          ByteArrayOutputStream b=new ByteArrayOutputStream();out.compress(Bitmap.CompressFormat.WEBP,q,b);bytes=b.toByteArray();
          if(bytes.length<=230*1024)break;
        }
        if(bytes==null||bytes.length>230*1024)throw new IOException("Too large");
        url="data:image/webp;base64,"+Base64.encodeToString(bytes,Base64.NO_WRAP);
      }catch(Exception e){url=null;}
      final String reply=url;
      runOnUiThread(()->{
        if(reply==null){Toast.makeText(this,"That picture could not be opened.",Toast.LENGTH_LONG).show();return;}
        if(view!=null)view.evaluateJavascript("window.TurnCardCoverPicked&&window.TurnCardCoverPicked('"+reply+"')",null);
      });
    });
  }
  private void backupResult(int req,int result,Intent data){
    final String text=req==SAVE_BACKUP?pendingBackup:null;
    if(req==SAVE_BACKUP)pendingBackup=null;
    if(result!=RESULT_OK||data==null||data.getData()==null)return;
    final Uri uri=data.getData();
    if(!"content".equals(uri.getScheme()))return;
    if(req==SAVE_BACKUP&&text==null){Toast.makeText(this,"The backup was not saved. Please try again.",Toast.LENGTH_LONG).show();return;}
    io.execute(()->{
      if(req==SAVE_BACKUP){
        String message;
        try(OutputStream o=getContentResolver().openOutputStream(uri,"w")){
          if(o==null)throw new IOException("No file");
          o.write(text.getBytes(StandardCharsets.UTF_8));message="Backup file saved.";
        }catch(Exception e){message="The backup file could not be saved.";}
        final String reply=message;
        runOnUiThread(()->Toast.makeText(this,reply,Toast.LENGTH_LONG).show());
        return;
      }
      try{
        InputStream i=getContentResolver().openInputStream(uri);
        if(i==null)throw new IOException("No file");
        // The page validates the backup; this only passes the text across as a safe JS string.
        final String script="window.TurnCardRestoreBackup&&window.TurnCardRestoreBackup("+
          JSONObject.quote(new String(read(i,BACKUP_LIMIT),StandardCharsets.UTF_8))+")";
        runOnUiThread(()->{if(view!=null)view.evaluateJavascript(script,null);});
      }catch(Exception e){
        runOnUiThread(()->Toast.makeText(this,"That backup file could not be opened.",Toast.LENGTH_LONG).show());
      }
    });
  }
  @Override protected void onSaveInstanceState(Bundle out){
    super.onSaveInstanceState(out);
    String url=view==null?null:view.getUrl();
    if(url!=null&&url.startsWith(ORIGIN+"/#")&&url.length()<400)out.putString("route",url);
  }
  @Override public void onBackPressed(){
    if(view==null){super.onBackPressed();return;}
    view.evaluateJavascript("(window.TurnCardClosePalette && window.TurnCardClosePalette()) || (window.TurnCardCloseVisual && window.TurnCardCloseVisual()) || (window.TurnCardCloseRulesSheet && window.TurnCardCloseRulesSheet()) || false",closed->{
      if("true".equals(closed)||view==null)return;
      if(view.canGoBack())view.goBack();else super.onBackPressed();
    });
  }
  @Override protected void onDestroy(){io.shutdown();if(view!=null){view.removeJavascriptInterface("TurnCardNative");view.destroy();view=null;}super.onDestroy();}
}
