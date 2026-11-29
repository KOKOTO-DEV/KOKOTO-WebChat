import dev.kokoto.webchat.*;
import com.sun.net.httpserver.*;
import java.io.*;
import java.lang.reflect.*;
import java.net.*;
import java.nio.file.*;
import java.nio.file.attribute.FileTime;
import java.util.*;

/** Calls the real catalog, image and delete handlers using a fixture-only host. */
public class EmojiReplacementHarness {
    static int checks;
    static void check(boolean value,String message){checks++;if(!value)throw new AssertionError(message);}
    @SuppressWarnings("unchecked") static <T>T stub(Class<T> cls, java.util.function.Function<Method,Object> fn){
        return (T)java.lang.reflect.Proxy.newProxyInstance(cls.getClassLoader(),new Class<?>[]{cls},(obj,m,args)->{
            Object value=fn.apply(m);if(value!=null)return value;
            if(m.getReturnType()==boolean.class)return false;
            if(m.getReturnType()==int.class)return 0;
            if(m.getReturnType()==long.class)return 0L;
            return null;
        });
    }
    static class Exchange extends HttpExchange {
        final Headers request=new Headers(),response=new Headers();
        final Map<String,Object> attributes=new HashMap<>();
        final URI uri;final String method;final InputStream input;final ByteArrayOutputStream output=new ByteArrayOutputStream();int status;
        Exchange(String method,String path,String body){this.method=method;uri=URI.create(path);input=new ByteArrayInputStream(body.getBytes(java.nio.charset.StandardCharsets.UTF_8));request.set("Content-Type","application/json");request.set("Host","localhost");request.set("Authorization","Bearer fixture");}
        public Headers getRequestHeaders(){return request;}public Headers getResponseHeaders(){return response;}
        public URI getRequestURI(){return uri;}public String getRequestMethod(){return method;}
        public HttpContext getHttpContext(){return null;}public void close(){}public InputStream getRequestBody(){return input;}
        public OutputStream getResponseBody(){return output;}public void sendResponseHeaders(int code,long length){status=code;}
        public InetSocketAddress getRemoteAddress(){return new InetSocketAddress("127.0.0.1",1234);}
        public InetSocketAddress getLocalAddress(){return new InetSocketAddress("127.0.0.1",8080);}
        public int getResponseCode(){return status;}public String getProtocol(){return "HTTP/1.1";}
        public Object getAttribute(String key){return attributes.get(key);}public void setAttribute(String key,Object value){attributes.put(key,value);}
        public void setStreams(InputStream input,OutputStream output){}public HttpPrincipal getPrincipal(){return null;}
        String body(){return output.toString(java.nio.charset.StandardCharsets.UTF_8);}
    }
    static Object invoke(WebChatServer server,String name,Class<?>[] types,Object...args)throws Exception{
        Method m=WebChatServer.class.getDeclaredMethod(name,types);m.setAccessible(true);
        try{return m.invoke(server,args);}catch(InvocationTargetException e){throw new RuntimeException(name,e.getCause());}
    }
    static String catalog(WebChatServer server,ConfigValues c)throws Exception{
        Exchange ex=new Exchange("GET","/api/emojis","");invoke(server,"handleEmojiList",new Class<?>[]{HttpExchange.class,ConfigValues.class},ex,c);
        check(ex.status==200,"catalog OK");return ex.body();
    }
    static String version(String json){return json.split("\\?v=",2)[1].substring(0,64);}
    public static void main(String[] args)throws Exception{
        Path data=Path.of(args[0]).toAbsolutePath();Files.createDirectories(data.resolve("emojis"));
        ConfigValues c=new ConfigValues();c.emojiEnabled=true;c.emojiDirectory="emojis";c.emojiAllowedExtensions=List.of("png","gif","jpg","jpeg","webp");c.allowWebAdminPanel=true;c.pathPrefix="/api";c.publicPrefix="";c.corsOrigin="http://localhost";
        Account admin=new Account();admin.id="admin";admin.username="admin";admin.uuid=UUID.randomUUID().toString();admin.role=Role.ADMIN;
        SessionContext session=new SessionContext(admin,new Session());
        CoreLogger logger=CoreLogger.of(x->{},x->{});
        WebPushHost push=stub(WebPushHost.class,m->switch(m.getName()){case "config"->c;case "dataDirectory"->data;default->null;});
        WebChatHost host=stub(WebChatHost.class,m->switch(m.getName()){
            case "configValues"->c;case "dataDirectory"->data;case "logger"->logger;
            case "platformAdapter"->stub(PlatformAdapter.class,x->null);
            case "storage"->stub(WebChatStorage.class,x->x.getName().equals("getSession")?session:null);
            case "auth"->stub(WebChatAuth.class,x->x.getName().equals("roleAllowedFromIp")?true:null);
            case "captcha"->new CaptchaManager();case "webPushHost"->push;default->null;
        });
        WebChatServer server=new WebChatServer(host);
        Path file=data.resolve("emojis/hanna1.png");Files.write(file,new byte[]{1,2,3,4});
        FileTime time=Files.getLastModifiedTime(file);String first=catalog(server,c),v1=version(first);
        Exchange deletion=new Exchange("POST","/api/admin/emojis/delete","{\"type\":\"item\",\"id\":\"default/hanna1\"}");
        invoke(server,"handleAdminEmojiDelete",new Class<?>[]{HttpExchange.class},deletion);
        check(deletion.status==200&&deletion.body().contains("true"),"real delete handler succeeded");
        check(!Files.exists(file),"physical original file deleted");
        Files.write(file,new byte[]{4,3,2,1});Files.setLastModifiedTime(file,time);
        invoke(server,"invalidateEmojiCatalog",new Class<?>[]{});
        String second=catalog(server,c),v2=version(second);
        check(!v1.equals(v2),"same name/size/mtime with different bytes changes URL");
        check(!first.equals(second),"catalog/ETag payload changes");
        String oldCatalogTag="\""+java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(first.getBytes(java.nio.charset.StandardCharsets.UTF_8)))+"\"";
        Exchange catalogCheck=new Exchange("GET","/api/emojis","");catalogCheck.request.set("If-None-Match",oldCatalogTag);
        invoke(server,"handleEmojiList",new Class<?>[]{HttpExchange.class,ConfigValues.class},catalogCheck,c);
        check(catalogCheck.status==200,"old catalog ETag does not hide same-size replacement");
        Exchange catalogSame=new Exchange("GET","/api/emojis","");catalogSame.request.set("If-None-Match",catalogCheck.response.getFirst("ETag"));
        invoke(server,"handleEmojiList",new Class<?>[]{HttpExchange.class,ConfigValues.class},catalogSame,c);
        check(catalogSame.status==304,"unchanged catalog retains conditional revalidation");
        check(Modifier.isSynchronized(WebChatServer.class.getDeclaredMethod("invalidateEmojiCatalog").getModifiers()),"catalog invalidation serialized with in-progress scans");
        Exchange image=new Exchange("GET","/api/emojis/hanna1.png?v="+v2,"");
        invoke(server,"handleEmojiFile",new Class<?>[]{HttpExchange.class,ConfigValues.class,String.class,String.class},image,c,"/api/emojis","/api/emojis/hanna1.png");
        check(Arrays.equals(image.output.toByteArray(),new byte[]{4,3,2,1}),"new file bytes served");
        check(image.response.getFirst("Cache-Control").contains("immutable"),"matching content URL cacheable");
        Exchange stale=new Exchange("GET","/api/emojis/hanna1.png?v="+v2,"");stale.request.set("If-None-Match","\""+v1+"\"");
        invoke(server,"prepareEmojiFileCache",new Class<?>[]{HttpExchange.class,Path.class},stale,file);
        check(stale.status!=304,"old image validator cannot validate replacement");
        Exchange matching=new Exchange("GET","/api/emojis/hanna1.png?v="+v2,"");matching.request.set("If-None-Match","\""+v2+"\"");
        invoke(server,"prepareEmojiFileCache",new Class<?>[]{HttpExchange.class,Path.class},matching,file);
        check(matching.status==304,"unchanged image validator returns 304");
        Exchange legacy=new Exchange("GET","/api/emojis/hanna1.png","");invoke(server,"prepareEmojiFileCache",new Class<?>[]{HttpExchange.class,Path.class},legacy,file);
        check(legacy.response.getFirst("Cache-Control").contains("must-revalidate"),"unversioned URL must revalidate");
        Path gif=data.resolve("emojis/pair.gif"),png=data.resolve("emojis/pair.png");Files.write(gif,new byte[]{1});Files.write(png,new byte[]{2});
        invoke(server,"invalidateEmojiCatalog",new Class<?>[]{});
        Exchange pair=new Exchange("POST","/api/admin/emojis/delete","{\"type\":\"item\",\"id\":\"default/pair\"}");invoke(server,"handleAdminEmojiDelete",new Class<?>[]{HttpExchange.class},pair);
        check(!Files.exists(gif)&&!Files.exists(png),"source and PNG sidecar physically deleted");
        System.out.println("EMOJI_REPLACEMENT_PASS checks="+checks);
    }
}
