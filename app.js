'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={
  get(k,d){try{return JSON.parse(localStorage.getItem('expgeo:'+k))??d}catch{return d}},
  set(k,v){localStorage.setItem('expgeo:'+k,JSON.stringify(v))}
};
let gender='m', player=null, place='amazonia';

const PLACES={
  porto:{name:'Porto dos Navegadores',img:'assets/porto.jpg',q:{t:'No porto, o Capitão Rota aponta para onde o Sol nasce. Que direção é essa na rosa dos ventos?',o:['Norte','Leste','Oeste','Sul'],a:1,why:'O Sol nasce no leste. Na rosa dos ventos, leste fica à direita de quem olha para o norte.'}},
  brasil:{name:'Terras do Brasil',img:'assets/brasil.jpg',q:{t:'Dona Iara guarda os rios do Brasil. Qual é o maior rio do país em volume de água?',o:['Rio São Francisco','Rio Paraná','Rio Amazonas','Rio Tocantins'],a:2,why:'O Amazonas é o maior rio do mundo em volume de água e atravessa o norte do Brasil.'}},
  amazonia:{name:'Amazônia',img:'assets/amazonia.jpg',q:{t:'Na floresta, a bússola gira perto de uma árvore gigante. Em que região do Brasil fica a maior parte da Amazônia?',o:['Nordeste','Norte','Sul','Centro-Oeste'],a:1,why:'A maior parte da Amazônia brasileira fica na Região Norte.'}},
  egito:{name:'Egito e Saara',img:'assets/egito.jpg',q:{t:'À sombra da pirâmide, um escriba mostra o rio que permitiu a agricultura no deserto. Que rio é esse?',o:['Rio Nilo','Rio Eufrates','Rio Jordão','Rio Congo'],a:0,why:'O Nilo atravessa o Egito e suas cheias fertilizavam as margens no meio do Saara.'}},
  japao:{name:'Japão',img:'assets/japao.jpg',q:{t:'Do templo dá para ver o Monte Fuji. O Japão é formado principalmente por quê?',o:['Um deserto','Ilhas','Uma planície continental','Geleiras'],a:1,why:'O Japão é um arquipélago, um conjunto de ilhas no Oceano Pacífico.'}},
  europa:{name:'Europa Medieval',img:'assets/europa.jpg',q:{t:'No castelo, o mapa antigo mostra o continente onde fica Portugal. Qual é?',o:['África','Ásia','Europa','Oceania'],a:2,why:'Portugal fica no sudoeste da Europa, de frente para o Oceano Atlântico.'}},
  polo:{name:'Polo Norte',img:'assets/polo-norte.jpg',q:{t:'A aurora dança sobre o gelo. No Polo Norte, para que direção aponta qualquer caminho que sai de lá?',o:['Norte','Sul','Leste','Oeste'],a:1,why:'No ponto mais ao norte da Terra, todas as direções levam para o sul.'}},
  everest:{name:'Everest, Ásia',img:'assets/everest.jpg',q:{t:'O vento corta a montanha mais alta do mundo. Em que cordilheira fica o Everest?',o:['Andes','Alpes','Himalaia','Atlas'],a:2,why:'O Everest fica no Himalaia, na Ásia, entre Nepal e China.'}},
  oceania:{name:'Oceania',img:'assets/oceania.jpg',q:{t:'O vulcão da ilha solta fumaça sobre o mar. Qual é o maior país da Oceania?',o:['Nova Zelândia','Austrália','Fiji','Papua-Nova Guiné'],a:1,why:'A Austrália é o maior país da Oceania em território.'}}
};

/* Perguntas seguintes de cada lugar: o desafio avança pergunta a pergunta, sem travar na primeira. */
const EXTRA={
  porto:[
    {t:'O Capitão Rota gira a bússola. A agulha da bússola aponta, em geral, para qual direção?',o:['Sul','Norte','Leste','Oeste'],a:1,why:'A agulha da bússola aponta para o norte magnético, e é a partir dele que achamos as outras direções.'},
    {t:'Um navio sai do porto rumo ao pôr do sol. Para qual direção ele está navegando?',o:['Leste','Norte','Oeste','Sul'],a:2,why:'O Sol se põe no oeste, direção oposta à do nascimento, o leste.'}
  ],
  brasil:[
    {t:'Dona Iara mostra o mapa das regiões. Quantas regiões tem o Brasil?',o:['4','5','6','7'],a:1,why:'O Brasil tem 5 regiões: Norte, Nordeste, Centro-Oeste, Sudeste e Sul.'},
    {t:'Qual é a capital do Brasil?',o:['São Paulo','Rio de Janeiro','Brasília','Salvador'],a:2,why:'Brasília, no Distrito Federal, é a capital do Brasil desde 1960.'}
  ],
  amazonia:[
    {t:'Na floresta, chove quase todo dia. Como é o clima predominante da Amazônia?',o:['Árido','Equatorial, quente e úmido','Polar','Temperado frio'],a:1,why:'Perto da linha do Equador, o clima é quente e chuvoso o ano todo.'},
    {t:'Qual rio atravessa a floresta amazônica e deságua no Oceano Atlântico?',o:['Rio Amazonas','Rio Paraná','Rio São Francisco','Rio Uruguai'],a:0,why:'O Amazonas nasce nos Andes e deságua no Atlântico, cortando a floresta.'}
  ],
  egito:[
    {t:'O escriba desenha o deserto ao redor do rio. Qual é o maior deserto quente do mundo, onde fica o Egito?',o:['Atacama','Gobi','Saara','Kalahari'],a:2,why:'O Saara, no norte da África, é o maior deserto quente do planeta.'},
    {t:'Em qual continente fica o Egito?',o:['Ásia','Europa','África','Oceania'],a:2,why:'O Egito fica no nordeste da África, banhado pelo Mar Mediterrâneo e pelo Mar Vermelho.'}
  ],
  japao:[
    {t:'O templo fica perto do mar. Qual oceano banha o Japão?',o:['Atlântico','Índico','Pacífico','Ártico'],a:2,why:'O Japão é banhado pelo Oceano Pacífico, o maior do mundo.'},
    {t:'Qual é a capital do Japão?',o:['Pequim','Tóquio','Seul','Bangkok'],a:1,why:'Tóquio é a capital e a maior cidade do Japão.'}
  ],
  europa:[
    {t:'Do castelo se vê o mar a oeste de Portugal. Qual oceano é esse?',o:['Pacífico','Atlântico','Índico','Ártico'],a:1,why:'Portugal é banhado pelo Oceano Atlântico, caminho das grandes navegações.'},
    {t:'Qual cordilheira separa a Espanha da França?',o:['Alpes','Andes','Pireneus','Atlas'],a:2,why:'Os Pireneus formam a fronteira natural entre Espanha e França.'}
  ],
  polo:[
    {t:'O gelo do Polo Norte flutua sobre qual oceano?',o:['Atlântico','Pacífico','Ártico','Índico'],a:2,why:'O Polo Norte fica sobre o Oceano Ártico, coberto por gelo marinho.'},
    {t:'Por que no Polo Norte faz tanto frio?',o:['Porque fica longe do Equador e recebe pouca luz do Sol','Porque fica no fundo do mar','Porque chove muito','Porque fica perto do deserto'],a:0,why:'Longe do Equador, os raios do Sol chegam inclinados e aquecem pouco.'}
  ],
  everest:[
    {t:'O Everest é a montanha mais alta do mundo. Ele fica em qual continente?',o:['América do Sul','África','Europa','Ásia'],a:3,why:'O Everest fica na Ásia, na cordilheira do Himalaia.'},
    {t:'Qual é a segunda maior cordilheira citada pelos guias, na América do Sul?',o:['Andes','Alpes','Atlas','Pireneus'],a:0,why:'Os Andes cortam a América do Sul de norte a sul, junto ao Pacífico.'}
  ],
  oceania:[
    {t:'A ilha do vulcão fica cercada de mar. Qual oceano banha a Oceania?',o:['Atlântico','Pacífico','Ártico','Mediterrâneo'],a:1,why:'A Oceania fica no Oceano Pacífico, cheia de ilhas.'},
    {t:'Qual é a capital da Austrália?',o:['Sydney','Melbourne','Camberra','Perth'],a:2,why:'Camberra é a capital da Austrália; Sydney é a maior cidade.'}
  ]
};

const SHOP=[
  {id:'armadura-couro',name:'Armadura de couro',price:80,img:'assets/armadura-couro.webp'},
  {id:'espada-madeira',name:'Espada de madeira',price:50,img:'assets/espada-madeira.webp'},
  {id:'mochila',name:'Mochila de explorador',price:70,img:'assets/mochila.webp'},
  {id:'bussola',name:'Bússola antiga',price:90,img:'assets/bussola.webp'},
  {id:'escudo-ouro',name:'Escudo de ouro',price:220,img:'assets/escudo-ouro.webp'},
  {id:'armadura-ouro',name:'Armadura de ouro',price:350,img:'assets/armadura-ouro.webp'},
  {id:'espada-lendaria',name:'Espada lendária',price:500,img:'assets/espada-lendaria.webp'},
  {id:'caravela',name:'Caravela',price:800,img:'assets/caravela.webp'},
  {id:'balao',name:'Balão',price:650,img:'assets/balao.webp'}
];

function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),3400)}
function show(id){$$('.screen').forEach(s=>s.classList.toggle('active',s.id===id))}
function level(xp){return Math.floor(xp/200)+1}
function savePlayer(){if(player)store.set('player:'+player.matricula,player)}
function renderHud(){
  if(!player)return;
  $('#coins').textContent=player.coins;$('#xp').textContent=player.xp;
  $('#hud-name').textContent=player.name||('Explorador '+player.matricula);
  $('#hud-class').textContent='Nível '+level(player.xp)+' · '+player.matricula;
  $('#xpfill').style.width=((player.xp%200)/2)+'%';
  const img=player.xp>=1600?(player.gender==='f'?'assets/mestre-f.webp':'assets/mestre-m.webp'):(player.gender==='f'?'assets/heroi-f.webp':'assets/heroi-m.webp');
  $('#hero').src=img;$('#hud-avatar').src=img;
}
function reward(coins,xp,msg){
  player.coins+=coins;player.xp+=xp;savePlayer();renderHud();
  toast(msg+`  +${coins} moedas · +${xp} XP`);
}
function openPanel(title,html){$('#panel-title').textContent=title;$('#panel-body').innerHTML=html;$('#panel-wrap').hidden=false}
function closePanel(){$('#panel-wrap').hidden=true}
$('#panel-close').onclick=closePanel;
$('#panel-wrap').addEventListener('click',e=>{if(e.target.id==='panel-wrap')closePanel()});

function quiz(placeKey,rewardCoins=30,rewardXp=40,index=0){
  const p=PLACES[placeKey]||PLACES[place];
  const questions=[p.q,...(EXTRA[placeKey]||[])];
  const i=Math.min(Math.max(index,0),questions.length-1),q=questions[i],last=i===questions.length-1;
  openPanel('Desafio · '+p.name,`<p class="note">Pergunta ${i+1} de ${questions.length}</p><p class="quiz-q">${q.t}</p><div class="options">${q.o.map((o,j)=>`<button type="button" data-i="${j}">${o}</button>`).join('')}</div><p class="feedback" hidden></p><p><button type="button" class="primary" data-next hidden>${last?'Concluir desafio ✓':'Próxima pergunta ➜'}</button></p>`);
  let answered=false;
  $$('#panel-body .options button').forEach(btn=>btn.onclick=()=>{
    if(answered)return;answered=true;
    const right=+btn.dataset.i===q.a;
    $$('#panel-body .options button').forEach(b=>{b.disabled=true;if(+b.dataset.i===q.a)b.classList.add('right')});
    if(!right)btn.classList.add('wrong');
    const f=$('#panel-body .feedback');f.hidden=false;
    f.textContent=(right?'✅ Você acertou! ':'💡 Ainda não. ')+q.why;
    const doneKey=placeKey+':desafio:'+i;
    if(right&&player&&!player.done.includes(doneKey)){
      player.done.push(doneKey);
      reward(Math.max(1,Math.round(rewardCoins/questions.length)),Math.max(1,Math.round(rewardXp/questions.length)),'Pergunta '+(i+1)+' cumprida!'); if(placeKey==='amazonia'&&typeof advanceStory==='function')advanceStory(Math.min(4,2+i));
    }
    const next=$('#panel-body [data-next]');next.hidden=false;next.focus();
    next.onclick=()=>{
      if(!last)quiz(placeKey,rewardCoins,rewardXp,i+1);
      else{closePanel();toast('🎉 Desafio de '+p.name+' concluído! Viaje para outro lugar ou jogue um minijogo.')}
    };
  });
}

const PANELS={
  missoes(){
    openPanel('Missões',`<div class="grid">
      <div class="card"><img src="assets/brasil.jpg" alt=""><h3>Missão #1 · Tribunal das Imagens</h3><p>Como a arte do século XVI inventou o “Novo Mundo”.</p><button data-act="tribunal">Começar</button></div>
      <div class="card"><img src="assets/amazonia.jpg" alt=""><h3>Terras do Brasil</h3><p>Rios, biomas e capitais com Dona Iara.</p><button data-act="quiz" data-place="brasil">Fase 1</button></div>
      <div class="card soon"><img src="assets/egito.jpg" alt=""><h3>Segredos do Nilo</h3><p>Em breve, uma missão de cada vez.</p><button disabled>Em breve</button></div>
    </div>`);
  },
  minijogos(){
    openPanel('Minijogos',`<div class="grid">
      <div class="card"><img src="assets/amazonia.jpg" alt=""><h3>Escape Room</h3><p>Ache o objeto escondido, responda e abra a porta.</p><button data-act="escape">Jogar</button></div>
      <div class="card"><img src="assets/rosa-dos-ventos.webp" class="item" alt=""><h3>Rosa dos Ventos</h3><p>Aponte a direção certa para abrir o baú.</p><button data-act="chest">Jogar</button></div>
      <div class="card"><img src="assets/brasil.jpg" alt=""><h3>Verdadeiro ou Falso</h3><p>Desafio rápido do lugar onde você está.</p><button data-act="quiz" data-place="${place}">Jogar</button></div>
      <div class="card soon"><img src="assets/oceania.jpg" alt=""><h3>Corrida do Rio</h3><p>Em breve.</p><button disabled>Em breve</button></div>
    </div>`);
  },
  viajar(){
    openPanel('Viajar pelo mundo',`<div class="grid">${Object.entries(PLACES).map(([k,p])=>`
      <div class="card"><img src="${p.img}" alt=""><h3>${p.name}</h3><p>${k===place?'Você está aqui':'Teletransportar para cá'}</p>
      <button data-act="travel" data-place="${k}" ${k===place?'disabled':''}>${k===place?'Aqui':'Viajar'}</button></div>`).join('')}
      <div class="card soon"><img src="assets/mapa-mundi.jpg" alt=""><h3>Estados Unidos · Savana · Fundo do Oceano</h3><p>Em breve, um mundo de cada vez.</p><button disabled>Em breve</button></div>
    </div>`);
  },
  loja(){
    openPanel('Loja do explorador',`<p class="note">Você tem <b>${player.coins} moedas</b>. Estude, cumpra missões e compre seus equipamentos.</p><div class="grid">${SHOP.map(i=>{
      const own=player.items.includes(i.id);
      return `<div class="card"><img class="item" src="${i.img}" alt=""><h3>${i.name}</h3><p>${own?'Já é seu':'🪙 '+i.price+' moedas'}</p><button data-act="buy" data-id="${i.id}" ${own?'disabled':''}>${own?'Comprado':'Comprar'}</button></div>`}).join('')}</div>`);
  },
  construir(){
    const blocks=player.blocks||[];
    openPanel('Construir meu mundinho',`<p class="note">Toque num quadrado para colocar um bloco. Toque de novo para tirar. Seu mundinho fica salvo neste aparelho nesta primeira versão.</p>
      <div id="build-grid" style="display:grid;grid-template-columns:repeat(8,1fr);gap:4px;max-width:520px;margin:auto">
      ${Array.from({length:64},(_,i)=>`<button type="button" data-cell="${i}" aria-label="Bloco ${i+1}" style="aspect-ratio:1;border-radius:6px;border:1px solid #ffffff2b;background:${blocks.includes(i)?'linear-gradient(180deg,#7ec850,#4a7c2f)':'#79b7d955'}"></button>`).join('')}
      </div><p class="note" style="text-align:center">${blocks.length} blocos colocados</p>`);
    $$('#build-grid button').forEach(b=>b.onclick=()=>{
      const i=+b.dataset.cell,arr=player.blocks||(player.blocks=[]);
      const at=arr.indexOf(i); if(at>=0)arr.splice(at,1); else arr.push(i);
      savePlayer();PANELS.construir();
    });
  },
  ranking(){
    const rows=Object.keys(localStorage).filter(k=>k.startsWith('expgeo:player:')).map(k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}).filter(Boolean).sort((a,b)=>b.xp-a.xp);
    openPanel('Ranking da turma',rows.length?`<table><tr><th>#</th><th>Explorador</th><th>Nível</th><th>XP</th><th>Moedas</th></tr>${rows.map((p,i)=>`<tr><td>${i+1}</td><td>${p.name||p.matricula}</td><td>${level(p.xp)}</td><td>${p.xp}</td><td>${p.coins}</td></tr>`).join('')}</table><p class="note">Nesta primeira versão o ranking mostra os exploradores deste aparelho. Com o Supabase, ele passa a mostrar a turma inteira.</p>`:'<p class="note">Ainda não há exploradores aqui.</p>');
  }
};
$$('.dock button').forEach(b=>b.onclick=()=>PANELS[b.dataset.open]());
$('#panel-body').addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');if(!b)return;
  const act=b.dataset.act;
  if(act==='travel'){
    place=b.dataset.place;setWorldPlace(place);
    $('#place-label').textContent=PLACES[place].name;closePanel();toast('Você chegou a '+PLACES[place].name+'!');
  }
  if(act==='quiz')quiz(b.dataset.place||place);
  if(act==='chest')chestChallenge();
  if(act==='escape')escapeRoom();
  if(act==='tribunal')tribunal();
  if(act==='buy'){
    const item=SHOP.find(i=>i.id===b.dataset.id);
    if(player.coins<item.price){toast('Faltam moedas. Cumpra missões e minijogos para ganhar mais!');return}
    player.coins-=item.price;player.items.push(item.id);savePlayer();renderHud();toast(item.name+' agora é seu!');PANELS.loja();
  }
});

const TRIBUNAL=[
  {t:'Lorde Gravura ri: “Theodore de Bry desenhou a América sem nunca ter pisado nela!” Verdadeiro ou falso?',a:true,why:'De Bry gravou imagens da América a partir de relatos, sem viajar para cá. Eram as “Fake News do século XVI”.'},
  {t:'Nos mapas antigos, os desenhistas colocavam monstros marinhos nos oceanos desconhecidos. Verdadeiro ou falso?',a:true,why:'Sem câmeras nem viagens para todo lugar, a imaginação preenchia os vazios dos mapas com monstros e criaturas inventadas.'},
  {t:'No século XVI, os europeus já tinham câmeras fotográficas para registrar a América. Verdadeiro ou falso?',a:false,why:'Não havia fotografia: o registro era desenho e gravura, feitos a partir de relatos, e muita coisa era inventada.'}
];
function tribunal(index=0){
  const i=Math.min(Math.max(index,0),TRIBUNAL.length-1),q=TRIBUNAL[i],last=i===TRIBUNAL.length-1;
  openPanel('Missão #1 · Tribunal das Imagens',`<img src="assets/npc-vilao.webp" alt="Lorde Gravura" style="height:190px;object-fit:contain;display:block;margin:auto">
    <p class="note">Pergunta ${i+1} de ${TRIBUNAL.length}</p>
    <p class="quiz-q">${q.t}</p>
    <div class="options"><button data-t="1">Verdadeiro</button><button data-t="0">Falso</button></div><p class="feedback" hidden></p>
    <p><button type="button" class="primary" data-next hidden>${last?'Concluir missão ✓':'Próxima pergunta ➜'}</button></p>`);
  let answered=false;
  $$('#panel-body [data-t]').forEach(x=>x.onclick=()=>{
    if(answered)return;answered=true;
    const right=(x.dataset.t==='1')===q.a;
    $$('#panel-body [data-t]').forEach(b=>{b.disabled=true;if((b.dataset.t==='1')===q.a)b.classList.add('right')});
    if(!right)x.classList.add('wrong');
    const f=$('#panel-body .feedback');f.hidden=false;
    f.textContent=(right?'✅ Você acertou! ':'💡 Ainda não. ')+q.why;
    const doneKey='tribunal:'+i;
    if(right&&player&&!player.done.includes(doneKey)){
      player.done.push(doneKey);
      reward(Math.max(1,Math.round(50/TRIBUNAL.length)),Math.max(1,Math.round(70/TRIBUNAL.length)),'Tribunal, pergunta '+(i+1)+'!');
    }
    const next=$('#panel-body [data-next]');next.hidden=false;next.focus();
    next.onclick=()=>{
      if(!last)tribunal(i+1);
      else{closePanel();toast('🎉 Missão #1 · Tribunal das Imagens concluída!')}
    };
  });
}

function chestChallenge(chestId=null){
  const dirs=[['Norte','⬆️'],['Sul','⬇️'],['Leste','➡️'],['Oeste','⬅️']];
  const target=dirs[Math.floor(Math.random()*4)];
  const lore=chestId!==null?`Baú perdido ${chestId+1} da Amazônia. Dona Iara sussurra: “Quem se orienta na floresta devolve a voz ao rio.” `:'' ;
  openPanel('Baú · Rosa dos Ventos',`<img src="assets/rosa-dos-ventos.webp" alt="" style="height:150px;object-fit:contain;display:block;margin:auto">
    <p class="note">${lore}</p>
    <p class="quiz-q">Para abrir o baú em ${PLACES[place].name}, aponte para o <b>${target[0]}</b>.</p>
    <div class="options" style="grid-template-columns:1fr 1fr;display:grid">${dirs.map(d=>`<button data-dir="${d[0]}">${d[1]} ${d[0]}</button>`).join('')}</div>
    <p class="feedback" hidden></p>
    <p><button type="button" class="primary" data-next hidden>Caçar próximo baú 🧭</button> <button type="button" class="ghost" data-close hidden>Voltar ao mundo</button></p>`);
  let answered=false;
  $$('#panel-body [data-dir]').forEach(b=>b.onclick=()=>{
    if(answered)return;answered=true;
    const right=b.dataset.dir===target[0];
    $$('#panel-body [data-dir]').forEach(x=>{x.disabled=true;if(x.dataset.dir===target[0])x.classList.add('right')});
    if(!right)b.classList.add('wrong');
    const f=$('#panel-body .feedback');f.hidden=false;
    f.textContent=right?'🎉 O baú se abriu!':'🧭 Direção errada. Olhe a rosa dos ventos: norte para cima, sul para baixo, leste à direita, oeste à esquerda.';
    if(right){reward(40,50,'Tesouro encontrado!');
      if(chestId!==null&&player){player.chestsFound=player.chestsFound||[];if(!player.chestsFound.includes(chestId))player.chestsFound.push(chestId);savePlayer();advanceStory(4);updateHuntHud()}}
    const next=$('#panel-body [data-next]'),close=$('#panel-body [data-close]');
    next.hidden=false;close.hidden=false;next.focus();
    next.onclick=()=>{closePanel();toast('🧭 Siga a bússola para o próximo baú perdido!')};
    close.onclick=()=>closePanel();
  });
}
function escapeRoom(){
  const rooms=['amazonia','egito','japao','europa','brasil'];
  const key=rooms[Math.floor(Math.random()*rooms.length)],p=PLACES[key];
  openPanel('Escape Room · '+p.name,`<div style="position:relative"><img src="${p.img}" alt="" style="width:100%;border-radius:14px">
    <button id="hidden-obj" aria-label="Objeto escondido" style="position:absolute;left:${18+Math.random()*60}%;top:${35+Math.random()*40}%;width:44px;height:44px;border-radius:50%;border:2px dashed #ffc53d;background:#ffc53d33;font-size:22px">🔑</button></div>
    <p class="note">Ache a chave escondida no cenário de ${p.name}. Ao achar, a pergunta da sala aparece, relacionada a este lugar.</p>`);
  $('#hidden-obj').onclick=()=>quiz(key,45,60);
}
$('#btn-full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape').catch(()=>{});
  }catch{toast('Vire o aparelho para landscape para jogar melhor.')}
};
$('#btn-exit').onclick=()=>{savePlayer();show('login')};

/* Entrada */
$('#tab-aluno').onclick=()=>{ $('#tab-aluno').classList.add('active');$('#tab-prof').classList.remove('active');$('#form-aluno').hidden=false;$('#form-prof').hidden=true };
$('#tab-prof').onclick=()=>{ $('#tab-prof').classList.add('active');$('#tab-aluno').classList.remove('active');$('#form-prof').hidden=false;$('#form-aluno').hidden=true };
$$('.gender-btn').forEach(b=>b.onclick=()=>{gender=b.dataset.gender;$$('.gender-btn').forEach(x=>x.classList.toggle('active',x===b));$('.login-hero').src=gender==='f'?'assets/heroi-f.webp':'assets/heroi-m.webp'});
$('#form-aluno').onsubmit=e=>{
  e.preventDefault();
  const mat=$('#matricula').value.trim(),sen=$('#senha-aluno').value.trim();
  if(!mat)return;
  if(sen!==mat){toast('Nesta primeira versão, a senha é a sua matrícula de novo.');return}
  player=store.get('player:'+mat,null)||{matricula:mat,name:'Explorador '+mat,gender,coins:100,xp:0,items:[],done:[],blocks:[]};
  player.gender=gender;savePlayer();renderHud();show('world');
  startWorld();storyIntro();
};
$('#form-prof').onsubmit=e=>{
  e.preventDefault();
  const email=$('#email-prof').value.trim(),sen=$('#senha-prof').value;
  const saved=store.get('teacher',null);
  if(!saved){store.set('teacher',{email,pass:sen});toast('Acesso do professor criado neste aparelho.')}
  else if(saved.email!==email||saved.pass!==sen){toast('E-mail ou senha do professor não conferem.');return}
  $('#teacher-email').textContent=email;show('teacher');renderTeacher('desempenho');
};
$('#btn-exit-prof').onclick=()=>show('login');
$$('.ttab').forEach(b=>b.onclick=()=>{$$('.ttab').forEach(x=>x.classList.toggle('active',x===b));renderTeacher(b.dataset.ttab)});
function allPlayers(){return Object.keys(localStorage).filter(k=>k.startsWith('expgeo:player:')).map(k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}).filter(Boolean)}
function renderTeacher(tab){
  const body=$('#teacher-body'),players=allPlayers();
  if(tab==='desempenho'){
    body.innerHTML=`<h3>Desempenho dos alunos</h3>${players.length?`<table><tr><th>Matrícula</th><th>Explorador</th><th>Nível</th><th>XP</th><th>Moedas</th><th>Desafios</th></tr>${players.map(p=>`<tr><td>${p.matricula}</td><td>${p.name}</td><td>${level(p.xp)}</td><td>${p.xp}</td><td>${p.coins}</td><td>${p.done.length}</td></tr>`).join('')}</table>`:'<p class="note">Nenhum aluno entrou neste aparelho ainda.</p>'}
    <p class="note">Nesta primeira versão os dados ficam neste aparelho. Com o Supabase, você verá a turma inteira, de qualquer aparelho.</p>`;
  }
  if(tab==='foto'){
    body.innerHTML=`<h3>Lançar foto da atividade</h3><p class="note">Cadastre a atividade uma vez, fotografe o cartão QR + caderno do aluno e lance. Nesta primeira versão a foto fica guardada neste aparelho; a análise por IA e o lançamento automático entram com o Supabase.</p>
    <form id="photo-form"><label>Matrícula do aluno<input id="photo-mat" required placeholder="Ex.: 123456"></label>
    <label>Atividade<input id="photo-act" required placeholder="Ex.: Missão Tribunal das Imagens"></label>
    <label>Nota de 0 a 8<input id="photo-grade" type="number" min="0" max="8" step="0.5" required></label>
    <label>Foto do cartão + caderno<input id="photo-file" type="file" accept="image/*" capture="environment"></label>
    <button class="primary" type="submit">Lançar</button></form><p class="feedback" id="photo-ok" hidden></p>`;
    $('#photo-form').onsubmit=e=>{e.preventDefault();
      const launches=store.get('launches',[]);
      launches.push({matricula:$('#photo-mat').value.trim(),atividade:$('#photo-act').value.trim(),nota:+$('#photo-grade').value,quando:new Date().toISOString()});
      store.set('launches',launches);
      const ok=$('#photo-ok');ok.hidden=false;ok.textContent='✅ Lançado neste aparelho. Com o Supabase, vai para o relatório e o painel geral.';
    };
  }
  if(tab==='notas'){
    const launches=store.get('launches',[]);
    body.innerHTML=`<h3>Notas lançadas</h3>${launches.length?`<table><tr><th>Matrícula</th><th>Atividade</th><th>Nota</th><th>Quando</th></tr>${launches.map(l=>`<tr><td>${l.matricula}</td><td>${l.atividade}</td><td>${l.nota} / 8</td><td>${new Date(l.quando).toLocaleString('pt-BR')}</td></tr>`).join('')}</table>`:'<p class="note">Nenhuma nota lançada ainda. Use a aba Lançar foto.</p>'}`;
  }
  if(tab==='qr'){
    body.innerHTML=`<h3>Cartões QR dos alunos</h3><p class="note">Um cartão por aluno, para colar no caderno. Ao fotografar cartão + atividade, o sistema sabe de quem é. Nesta primeira versão os cartões são de teste; o QR de verdade, lido pela câmera, entra com o Supabase.</p>
    <div class="qr-grid">${(players.length?players:[{matricula:'123456',name:'Exemplo'}]).map(p=>`<div class="qr-card"><div class="qr-box">QR</div><strong>${p.name}</strong><br>Matrícula ${p.matricula}<br>Expedição Geo</div>`).join('')}</div>
    <p><button class="ghost" onclick="window.print()">Imprimir cartões</button></p>`;
  }
  if(tab==='turmas'){
    body.innerHTML=`<h3>Turmas e planejamento</h3><p class="note">Planejamento separado por turma e ano, sem misturar conteúdos. O 1º bimestre de Geografia do 1º ano do Ensino Médio já é a base: habilidades EM13CHS101, EM13CHS104, EM13CHS103, EM13CHS106 e EM13CHS206, com Geografia como ciência espacial, localização no espaço geográfico e elementos básicos de um mapa, adaptado em missões RPG.</p>
    <p class="note">Os outros bimestres e turmas entram importando o planejamento oficial de cada um, mantendo as habilidades e adaptando o resto para o jogo.</p>`;
  }
}

/* ===== Mundo explorável 2D: Amazônia RPG com história ===== */
const WORLD={w:2600,h:1800};
const heroPos={x:1300,y:1050,vx:0,vy:0,dir:1,moving:false};
const cam={x:0,y:0}; const keys={}; let joyVec={x:0,y:0}, worldStarted=false, nearObj=null;
const STORY=[
 '🌿 Capítulo 1 · O rio que parou de cantar. Dona Iara chamou você: os rios da Amazônia perderam a voz.',
 '🧭 Mestre Atlas: “Siga as placas da floresta. Cada placa guarda um pedaço do caminho até o Baú da Rosa dos Ventos.”',
 '🪧 Placa antiga: “Quem conhece o rio, conhece a floresta. O Amazonas corta a mata e leva vida para todo o Norte.”',
 '🪧 Placa da samaúma: “A árvore gigante guarda a chuva. Sem floresta, o rio enfraquece e a terra esquenta.”',
 '🎁 Há 24 baús perdidos na Amazônia! Siga a bússola, sinta o quente e frio e abra cada baú se orientando pela rosa dos ventos.'
];
const PORTALS=[
 {id:'missoes',label:'Missões',icon:'🗺️',x:650,y:520,color:'#f5a623'},
 {id:'minijogos',label:'Minijogos',icon:'🎮',x:1950,y:520,color:'#8e5bd6'},
 {id:'viajar',label:'Viajar',icon:'🧭',x:1300,y:330,color:'#2e9cca'},
 {id:'loja',label:'Loja',icon:'🛒',x:520,y:1250,color:'#e05b7a'},
 {id:'construir',label:'Construir',icon:'🧱',x:2080,y:1250,color:'#7ec850'},
 {id:'ranking',label:'Ranking',icon:'🏆',x:1300,y:1520,color:'#ffc53d'}
];
const SIGNS=[
 {x:980,y:820,story:2,label:'Ler placa do rio'},
 {x:1650,y:900,story:3,label:'Ler placa da samaúma'}
];
const NPC={x:1450,y:980,label:'Falar com Mestre Atlas'};
const CHEST={x:1780,y:620,label:'Abrir baú da história'};
const TREASURE_CHESTS=Array.from({length:24},(_,i)=>{
  const col=i%6,row=Math.floor(i/6);
  return {id:i,x:260+col*420+seeded(i+701)*220,y:240+row*420+seeded(i+801)*220,label:'Abrir baú perdido '+(i+1)};
});
function foundChests(){return player?(player.chestsFound||[]):[]}
function nearestChest(){
  const open=TREASURE_CHESTS.filter(c=>!foundChests().includes(c.id));
  if(!open.length)return null;
  return open.map(c=>({...c,d:Math.hypot(c.x-heroPos.x,c.y-heroPos.y)})).sort((a,b)=>a.d-b.d)[0];
}
function directionName(dx,dy){
  const names=['leste','nordeste','norte','noroeste','oeste','sudoeste','sul','sudeste'];
  const ang=Math.atan2(-dy,dx); // norte = -y
  return names[Math.round(((ang*180/Math.PI)+360)/45)%8];
}
function huntInfo(){
  const c=nearestChest(); if(!c)return null;
  const dx=c.x-heroPos.x,dy=c.y-heroPos.y;
  const temp=c.d<180?'🔥 Muito quente!':c.d<380?'♨️ Quente':c.d<700?'🌤️ Morno':c.d<1100?'❄️ Frio':'🧊 Muito frio';
  return {chest:c,dx,dy,dir:directionName(dx,dy),temp,steps:Math.max(1,Math.round(c.d/28))};
}
let huntTick=0;
function updateHuntHud(){
  const el=$('#hunt-label'),arrow=$('#compass-arrow'); if(!el||!arrow)return;
  const info=huntInfo(),found=foundChests().length;
  if(!info){el.textContent='🏆 Todos os baús achados!';arrow.textContent='★';return}
  el.textContent=`${info.temp} · ande para ${info.dir} · ${found}/${TREASURE_CHESTS.length} baús`;
  const deg=Math.atan2(info.dy,info.dx)*180/Math.PI;
  arrow.style.transform=`rotate(${deg}deg)`;
}
function seeded(n){let x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
const TREES=Array.from({length:150},(_,i)=>({x:80+seeded(i+1)*(WORLD.w-160),y:80+seeded(i+99)*(WORLD.h-160),r:26+seeded(i+7)*30,s:.8+seeded(i+3)*.7}))
 .filter(t=>Math.hypot(t.x-heroPos.x,t.y-heroPos.y)>220 && PORTALS.every(p=>Math.hypot(t.x-p.x,t.y-p.y)>170) && Math.abs(t.y-(900+Math.sin(t.x/420)*180))>120);
const ROCKS=Array.from({length:42},(_,i)=>({x:100+seeded(i+201)*(WORLD.w-200),y:100+seeded(i+301)*(WORLD.h-200),r:16+seeded(i+5)*22}));
const imgs={};['heroi-m','heroi-f','mestre-m','mestre-f','npc-professor','bau'].forEach(n=>{const im=new Image();im.src='assets/'+n+'.webp';imgs[n]=im});
function storyStage(){return player?(player.story||0):0}
function advanceStory(n){if(player&&n>storyStage()){player.story=n;savePlayer();renderStoryChip();toast(STORY[Math.min(n,STORY.length-1)])}}
function renderStoryChip(){$('#story-chip').textContent='🌿 História '+(Math.min(storyStage()+1,5))+'/5'}
function storyIntro(){
 renderStoryChip();
 if(storyStage()===0)openPanel('🌿 O rio que parou de cantar',`<p class="quiz-q">Dona Iara chamou você para a Amazônia. Os rios perderam a voz, e só um explorador que conhece a floresta pode devolver o canto ao Amazonas.</p><p class="note">Ande com o joystick ou WASD/setas. Fale com o Mestre Atlas, leia as placas, ache o baú e entre nos portais.</p><p><button class="primary" onclick="document.querySelector('#panel-wrap').hidden=true">Começar a explorar ➜</button></p>`);
}
function setWorldPlace(k){heroPos.x=1300;heroPos.y=1050;toast('Você chegou a '+PLACES[k].name+'!')}
function interactables(){
 return [...PORTALS.map(p=>({...p,kind:'portal',label:'Entrar em '+p.label})),
  ...SIGNS.map(s=>({...s,kind:'sign'})),
  {...NPC,kind:'npc'},...TREASURE_CHESTS.filter(c=>!foundChests().includes(c.id)).map(c=>({...c,kind:'treasure'}))];
}
function doInteract(o){
 if(!o)return;
 if(o.kind==='portal')PANELS[o.id]();
 if(o.kind==='npc'){advanceStory(1);openPanel('Mestre Atlas',`<p class="quiz-q">“${STORY[1].replace('🧭 Mestre Atlas: ','')}”</p><p class="note">Depois das placas, procure o baú perto das pedras, a nordeste daqui.</p><div class="options"><button data-act="quiz" data-place="amazonia">Desafio da Amazônia</button></div>`)}
 if(o.kind==='sign'){advanceStory(o.story);openPanel('Placa da floresta',`<p class="quiz-q">${STORY[o.story]}</p><div class="options"><button data-act="quiz" data-place="amazonia">Responder sobre a Amazônia</button></div>`)}
 if(o.kind==='treasure'){advanceStory(4);chestChallenge(o.id)}
}
function collides(x,y){
 if(x<50||y<50||x>WORLD.w-50||y>WORLD.h-50)return true;
 return TREES.some(t=>Math.hypot(x-t.x,y-t.y)<t.r*.55+22)||ROCKS.some(r=>Math.hypot(x-r.x,y-r.y)<r.r+18);
}
function drawWorld(){
 const c=$('#game'),ctx=c.getContext('2d');
 const dpr=Math.min(devicePixelRatio||1,2);
 if(c.width!==innerWidth*dpr){c.width=innerWidth*dpr;c.height=innerHeight*dpr}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const vw=innerWidth,vh=innerHeight;
 cam.x=Math.max(0,Math.min(WORLD.w-vw,heroPos.x-vw/2));
 cam.y=Math.max(0,Math.min(WORLD.h-vh,heroPos.y-vh/2));
 if(WORLD.w<vw)cam.x=(WORLD.w-vw)/2; if(WORLD.h<vh)cam.y=(WORLD.h-vh)/2;
 const X=x=>x-cam.x,Y=y=>y-cam.y;
 const g=ctx.createLinearGradient(0,0,0,vh);g.addColorStop(0,'#2f7d3a');g.addColorStop(1,'#174d28');
 ctx.fillStyle=g;ctx.fillRect(0,0,vw,vh);
 // clareiras e caminho
 ctx.fillStyle='#3f9148';for(let i=0;i<70;i++){ctx.beginPath();ctx.ellipse(X(seeded(i+401)*WORLD.w),Y(seeded(i+501)*WORLD.h),90,42,seeded(i)*3,0,7);ctx.fill()}
 ctx.strokeStyle='#c9a86a';ctx.lineWidth=54;ctx.lineCap='round';ctx.beginPath();
 ctx.moveTo(X(200),Y(1500));ctx.quadraticCurveTo(X(900),Y(1050),X(1300),Y(1050));ctx.quadraticCurveTo(X(1750),Y(1050),X(2300),Y(500));ctx.stroke();
 // rio Amazonas
 ctx.strokeStyle='#1b7fa8';ctx.lineWidth=130;ctx.beginPath();
 for(let x=0;x<=WORLD.w;x+=80){const y=900+Math.sin(x/420)*180;x===0?ctx.moveTo(X(x),Y(y)):ctx.lineTo(X(x),Y(y))}ctx.stroke();
 ctx.strokeStyle='#5fc6e8';ctx.lineWidth=16;ctx.beginPath();
 for(let x=0;x<=WORLD.w;x+=80){const y=875+Math.sin(x/420)*180;x===0?ctx.moveTo(X(x),Y(y)):ctx.lineTo(X(x),Y(y))}ctx.stroke();
 // ponte
 ctx.fillStyle='#8a5a33';ctx.fillRect(X(1240),Y(820),120,300);
 ctx.fillStyle='#a97443';for(let i=0;i<10;i++)ctx.fillRect(X(1240),Y(830+i*30),120,16);
 const drawTree=t=>{const x=X(t.x),y=Y(t.y);if(x<-120||y<-160||x>vw+120||y>vh+120)return;
  ctx.fillStyle='#5b3a22';ctx.fillRect(x-8*t.s,y-10,16*t.s,54*t.s);
  ['#14532d','#1d6b38','#2e8b47'].forEach((col,i)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(x+(i-1)*24*t.s,y-48*t.s-(i%2)*22*t.s,(42-i*6)*t.s,0,7);ctx.fill()})};
 const drawRock=r=>{ctx.fillStyle='#7d8791';ctx.beginPath();ctx.ellipse(X(r.x),Y(r.y),r.r,r.r*.65,0,0,7);ctx.fill();ctx.fillStyle='#a7b0b8';ctx.beginPath();ctx.ellipse(X(r.x)-6,Y(r.y)-7,r.r*.55,r.r*.35,0,0,7);ctx.fill()};
 ROCKS.forEach(drawRock);
 // portais
 PORTALS.forEach(p=>{const x=X(p.x),y=Y(p.y),pulse=1+Math.sin(Date.now()/350)*.04;
  ctx.save();ctx.translate(x,y);ctx.scale(pulse,pulse);
  ctx.fillStyle='#5b3a22';ctx.fillRect(-58,-96,18,150);ctx.fillRect(40,-96,18,150);ctx.fillRect(-68,-112,136,24);
  ctx.fillStyle=p.color;ctx.globalAlpha=.75;ctx.beginPath();ctx.ellipse(0,-18,42,72,0,0,7);ctx.fill();ctx.globalAlpha=1;
  ctx.font='42px system-ui';ctx.textAlign='center';ctx.fillText(p.icon,0,-8);
  ctx.fillStyle='#06202bdd';ctx.beginPath();ctx.roundRect(-62,58,124,30,15);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='bold 16px system-ui';ctx.fillText(p.label,0,79);ctx.restore()});
 // placas
 SIGNS.forEach(s=>{const x=X(s.x),y=Y(s.y);ctx.fillStyle='#5b3a22';ctx.fillRect(x-5,y-8,10,58);
  ctx.fillStyle='#a97443';ctx.beginPath();ctx.roundRect(x-58,y-62,116,56,8);ctx.fill();ctx.strokeStyle='#5b3a22';ctx.stroke();
  ctx.font='26px system-ui';ctx.textAlign='center';ctx.fillText('🪧',x,y-24)});
 // NPC e baú
 const npcImg=imgs['npc-professor'];
 if(npcImg.complete&&npcImg.naturalWidth)ctx.drawImage(npcImg,X(NPC.x)-42,Y(NPC.y)-118,84,118);
 else{ctx.font='64px system-ui';ctx.textAlign='center';ctx.fillText('🧙',X(NPC.x),Y(NPC.y))}
 ctx.fillStyle='#06202bdd';ctx.beginPath();ctx.roundRect(X(NPC.x)-62,Y(NPC.y)+8,124,26,13);ctx.fill();
 ctx.fillStyle='#fff';ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.fillText('Mestre Atlas',X(NPC.x),Y(NPC.y)+26);
 const chestImg=imgs['bau'];
 TREASURE_CHESTS.forEach(c=>{
   const d=Math.hypot(c.x-heroPos.x,c.y-heroPos.y),found=foundChests().includes(c.id);
   if(!found&&d>300)return; // escondido: só aparece chegando perto
   const x=X(c.x),y=Y(c.y); if(x<-90||y<-90||x>vw+90||y>vh+90)return;
   ctx.save(); if(found)ctx.globalAlpha=.45;
   if(chestImg.complete&&chestImg.naturalWidth)ctx.drawImage(chestImg,x-42,y-50,84,63);
   else{ctx.font='52px system-ui';ctx.textAlign='center';ctx.fillText(found?'📭':'🎁',x,y)}
   ctx.restore();
   if(!found){ctx.font='20px system-ui';ctx.textAlign='center';ctx.fillText('✨',x+34,y-48+Math.sin(Date.now()/300+c.id)*4)}
 });
 // árvores atrás e frente por profundidade simples
 TREES.filter(t=>t.y<heroPos.y).forEach(drawTree);
 // personagem
 const bob=heroPos.moving?Math.abs(Math.sin(Date.now()/130))*7:Math.sin(Date.now()/600)*2;
 const heroName=player&&player.xp>=1600?(player.gender==='f'?'mestre-f':'mestre-m'):(player&&player.gender==='f'?'heroi-f':'heroi-m');
 const him=imgs[heroName],hx=X(heroPos.x),hy=Y(heroPos.y)-bob;
 ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(hx,Y(heroPos.y)+8,34,10,0,0,7);ctx.fill();
 if(him.complete&&him.naturalWidth){ctx.save();ctx.translate(hx,hy);ctx.scale(heroPos.dir,1);ctx.drawImage(him,-46,-132,92,132);ctx.restore()}
 else{ctx.font='76px system-ui';ctx.textAlign='center';ctx.fillText('🧭',hx,hy)}
 TREES.filter(t=>t.y>=heroPos.y).forEach(drawTree);
}
function stepWorld(){
 if($('#world').classList.contains('active')&&$('#panel-wrap').hidden){
  let dx=joyVec.x,dy=joyVec.y;
  if(keys.a||keys.arrowleft)dx-=1; if(keys.d||keys.arrowright)dx+=1;
  if(keys.w||keys.arrowup)dy-=1; if(keys.s||keys.arrowdown)dy+=1;
  const len=Math.hypot(dx,dy); heroPos.moving=len>.12;
  if(heroPos.moving){dx/=Math.max(1,len);dy/=Math.max(1,len);heroPos.dir=dx<-.1?-1:dx>.1?1:heroPos.dir;
   const sp=4.6,nx=heroPos.x+dx*sp,ny=heroPos.y+dy*sp;
   if(!collides(nx,heroPos.y))heroPos.x=nx;
   if(!collides(heroPos.x,ny))heroPos.y=ny;
  }
  nearObj=interactables().map(o=>({...o,d:Math.hypot(o.x-heroPos.x,o.y-heroPos.y)})).sort((a,b)=>a.d-b.d)[0];
  const btn=$('#interact');
  if(nearObj&&nearObj.d<150){btn.hidden=false;btn.textContent=nearObj.label}else btn.hidden=true;
 }
 if(++huntTick%12===0)updateHuntHud();
 drawWorld();requestAnimationFrame(stepWorld);
}
function startWorld(){
 if(worldStarted){renderStoryChip();updateHuntHud();return} worldStarted=true;renderStoryChip();updateHuntHud();
 addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
  if((e.key==='e'||e.key==='E'||e.key==='Enter')&&nearObj&&!$('#interact').hidden)doInteract(nearObj)});
 addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
 $('#interact').onclick=()=>doInteract(nearObj);
 const joy=$('#joy'),knob=joy.querySelector('i');let joyId=null;
 const setJoy=e=>{const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);
  const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}joyVec={x:dx,y:dy};
  knob.style.transform=`translate(calc(-50% + ${dx*34}px),calc(-50% + ${dy*34}px))`};
 joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);setJoy(e)});
 joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)setJoy(e)});
 const endJoy=()=>{joyId=null;joyVec={x:0,y:0};knob.style.transform='translate(-50%,-50%)'};
 joy.addEventListener('pointerup',endJoy);joy.addEventListener('pointercancel',endJoy);
 $('#game').addEventListener('pointerdown',e=>{
  const wx=e.clientX+cam.x,wy=e.clientY+cam.y;
  const o=interactables().map(o=>({...o,d:Math.hypot(o.x-wx,o.y-wy)})).sort((a,b)=>a.d-b.d)[0];
  if(o&&o.d<130){ if(Math.hypot(o.x-heroPos.x,o.y-heroPos.y)<230)doInteract(o); else toast('Chegue mais perto: '+o.label) }
 });
 requestAnimationFrame(stepWorld);
}
