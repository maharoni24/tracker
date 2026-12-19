/* Command Center — Games: Arrows, Sudoku, Word Search, Solitaire. Loaded on demand. */
(function(){
'use strict';
var ROOT=null,TIMER=null;
function el(h){var d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild;}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function ms(n){return '<span class="ms">'+n+'</span>';}
function ld(k,d){try{var v=localStorage.getItem('ccg_'+k);return v?JSON.parse(v):d;}catch(e){return d;}}
function sv(k,v){try{localStorage.setItem('ccg_'+k,JSON.stringify(v));}catch(e){}}
function rnd(n){return Math.floor(Math.random()*n);}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=rnd(i+1),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function fmt(s){s=Math.max(0,Math.floor(s));var m=Math.floor(s/60),x=s%60;return m+':'+(x<10?'0':'')+x;}
function stopTimer(){if(TIMER){clearInterval(TIMER);TIMER=null;}}
function stats(g){return ld('stats_'+g,{played:0,won:0,best:{}});}
function recordWin(g,key,secs){var s=stats(g);s.won++;if(key!=null&&secs!=null&&(!s.best[key]||secs<s.best[key]))s.best[key]=Math.round(secs);sv('stats_'+g,s);}
function recordPlay(g){var s=stats(g);s.played++;sv('stats_'+g,s);}
function toast(t){if(window.ccToast)return window.ccToast(t);}
function buzz(){try{navigator.vibrate&&navigator.vibrate(12);}catch(e){}}

var GAMES=[
 {id:'arrows',name:'Arrows',tag:'Untangle the maze. Tap an arrow to slide it out, but only if its path is clear.',icon:'north_east',col:'#2e5bba'},
 {id:'sudoku',name:'Sudoku',tag:'The classic 9×9 number puzzle. Easy to expert.',icon:'grid_on',col:'#1f7a8c'},
 {id:'words',name:'Word Search',tag:'Find the hidden words, forward, backward and diagonal. Real estate, Long Island, sports and more.',icon:'search',col:'#a35a00'},
 {id:'solitaire',name:'Solitaire',tag:'Klondike. Tap a card to move it. Draw 1 or 3.',icon:'style',col:'#7a2e8e'},
 {id:'wordle',name:'Word Guess',tag:'Guess the 5-letter word in 6 tries. A daily word plus unlimited play.',icon:'spellcheck',col:'#0b7a55'},
 {id:'crossword',name:'Crossword',tag:'Mini or full puzzles. Real estate, Long Island, sports and more.',icon:'border_all',col:'#0b1f4d'}
];

function home(){
  stopTimer();
  var h='<div class="gm-home"><div class="gm-grid">'+GAMES.map(function(g){var s=stats(g.id),cont=ld('save_'+({arrows:'arrows2',crossword:'xw'}[g.id]||g.id),null);
    return '<button type="button" class="gm-card" data-gopen="'+g.id+'"><span class="gm-ic" style="background:'+g.col+'">'+ms(g.icon)+'</span><b>'+g.name+'</b><small>'+g.tag+'</small><span class="gm-meta">'+(cont?'<em>Continue game</em> · ':'')+(s.won?s.won+' won':'New')+'</span></button>';}).join('')+'</div></div>';
  ROOT.innerHTML=h;
}
function bar(title,btns){return '<div class="gm-bar"><button type="button" class="gm-ib" data-gback title="All games" aria-label="All games">'+ms('arrow_back')+'</button><b>'+title+'</b><span class="gm-sp"></span>'+(btns||'')+'</div>';}

/* ================= ARROWS (snake-style maze arrows) ================= */
/* Each arrow is a bent line of cells. Tap it and it slides out the way its head points,
   but only if nothing is in the head's path all the way to the edge. Boards are built so
   they can always be cleared. */
var DV={u:[-1,0],d:[1,0],l:[0,-1],r:[0,1]},DK=['u','d','l','r'];
function arrSize(level){return Math.min(22,6+Math.floor((level-1)*1.1));}
function arrGen(level){
  var n=arrSize(level),maxLen=Math.min(16,3+Math.floor(level/2)),own=[],snakes=[],i,j;
  for(i=0;i<n;i++){own.push([]);for(j=0;j<n;j++)own[i].push(-1);}
  var inB=function(r,c){return r>=0&&c>=0&&r<n&&c<n;};
  var rayClear=function(r,c,d){var v=DV[d];r+=v[0];c+=v[1];while(inB(r,c)){if(own[r][c]>=0)return false;r+=v[0];c+=v[1];}return true;};
  var onRay=function(r,c,hr,hc,d){var v=DV[d];if(v[0]===0)return r===hr&&(v[1]>0?c>hc:c<hc);return c===hc&&(v[0]>0?r>hr:r<hr);};
  var target=Math.round(n*n*.92),filled=0,fails=0,sweep=null;
  while(filled<target&&(fails<n*n*4||sweep===null||sweep.length)){
    var hr,hc;
    if(fails>=n*n*4){if(sweep===null){sweep=[];for(i=0;i<n;i++)for(j=0;j<n;j++)if(own[i][j]<0)sweep.push([i,j]);shuffle(sweep);}if(!sweep.length)break;var sp=sweep.pop();hr=sp[0];hc=sp[1];}
    else{hr=rnd(n);hc=rnd(n);}
    if(own[hr][hc]>=0){fails++;continue;}
    var ds=shuffle(DK.slice()).filter(function(d){return rayClear(hr,hc,d);});if(!ds.length){fails++;continue;}
    var d=ds[0],v=DV[d],br=hr-v[0],bc=hc-v[1];
    if(!inB(br,bc)||own[br][bc]>=0){fails++;continue;}
    var cells=[[hr,hc],[br,bc]],used={};used[hr+','+hc]=1;used[br+','+bc]=1;
    var want=2+rnd(maxLen-1),cr=br,cc=bc,pd=[-v[0],-v[1]];
    while(cells.length<want){var opts=[[pd[0],pd[1]],[pd[0],pd[1]],[pd[1],pd[0]],[-pd[1],-pd[0]]].filter(function(s){var r=cr+s[0],c=cc+s[1];return inB(r,c)&&own[r][c]<0&&!used[r+','+c]&&!onRay(r,c,hr,hc,d);});
      if(!opts.length)break;var s=opts[rnd(opts.length)];cr+=s[0];cc+=s[1];pd=s;cells.push([cr,cc]);used[cr+','+cc]=1;}
    var id=snakes.length;cells.forEach(function(x){own[x[0]][x[1]]=id;});snakes.push({d:d,cells:cells.reverse()});filled+=cells.length;if(sweep===null)fails=0;
  }
  return {n:n,snakes:snakes,gone:[],level:level,lives:3,start:Date.now(),hints:0};
}
function arrows(st){
  var S=st||ld('save_arrows2',null),lvl=ld('arrows_level2',1);
  if(!S){S=arrGen(lvl);recordPlay('arrows');}
  sv('save_arrows2',S);
  var NS='http://www.w3.org/2000/svg',busy=false;
  function alive(){return S.snakes.filter(function(s,i){return S.gone.indexOf(i)<0;});}
  function ownAt(){var o=[];for(var i=0;i<S.n;i++){o.push([]);for(var j=0;j<S.n;j++)o[i].push(-1);}S.snakes.forEach(function(s,k){if(S.gone.indexOf(k)>=0)return;s.cells.forEach(function(x){o[x[0]][x[1]]=k;});});return o;}
  function blocker(k){var s=S.snakes[k],h=s.cells[s.cells.length-1],v=DV[s.d],o=ownAt(),r=h[0]+v[0],c=h[1]+v[1];
    while(r>=0&&c>=0&&r<S.n&&c<S.n){if(o[r][c]>=0)return o[r][c];r+=v[0];c+=v[1];}return -1;}
  function pts(s,extra){var a=s.cells.map(function(x){return (x[1]+.5)+','+(x[0]+.5);});if(extra){var h=s.cells[s.cells.length-1],v=DV[s.d];a.push((h[1]+.5+v[1]*extra)+','+(h[0]+.5+v[0]*extra));}return a.join(' ');}
  function head(s){var h=s.cells[s.cells.length-1],v=DV[s.d],x=h[1]+.5+v[1]*.38,y=h[0]+.5+v[0]*.38,px=-v[0],py=v[1];
    // triangle pointing along v
    var bx=x-v[1]*.42,by=y-v[0]*.42;return x+','+y+' '+(bx+v[0]*.26)+','+(by-v[1]*.26)+' '+(bx-v[0]*.26)+','+(by+v[1]*.26);}
  function draw(){
    var left=alive().length,tot=S.snakes.length;
    ROOT.innerHTML=bar('Arrows · Level '+S.level,'<span class="gm-lives">'+[0,1,2].map(function(i){return ms(i<S.lives?'favorite':'heart_broken');}).join('')+'</span><button type="button" class="gm-ib" data-ar="hint" title="Show an arrow that can go">'+ms('lightbulb')+'</button><button type="button" class="gm-ib" data-ar="restart" title="Restart level">'+ms('restart_alt')+'</button>')+
      '<div class="ar2-prog"><span style="width:'+Math.round((tot-left)/tot*100)+'%"></span></div><div class="gm-sub">'+left+' of '+tot+' arrows left · tap an arrow whose path out is clear</div>'+
      '<div class="ar-wrap"><svg class="ar2" viewBox="-0.2 -0.2 '+(S.n+.4)+' '+(S.n+.4)+'" preserveAspectRatio="xMidYMid meet"></svg></div>';
    var svg=ROOT.querySelector('svg.ar2'),sw=Math.max(.14,Math.min(.2,2.6/S.n));
    S.snakes.forEach(function(s,k){if(S.gone.indexOf(k)>=0)return;var g=document.createElementNS(NS,'g');g.setAttribute('data-snake',k);g.setAttribute('class','ar2-s');
      var pl=document.createElementNS(NS,'polyline');pl.setAttribute('points',pts(s,.18));pl.setAttribute('stroke-width',sw);g.appendChild(pl);
      var tri=document.createElementNS(NS,'polygon');tri.setAttribute('points',head(s));g.appendChild(tri);svg.appendChild(g);});
  }
  function cellFrom(ev){var svg=ROOT.querySelector('svg.ar2');if(!svg)return null;var R=svg.getBoundingClientRect(),size=S.n+.4,sc=Math.min(R.width,R.height)/size,ox=R.left+(R.width-size*sc)/2,oy=R.top+(R.height-size*sc)/2;
    return [(ev.clientY-oy)/sc-.2,(ev.clientX-ox)/sc-.2];}
  function pickSnake(ev){var p=cellFrom(ev);if(!p)return -1;var o=ownAt(),r=Math.floor(p[0]),c=Math.floor(p[1]);if(r>=0&&c>=0&&r<S.n&&c<S.n&&o[r][c]>=0)return o[r][c];
    // forgiving taps: nearest arrow within ~0.8 of a square
    var best=-1,bd=.8;for(var i=Math.max(0,r-1);i<=Math.min(S.n-1,r+1);i++)for(var j=Math.max(0,c-1);j<=Math.min(S.n-1,c+1);j++){if(o[i][j]<0)continue;var dd=Math.hypot(i+.5-p[0],j+.5-p[1]);if(dd<bd){bd=dd;best=o[i][j];}}return best;}
  function fly(k){var g=ROOT.querySelector('[data-snake="'+k+'"]'),s=S.snakes[k];if(!g)return;var pl=g.querySelector('polyline'),tri=g.querySelector('polygon');
    var ext=S.n+2,full=pts(s,ext);pl.setAttribute('points',full);var L=0,a=full.split(' ').map(function(p){return p.split(',').map(Number);});for(var i=1;i<a.length;i++)L+=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);
    var vis=L-ext+.18;pl.style.strokeDasharray=vis+' '+(L+5);pl.style.strokeDashoffset='0';tri.style.display='none';pl.getBoundingClientRect();
    pl.style.transition='stroke-dashoffset .45s ease-in';pl.style.strokeDashoffset=String(-(L-vis+.5));setTimeout(function(){g.remove();},470);}
  function tap(k){if(busy||k<0)return;var b=blocker(k);
    if(b>=0){S.lives--;buzz();var g=ROOT.querySelector('[data-snake="'+k+'"]'),gb=ROOT.querySelector('[data-snake="'+b+'"]');if(g)g.classList.add('bad');if(gb)gb.classList.add('blk');busy=true;
      setTimeout(function(){busy=false;if(S.lives<=0){sv('save_arrows2',null);ROOT.querySelector('.ar-wrap').insertAdjacentHTML('beforeend','<div class="gm-over"><b>Out of hearts</b><p>That arrow was blocked. Try the level again.</p><button type="button" class="gm-btn" data-ar="restart">Try again</button></div>');}else{sv('save_arrows2',S);if(g)g.classList.remove('bad');if(gb)gb.classList.remove('blk');var lv=ROOT.querySelector('.gm-lives');if(lv)lv.innerHTML=[0,1,2].map(function(i){return ms(i<S.lives?'favorite':'heart_broken');}).join('');}},600);return;}
    S.gone.push(k);sv('save_arrows2',S);fly(k);
    var left=alive().length,tot=S.snakes.length,pb=ROOT.querySelector('.ar2-prog span');if(pb)pb.style.width=Math.round((tot-left)/tot*100)+'%';var sb=ROOT.querySelector('.gm-sub');if(sb)sb.textContent=left+' of '+tot+' arrows left · tap an arrow whose path out is clear';
    if(!left){var secs=(Date.now()-S.start)/1000;recordWin('arrows','L'+S.level,secs);sv('arrows_level2',S.level+1);sv('save_arrows2',null);
      setTimeout(function(){ROOT.querySelector('.ar-wrap').insertAdjacentHTML('beforeend','<div class="gm-over win"><b>Level '+S.level+' cleared!</b><p>'+fmt(secs)+' · '+S.lives+' heart'+(S.lives===1?'':'s')+' left</p><button type="button" class="gm-btn" data-ar="next">Next level</button></div>');},480);}}
  ROOT.onclick=function(ev){var t=ev.target.closest('button');
    if(!t){if(ev.target.closest('svg.ar2'))tap(pickSnake(ev));return;}
    if(t.dataset.ar==='restart'){S=arrGen(S.level);sv('save_arrows2',S);draw();}
    else if(t.dataset.ar==='next'){S=arrGen(ld('arrows_level2',1));recordPlay('arrows');sv('save_arrows2',S);draw();}
    else if(t.dataset.ar==='hint'){var free=-1;S.snakes.some(function(s,k){if(S.gone.indexOf(k)<0&&blocker(k)<0){free=k;return true;}return false;});var g=free>=0&&ROOT.querySelector('[data-snake="'+free+'"]');if(g){g.classList.add('hint');S.hints++;setTimeout(function(){g.classList.remove('hint');},1400);}}
    else common(t);};
  draw();
}

/* ================= SUDOKU ================= */
function sdSolve(g,count){ // g: 81 array, 0 empty. returns number of solutions up to count (fills g with first solution if count==1)
  var n=0;
  function ok(i,v){var r=Math.floor(i/9),c=i%9,br=r-r%3,bc=c-c%3;for(var k=0;k<9;k++){if(g[r*9+k]===v||g[k*9+c]===v)return false;}for(var a=0;a<3;a++)for(var b=0;b<3;b++)if(g[(br+a)*9+bc+b]===v)return false;return true;}
  function rec(){var best=-1,bc=10,opts=null;
    for(var i=0;i<81;i++){if(g[i])continue;var o=[];for(var v=1;v<=9;v++)if(ok(i,v))o.push(v);if(o.length<bc){bc=o.length;best=i;opts=o;if(bc===0)return false;}}
    if(best<0){n++;return n>=count;}
    if(count===1)shuffle(opts);
    for(var k=0;k<opts.length;k++){g[best]=opts[k];if(rec())return true;}g[best]=0;return false;}
  rec();return n;
}
function sdGen(diff){
  var sol=[];for(var i=0;i<81;i++)sol.push(0);sdSolve(sol,1);
  var puz=sol.slice(),target={easy:40,medium:32,hard:27,expert:24}[diff]||32,cells=shuffle(Array.from({length:81},function(_,i){return i;}));
  var filled=81;
  for(var k=0;k<cells.length&&filled>target;k++){var i2=cells[k],keep=puz[i2];puz[i2]=0;var t=puz.slice();if(sdSolve(t,2)!==1)puz[i2]=keep;else filled--;}
  return {diff:diff,puz:puz,sol:sol,cur:puz.slice(),notes:Array.from({length:81},function(){return [];}),mist:0,secs:0,sel:-1,noteMode:false,hints:0};
}
function sudoku(st){
  var S=st||ld('save_sudoku',null);
  if(!S){ROOT.innerHTML=bar('Sudoku')+'<div class="gm-pick"><p>Choose a level</p>'+['easy','medium','hard','expert'].map(function(d){var b=stats('sudoku').best[d];return '<button type="button" class="gm-btn wide" data-sdnew="'+d+'">'+d[0].toUpperCase()+d.slice(1)+(b?'<small>Best '+fmt(b)+'</small>':'')+'</button>';}).join('')+'</div>';
    ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;if(t.dataset.sdnew){ROOT.innerHTML=bar('Sudoku')+'<div class="gm-sub">Making a fresh puzzle…</div>';setTimeout(function(){var g=sdGen(t.dataset.sdnew);recordPlay('sudoku');sv('save_sudoku',g);sudoku(g);},30);}else common(t);};return;}
  function conflicts(i){var v=S.cur[i];if(!v)return false;var r=Math.floor(i/9),c=i%9,br=r-r%3,bc=c-c%3;
    for(var k=0;k<9;k++){if(k!==c&&S.cur[r*9+k]===v)return true;if(k!==r&&S.cur[k*9+c]===v)return true;}
    for(var a=0;a<3;a++)for(var b=0;b<3;b++){var j=(br+a)*9+bc+b;if(j!==i&&S.cur[j]===v)return true;}return false;}
  function done(){for(var i=0;i<81;i++)if(S.cur[i]!==S.sol[i])return false;return true;}
  function draw(){
    var sel=S.sel,sv0=sel>=0?S.cur[sel]:0,sr=Math.floor(sel/9),sc=sel%9;
    var counts={};S.cur.forEach(function(v){if(v)counts[v]=(counts[v]||0)+1;});
    ROOT.innerHTML=bar('Sudoku · '+S.diff[0].toUpperCase()+S.diff.slice(1),'<span class="gm-time" id="gmTime">'+fmt(S.secs)+'</span><button type="button" class="gm-ib" data-sd="new" title="New puzzle">'+ms('add_box')+'</button>')+
      '<div class="gm-sub">Mistakes: '+S.mist+' · Hints used: '+S.hints+'</div><div class="sd-wrap"><div class="sd-board">'+
      S.cur.map(function(v,i){var r=Math.floor(i/9),c=i%9,cls='sd-c';if(S.puz[i])cls+=' given';if(i===sel)cls+=' sel';else if(sel>=0&&(r===sr||c===sc||(Math.floor(r/3)===Math.floor(sr/3)&&Math.floor(c/3)===Math.floor(sc/3))))cls+=' peer';
        if(v&&sv0&&v===sv0&&i!==sel)cls+=' same';if(v&&!S.puz[i]&&(v!==S.sol[i]))cls+=' err';if(c%3===2&&c<8)cls+=' br';if(r%3===2&&r<8)cls+=' bb';
        var inner=v?String(v):(S.notes[i].length?'<span class="sd-n">'+[1,2,3,4,5,6,7,8,9].map(function(n){return '<i>'+(S.notes[i].indexOf(n)>=0?n:'')+'</i>';}).join('')+'</span>':'');
        return '<button type="button" class="'+cls+'" data-sdc="'+i+'">'+inner+'</button>';}).join('')+'</div>'+
      '<div class="sd-tools"><button type="button" data-sd="undo">'+ms('undo')+'<span>Undo</span></button><button type="button" data-sd="erase">'+ms('ink_eraser')+'<span>Erase</span></button><button type="button" data-sd="notes" class="'+(S.noteMode?'on':'')+'">'+ms('edit_note')+'<span>Notes '+(S.noteMode?'on':'off')+'</span></button><button type="button" data-sd="hint">'+ms('lightbulb')+'<span>Hint</span></button></div>'+
      '<div class="sd-pad">'+[1,2,3,4,5,6,7,8,9].map(function(n){return '<button type="button" data-sdn="'+n+'"'+((counts[n]||0)>=9?' class="full"':'')+'>'+n+'</button>';}).join('')+'</div></div>';
  }
  S.hist=S.hist||[];
  function put(n){var i=S.sel;if(i<0||S.puz[i])return;S.hist.push([i,S.cur[i],S.notes[i].slice()]);if(S.hist.length>200)S.hist.shift();
    if(S.noteMode){if(S.cur[i])return;var k=S.notes[i].indexOf(n);if(k>=0)S.notes[i].splice(k,1);else S.notes[i].push(n);}
    else{S.cur[i]=S.cur[i]===n?0:n;S.notes[i]=[];if(S.cur[i]&&S.cur[i]!==S.sol[i]){S.mist++;buzz();}
      else if(S.cur[i]){var r=Math.floor(i/9),c=i%9,br=r-r%3,bc=c-c%3;for(var j=0;j<81;j++){var rj=Math.floor(j/9),cj=j%9;if(rj===r||cj===c||(rj-rj%3===br&&cj-cj%3===bc)){var q=S.notes[j].indexOf(n);if(q>=0)S.notes[j].splice(q,1);}}}}
    save();draw();if(done())win();}
  function save(){sv('save_sudoku',S);}
  function win(){stopTimer();recordWin('sudoku',S.diff,S.secs);sv('save_sudoku',null);
    ROOT.querySelector('.sd-wrap').insertAdjacentHTML('beforeend','<div class="gm-over win"><b>Solved!</b><p>'+fmt(S.secs)+' · '+S.mist+' mistake'+(S.mist===1?'':'s')+'</p><button type="button" class="gm-btn" data-sd="new">New puzzle</button></div>');}
  ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;
    if(t.dataset.sdc!=null){S.sel=+t.dataset.sdc;draw();return;}
    if(t.dataset.sdn){put(+t.dataset.sdn);return;}
    var a=t.dataset.sd;
    if(a==='notes'){S.noteMode=!S.noteMode;save();draw();}
    else if(a==='erase'){var i=S.sel;if(i>=0&&!S.puz[i]){S.hist.push([i,S.cur[i],S.notes[i].slice()]);S.cur[i]=0;S.notes[i]=[];save();draw();}}
    else if(a==='undo'){var h=S.hist.pop();if(h){S.cur[h[0]]=h[1];S.notes[h[0]]=h[2];S.sel=h[0];save();draw();}}
    else if(a==='hint'){var i2=S.sel;if(i2<0||S.puz[i2]||S.cur[i2]===S.sol[i2]){for(var j=0;j<81;j++)if(S.cur[j]!==S.sol[j]){i2=j;break;}}
      if(i2>=0&&S.cur[i2]!==S.sol[i2]){S.cur[i2]=S.sol[i2];S.notes[i2]=[];S.hints++;S.sel=i2;save();draw();if(done())win();}}
    else if(a==='new'){if(S&&!done()&&!confirm('Start a new puzzle? This one will be lost.'))return;stopTimer();sv('save_sudoku',null);sudoku(null);}
    else common(t);};
  ROOT.onkeydown=null;
  document.onkeydown=function(ev){if(!keysOn()||!ROOT.querySelector('.sd-board'))return;var k=ev.key;
    if(/^[1-9]$/.test(k)){put(+k);ev.preventDefault();}
    else if(k==='Backspace'||k==='Delete'||k==='0'){var e=ROOT.querySelector('[data-sd="erase"]');e&&e.click();ev.preventDefault();}
    else if(/^Arrow/.test(k)&&S.sel>=0){var r=Math.floor(S.sel/9),c=S.sel%9;if(k==='ArrowUp')r=(r+8)%9;if(k==='ArrowDown')r=(r+1)%9;if(k==='ArrowLeft')c=(c+8)%9;if(k==='ArrowRight')c=(c+1)%9;S.sel=r*9+c;draw();ev.preventDefault();}
    else if(k==='n'||k==='N'){S.noteMode=!S.noteMode;draw();}};
  draw();stopTimer();TIMER=setInterval(function(){if(document.hidden||!ROOT.offsetParent||!ROOT.querySelector('.sd-board')||ROOT.querySelector('.gm-over'))return;S.secs++;var t=document.getElementById('gmTime');if(t)t.textContent=fmt(S.secs);if(S.secs%10===0)save();},1000);
}

/* ================= WORD SEARCH ================= */
var WS_THEMES={
 'Real Estate':['MORTGAGE','ESCROW','CLOSING','LISTING','APPRAISAL','INSPECTION','EQUITY','BROKER','DEED','TITLE','OFFER','CONTRACT','BUYER','SELLER','OPENHOUSE','COMMISSION','DOWNPAYMENT','REFINANCE','CONDO','COLONIAL','RANCH','SURVEY','LENDER','APPRAISER'],
 'Long Island':['COMMACK','HUNTINGTON','DIXHILLS','FARMINGDALE','MONTAUK','BABYLON','SMITHTOWN','ISLIP','JONESBEACH','HAMPTONS','NASSAU','SUFFOLK','MELVILLE','PATCHOGUE','NORTHPORT','GREATNECK','GARDENCITY','OYSTERBAY','RIVERHEAD','LEVITTOWN','BAYSHORE','SAYVILLE'],
 'Sports':['TOUCHDOWN','HOMERUN','SLAMDUNK','HATTRICK','PENALTY','QUARTERBACK','PITCHER','GOALIE','REFEREE','STADIUM','PLAYOFFS','CHAMPION','INNING','OVERTIME','FIELDGOAL','REBOUND','STRIKEOUT','POWERPLAY','DRAFT','ROOKIE','COACH','HALFTIME'],
 'Leadership':['VISION','PURPOSE','COURAGE','INTEGRITY','MINDSET','MOMENTUM','ACCOUNTABLE','MENTOR','INFLUENCE','GROWTH','RESILIENCE','FOCUS','DISCIPLINE','HUMILITY','TRUST','EMPATHY','CLARITY','IMPACT','LEGACY','SERVICE','HOPE','INSPIRE'],
 'Around the House':['KITCHEN','BEDROOM','BASEMENT','GARAGE','PATIO','FIREPLACE','DRIVEWAY','ATTIC','PANTRY','HALLWAY','STAIRCASE','CLOSET','LAUNDRY','BACKYARD','PORCH','CHIMNEY','SKYLIGHT','FOYER','DECK','GUTTER','SHUTTERS','DORMER'],
 'Holidays':['SNOWFLAKE','REINDEER','MISTLETOE','GARLAND','CANDLE','COCOA','SLEIGH','WREATH','ORNAMENT','STOCKING','GINGERBREAD','CAROLS','TINSEL','MENORAH','DREIDEL','LATKES','PRESENTS','NEWYEAR','CONFETTI','SNOWMAN','HOLLY','EGGNOG']
};
function wsGen(theme,size){
  size=size||(window.innerWidth<600?12:14);
  var pool=shuffle(WS_THEMES[theme].filter(function(w){return w.length<=size;}).slice()),words=[],g=[],i,j;
  for(i=0;i<size;i++){g.push([]);for(j=0;j<size;j++)g[i].push('');}
  var dirs=[[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]],want=size<13?12:15,pos={};
  var DW=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,1],[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1],[1,-1]]; // diagonals twice as likely
  for(var w=0;w<pool.length&&words.length<want;w++){var word=pool[w],ok=false;
    for(var t=0;t<300&&!ok;t++){var d=words.length<2?dirs[rnd(2)]:DW[rnd(DW.length)],r=rnd(size),c=rnd(size),er=r+d[0]*(word.length-1),ec=c+d[1]*(word.length-1);
      if(er<0||er>=size||ec<0||ec>=size)continue;var fit=true;
      for(var k=0;k<word.length;k++){var ch=g[r+d[0]*k][c+d[1]*k];if(ch&&ch!==word[k]){fit=false;break;}}
      if(!fit)continue;for(k=0;k<word.length;k++)g[r+d[0]*k][c+d[1]*k]=word[k];words.push(word);pos[word]=[r,c,er,ec];ok=true;}}
  // decoys: short starts of the hidden words, so near-misses show up around the board
  var dec=words.slice(),dn=0;for(var q=0;q<60&&dn<Math.round(size*0.9);q++){var src=dec[rnd(dec.length)],len=Math.min(3+rnd(2),src.length-2),frag=src.slice(0,len);if(frag.length<3)continue;
    var d2=dirs[rnd(8)],r2=rnd(size),c2=rnd(size),ok2=true;for(var k2=0;k2<frag.length;k2++){var rr=r2+d2[0]*k2,cc=c2+d2[1]*k2;if(rr<0||rr>=size||cc<0||cc>=size||g[rr][cc]){ok2=false;break;}}
    if(ok2){for(k2=0;k2<frag.length;k2++)g[r2+d2[0]*k2][c2+d2[1]*k2]=frag[k2];dn++;}}
  // filler drawn from the same letters as the hidden words, so nothing stands out
  var A=words.join('')+'ESTRANIOL';for(i=0;i<size;i++)for(j=0;j<size;j++)if(!g[i][j])g[i][j]=A[rnd(A.length)];
  return {theme:theme,size:size,g:g,words:words.sort(),pos:pos,found:[],secs:0};
}
function words(st){
  var S=st||ld('save_words',null);
  if(!S){ROOT.innerHTML=bar('Word Search')+'<div class="gm-pick"><p>Pick a theme</p>'+Object.keys(WS_THEMES).map(function(t){return '<button type="button" class="gm-btn wide" data-wsnew="'+esc(t)+'">'+esc(t)+'</button>';}).join('')+'</div>';
    ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;if(t.dataset.wsnew){var g=wsGen(t.dataset.wsnew);recordPlay('words');sv('save_words',g);words(g);}else common(t);};return;}
  var drag=null;
  function draw(){
    ROOT.innerHTML=bar('Word Search · '+esc(S.theme),'<span class="gm-time" id="gmTime">'+fmt(S.secs)+'</span><button type="button" class="gm-ib" data-ws="new" title="New puzzle">'+ms('add_box')+'</button>')+
      '<div class="gm-sub">'+S.found.length+' of '+S.words.length+' found · drag across a word</div><div class="ws-wrap"><div class="ws-board" style="grid-template-columns:repeat('+S.size+',1fr)">'+
      S.g.map(function(row,r){return row.map(function(ch,c){return '<span class="ws-c" data-r="'+r+'" data-c="'+c+'">'+ch+'</span>';}).join('');}).join('')+'<svg class="ws-svg" viewBox="0 0 '+S.size+' '+S.size+'" preserveAspectRatio="none"></svg></div>'+
      '<div class="ws-list">'+S.words.map(function(w){return '<span class="'+(S.found.indexOf(w)>=0?'got':'')+'">'+w+'</span>';}).join('')+'</div></div>';
    lines();
  }
  var COLS=['#f3c969','#9fd3c7','#f4a6a6','#b8c4f5','#c9e4a6','#f0b6e0','#ffd59e','#a6e3f0'];
  function lines(extra){var svg=ROOT.querySelector('.ws-svg');if(!svg)return;var h='';
    S.found.forEach(function(w,i){var p=S.pos[w];h+='<line x1="'+(p[1]+.5)+'" y1="'+(p[0]+.5)+'" x2="'+(p[3]+.5)+'" y2="'+(p[2]+.5)+'" stroke="'+COLS[i%COLS.length]+'" stroke-width=".78" stroke-linecap="round" opacity=".75"/>';});
    if(extra)h+='<line x1="'+(extra[1]+.5)+'" y1="'+(extra[0]+.5)+'" x2="'+(extra[3]+.5)+'" y2="'+(extra[2]+.5)+'" stroke="#0b1f4d" stroke-width=".7" stroke-linecap="round" opacity=".28"/>';
    svg.innerHTML=h;}
  function cellAt(x,y){var b=ROOT.querySelector('.ws-board');if(!b)return null;var R=b.getBoundingClientRect(),P=8,c=Math.floor((x-R.left-P)/(R.width-2*P)*S.size),r=Math.floor((y-R.top-P)/(R.height-2*P)*S.size);if(r<0||c<0||r>=S.size||c>=S.size)return null;return [r,c];}
  function snap(a,b){var dr=b[0]-a[0],dc=b[1]-a[1],adr=Math.abs(dr),adc=Math.abs(dc);
    if(adr&&adc&&adr!==adc){if(adr>adc*2)dc=0;else if(adc>adr*2)dr=0;else{var m=Math.max(adr,adc);dr=Math.sign(dr)*m;dc=Math.sign(dc)*m;}}
    var r2=a[0]+dr,c2=a[1]+dc;r2=Math.max(0,Math.min(S.size-1,r2));c2=Math.max(0,Math.min(S.size-1,c2));
    if(dr&&dc){var k=Math.min(Math.abs(r2-a[0]),Math.abs(c2-a[1]));r2=a[0]+Math.sign(dr)*k;c2=a[1]+Math.sign(dc)*k;}
    return [a[0],a[1],r2,c2];}
  function wordOf(l){var dr=Math.sign(l[2]-l[0]),dc=Math.sign(l[3]-l[1]),n=Math.max(Math.abs(l[2]-l[0]),Math.abs(l[3]-l[1]))+1,s='';for(var k=0;k<n;k++)s+=S.g[l[0]+dr*k][l[1]+dc*k];return s;}
  ROOT.onpointerdown=function(ev){var b=ev.target.closest('.ws-board');if(!b)return;var c=cellAt(ev.clientX,ev.clientY);if(!c)return;drag={a:c,l:[c[0],c[1],c[0],c[1]]};ev.preventDefault();try{b.setPointerCapture(ev.pointerId);}catch(e){}lines(drag.l);};
  ROOT.onpointermove=function(ev){if(!drag)return;var c=cellAt(ev.clientX,ev.clientY);if(!c)return;drag.l=snap(drag.a,c);lines(drag.l);};
  ROOT.onpointerup=function(){if(!drag)return;var l=drag.l;drag=null;var w=wordOf(l),rw=w.split('').reverse().join('');
    var hit=S.words.filter(function(x){return S.found.indexOf(x)<0&&(x===w||x===rw);})[0];
    if(hit){S.found.push(hit);S.pos[hit]=(hit===w)?l:[l[2],l[3],l[0],l[1]];buzz();sv('save_words',S);draw();
      if(S.found.length===S.words.length){stopTimer();recordWin('words',S.theme,S.secs);sv('save_words',null);
        ROOT.querySelector('.ws-wrap').insertAdjacentHTML('beforeend','<div class="gm-over win"><b>All '+S.words.length+' words found!</b><p>'+fmt(S.secs)+'</p><button type="button" class="gm-btn" data-ws="new">New puzzle</button></div>');}}
    else lines();};
  ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;if(t.dataset.ws==='new'){stopTimer();sv('save_words',null);words(null);}else common(t);};
  draw();stopTimer();TIMER=setInterval(function(){if(document.hidden||!ROOT.offsetParent||!ROOT.querySelector('.ws-board')||ROOT.querySelector('.gm-over'))return;S.secs++;var t=document.getElementById('gmTime');if(t)t.textContent=fmt(S.secs);if(S.secs%10===0)sv('save_words',S);},1000);
}

/* ================= SOLITAIRE (Klondike) ================= */
var SUITS=['s','h','d','c'],SYM={s:'♠',h:'♥',d:'♦',c:'♣'},RK=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
function red(c){return c.s==='h'||c.s==='d';}
function klDeal(draw3){var deck=[];SUITS.forEach(function(s){for(var r=1;r<=13;r++)deck.push({s:s,r:r,up:false});});shuffle(deck);
  var tab=[];for(var i=0;i<7;i++){tab.push([]);for(var j=0;j<=i;j++){var c=deck.pop();c.up=(j===i);tab[i].push(c);}}
  return {tab:tab,stock:deck,waste:[],found:[[],[],[],[]],draw3:!!draw3,moves:0,secs:0,hist:[]};}
function solitaire(st){
  var S=st||ld('save_solitaire',null);
  if(!S){S=klDeal(ld('sol_draw3',false));recordPlay('solitaire');}
  var sel=null;
  function save(){var h=S.hist;S.hist=h.slice(-60);sv('save_solitaire',S);}
  function snap(){S.hist.push(JSON.stringify({tab:S.tab,stock:S.stock,waste:S.waste,found:S.found,moves:S.moves}));if(S.hist.length>60)S.hist.shift();}
  function card(c,attrs){if(!c.up)return '<span class="sl-card back" '+(attrs||'')+'></span>';
    return '<span class="sl-card '+(red(c)?'red':'blk')+'" '+(attrs||'')+'><i>'+RK[c.r]+'<em>'+SYM[c.s]+'</em></i><b>'+SYM[c.s]+'</b></span>';}
  function canFound(c,fi){var f=S.found[fi];if(!f.length)return c.r===1;var t=f[f.length-1];return t.s===c.s&&c.r===t.r+1;}
  function canTab(c,ti){var t=S.tab[ti];if(!t.length)return c.r===13;var top=t[t.length-1];return top.up&&red(top)!==red(c)&&c.r===top.r-1;}
  function draw(){
    var h=bar('Solitaire','<span class="gm-time" id="gmTime">'+fmt(S.secs)+'</span><button type="button" class="gm-ib" data-sl="undo" title="Undo">'+ms('undo')+'</button><button type="button" class="gm-ib" data-sl="menu" title="Game options">'+ms('more_vert')+'</button>')+
      '<div class="gm-sub">Moves: '+S.moves+' · '+(S.draw3?'Draw 3':'Draw 1')+' · tap a card to move it</div><div class="sl-wrap"><div class="sl-top">'+
      '<span class="sl-slot" data-sl="stock">'+(S.stock.length?'<span class="sl-card back"></span><small>'+S.stock.length+'</small>':ms('refresh'))+'</span>'+
      '<span class="sl-slot waste">'+(function(){var w=S.waste,n=S.draw3?Math.min(3,w.length):Math.min(1,w.length),o='';for(var k=w.length-n;k<w.length;k++){var isTop=k===w.length-1;o+='<span class="sl-fan" style="--i:'+(k-(w.length-n))+'">'+card(w[k],isTop?'data-src="w"':'')+'</span>';}return o;})()+'</span><span class="sl-gap"></span>'+
      S.found.map(function(f,i){return '<span class="sl-slot fd" data-dst="f'+i+'">'+(f.length?card(f[f.length-1],'data-src="f'+i+'"'):'<span class="sl-ph">A</span>')+'</span>';}).join('')+'</div><div class="sl-tab">'+
      S.tab.map(function(col,ci){return '<div class="sl-col" data-dst="t'+ci+'">'+(col.length?col.map(function(c,k){return '<span class="sl-in'+(c.up?'':' dn')+'">'+card(c,c.up?'data-src="t'+ci+':'+k+'"':'')+'</span>';}).join(''):'<span class="sl-ph">K</span>')+'</div>';}).join('')+'</div></div>';
    ROOT.innerHTML=h;
    if(sel){var e=ROOT.querySelector('[data-src="'+sel+'"]');if(e)e.classList.add('sel');}
  }
  function pick(src){ // returns {cards, from}
    if(src==='w')return {cards:S.waste.slice(-1),from:'w'};
    if(src[0]==='f'){var f=S.found[+src[1]];return {cards:f.slice(-1),from:src};}
    var p=src.slice(1).split(':'),ci=+p[0],k=+p[1];return {cards:S.tab[ci].slice(k),from:src,ci:ci,k:k};}
  function remove(src){if(src==='w')S.waste.pop();else if(src[0]==='f')S.found[+src[1]].pop();else{var p=src.slice(1).split(':'),ci=+p[0],k=+p[1];S.tab[ci].splice(k);var t=S.tab[ci];if(t.length&&!t[t.length-1].up){t[t.length-1].up=true;}}}
  function moveTo(src,dst){var P=pick(src),c=P.cards[0];if(!c)return false;
    if(dst[0]==='f'){if(P.cards.length!==1||!canFound(c,+dst[1]))return false;snap();remove(src);S.found[+dst[1]].push(c);}
    else{var ti=+dst[1];if(src[0]==='t'&&+src.slice(1).split(':')[0]===ti)return false;if(!canTab(c,ti))return false;snap();remove(src);P.cards.forEach(function(x){S.tab[ti].push(x);});}
    S.moves++;return true;}
  function auto(src){if(src[0]==='f')return false;var P=pick(src),c=P.cards[0];if(!c)return false;
    if(P.cards.length===1)for(var i=0;i<4;i++)if(canFound(c,i))return moveTo(src,'f'+i);
    if(src[0]==='t'&&P.k>0){var par=S.tab[P.ci][P.k-1];if(par.up&&red(par)!==red(c)&&par.r===c.r+1)return false;} // already sitting on a good card: moving it gains nothing
    var order=[0,1,2,3,4,5,6].filter(function(i){return S.tab[i].length;}).concat([0,1,2,3,4,5,6].filter(function(i){return !S.tab[i].length;}));
    for(var j=0;j<order.length;j++){var ti=order[j];if(src[0]==='t'&&+src.slice(1).split(':')[0]===ti)continue;
      if(c.r===13&&!S.tab[ti].length&&src[0]==='t'&&P.k===0)continue; // king already at bottom of a column
      if(canTab(c,ti))return moveTo(src,'t'+ti);}
    return false;}
  function won(){return S.found.every(function(f){return f.length===13;});}
  function canAutoFinish(){return !S.stock.length&&!S.waste.length&&S.tab.every(function(col){return col.every(function(c){return c.up;});});}
  function after(){save();draw();
    if(won()){stopTimer();recordWin('solitaire',S.draw3?'d3':'d1',S.secs);sv('save_solitaire',null);
      ROOT.querySelector('.sl-wrap').insertAdjacentHTML('beforeend','<div class="gm-over win"><b>You won!</b><p>'+fmt(S.secs)+' · '+S.moves+' moves</p><button type="button" class="gm-btn" data-sl="new">Deal again</button></div>');}
    else if(canAutoFinish()&&!ROOT.querySelector('.sl-fin'))ROOT.querySelector('.gm-sub').insertAdjacentHTML('beforeend',' · <button type="button" class="gm-link sl-fin" data-sl="finish">Finish it for me</button>');}
  function finish(){var step=function(){if(won()){after();return;}var moved=false;
      for(var i=0;i<7&&!moved;i++){var col=S.tab[i];if(!col.length)continue;var src='t'+i+':'+(col.length-1);for(var f=0;f<4;f++)if(canFound(col[col.length-1],f)){moveTo(src,'f'+f);moved=true;break;}}
      draw();if(moved)setTimeout(step,70);else after();};step();}
  ROOT.onclick=function(ev){var t=ev.target.closest('[data-src],[data-dst],[data-sl],button');if(!t)return;
    var a=t.dataset.sl;
    if(a==='stock'){snap();if(S.stock.length){var n=S.draw3?3:1;for(var k=0;k<n&&S.stock.length;k++){var c=S.stock.pop();c.up=true;S.waste.push(c);}}else{S.stock=S.waste.reverse().map(function(c){c.up=false;return c;});S.waste=[];}S.moves++;sel=null;after();return;}
    if(a==='undo'){var h=S.hist.pop();if(h){var o=JSON.parse(h);S.tab=o.tab;S.stock=o.stock;S.waste=o.waste;S.found=o.found;S.moves=o.moves;sel=null;save();draw();}return;}
    if(a==='finish'){finish();return;}
    if(a==='new'){stopTimer();sv('save_solitaire',null);S=klDeal(ld('sol_draw3',false));recordPlay('solitaire');sel=null;save();draw();startT();return;}
    if(a==='menu'){var m=ROOT.querySelector('.sl-menu');if(m){m.remove();return;}ROOT.querySelector('.gm-bar').insertAdjacentHTML('afterend','<div class="sl-menu"><button type="button" data-sl="new">'+ms('playing_cards')+'New deal</button><button type="button" data-sl="d1"'+(S.draw3?'':' class="on"')+'>Draw 1 (easier)</button><button type="button" data-sl="d3"'+(S.draw3?' class="on"':'')+'>Draw 3 (classic)</button></div>');return;}
    if(a==='d1'||a==='d3'){var want=a==='d3';sv('sol_draw3',want);if(want!==S.draw3){if(S.moves&&!confirm('Switch and start a new deal?'))return;S=klDeal(want);recordPlay('solitaire');save();}draw();return;}
    if(t.dataset.src){var src=t.dataset.src;
      if(sel&&sel!==src){var dst=src[0]==='f'?src.slice(0,2):(src[0]==='t'?'t'+src.slice(1).split(':')[0]:null);if(dst&&moveTo(sel,dst)){sel=null;after();return;}}
      if(sel===src){sel=null;draw();return;}
      if(auto(src)){sel=null;after();return;}
      sel=src;buzz();draw();return;}
    if(t.dataset.dst&&sel){if(moveTo(sel,t.dataset.dst.slice(0,2))){sel=null;after();}else{sel=null;draw();}return;}
    if(t.tagName==='BUTTON')common(t);};
  function startT(){stopTimer();TIMER=setInterval(function(){if(document.hidden||!ROOT.offsetParent||!ROOT.querySelector('.sl-wrap')||ROOT.querySelector('.gm-over'))return;S.secs++;var e=document.getElementById('gmTime');if(e)e.textContent=fmt(S.secs);if(S.secs%15===0)save();},1000);}
  save();draw();startT();
}

/* ================= shared: on-screen keyboard + lazy data ================= */
function needScript(src,test){return new Promise(function(res,rej){if(test())return res();var sc=document.createElement('script');sc.src=src;sc.onload=function(){test()?res():rej();};sc.onerror=rej;document.head.appendChild(sc);});}
function kbd(states){var rows=['QWERTYUIOP','ASDFGHJKL','+ZXCVBNM-'];
  return '<div class="gk">'+rows.map(function(r){return '<div class="gk-r">'+r.split('').map(function(k){
    if(k==='+')return '<button type="button" class="gk-k wide" data-key="Enter">Enter</button>';
    if(k==='-')return '<button type="button" class="gk-k wide" data-key="Backspace" aria-label="Delete">'+ms('backspace')+'</button>';
    return '<button type="button" class="gk-k '+((states&&states[k])||'')+'" data-key="'+k+'">'+k+'</button>';}).join('')+'</div>';}).join('')+'</div>';}

/* ================= WORD GUESS (Wordle-style) ================= */
function dayIdx(){var d=new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,11,19))/864e5);}
function wordle(){
  ROOT.innerHTML=bar('Word Guess')+'<div class="gm-sub">Loading words…</div>';
  needScript('/hub/words5.js?v='+(window.GMV||'1'),function(){return !!window.WL_ANS||typeof WL_ANS!=='undefined';}).then(function(){
    var A=window.WL_ANS||WL_ANS,OK=new Set((window.WL_OK||WL_OK).split(' '));A.forEach(function(w){OK.add(w);});
    var S=ld('save_wordle',null),today=dayIdx();
    if(S&&S.mode==='daily'&&S.day!==today)S=null;
    if(!S)return pick();play();
    function pick(){var st=stats('wordle'),dDone=ld('wordle_daily_done',-1)===today;
      ROOT.innerHTML=bar('Word Guess')+'<div class="gm-pick"><p>Guess the 5-letter word in 6 tries.<br><span style="font-weight:500">Green = right spot · Gold = in the word, wrong spot · Gray = not in the word</span></p>'+
        '<button type="button" class="gm-btn wide" data-wl="daily">Today\'s word'+(dDone?'<small>Done ✓</small>':'<small>Same word for everyone today</small>')+'</button>'+
        '<button type="button" class="gm-btn wide" data-wl="free">Unlimited<small>A new word every game</small></button>'+
        '<div class="wl-stats">'+wlStatsHtml()+'</div></div>';
      ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;
        if(t.dataset.wl==='daily'){if(dDone){toast('You already played today\'s word. Try Unlimited.');return;}S=newGame('daily');play();}
        else if(t.dataset.wl==='free'){S=newGame('free');play();}else common(t);};}
    function newGame(mode){var ans=mode==='daily'?A[((today%A.length)+A.length)%A.length]:A[rnd(A.length)];recordPlay('wordle');var g={mode:mode,day:today,ans:ans,rows:[],cur:''};sv('save_wordle',g);return g;}
    function score(g,ans){var res=[0,0,0,0,0],cnt={},i;for(i=0;i<5;i++){if(g[i]===ans[i])res[i]=2;else cnt[ans[i]]=(cnt[ans[i]]||0)+1;}
      for(i=0;i<5;i++)if(res[i]!==2&&cnt[g[i]]){res[i]=1;cnt[g[i]]--;}return res;}
    function keyStates(){var k={};S.rows.forEach(function(w){var sc=score(w,S.ans);for(var i=0;i<5;i++){var L=w[i].toUpperCase(),v=['no','in','ok'][sc[i]];if(k[L]==='ok')continue;if(k[L]==='in'&&v==='no')continue;k[L]=v;}});return k;}
    function done(){return S.rows.length&&(S.rows[S.rows.length-1]===S.ans||S.rows.length>=6);}
    function draw(){
      var h=bar('Word Guess · '+(S.mode==='daily'?'Today':'Unlimited'),'<button type="button" class="gm-ib" data-wl="menu" title="Modes and stats">'+ms('leaderboard')+'</button>')+'<div class="wl-wrap"><div class="wl-board">';
      for(var r=0;r<6;r++){var w=S.rows[r],cur=r===S.rows.length?S.cur:'';var sc=w?score(w,S.ans):null;h+='<div class="wl-row'+(r===S.rows.length&&S.shake?' shake':'')+'">';
        for(var c=0;c<5;c++){var L=w?w[c]:(cur[c]||'');h+='<span class="wl-t'+(sc?' '+['no','in','ok'][sc[c]]:(L?' fill':''))+'"'+(sc?' style="animation-delay:'+(c*90)+'ms"':'')+'>'+(L?L.toUpperCase():'')+'</span>';}h+='</div>';}
      h+='</div>'+kbd(keyStates())+'</div>';ROOT.innerHTML=h;S.shake=0;
      if(done())finish();}
    function finish(){var won=S.rows[S.rows.length-1]===S.ans;if(!S.recorded){S.recorded=1;var st=ld('wordle_meta',{streak:0,max:0,dist:[0,0,0,0,0,0]});
        if(won){st.streak++;st.max=Math.max(st.max,st.streak);st.dist[S.rows.length-1]++;recordWin('wordle',null,null);}else st.streak=0;sv('wordle_meta',st);if(S.mode==='daily')sv('wordle_daily_done',today);sv('save_wordle',S);}
      var grid=S.rows.map(function(w){return score(w,S.ans).map(function(x){return ['⬜','🟨','🟩'][x];}).join('');}).join('\n');
      ROOT.querySelector('.wl-wrap').insertAdjacentHTML('beforeend','<div class="gm-over'+(won?' win':'')+'"><b>'+(won?['Genius!','Magnificent!','Impressive!','Splendid!','Great!','Phew!'][S.rows.length-1]:'The word was '+S.ans.toUpperCase())+'</b><p>'+(won?'Solved in '+S.rows.length+'/6':'Better luck next time')+'</p>'+wlStatsHtml()+
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button type="button" class="gm-btn" data-wl="free">Play Unlimited</button><button type="button" class="gm-btn ghost" data-wl="copy">Copy result</button></div></div>');
      S._grid='Word Guess '+(S.mode==='daily'?'#'+Math.max(1,today+1):'')+' '+(won?S.rows.length:'X')+'/6\n\n'+grid;}
    function key(k){if(done())return;if(k==='Enter'){if(S.cur.length<5){S.shake=1;toast('Not enough letters');draw();return;}
        if(!OK.has(S.cur)){S.shake=1;toast('Not in word list');buzz();draw();return;}S.rows.push(S.cur);S.cur='';sv('save_wordle',S);draw();return;}
      if(k==='Backspace'){S.cur=S.cur.slice(0,-1);draw();return;}if(/^[a-z]$/i.test(k)&&S.cur.length<5){S.cur+=k.toLowerCase();draw();}}
    function play(){ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;
        if(t.dataset.key){key(t.dataset.key);return;}
        if(t.dataset.wl==='menu'){pick();return;}
        if(t.dataset.wl==='free'){S=newGame('free');play();return;}
        if(t.dataset.wl==='copy'){try{navigator.clipboard.writeText(S._grid);toast('Result copied');}catch(e){}return;}
        common(t);};
      document.onkeydown=function(ev){if(!keysOn()||!ROOT.querySelector('.wl-board')||ev.metaKey||ev.ctrlKey||ev.altKey)return;if(ev.key==='Enter'||ev.key==='Backspace'||/^[a-z]$/i.test(ev.key)){ev.preventDefault();key(ev.key);}};
      draw();}
  }).catch(function(){ROOT.innerHTML=bar('Word Guess')+'<div class="empty">Couldn\'t load the word list. Check your connection and try again.</div>';ROOT.onclick=function(ev){var t=ev.target.closest('button');if(t)common(t);};});
}
function wlStatsHtml(){var s=stats('wordle'),m=ld('wordle_meta',{streak:0,max:0,dist:[0,0,0,0,0,0]}),mx=Math.max.apply(null,m.dist.concat([1]));
  return '<div class="wl-st"><span><b>'+s.played+'</b>Played</span><span><b>'+(s.played?Math.round(s.won/s.played*100):0)+'%</b>Won</span><span><b>'+m.streak+'</b>Streak</span><span><b>'+m.max+'</b>Best</span></div>'+
    '<div class="wl-dist">'+m.dist.map(function(n,i){return '<div><i>'+(i+1)+'</i><span style="width:'+Math.max(8,Math.round(n/mx*100))+'%">'+n+'</span></div>';}).join('')+'</div>';}

/* ================= CROSSWORD ================= */
function xwParse(theme){var B=window.XW_BANK,out=[],seen={};var themes=theme==='Mix'?Object.keys(B):[theme];
  themes.forEach(function(t){B[t].split('\n').forEach(function(l){var p=l.split('|');if(p.length<2)return;var w=p[0].trim().toUpperCase().replace(/[^A-Z]/g,'');if(w.length<3||seen[w])return;seen[w]=1;out.push({w:w,c:p.slice(1).join('|').trim()});});});
  if(theme!=='Mix'&&theme!=='Everyday'){B['Everyday'].split('\n').forEach(function(l){var p=l.split('|');var w=(p[0]||'').trim().toUpperCase();if(w.length>=3&&w.length<=6&&!seen[w]){seen[w]=1;out.push({w:w,c:p[1],filler:1});}});}
  return out;}
function xwBuild(bank,want,maxDim){
  var best=null;
  for(var attempt=0;attempt<40;attempt++){
    var pool=shuffle(bank.filter(function(e){return e.w.length<=maxDim;}).slice());
    var themed=pool.filter(function(e){return !e.filler;}),filler=pool.filter(function(e){return e.filler;});
    pool=themed.concat(filler);
    var G={},P=[],minR=0,maxR=0,minC=0,maxC=0;
    var get=function(r,c){return G[r+','+c];};
    var first=pool.filter(function(e){return e.w.length>=5&&e.w.length<=Math.min(maxDim,9);})[0]||pool[0];
    var fits=function(w,r,c,dir){var dr=dir==='d'?1:0,dc=dir==='a'?1:0,x=0;
      var R0=Math.min(minR,r),R1=Math.max(maxR,r+dr*(w.length-1)),C0=Math.min(minC,c),C1=Math.max(maxC,c+dc*(w.length-1));
      if(P.length&&(R1-R0+1>maxDim||C1-C0+1>maxDim))return -1;
      if(get(r-dr,c-dc)||get(r+dr*w.length,c+dc*w.length))return -1;
      for(var i=0;i<w.length;i++){var rr=r+dr*i,cc=c+dc*i,e=get(rr,cc);
        if(e){if(e.ch!==w[i]||e[dir])return -1;x++;}
        else{if(get(rr+dc,cc+dr)||get(rr-dc,cc-dr))return -1;}}
      return x;};
    var put=function(e,r,c,dir){var dr=dir==='d'?1:0,dc=dir==='a'?1:0;for(var i=0;i<e.w.length;i++){var k=(r+dr*i)+','+(c+dc*i);G[k]=G[k]||{ch:e.w[i]};G[k][dir]=1;}
      P.push({w:e.w,c:e.c,r:r,col:c,dir:dir});minR=Math.min(minR,r);maxR=Math.max(maxR,r+dr*(e.w.length-1));minC=Math.min(minC,c);maxC=Math.max(maxC,c+dc*(e.w.length-1));};
    put(first,0,0,'a');var inter=0;
    for(var pass=0;pass<2;pass++)for(var k=0;k<pool.length&&P.length<want;k++){var e=pool[k];if(P.some(function(p){return p.w===e.w;}))continue;
      var cands=[];
      Object.keys(G).forEach(function(key){var cell=G[key],pr=+key.split(',')[0],pc=+key.split(',')[1];
        for(var i=0;i<e.w.length;i++){if(e.w[i]!==cell.ch)continue;
          ['a','d'].forEach(function(dir){if(cell[dir])return;var r=dir==='d'?pr-i:pr,c=dir==='a'?pc-i:pc,x=fits(e.w,r,c,dir);if(x>0)cands.push({r:r,c:c,dir:dir,x:x});});}});
      if(!cands.length)continue;cands.sort(function(a,b){return b.x-a.x||Math.random()-.5;});var ch=cands[0];inter+=ch.x;put(e,ch.r,ch.c,ch.dir);}
    var area=(maxR-minR+1)*(maxC-minC+1),score=P.length*12+inter*3-area*.15;
    if(!best||score>best.score)best={score:score,P:P,minR:minR,minC:minC,rows:maxR-minR+1,cols:maxC-minC+1};
    if(P.length>=want&&attempt>8)break;}
  var P2=best.P.map(function(p){return {w:p.w,c:p.c,r:p.r-best.minR,col:p.col-best.minC,dir:p.dir};});
  // number the starts
  var starts={};P2.forEach(function(p){starts[p.r+','+p.col]=1;});
  var keys=Object.keys(starts).sort(function(a,b){var x=a.split(',').map(Number),y=b.split(',').map(Number);return x[0]-y[0]||x[1]-y[1];});
  var num={};keys.forEach(function(k,i){num[k]=i+1;});P2.forEach(function(p){p.n=num[p.r+','+p.col];});
  P2.sort(function(a,b){return a.n-b.n;});
  var sol=[];for(var r=0;r<best.rows;r++){sol.push([]);for(var c=0;c<best.cols;c++)sol[r].push('');}
  P2.forEach(function(p){for(var i=0;i<p.w.length;i++){var rr=p.r+(p.dir==='d'?i:0),cc=p.col+(p.dir==='a'?i:0);sol[rr][cc]=p.w[i];}});
  return {rows:best.rows,cols:best.cols,sol:sol,P:P2,num:num};}
function crossword(){
  ROOT.innerHTML=bar('Crossword')+'<div class="gm-sub">Loading clues…</div>';
  needScript('/hub/xwclues.js?v='+(window.GMV||'1'),function(){return !!window.XW_BANK;}).then(function(){
    var S=ld('save_xw',null);
    if(S)return play();
    pick();
    function pick(){var themes=Object.keys(window.XW_BANK).concat(['Mix']);
      ROOT.innerHTML=bar('Crossword')+'<div class="gm-pick"><p>Size</p><div class="xw-seg"><button type="button" data-xsz="mini" class="'+(ld('xw_size','mini')==='mini'?'on':'')+'">Mini</button><button type="button" data-xsz="full" class="'+(ld('xw_size','mini')==='full'?'on':'')+'">Full</button></div><p style="margin-top:8px">Theme</p>'+
        themes.map(function(t){return '<button type="button" class="gm-btn wide" data-xnew="'+esc(t)+'">'+esc(t)+'</button>';}).join('')+'</div>';
      ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;
        if(t.dataset.xsz){sv('xw_size',t.dataset.xsz);pick();return;}
        if(t.dataset.xnew){var full=ld('xw_size','mini')==='full',bank=xwParse(t.dataset.xnew),X=xwBuild(bank,full?22:9,full?15:9);
          S={theme:t.dataset.xnew,size:full?'full':'mini',X:X,cur:X.sol.map(function(r){return r.map(function(){return '';});}),bad:{},rev:{},sel:null,dir:'a',secs:0};
          var f=X.P[0];S.sel=[f.r,f.col];S.dir=f.dir;recordPlay('crossword');sv('save_xw',S);play();return;}
        common(t);};}
    function play(){var X=S.X;
      function wordAt(r,c,dir){return X.P.filter(function(p){if(p.dir!==dir)return false;for(var i=0;i<p.w.length;i++){if(p.r+(dir==='d'?i:0)===r&&p.col+(dir==='a'?i:0)===c)return true;}return false;})[0];}
      function cells(p){var a=[];for(var i=0;i<p.w.length;i++)a.push([p.r+(p.dir==='d'?i:0),p.col+(p.dir==='a'?i:0)]);return a;}
      function curWord(){var w=wordAt(S.sel[0],S.sel[1],S.dir);if(!w){S.dir=S.dir==='a'?'d':'a';w=wordAt(S.sel[0],S.sel[1],S.dir);}return w;}
      function solved(){for(var r=0;r<X.rows;r++)for(var c=0;c<X.cols;c++)if(X.sol[r][c]&&S.cur[r][c]!==X.sol[r][c])return false;return true;}
      function full(){for(var r=0;r<X.rows;r++)for(var c=0;c<X.cols;c++)if(X.sol[r][c]&&!S.cur[r][c])return false;return true;}
      function draw(){var w=curWord(),inW={};if(w)cells(w).forEach(function(x){inW[x[0]+','+x[1]]=1;});
        var cw=Math.min(44,Math.floor((Math.min(ROOT.clientWidth||360,620)-8)/X.cols));
        var h=bar('Crossword · '+esc(S.theme),'<span class="gm-time" id="gmTime">'+fmt(S.secs)+'</span><button type="button" class="gm-ib" data-xw="menu" title="Check, reveal, new">'+ms('more_vert')+'</button>')+
          '<div class="xw-wrap"><div class="xw-clue"><button type="button" class="gm-ib" data-xw="prev" aria-label="Previous clue">'+ms('chevron_left')+'</button><span><b>'+(w?w.n+(w.dir==='a'?'A':'D'):'')+'</b> '+(w?esc(w.c):'')+'</span><button type="button" class="gm-ib" data-xw="next" aria-label="Next clue">'+ms('chevron_right')+'</button></div>'+
          '<div class="xw-main"><div class="xw-grid" style="grid-template-columns:repeat('+X.cols+','+cw+'px);grid-auto-rows:'+cw+'px;font-size:'+Math.round(cw*.55)+'px">';
        for(var r=0;r<X.rows;r++)for(var c=0;c<X.cols;c++){var k=r+','+c;if(!X.sol[r][c]){h+='<span class="xw-b"></span>';continue;}
          var cls='xw-c'+(inW[k]?' inw':'')+(S.sel[0]===r&&S.sel[1]===c?' sel':'')+(S.bad[k]&&S.cur[r][c]&&S.cur[r][c]!==X.sol[r][c]?' bad':'')+(S.rev[k]?' rev':'');
          h+='<button type="button" class="'+cls+'" data-xc="'+k+'">'+(X.num[k]?'<i>'+X.num[k]+'</i>':'')+(S.cur[r][c]||'')+'</button>';}
        h+='</div><div class="xw-lists">'+['a','d'].map(function(dir){return '<div><h4>'+(dir==='a'?'Across':'Down')+'</h4>'+X.P.filter(function(p){return p.dir===dir;}).map(function(p){var don=cells(p).every(function(x){return S.cur[x[0]][x[1]];});return '<button type="button" class="xw-li'+(w===p?' on':'')+(don?' done':'')+'" data-xl="'+X.P.indexOf(p)+'"><b>'+p.n+'</b>'+esc(p.c)+'</button>';}).join('')+'</div>';}).join('')+'</div></div>'+
          kbd()+'</div>';
        ROOT.innerHTML=h;
        if(solved()){stopTimer();if(!S.won){S.won=1;recordWin('crossword',S.size,S.secs);}sv('save_xw',null);
          ROOT.querySelector('.xw-wrap').insertAdjacentHTML('beforeend','<div class="gm-over win"><b>Solved!</b><p>'+fmt(S.secs)+'</p><button type="button" class="gm-btn" data-xw="new">New crossword</button></div>');}
        else if(full()&&!S.toldFull){S.toldFull=1;toast('Every square is filled, but something isn\'t right yet.');}}
      function move(step){var w=curWord();if(!w)return;var cs=cells(w),i=cs.findIndex(function(x){return x[0]===S.sel[0]&&x[1]===S.sel[1];});
        var j=i+step;if(j>=0&&j<cs.length)S.sel=cs[j];}
      function jump(d){var i=X.P.indexOf(curWord());var n=X.P[(i+d+X.P.length)%X.P.length];S.dir=n.dir;var cs=cells(n),e=cs.filter(function(x){return !S.cur[x[0]][x[1]];})[0]||cs[0];S.sel=e;}
      function type(L){var r=S.sel[0],c=S.sel[1];S.cur[r][c]=L;delete S.bad[r+','+c];var w=curWord(),cs=cells(w),i=cs.findIndex(function(x){return x[0]===r&&x[1]===c;});
        var nx=cs.slice(i+1).filter(function(x){return !S.cur[x[0]][x[1]];})[0]||cs.filter(function(x){return !S.cur[x[0]][x[1]];})[0];if(nx)S.sel=nx;else if(i<cs.length-1)move(1);else jump(1);
        sv('save_xw',S);draw();}
      function back(){var r=S.sel[0],c=S.sel[1];if(S.cur[r][c]){S.cur[r][c]='';}else{move(-1);S.cur[S.sel[0]][S.sel[1]]='';}sv('save_xw',S);draw();}
      function key(k){if(k==='Enter'){jump(1);draw();return;}if(k==='Backspace'){back();return;}if(/^[a-z]$/i.test(k))type(k.toUpperCase());}
      ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;
        if(t.dataset.xc){var p=t.dataset.xc.split(',').map(Number);if(S.sel[0]===p[0]&&S.sel[1]===p[1]){var o=S.dir==='a'?'d':'a';if(wordAt(p[0],p[1],o))S.dir=o;}else{S.sel=p;if(!wordAt(p[0],p[1],S.dir))S.dir=S.dir==='a'?'d':'a';}draw();return;}
        if(t.dataset.xl){var q=X.P[+t.dataset.xl];S.dir=q.dir;S.sel=cells(q).filter(function(x){return !S.cur[x[0]][x[1]];})[0]||[q.r,q.col];draw();return;}
        if(t.dataset.key){key(t.dataset.key);return;}
        var a=t.dataset.xw;
        if(a==='prev'){jump(-1);draw();return;}if(a==='next'){jump(1);draw();return;}
        if(a==='menu'){var m=ROOT.querySelector('.sl-menu');if(m){m.remove();return;}ROOT.querySelector('.gm-bar').insertAdjacentHTML('afterend','<div class="sl-menu"><button type="button" data-xw="chkw">Check word</button><button type="button" data-xw="chk">Check puzzle</button><button type="button" data-xw="revl">Reveal letter</button><button type="button" data-xw="revw">Reveal word</button><button type="button" data-xw="new">'+ms('add_box')+'New crossword</button></div>');return;}
        if(a==='chk'||a==='chkw'){var list=a==='chk'?X.P:[curWord()],nb=0;list.forEach(function(p){cells(p).forEach(function(x){if(S.cur[x[0]][x[1]]&&S.cur[x[0]][x[1]]!==X.sol[x[0]][x[1]]){S.bad[x[0]+','+x[1]]=1;nb++;}});});toast(nb?nb+' wrong letter'+(nb>1?'s':'')+' marked in red':'Looking good so far');sv('save_xw',S);draw();return;}
        if(a==='revl'){var r=S.sel[0],c=S.sel[1];S.cur[r][c]=X.sol[r][c];S.rev[r+','+c]=1;sv('save_xw',S);draw();return;}
        if(a==='revw'){cells(curWord()).forEach(function(x){S.cur[x[0]][x[1]]=X.sol[x[0]][x[1]];S.rev[x[0]+','+x[1]]=1;});sv('save_xw',S);draw();return;}
        if(a==='new'){if(!solved()&&!ROOT.querySelector('.gm-over')&&!confirm('Start a new crossword? This one will be lost.'))return;stopTimer();sv('save_xw',null);S=null;pick();return;}
        common(t);};
      document.onkeydown=function(ev){if(!keysOn()||!ROOT.querySelector('.xw-grid')||ev.metaKey||ev.ctrlKey||ev.altKey)return;var k=ev.key;
        if(/^Arrow/.test(k)){var d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[k];var nd=d[0]?'d':'a';if(S.dir!==nd&&wordAt(S.sel[0],S.sel[1],nd)){S.dir=nd;}else{var r=S.sel[0]+d[0],c=S.sel[1]+d[1];while(r>=0&&c>=0&&r<X.rows&&c<X.cols&&!X.sol[r][c]){r+=d[0];c+=d[1];}if(r>=0&&c>=0&&r<X.rows&&c<X.cols)S.sel=[r,c];}draw();ev.preventDefault();return;}
        if(k==='Tab'){jump(ev.shiftKey?-1:1);draw();ev.preventDefault();return;}
        if(k===' '){var o=S.dir==='a'?'d':'a';if(wordAt(S.sel[0],S.sel[1],o)){S.dir=o;draw();}ev.preventDefault();return;}
        if(k==='Enter'||k==='Backspace'||/^[a-z]$/i.test(k)){ev.preventDefault();key(k);}};
      draw();stopTimer();TIMER=setInterval(function(){if(document.hidden||!ROOT.offsetParent||!ROOT.querySelector('.xw-grid')||ROOT.querySelector('.gm-over'))return;S.secs++;var e=document.getElementById('gmTime');if(e)e.textContent=fmt(S.secs);if(S.secs%15===0)sv('save_xw',S);},1000);}
  }).catch(function(){ROOT.innerHTML=bar('Crossword')+'<div class="empty">Couldn\'t load the clues. Check your connection and try again.</div>';ROOT.onclick=function(ev){var t=ev.target.closest('button');if(t)common(t);};});
}

function keysOn(){if(!ROOT||!ROOT.offsetParent)return false;var a=document.activeElement;if(a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))return false;if(document.querySelector('.modal.on'))return false;return true;}
function common(t){if(t.hasAttribute('data-gback')){document.onkeydown=null;ROOT.onpointerdown=ROOT.onpointermove=ROOT.onpointerup=null;home();bindHome();return;}}
function bindHome(){try{localStorage.setItem('ccg_open','');}catch(e){}ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;var g=t.dataset.gopen;if(!g)return;open(g);};}
function open(g){document.onkeydown=null;ROOT.onpointerdown=ROOT.onpointermove=ROOT.onpointerup=null;
  if(g==='arrows')arrows();else if(g==='sudoku')sudoku();else if(g==='words')words();else if(g==='solitaire')solitaire();else if(g==='wordle')wordle();else if(g==='crossword')crossword();
  try{localStorage.setItem('ccg_last',g);localStorage.setItem('ccg_open',g);}catch(e){}}
window.CCGames={mount:function(root){ROOT=root;if(!ROOT.dataset.ready){ROOT.dataset.ready='1';var g0='';try{g0=localStorage.getItem('ccg_open')||'';}catch(e){}
    var has={arrows:1,sudoku:ld('save_sudoku',null),words:ld('save_words',null),solitaire:ld('save_solitaire',null),wordle:ld('save_wordle',null),crossword:ld('save_xw',null)};
    if(g0&&has[g0]){open(g0);}else{home();bindHome();}}},stop:function(){stopTimer();}};
})();
