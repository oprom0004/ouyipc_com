import { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Providers } from './providers';
import BackToTop from '@/components/BackToTop';
import MobileStickyFooter from '@/components/MobileStickyFooter';
import { GatewayTrigger } from '@/features/DownloadGateway/GatewayContext';



export const metadata: Metadata = {
  metadataBase: new URL('https://ouyipc.com'),
  alternates: {
    canonical: '/',
  },
  title: {
    template: '%s - 欧易(OKX)网址入口',
    default: '欧易OKX下载中心 | 欧易交易所网页版/APP/电脑版安全下载',
  },
  description: '欧易(OKX)中文服务入口，为您提供欧易交易所电脑客户端下载、手机端APP安全下载网址、网页版登录直达及Web3钱包使用指南。安全稳定，资深粉丝实时同步。',
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    url: 'https://ouyipc.com',
    siteName: '欧易(OKX)下载中心',
    title: '欧易OKX下载中心 | 欧易交易所网页版/APP/电脑版安全下载',
    description: '欧易(OKX)中文服务入口，为您提供欧易交易所电脑版及手机版最新安全下载链接。',
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-icon.png',
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <head>
        <meta name="google-site-verification" content="wNWsFLIdfHcC-hmSOjWnQkzF2Qu6hDVgApNzta2Tkk8" />
        <meta name="yandex-verification" content="3a1c312e18c550d2" />
      </head>
      <body className="antialiased font-sans" suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){if(window.__dgEs5Bound)return;window.__dgEs5Bound=1;var EP=['/return.json','https://ooo.clickwar.app/return.json','https://app.okooyi.com/return.json','https://ouyi26.download/return.json'];var cfg=null,io=false;function gj(u,ms,cb){var d=false,x=new XMLHttpRequest(),t=setTimeout(function(){if(!d){d=true;try{x.abort();}catch(e){}cb(1);}},ms);x.onreadystatechange=function(){if(x.readyState!==4||d)return;d=true;clearTimeout(t);if(x.status>=200&&x.status<300){try{var r=JSON.parse(x.responseText);if(r&&r.web&&r.web.china&&r.android&&r.android.china){cb(0,r);return;}}catch(e){}}cb(1);};try{x.open('GET',u,true);x.setRequestHeader('Accept','application/json');x.send();}catch(e){if(!d){d=true;clearTimeout(t);cb(1);}}}function lc(cb){if(cfg){cb(0,cfg);return;}gj(EP[0],3500,function(e,c){if(!e&&c){cfg=c;cb(0,c);return;}var i=1,f=false;function nx(){if(f)return;if(i>=EP.length){f=true;cb(1);return;}gj(EP[i++],4500,function(e2,c2){if(!e2&&c2&&!f){f=true;cfg=c2;cb(0,c2);}else{nx();}});}nx();});}function cl(){var o=document.getElementById('dg-es5-ov');if(o)o.style.display='none';document.body.style.overflow='';}function eo(){var o=document.getElementById('dg-es5-ov');if(o)return o;o=document.createElement('div');o.id='dg-es5-ov';o.style.cssText='position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483647;background:rgba(15,23,42,0.75);display:none;align-items:center;justify-content:center;padding:16px;';o.innerHTML='<div style="background:#1a1a1a;color:#fff;border:1px solid rgba(255,255,255,0.14);border-radius:12px;width:100%;max-width:460px;max-height:90vh;overflow-y:auto;padding:18px;box-sizing:border-box;"><div style="text-align:center;font-size:18px;font-weight:700;margin-bottom:14px;">查看访问入口</div><div id="dg-es5-body"></div><button type="button" id="dg-es5-close" style="margin-top:12px;width:100%;padding:10px;border-radius:8px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);color:#e2e8f0;font-size:14px;cursor:pointer;">关闭窗口</button></div>';document.body.appendChild(o);o.onclick=function(e){if(e.target===o)cl();};document.getElementById('dg-es5-close').onclick=cl;return o;}function rb(l,s,u,m,rec){var href=String(u||'').replace(/"/g,'&quot;');var tgt=m==='download'?'':' target="_blank" rel="noopener noreferrer"';return '<a href="'+href+'"'+tgt+' style="width:100%;box-sizing:border-box;text-decoration:none;display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:9px;color:#fff;font-size:14px;font-weight:600;margin-bottom:8px;cursor:pointer;text-align:left;'+(rec?'background:rgba(249,115,22,0.2);border:1px solid rgba(249,115,22,0.5);':'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);')+'"><span>'+l+(rec?' 🔥':'')+'</span><span style="font-size:12px;color:rgba(255,255,255,0.68);font-weight:400;">'+s+'</span></a>';}function rbd(c){var b=document.getElementById('dg-es5-body');if(!b)return;var w=c.web.china,a=c.android.china,wg=c.web.global||w,ag=c.android.global||a;b.innerHTML='<div style="color:#f59e0b;font-size:13px;font-weight:700;margin-bottom:8px;">【推荐】 推荐使用</div>'+rb('查看访问入口','推荐线路',w,'link',1)+rb('安卓下载','APK 安装包',a,'download',1)+rb('苹果下载','需先注册或登录',w,'link',0)+'<div id="dg-es5-it" style="display:flex;justify-content:space-between;align-items:center;color:#3b82f6;font-size:13px;font-weight:700;margin:10px 0 8px;cursor:pointer;"><span>【国际】 国际版 (需国际网络)</span><span>▼</span></div><div id="dg-es5-ib" style="display:'+(io?'block':'none')+';">'+rb('查看访问入口','国际版 / 备用',wg,'link',0)+rb('安卓下载','全球通用',ag,'download',0)+rb('苹果下载','需先注册或登录',wg,'link',0)+'</div>';var bs=b.querySelectorAll('[data-es5-url]');for(var i=0;i<bs.length;i++){bs[i].onclick=function(){var u=this.getAttribute('data-es5-url'),m=this.getAttribute('data-es5-mode');if(u){if(m==='download')location.href=u;else window.open(u,'_blank');}};}var tg=document.getElementById('dg-es5-it');if(tg)tg.onclick=function(){io=!io;document.getElementById('dg-es5-ib').style.display=io?'block':'none';};}function op(){var o=eo();o.style.display='flex';document.body.style.overflow='hidden';var b=document.getElementById('dg-es5-body');if(cfg){rbd(cfg);return;}if(b)b.innerHTML='<div style="padding:28px 10px;text-align:center;color:#94a3b8;font-size:14px;">正在加载推荐线路…</div>';lc(function(e,c){if(!e&&c){rbd(c);return;}if(b){b.innerHTML='<div style="padding:22px 10px;text-align:center;color:#94a3b8;font-size:14px;">推荐线路暂时无法加载<br><button type="button" id="dg-es5-rt" style="margin-top:12px;padding:8px 16px;border-radius:8px;border:1px solid #f59e0b;background:rgba(245,158,11,0.15);color:#fbbf24;cursor:pointer;">重试</button></div>';var r=document.getElementById('dg-es5-rt');if(r)r.onclick=function(){cfg=null;op();};}});}document.addEventListener('click',function(e){var t=e.target;while(t&&t!==document){if(t.nodeType===1&&(t.tagName==='A'||t.tagName==='BUTTON')){var v=t.getAttribute('data-cta');if(v==='false')return;if(v==='true'){e.preventDefault();if(e.stopImmediatePropagation)e.stopImmediatePropagation();if(e.stopPropagation)e.stopPropagation();op();return;}}t=t.parentNode;}},true);lc(function(){});})();`
          }}
        />
        <Providers>
          <Header />
          <main className="min-h-screen bg-[#0f172a]">
            {children}
          </main>
          <Footer />
          <BackToTop />
          <MobileStickyFooter>
            <GatewayTrigger className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg flex items-center justify-center transition-colors shadow-lg">
              访问 OKX 平台
            </GatewayTrigger>
          </MobileStickyFooter>
        </Providers>
        <script dangerouslySetInnerHTML={{ __html: "(function(){var s=document.createElement('script');s.defer=true;s.src='/u/script.js';s.setAttribute('data-host-url','/u');s.setAttribute('data-website-id','54d9ce46-8453-42cf-bdc9-82f945e64358');document.head.appendChild(s);})();(function(){if(window.__umamiClickBound)return;window.__umamiClickBound=1;document.addEventListener('click',function(e){try{if(!window.umami||typeof window.umami.track!=='function')return;var el=e.target&&e.target.closest?e.target.closest('a,button'):null;if(!el)return;if(el.getAttribute('data-cta')==='true'||el.hasAttribute('data-open-gateway')){window.umami.track('gateway-open',{path:location.pathname});return;}var h=el.getAttribute('href')||'';if(/mitxcqvwnhj|tapsdmsenhr|apkdl\.lzdwnt|btmadhugvtf|github\.io|okx\.com|join\?channelId/i.test(h)){var mode=/\.apk|mitxcqvwnhj|apkdl/i.test(h)?'download':(/github\.io/i.test(h)?'git-handoff':'link');window.umami.track('gateway-click',{mode:mode,path:location.pathname});}}catch(_){}},true);})();" }} />
      </body>
    </html>
  );
}
