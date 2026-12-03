// @ts-nocheck
// 구조도 v0.5(BO 개발 리뷰 Intro): ref/BO_structural_diagram_20261126.html을 옮긴 화면.
// 버전(v0.5 · v0.4 · v0.3 · v0.2)과 탭(구조도 · IA · 거버넌스, 첫 화면은 구조도)은 라디오 + CSS로 전환합니다. 원본의 Overview 탭과 그 스크롤 스크립트는 뺐습니다.
import "./admin-shell.css";
import { requireAuthentication } from "./auth";

requireAuthentication();

// ── 원본 스크립트(버전 · 탭 기억, 구조도 노드 툴팁) ──
(function(){
  var get=function(k){try{return localStorage.getItem(k)}catch(e){return null}},set=function(k,v){try{localStorage.setItem(k,v)}catch(e){}};
  ['ver','tabs-o','tabs-m','tabs-n','tabs-p'].forEach(function(n){
    var id=n==='ver'?null:get('bo-intro-'+n),el=id&&document.getElementById(id); if(el&&el.name===n) el.checked=true;
    document.querySelectorAll('input[name="'+n+'"]').forEach(function(r){r.addEventListener('change',function(){
      if(n!=='ver') set('bo-intro-'+n,r.id); if(n==='ver'){var d=document.querySelector('.verbox'); if(d) d.open=false; window.scrollTo(0,0);}
    })});
  });
  document.addEventListener('click',function(e){var d=document.querySelector('.verbox'); if(d&&d.open&&!d.contains(e.target)) d.open=false;});
})();
(function(){
  var svg=document.querySelector('.ver-v06 svg.v6'); if(!svg) return;
  var box=svg.closest('.diagram'), tip=box.querySelector('.tip'), pinned=null;
  function reset(){svg.classList.remove('hot');svg.querySelectorAll('.on,.cur').forEach(function(e){e.classList.remove('on','cur')});tip.hidden=true;tip.classList.remove('pin')}
  function show(n,pin){
    var id=n.dataset.n; reset(); svg.classList.add('hot'); n.classList.add('on','cur');
    svg.querySelectorAll('.ed').forEach(function(e){
      if(e.dataset.a===id||e.dataset.b===id){e.classList.add('on');var o=e.dataset.a===id?e.dataset.b:e.dataset.a,m=svg.querySelector('.nd[data-n="'+o+'"]');if(m)m.classList.add('on')}
    });
    tip.querySelector('.tip-t').textContent=n.dataset.title;
    var d=tip.querySelector('.tip-d'); d.textContent='';
    n.dataset.detail.split('\n').forEach(function(l){var p=document.createElement('div');if(/^ {2,}/.test(l))p.className='s';p.textContent=l.trim();d.appendChild(p)});
    if(!n.dataset.detail){tip.hidden=true;return}
    tip.hidden=false; tip.classList.toggle('pin',!!pin);
    var r=n.getBoundingClientRect(), b=box.getBoundingClientRect(), sl=box.scrollLeft, st=box.scrollTop;
    var ox=sl-b.left, oy=st-b.top, tw=tip.offsetWidth, th=tip.offsetHeight, obs=[];
    function add(c,w,p){obs.push({l:c.left+ox-p,t:c.top+oy-p,r:c.right+ox+p,b:c.bottom+oy+p,w:w})}
    var m=svg.getScreenCTM();
    svg.querySelectorAll('.ed.on path').forEach(function(p){
      var q=(p.getAttribute('d')||'').match(/-?[0-9.]+/g)||[], pts=[];
      for(var k=0;k+1<q.length;k+=2) pts.push({x:m.a*q[k]+m.e,y:m.d*q[k+1]+m.f});
      for(k=0;k+1<pts.length;k++) add({left:Math.min(pts[k].x,pts[k+1].x),right:Math.max(pts[k].x,pts[k+1].x),top:Math.min(pts[k].y,pts[k+1].y),bottom:Math.max(pts[k].y,pts[k+1].y)},3,8);
    });
    svg.querySelectorAll('.ed.on text,.ed.on circle').forEach(function(e){add(e.getBoundingClientRect(),3,4)});
    svg.querySelectorAll('.nd.on').forEach(function(e){add(e.getBoundingClientRect(),e===n?50:2,e===n?6:2)});
    var cx=(r.left+r.right)/2+ox, cy=(r.top+r.bottom)/2+oy, minX=sl+8, maxX=sl+box.clientWidth-tw-8, minY=8, maxY=box.scrollHeight-th-8;
    if(maxX<minX) maxX=minX; if(maxY<minY) maxY=minY;
    var best=null, x=minX, y=minY;
    for(var gy=minY;gy<=maxY;gy+=16){ for(var gx=minX;gx<=maxX;gx+=16){
      var c=0;
      for(var i=0;i<obs.length;i++){var o=obs[i], w=Math.min(gx+tw,o.r)-Math.max(gx,o.l), h=Math.min(gy+th,o.b)-Math.max(gy,o.t); if(w>0&&h>0) c+=w*h*o.w;}
      var dx=Math.max(r.left+ox-(gx+tw),gx-(r.right+ox),0), dy=Math.max(r.top+oy-(gy+th),gy-(r.bottom+oy),0);
      c+=(dx+dy)*6+Math.abs(gx+tw/2-cx)*0.2+Math.abs(gy+th/2-cy)*0.2;
      if(best===null||c<best){best=c;x=gx;y=gy}
    }}
    tip.style.left=x+'px'; tip.style.top=y+'px';
  }
  svg.querySelectorAll('.nd').forEach(function(n){
    if(!n.dataset.detail&&!svg.querySelector('.ed[data-a="'+n.dataset.n+'"],.ed[data-b="'+n.dataset.n+'"]')){n.classList.add('inert');n.removeAttribute('tabindex');return}
    n.addEventListener('mouseenter',function(){if(!pinned)show(n)});
    n.addEventListener('mouseleave',function(){if(!pinned)reset()});
    n.addEventListener('focus',function(){if(!pinned)show(n)});
    n.addEventListener('blur',function(){if(!pinned)reset()});
    n.addEventListener('click',function(e){e.stopPropagation();if(pinned===n){pinned=null;reset()}else{pinned=n;show(n,true)}});
    n.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();n.dispatchEvent(new MouseEvent('click',{bubbles:true}))}else if(e.key==='Escape'){pinned=null;reset()}});
  });
  tip.querySelector('.tip-x').addEventListener('click',function(e){e.stopPropagation();pinned=null;reset()});
  tip.addEventListener('click',function(e){e.stopPropagation()});
  document.addEventListener('click',function(){if(pinned){pinned=null;reset()}});
})();
