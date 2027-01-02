// The artwork is isolated from the app so the first action works without a framework.
(() => {
 const base=new URL(".",document.currentScript.src);
 const type=new FontFace("CoverDisplay","url("+new URL("display.ttf",base)+")",{weight:"400 800"});
 document.fonts.add(type);
 type.load().catch(()=>{ /* system fallback keeps the title visible offline */ });
 customElements.define("project-cover",class extends HTMLElement {
  connectedCallback(){
   if(this.shadowRoot)return;
   const root=this.attachShadow({mode:'open'});
   const sheet=new CSSStyleSheet();sheet.replaceSync(`
    :host{display:block;isolation:isolate;position:relative;z-index:40;background:#fc682b;color:#201e17;overflow:hidden;font:500 16px/1.4 system-ui,sans-serif}
    *{box-sizing:border-box}
    section{height:100vh;height:100svh;min-height:480px;position:relative;overflow:hidden}
    .frame,.art,.beam,.front,.photo{position:absolute;inset:0;pointer-events:none}
    .frame{overflow:hidden}
    .title{position:absolute;inset:10% 0 auto;text-align:center;letter-spacing:-.052em;font-family:CoverDisplay,Georgia,serif;font-weight:400;line-height:.98;white-space:nowrap;margin:0}

    .actions{display:flex;align-items:center;gap:clamp(14px,2vw,36px)}
    .shortcut{font:500 15px/1.25 system-ui,sans-serif;color:inherit;white-space:nowrap;text-decoration:none;position:relative;padding:12px 0}
    .shortcut:after{content:'';position:absolute;bottom:6px;left:0;right:0;height:1px;background:currentColor;transform-origin:left;transform:scaleX(.28)}
    .shortcut:hover:after,.shortcut:focus-visible:after{transform:scaleX(1)}
    .foot button{box-shadow:0 4px 20px #040e1814}
    @media(prefers-reduced-motion:no-preference){.shortcut:after{transition:transform .32s ease}.foot button{transition:transform .3s}.foot button:hover{transform:translateY(-3px)}}
    @media(max-width:820px){.foot{flex-direction:column;gap:14px}.foot p{text-align:center}}
    @media(max-width:450px){.shortcut{font-size:13px}.foot button{gap:9px;padding:13px 15px;font-size:14px}.actions{gap:16px}}
    @media(max-width:359px){.actions{gap:10px}.foot button{font-size:13px;padding:10px 11px}.shortcut{font-size:12px}}
    .beam{background:linear-gradient(108deg,transparent 26%,#fff3da0a 40%,#fff9df52 50%,#fff8e00a 58%,transparent 72%);transform:translateX(-120%);z-index:3}
    .foot{position:absolute;inset:auto 5% max(5%,env(safe-area-inset-bottom)) 5%;display:flex;align-items:center;justify-content:space-between;gap:18px;z-index:4}
    .foot p{margin:0;text-align:left;font:450 clamp(16px,1.45vw,23px)/1.35 system-ui,sans-serif;max-width:32ch;text-wrap:balance}
    button{background:#201e17;color:#fc682b;border:none;border-radius:60px;cursor:pointer;display:inline-flex;align-items:center;gap:24px;padding:16px 23px;font:600 15px/1.2 system-ui,sans-serif;white-space:nowrap}
    button span{font-size:20px;font-weight:400}
    button:focus-visible{outline:3px solid #201e17;outline-offset:5px}
    .frame:after{content:"";position:absolute;inset:60% 0 0;background:linear-gradient(transparent,#fc682b 99%);pointer-events:none}
    @media(max-width:650px){.foot{flex-direction:column;gap:20px;bottom:6%}.foot p{text-align:center}.title{top:18%}button{padding:14px 20px}}
    @media(prefers-reduced-motion:no-preference){
      .beam{animation:cross 1.85s .3s cubic-bezier(.32,.1,.32,1) both}
      .title{animation:rise 1.1s cubic-bezier(.19,.82,.26,1) backwards}
      .foot{animation:rise .85s .22s cubic-bezier(.19,.82,.26,1) backwards}
      button span{transition:transform .3s}
      button:hover span{transform:translateY(4px)}
      @keyframes cross{from{transform:translateX(-115%)}to{transform:translateX(115%)}}
      @keyframes rise{from{opacity:0;transform:translateY(30px)}}
      @supports(animation-timeline:view()){
        .frame{animation:drift linear both;animation-timeline:view();animation-range:exit 0% exit 100%}
        @keyframes drift{to{transform:translateY(7%)}}
      }
    }
    
    .frame{background:radial-gradient(ellipse at 49% 58%,#ffca6d,#fc692c 68%)}
    .frame:before{content:"";position:absolute;inset:0;background-image:radial-gradient(#71290040 1px,transparent 1.2px);background-size:17px 17px;mask-image:linear-gradient(transparent,#000 75%)}
    .title{top:6%;font:700 min(16.7vw,25svh)/1 CoverDisplay,Arial,sans-serif;letter-spacing:-.075em}
    .art{top:min(11vw,15svh);margin:auto;width:min(75vw,94svh);bottom:auto;perspective:1000px}
    .art svg{width:100%;overflow:visible;display:block;transform:rotate(-7deg);filter:drop-shadow(0 32px 10px #5c18082b)}
    .art .plate{transform:translateY(var(--y,0px))}
    @media(prefers-reduced-motion:no-preference){.art .plate{transition:transform .45s cubic-bezier(.18,.7,.23,1)}}
    @media(max-width:750px){.title{top:12%;font-size:min(25vw,14svh);line-height:.83}.title span{display:block}.art{top:calc(12% + min(28vw,17svh));width:min(99vw,68svh);left:50%;transform:translateX(-50%);margin:0}}
    

    .mast,.facts{position:absolute;left:5%;right:5%;display:flex;align-items:center;justify-content:space-between;z-index:5;font:500 clamp(13px,1.05vw,17px)/1.2 system-ui,sans-serif;letter-spacing:-.018em}
    .mast{top:max(1.6%,env(safe-area-inset-top))}
    .mast span,.mast a{display:inline-flex;align-items:center;gap:10px}
    .mast a{color:inherit;text-decoration:none;min-height:42px}
    .mast svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}
    .mast a svg{width:17px;height:17px}
    .facts{bottom:max(3%,env(safe-area-inset-bottom));padding-top:clamp(12px,2svh,24px);border-top:1px solid color-mix(in srgb,currentColor 32%,transparent)}
    .facts span{display:inline-flex;gap:10px;align-items:center}
    .facts svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round}
    .foot{bottom:12%;gap:20px}
    .foot p{font:500 clamp(22px,2.5vw,50px)/1.09 system-ui,sans-serif;letter-spacing:-.045em;max-width:26ch;text-wrap:balance}
    .foot button{border-radius:9px;position:relative;overflow:hidden;padding:17px 23px}
    .foot button:before{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 20%,#fff7,transparent 75%);transform:translateX(-110%)}
    .foot .shortcut{font-size:15px}
    :is(a,button):focus-visible{outline:3px solid #241907;outline-offset:5px}
    section:after{content:"";position:absolute;inset:49% 0 0;background:linear-gradient(transparent,#fc692c 84%);pointer-events:none}
    @media(prefers-reduced-motion:no-preference){
      .mast{animation:rise .65s ease-out backwards}
      .facts span{animation:rise .7s .38s cubic-bezier(.2,.75,.2,1) backwards}
      .facts span:nth-child(2){animation-delay:.48s}
      .facts span:nth-child(3){animation-delay:.58s}
      .foot button:hover:before,.foot button:focus-visible:before{transform:translateX(110%);transition:transform .62s}
      .mast a svg{transition:transform .2s}
      .mast a:hover svg{transform:translate(2px,-2px)}
    }
    @media(max-width:820px){
      .mast{top:max(6px,env(safe-area-inset-top));font-size:13px}
      .mast svg{width:21px}
      .foot{bottom:13%;gap:15px}
      .foot p{font-size:clamp(20px,5.6vw,27px);max-width:27ch}
      .facts{font-size:clamp(11px,3.1vw,14px);gap:10px;text-align:center;align-items:start}
      .facts span{flex:1;flex-direction:column;gap:5px;text-wrap:balance}
      .facts svg{width:16px;height:16px}
      .foot button{padding:14px 15px;font-size:14px}
      .foot .shortcut{font-size:13px}
    }
    @media(max-height:700px) and (max-width:820px){.facts svg{display:none}.facts{padding-top:9px}.foot p{font-size:18px}.foot{gap:10px}}
    @media(max-height:570px){.facts{display:none}.foot{bottom:5%}.mast{top:0}.foot p{font-size:18px}}
    @media(max-width:360px){.foot button{padding:13px 10px;font-size:13px}.actions{gap:10px}}
@media(min-width:751px){.art{width:min(65vw,80svh);top:17%}.title{top:7%}}section:after{inset:70% 0 0;background:linear-gradient(transparent,#fc692c 68%)} @media(prefers-reduced-motion:no-preference){
    .actions button{transition:translate 140ms ease-out,scale 160ms ease-out,background-color 160ms}
    .actions button:active{scale:.97;transition-duration:100ms}
   }
    @media(min-width:900px) and (min-aspect-ratio:6/5){
      .title{inset:14% auto auto 4%;font-size:min(16vw,24svh);line-height:.82;text-align:left}
      .title span{display:block}
      .art{left:auto;right:0;top:9%;width:min(59vw,84svh);margin:0}
      .foot p{max-width:22ch}
    }
    @media(prefers-reduced-motion:no-preference){
      .beam{display:none}
      .art svg{animation:deal 1.2s cubic-bezier(.19,.84,.22,1) backwards}
      @keyframes deal{from{translate:48% 6%;rotate:21deg}to{translate:0;rotate:0deg}}
    }
`);root.adoptedStyleSheets=[sheet];root.innerHTML=`<section aria-label="RowForge"><div class="frame"><div class="title" role="heading" aria-level="1">RowForge</div><div class="art"></div></div>
   <div class="mast"><span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5"/></svg>CSV processing</span><a href="https://github.com/AnishChinnam/rowforge" target="_blank" rel="noopener">Source code<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></a></div><div class="beam"></div><div class="foot"><p>Catch bad rows before they reach your database.</p><div class="actions"><button type="button">Try the editor <span aria-hidden="true">↓</span></button><a class="shortcut" href="#file-tool">Use your CSV ↗</a></div></div><div class="facts"><span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4h18v16H3zM3 9h18M9 9v11m-6-6h18"/></svg>1M rows tested</span><span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5h7v14H3zm11 0h7v14h-7z"/></svg>2 local workers</span><span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5a8 8 0 1 1-.1 0M9 2h6m-3 3V2m0 11 4-4"/></svg>3.68 seconds</span></div></section>`;
   const button=root.querySelector('button');
   const go=()=>{
    const target=document.querySelector(this.getAttribute('target')||'.auth-story');
    if(!target)return;
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});
   };
   button.onclick=go;
   root.querySelector('.shortcut').onclick=e=>{
     e.preventDefault();
     const el=document.querySelector('#file-tool');
     el.tabIndex=-1;el.focus({preventScroll:true});
     el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   };
   import(new URL("entrance.js",base).href).then(({mount})=>{
     if(this.isConnected)this.release=mount(this);
   }).catch(()=>{ /* The static cover and native jump remain usable offline. */ });

   root.querySelector('.title').innerHTML="Row<span>Forge</span>";
   const source=document.querySelector('.paper');
   if(!source)return;
   const stack=source.cloneNode(true);
   stack.removeAttribute("class");
   stack.querySelector('defs').remove();
   stack.querySelector('rect').remove();
   stack.querySelectorAll('[style]').forEach(el=>el.removeAttribute('style'));
   const plates=[...stack.querySelectorAll('.plate')];
   plates.forEach((g,i)=>g.style.color=['#2d2922','#ffb13a','#ff834d','#fff4cc'][i]);
   root.querySelector('.art').append(stack);
   const spread=n=>plates.forEach((g,i)=>g.style.setProperty('--y',((1.5-i)*n)+'px'));
   let pending=0, next=0;
   const reduced=matchMedia('(prefers-reduced-motion:reduce)');
   const queue=n=>{
     next=n;
     if(!pending)pending=requestAnimationFrame(()=>{pending=0;spread(next)});
   };
   this.addEventListener('pointermove',e=>{
     if(e.pointerType==='mouse'&&!reduced.matches)queue(24*e.clientX/innerWidth);
   });
   this.addEventListener('pointerleave',()=>queue(0));
  }
  disconnectedCallback(){this.release?.()}
 });
})();
