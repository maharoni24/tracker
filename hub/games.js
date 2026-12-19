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
 {id:'arrows',name:'Arrows',tag:'Clear the board. Tap an arrow to send it flying, but only if its path is clear.',icon:'north_east',col:'#2e5bba'},
 {id:'sudoku',name:'Sudoku',tag:'The classic 9×9 number puzzle. Easy to expert.',icon:'grid_on',col:'#0b7a55'},
 {id:'words',name:'Word Search',tag:'Find the hidden words. Real estate, Long Island, sports and more.',icon:'search',col:'#a35a00'},
 {id:'solitaire',name:'Solitaire',tag:'Klondike. Tap a card to move it. Draw 1 or 3.',icon:'style',col:'#7a2e8e'}
];

function home(){
  stopTimer();
  var h='<div class="gm-home"><div class="gm-grid">'+GAMES.map(function(g){var s=stats(g.id),cont=ld('save_'+g.id,null);
    return '<button type="button" class="gm-card" data-gopen="'+g.id+'"><span class="gm-ic" style="background:'+g.col+'">'+ms(g.icon)+'</span><b>'+g.name+'</b><small>'+g.tag+'</small><span class="gm-meta">'+(cont?'<em>Continue game</em> · ':'')+(s.won?s.won+' won':'New')+'</span></button>';}).join('')+'</div></div>';
  ROOT.innerHTML=h;
}
function bar(title,btns){return '<div class="gm-bar"><button type="button" class="gm-ib" data-gback title="All games" aria-label="All games">'+ms('arrow_back')+'</button><b>'+title+'</b><span class="gm-sp"></span>'+(btns||'')+'</div>';}

/* ================= ARROWS ================= */
var DIRS={u:[-1,0],d:[1,0],l:[0,-1],r:[0,1]},DIRK=['u','d','l','r'],ARW={u:'arrow_upward',d:'arrow_downward',l:'arrow_back',r:'arrow_forward'};
function arrGen(level){
  var n=Math.min(9,5+Math.floor((level-1)/3)),fill=Math.min(.86,.68+level*.015),target=Math.round(n*n*fill),b=[],i,j;
  for(i=0;i<n;i++){b.push([]);for(j=0;j<n;j++)b[i].push(null);}
  var clear=function(r,c,d){var v=DIRS[d];r+=v[0];c+=v[1];while(r>=0&&r<n&&c>=0&&c<n){if(b[r][c])return false;r+=v[0];c+=v[1];}return true;};
  var placed=0,tries=0;
  while(placed<target&&tries<5000){tries++;var r=rnd(n),c=rnd(n);if(b[r][c])continue;var ds=shuffle(DIRK.slice());
    // prefer directions that make the puzzle interesting: blocked-later is fine, just must be clear now
    var dist=function(d){return d==='u'?r:d==='d'?n-1-r:d==='l'?c:n-1-c;};
    var ok=ds.filter(function(d){return clear(r,c,d);});if(!ok.length)continue;
    ok.sort(function(x,y){return dist(y)-dist(x);});b[r][c]=(Math.random()<.75?ok[0]:ok[rnd(ok.length)]);placed++;}
  return {n:n,b:b,level:level,lives:3,moves:0,start:Date.now()};
}
function arrows(st){
  st=st||ld('save_arrows',null);var lvl=ld('arrows_level',1);
  if(!st){st=arrGen(lvl);recordPlay('arrows');}
  var S=st;sv('save_arrows',S);
  function left(){var k=0;S.b.forEach(function(r){r.forEach(function(x){if(x)k++;});});return k;}
  function draw(){
    ROOT.innerHTML=bar('Arrows · Level '+S.level,'<span class="gm-lives">'+[0,1,2].map(function(i){return ms(i<S.lives?'favorite':'heart_broken');}).join('')+'</span><button type="button" class="gm-ib" data-ar="restart" title="Restart level">'+ms('restart_alt')+'</button>')+
      '<div class="gm-sub">'+left()+' arrows left · tap one whose path to the edge is clear</div><div class="ar-wrap"><div class="ar-board" style="grid-template-columns:repeat('+S.n+',1fr)">'+
      S.b.map(function(row,r){return row.map(function(d,c){return d?'<button type="button" class="ar-c on" data-arc="'+r+','+c+'" aria-label="Arrow pointing '+({u:'up',d:'down',l:'left',r:'right'})[d]+'">'+ms(ARW[d])+'</button>':'<span class="ar-c"></span>';}).join('');}).join('')+'</div></div>';
  }
  function tap(r,c,btn){var d=S.b[r][c];if(!d)return;var v=DIRS[d],rr=r+v[0],cc=c+v[1],blk=null;
    while(rr>=0&&rr<S.n&&cc>=0&&cc<S.n){if(S.b[rr][cc]){blk=[rr,cc];break;}rr+=v[0];cc+=v[1];}
    if(blk){S.lives--;buzz();btn.classList.add('bad');var bb=ROOT.querySelector('[data-arc="'+blk[0]+','+blk[1]+'"]');if(bb)bb.classList.add('blk');
      setTimeout(function(){if(S.lives<=0){sv('save_arrows',null);ROOT.querySelector('.ar-wrap').insertAdjacentHTML('beforeend','<div class="gm-over"><b>Out of hearts</b><p>That arrow was blocked. Try the level again.</p><button type="button" class="gm-btn" data-ar="restart">Try again</button></div>');}else{sv('save_arrows',S);draw();}},450);return;}
    S.b[r][c]=null;S.moves++;btn.style.setProperty('--dx',(v[1]*120)+'vw');btn.style.setProperty('--dy',(v[0]*120)+'vh');btn.classList.add('fly');sv('save_arrows',S);
    setTimeout(function(){if(!left()){var secs=(Date.now()-S.start)/1000;recordWin('arrows','L'+S.level,secs);sv('arrows_level',S.level+1);sv('save_arrows',null);
      ROOT.querySelector('.ar-wrap').insertAdjacentHTML('beforeend','<div class="gm-over win"><b>Level '+S.level+' cleared!</b><p>'+fmt(secs)+' · '+S.lives+' heart'+(S.lives===1?'':'s')+' left</p><button type="button" class="gm-btn" data-ar="next">Next level</button></div>');}
      else draw();},260);}
  ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;
    if(t.dataset.arc){var p=t.dataset.arc.split(',');tap(+p[0],+p[1],t);}
    else if(t.dataset.ar==='restart'){S=arrGen(S.level);sv('save_arrows',S);draw();}
    else if(t.dataset.ar==='next'){S=arrGen(ld('arrows_level',1));recordPlay('arrows');sv('save_arrows',S);draw();}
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
  document.onkeydown=function(ev){if(!ROOT||!ROOT.querySelector('.sd-board'))return;var k=ev.key;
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
  size=size||(window.innerWidth<600?10:12);
  var pool=shuffle(WS_THEMES[theme].filter(function(w){return w.length<=size;}).slice()),words=[],g=[],i,j;
  for(i=0;i<size;i++){g.push([]);for(j=0;j<size;j++)g[i].push('');}
  var dirs=[[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]],want=size<11?10:13,pos={};
  for(var w=0;w<pool.length&&words.length<want;w++){var word=pool[w],ok=false;
    for(var t=0;t<200&&!ok;t++){var d=dirs[words.length<4?rnd(4):rnd(8)],r=rnd(size),c=rnd(size),er=r+d[0]*(word.length-1),ec=c+d[1]*(word.length-1);
      if(er<0||er>=size||ec<0||ec>=size)continue;var fit=true;
      for(var k=0;k<word.length;k++){var ch=g[r+d[0]*k][c+d[1]*k];if(ch&&ch!==word[k]){fit=false;break;}}
      if(!fit)continue;for(k=0;k<word.length;k++)g[r+d[0]*k][c+d[1]*k]=word[k];words.push(word);pos[word]=[r,c,er,ec];ok=true;}}
  var A='ABCDEFGHIJKLMNOPRSTUVWY';for(i=0;i<size;i++)for(j=0;j<size;j++)if(!g[i][j])g[i][j]=A[rnd(A.length)];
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

function common(t){if(t.hasAttribute('data-gback')){document.onkeydown=null;ROOT.onpointerdown=ROOT.onpointermove=ROOT.onpointerup=null;home();bindHome();return;}}
function bindHome(){ROOT.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;var g=t.dataset.gopen;if(!g)return;open(g);};}
function open(g){document.onkeydown=null;ROOT.onpointerdown=ROOT.onpointermove=ROOT.onpointerup=null;
  if(g==='arrows')arrows();else if(g==='sudoku')sudoku();else if(g==='words')words();else if(g==='solitaire')solitaire();
  try{localStorage.setItem('ccg_last',g);}catch(e){}}
window.CCGames={mount:function(root){ROOT=root;if(!ROOT.dataset.ready){ROOT.dataset.ready='1';home();bindHome();}},stop:function(){stopTimer();}};
})();
