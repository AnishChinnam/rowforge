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
    .beam{background:linear-gradient(108deg,transparent 26%,#fff3da0a 40%,#fff9df52 50%,#fff8e00a 58%,transparent 72%);mix-blend-mode:screen;transform:translateX(-120%);z-index:3}
    .foot{position:absolute;inset:auto 5% max(5%,env(safe-area-inset-bottom)) 5%;display:flex;align-items:center;justify-content:space-between;gap:18px;z-index:4}
    .foot p{margin:0;text-align:left;font:450 clamp(16px,1.45vw,23px)/1.35 system-ui,sans-serif;max-width:32ch;text-wrap:balance}
    button{background:#201e17;color:#fc682b;border:none;border-radius:60px;cursor:pointer;display:inline-flex;align-items:center;gap:24px;padding:16px 23px;font:600 15px/1.2 system-ui,sans-serif;white-space:nowrap}
    button span{font-size:20px;font-weight:400}
    button:focus-visible{outline:3px solid #201e17;outline-offset:5px}
    .frame:after{content:"";position:absolute;inset:60% 0 0;background:linear-gradient(transparent,#fc682b 99%);pointer-events:none}
    @media(max-width:650px){.foot{flex-direction:column;gap:20px;bottom:6%}.foot p{text-align:center}.title{top:18%}button{padding:14px 20px}}
    @media(prefers-reduced-motion:no-preference){
      .beam{animation:cross 2.6s .55s cubic-bezier(.32,.1,.32,1) both}
      .title{animation:rise 1.1s cubic-bezier(.19,.82,.26,1) backwards}
      .foot{animation:rise .85s .22s cubic-bezier(.19,.82,.26,1) backwards}
      button span{transition:transform .3s}
      button:hover span{transform:translateY(4px)}
      @keyframes cross{from{transform:translateX(-115%)}to{transform:translateX(115%)}}
      @keyframes rise{from{opacity:0;transform:translateY(30px)}}
      @supports(animation-timeline:view()){
        .frame{animation:drift linear both;animation-timeline:view();animation-range:exit 0% exit 100%}
        @keyframes drift{to{transform:translateY(14%) scale(1.085)}}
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
    
   `);root.adoptedStyleSheets=[sheet];root.innerHTML=`<section aria-label="RowForge"><div class="frame"><div class="title">RowForge</div><div class="art"></div></div>
   <div class="beam"></div><div class="foot"><p>Clean a CSV, fix invalid addresses and preview the rows ready to import.</p><div class="actions"><button type="button">Try the editor <span aria-hidden="true">↓</span></button><a class="shortcut" href="#file-tool">Use your CSV ↗</a></div></div></section>`;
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
   this.addEventListener('pointerenter',()=>{
     const beam=root.querySelector('.beam');
     const anim=beam.getAnimations()[0];
     if(anim?.playState==='finished')anim.play();
   });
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
   this.addEventListener('pointermove',e=>{
     if(e.pointerType!=='touch'&&!matchMedia('(prefers-reduced-motion:reduce)').matches)spread(24*e.clientX/innerWidth);
   });
   this.addEventListener('pointerleave',()=>spread(0));
  }
  disconnectedCallback(){this.release?.()}
 });
})();
