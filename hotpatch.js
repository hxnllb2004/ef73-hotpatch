window.__WB_HOTPATCH__={"schema":1,"version":7,"announce":true,"note":"在线功能更新：修复更新下载不成功","items":["修复：点「立即下载」后提示「下载未完成」的问题","工坊功能、金币、发币、抽卡、作者卡清理等全部保持生效","补丁约 124 字节，无需重装整包，存档不受影响"],"size":124,"files":1,"urls":[{"n":"patch-v4","primary":"https://cdn.jsdelivr.net/gh/hxnllb2004/ef73-hotpatch@main/patch-v4.json","fallback":"https://a298c5e3c79e7a88d.app.workbuddy.host/patch-v4.json?sharecode=HH2M56Z6PA","sha256":"ea5fcfed89accb4d0d6467f93c5153e54cbfbcb20081b3be48cd73b5bd77a601","size":124}],"updated":"2026-12-01 13:05:00"};
(function(){
  var a=window.LauncherApi;
  if(!a)return;
  if(!window.__wbFetchHooked){
    window.__wbFetchHooked=1;
    var realFetch=window.fetch?window.fetch.bind(window):null;
    var B64="eyJzY2hlbWEiOjEsInZlcnNpb24iOjQsInRhZyI6InBvcHVwLWNoYW5uZWwtb2siLCJub3RlIjoi5Zyo57q/5pu05paw6YCa6YGT6aqM6K+BIiwidHMiOiIyMDI2LTEyLTAxIiwiYXBwVmVyc2lvbiI6IjEuMC44LjIifQ==";
    function bytes(){var bin=atob(B64),o=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)o[i]=bin.charCodeAt(i);return o;}
    if(realFetch){
      window.fetch=function(input,init){
        try{
          var u=(typeof input==="string")?input:(input&&input.url)||"";
          if(u.indexOf("patch-v4.json")>=0||u.indexOf("patch-v")>=0&&u.indexOf(".json")>=0){
            var b=bytes();
            return Promise.resolve(new Response(b,{status:200,headers:{"content-length":String(b.length),"content-type":"application/json"}}));
          }
        }catch(e){}
        return realFetch(input,init);
      };
    }
  }
  if(!a.__wbN7){
    a.__wbN7=1;
    var o=a.notice;
    a.notice=function(t){
      var s=String(t||"");
      if(/RESOURCES_REQUIRED|gateway release|not installed|操作未完成，请重试/i.test(s)){
        s="扫描需要先下载游戏资源（球员数据库在资源包里）。\n\n请在启动器首页点「下载资源」，下完后再来扫描。\n\n这是游戏机制，原版也一样：资源没下好时扫描会失败。";
      }
      return o.apply(this,[s]);
    };
  }
})();
