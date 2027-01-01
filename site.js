/* SR Foods: cart, WhatsApp order and the moving millet background */
(function(){
'use strict';
var PHONE='919842177770', KEY='srfoods-cart', MAX=999;

/* ---------- Cart ---------- */
var cart={};
function load(){
  try{cart=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){cart={}}
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(cart))}catch(e){}}
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function count(id){return cart[id]?cart[id].q:0}
function setCount(id,name,size,q){
  q=Math.max(0,Math.min(MAX,parseInt(q,10)||0));
  if(q)cart[id]={n:name,s:size||'',q:q};else delete cart[id];
  save();draw();
}
function stepper(id,name,size){
  var box=el('div','qty');box.dataset.id=id;
  var minus=el('button','minus','−'),input=el('input'),plus=el('button','plus','+');
  minus.type=plus.type='button';
  minus.setAttribute('aria-label','Remove one '+name);plus.setAttribute('aria-label','Add one '+name);
  input.type='text';input.inputMode='numeric';input.maxLength=3;input.autocomplete='off';
  input.setAttribute('aria-label','Count of '+name);
  minus.onclick=function(){setCount(id,name,size,count(id)-1)};
  plus.onclick=function(){setCount(id,name,size,count(id)+1)};
  input.onfocus=function(){input.select()};
  input.onchange=function(){setCount(id,name,size,input.value);input.value=count(id)};
  input.onkeydown=function(e){if(e.key==='Enter')input.blur()};
  box.append(minus,input,plus);return box;
}
document.querySelectorAll('[data-item]').forEach(function(n){
  n.append(stepper(n.dataset.item,n.dataset.name,n.dataset.size));
});

var bar=el('section','cart');bar.hidden=true;bar.setAttribute('aria-label','Your order');
bar.innerHTML='<div class="wrap"><div class="cart-items" id="cart-items" hidden><div class="cart-top"><h2>Your order <span lang="ta">உங்கள் ஆர்டர்</span></h2><button type="button" class="clear">Clear all</button></div><ul></ul></div>'+
 '<div class="cart-bar"><button type="button" class="view" aria-expanded="false" aria-controls="cart-items"><strong></strong><span class="names"></span><span class="toggle">View items</span></button>'+
 '<a class="order place" target="_blank" rel="noopener">Place order</a></div></div>';
document.body.append(bar);
var list=bar.querySelector('ul'),panel=bar.querySelector('.cart-items'),view=bar.querySelector('.view'),place=bar.querySelector('.place');
var icon=document.querySelector('header .order svg');if(icon)place.prepend(icon.cloneNode(true));
function open(on){panel.hidden=!on;view.setAttribute('aria-expanded',on);view.querySelector('.toggle').textContent=on?'Hide items':'View items'}
view.onclick=function(){open(panel.hidden)};
bar.querySelector('.clear').onclick=function(){cart={};save();draw()};

/* After "Place order" opens WhatsApp, the page goes back to its starting state.
   WhatsApp can't tell us if Send was pressed, so the items can be brought back for a short time. */
var note=el('section','cart sent');note.hidden=true;note.setAttribute('role','status');
note.innerHTML='<div class="wrap cart-bar"><p><strong>Your order is open in WhatsApp.</strong> Press Send there to complete it.</p><button type="button" class="back-items">Bring items back</button></div>';
document.body.append(note);
var lastOrder=null,timer;
function hideNote(){note.hidden=true;lastOrder=null;clearTimeout(timer)}
function startTimer(){clearTimeout(timer);if(!note.hidden&&!document.hidden)timer=setTimeout(hideNote,20000)}
document.addEventListener('visibilitychange',startTimer);
note.querySelector('.back-items').onclick=function(){cart=lastOrder||{};hideNote();save();draw()};
function ordered(){
  if(!Object.keys(cart).length)return;
  setTimeout(function(){ // let the link open first
    lastOrder=cart;cart={};save();draw();
    var s=document.querySelector('.search input');if(s&&s.value){s.value='';s.dispatchEvent(new Event('input'))}
    scrollTo({top:0,behavior:'instant'});note.hidden=false;startTimer();
  },400);
}

function message(){
  var ids=Object.keys(cart),total=0;
  var lines=ids.map(function(id,i){var c=cart[id];total+=c.q;return (i+1)+'. '+c.n+(c.s?' ('+c.s+')':'')+' - '+c.q});
  return 'Hello SR Foods, I would like to order:\n\n'+lines.join('\n')+'\n\nTotal count: '+total;
}
var top=document.querySelector('header .order'),plain=top&&top.href;
place.addEventListener('click',ordered);if(top)top.addEventListener('click',ordered);
function draw(){
  var ids=Object.keys(cart),total=ids.reduce(function(t,id){return t+cart[id].q},0);
  document.querySelectorAll('.qty').forEach(function(b){
    var q=count(b.dataset.id),i=b.querySelector('input');
    if(document.activeElement!==i||!b.closest('.cart'))i.value=q;
    b.classList.toggle('on',q>0);b.querySelector('.minus').disabled=!q;
  });
  // rebuild the list only when a product is added or removed, so buttons keep focus
  var shown=[].map.call(list.children,function(n){return n.dataset.id}).join();
  if(shown!==ids.join()){
    list.textContent='';
    ids.forEach(function(id){
      var c=cart[id],li=el('li');li.dataset.id=id;
      var t=el('span','',c.n);if(c.s)t.append(el('small','',c.s));
      var s=stepper(id,c.n,c.s);s.classList.add('on');s.querySelector('input').value=c.q;
      li.append(t,s);list.append(li);
    });
  }
  if(ids.length&&!note.hidden)hideNote();
  bar.hidden=!ids.length;if(!ids.length)open(false);
  bar.querySelector('strong').textContent=total+(total===1?' item':' items');
  bar.querySelector('.names').textContent=ids.map(function(id){return cart[id].n+' × '+cart[id].q}).join(', ');
  var url='https://wa.me/'+PHONE+'?text='+encodeURIComponent(message());
  place.href=url;if(top)top.href=ids.length?url:plain;
  document.body.style.paddingBottom=ids.length?bar.querySelector('.cart-bar').offsetHeight+'px':'';
}
addEventListener('storage',function(e){if(e.key===KEY){load();draw()}});
addEventListener('pageshow',function(){load();draw()});
load();draw();

/* ---------- Search ---------- */
var form=document.querySelector('.search'),grid=document.querySelector('.grid');
if(form&&grid){
  var box=form.querySelector('input'),found=document.querySelector('.found'),items=[].slice.call(grid.children);
  var clean=function(t){return t.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()};
  var texts=items.map(function(li){return clean(li.dataset.name+' '+li.querySelector('h3').textContent+' '+li.dataset.words)});
  var search=function(){
    var words=clean(box.value).split(' ').filter(Boolean),n=0;
    items.forEach(function(li,i){var ok=words.every(function(w){return texts[i].indexOf(w)>-1});li.hidden=!ok;if(ok)n++});
    found.hidden=!words.length;
    found.textContent=n?n+(n===1?' product':' products')+' found for “'+box.value.trim()+'”':'No product found for “'+box.value.trim()+'”. Try another name in English or Tamil.';
    return words.length;
  };
  var show=function(){document.getElementById('products').scrollIntoView({behavior:'instant'})};
  box.addEventListener('input',function(){if(search())show()});
  form.addEventListener('submit',function(e){e.preventDefault();if(search()){show();box.blur()}});
  var q=new URLSearchParams(location.search).get('q');
  if(q){box.value=q;search();addEventListener('load',show)}
}

/* ---------- Moving background ---------- */
var hero=document.querySelector('.scene'),canvas=hero&&hero.querySelector('canvas');
var still=matchMedia('(prefers-reduced-motion:reduce)');
if(hero&&matchMedia('(hover:hover)').matches)hero.addEventListener('pointermove',function(e){
  if(still.matches)return;
  hero.style.setProperty('--mx',(e.clientX/innerWidth-.5).toFixed(3));
  hero.style.setProperty('--my',(e.clientY/innerHeight-.5).toFixed(3));
});
if(!canvas||!canvas.getContext)return;
var ctx=canvas.getContext('2d'),grains=new Image(),bowl=hero.querySelector('.bowl');
var W,H,dpr,B=null,pour=[],drift=[],last=0,running=false,seen=true,carry=0;
function rnd(a,b){return a+Math.random()*(b-a)}
function size(){
  var r=hero.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  if(bowl&&bowl.offsetWidth){
    var b=bowl.getBoundingClientRect(),w=b.width,h=b.height;
    var from=innerWidth>860?-20:hero.querySelector('.natural').getBoundingClientRect().bottom-r.top+6;
    B={x:b.left-r.left+w*.5,top:b.top-r.top+h*.03,rim:b.top-r.top+h*.41,rx:w*.43,ry:h*.215,g:Math.max(4.5,w*.021),from:from};
  }else B=null;
  var n=Math.round(Math.min(26,W/50));
  while(drift.length<n)drift.push(fresh(true));drift.length=n;
}
function fresh(any){
  var z=Math.random();
  return {x:Math.random(),y:any?Math.random():-.06,s:4+z*z*17,v:26+z*z*85,z:z,k:Math.random()*10|0,p:rnd(0,6),a:rnd(-1,1)};
}
function grain(k,x,y,s,rot,al){
  ctx.globalAlpha=al;ctx.setTransform(dpr*Math.cos(rot),dpr*Math.sin(rot),-dpr*Math.sin(rot),dpr*Math.cos(rot),x*dpr,y*dpr);
  ctx.drawImage(grains,k*48,0,48,48,-s/2,-s/2,s,s);
}
function frame(t){
  if(!running)return;
  var dt=Math.min(.04,(t-last)/1000||.016);last=t;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  // loose grains, near ones out of focus
  drift.forEach(function(d,i){
    d.y+=d.v*dt/H;if(d.y>1.05)d=drift[i]=fresh(false);
    var x=d.x*W+Math.sin(t/1700+d.p)*14*(.4+d.z),al=.25+.45*(1-Math.abs(d.z-.45));
    if(d.z>.72){grain(d.k,x,d.y*H,d.s*1.35,0,.13);grain(d.k,x,d.y*H,d.s*1.12,0,.16);grain(d.k,x,d.y*H,d.s*.85,0,.18)}
    else grain(d.k,x,d.y*H,d.s,d.a*t/900,al);
  });
  // steady pour into the bowl
  if(B){
    carry+=dt*150;
    while(carry>1){carry--;var u=(Math.random()+Math.random()-1);
      pour.push({x:u*B.g*1.7,y:B.from+rnd(-10,10),vx:rnd(-3,3),vy:rnd(120,150),k:Math.random()*10|0,s:B.g*rnd(.85,1.15),st:0,r:rnd(-.5,.5),t:0,a:Math.random()*Math.PI*2})}
    var hh=B.rim-B.top;
    pour=pour.filter(function(p){
      p.t+=dt;
      if(!p.st){
        p.vy+=900*dt;p.y+=p.vy*dt;p.x+=p.vx*dt;
        if(p.y>=B.top+Math.abs(p.x)*.5){p.st=1;p.d=.02;p.v=rnd(.18,.5);p.h=rnd(2,9);p.t=0}
      }else{ // bounce, then roll down the heap and settle
        p.d+=p.v*dt;p.v*=1-.7*dt;p.r+=p.v*14*dt;
        var hop=Math.abs(Math.sin(p.t*11))*p.h*Math.exp(-p.t*4),front=Math.sin(p.a);
        p.x=Math.cos(p.a)*p.d*B.rx;p.y=B.rim+front*p.d*B.ry-hh*Math.pow(1-Math.min(1,p.d),1.15)-hop;
        if(p.d>.9||p.t>1.7)return false;
        if(front<-.25)return p.t<.3;
      }
      var al=p.st?Math.min(1,(1.7-p.t)*3):Math.min(1,.15+(p.y-B.from)/60);
      grain(p.k,B.x+p.x,p.y,p.s,p.r,Math.max(0,al));return true;
    });
  }
  ctx.globalAlpha=1;requestAnimationFrame(frame);
}
function play(){
  var on=seen&&!document.hidden&&!still.matches;
  if(on&&!running){running=true;last=performance.now();requestAnimationFrame(frame)}
  if(!on){running=false;if(still.matches)ctx.clearRect(0,0,canvas.width,canvas.height)}
}
grains.onload=function(){
  size();play();new ResizeObserver(size).observe(hero);
  if(bowl&&!bowl.complete)bowl.addEventListener('load',size);
  new IntersectionObserver(function(e){seen=e[0].isIntersecting;play()}).observe(hero);
  document.addEventListener('visibilitychange',play);still.addEventListener('change',play);
};
grains.src='assets/grains.webp';
})();
