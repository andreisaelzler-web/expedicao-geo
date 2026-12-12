'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={
  get(k,d){try{return JSON.parse(localStorage.getItem('expgeo:'+k))??d}catch{return d}},
  set(k,v){localStorage.setItem('expgeo:'+k,JSON.stringify(v))}
};
let gender='m', player=null, place='porto';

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

function quiz(placeKey,rewardCoins=30,rewardXp=40){
  const p=PLACES[placeKey],q=p.q;
  openPanel('Desafio · '+p.name,`<p class="quiz-q">${q.t}</p><div class="options">${q.o.map((o,i)=>`<button type="button" data-i="${i}">${o}</button>`).join('')}</div><p class="feedback" hidden></p>`);
  $$('#panel-body .options button').forEach(btn=>btn.onclick=()=>{
    const right=+btn.dataset.i===q.a;
    $$('#panel-body .options button').forEach(b=>{b.disabled=true;if(+b.dataset.i===q.a)b.classList.add('right')});
    if(!right)btn.classList.add('wrong');
    const f=$('#panel-body .feedback');f.hidden=false;
    f.textContent=(right?'✅ Você acertou! ':'💡 Ainda não. ')+q.why;
    if(right&&!player.done.includes(placeKey+':desafio')){
      player.done.push(placeKey+':desafio');reward(rewardCoins,rewardXp,'Desafio cumprido!');
    }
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
    place=b.dataset.place;$('#scene').style.backgroundImage=`url(${PLACES[place].img})`;
    $('#place-label').textContent=PLACES[place].name;closePanel();toast('Você chegou a '+PLACES[place].name+'!');
  }
  if(act==='quiz')quiz(b.dataset.place||place);
  if(act==='chest')chestChallenge();
  if(act==='escape')escapeRoom();
  if(act==='tribunal'){
    openPanel('Missão #1 · Tribunal das Imagens',`<img src="assets/npc-vilao.webp" alt="Lorde Gravura" style="height:190px;object-fit:contain;display:block;margin:auto">
      <p class="quiz-q">Lorde Gravura ri: “Theodore de Bry desenhou a América sem nunca ter pisado nela!” Verdadeiro ou falso?</p>
      <div class="options"><button data-t="1">Verdadeiro</button><button data-t="0">Falso</button></div><p class="feedback" hidden></p>`);
    $$('#panel-body [data-t]').forEach(x=>x.onclick=()=>{
      const right=x.dataset.t==='1';x.classList.add(right?'right':'wrong');
      const f=$('#panel-body .feedback');f.hidden=false;
      f.textContent=right?'✅ Verdadeiro! De Bry gravou imagens da América a partir de relatos, sem viajar para cá. Eram as “Fake News do século XVI”.':'💡 É verdadeiro: De Bry nunca pisou na América; ele desenhava a partir de relatos de viajantes.';
      if(right&&!player.done.includes('tribunal')){player.done.push('tribunal');reward(50,70,'Missão #1 cumprida!')}
    });
  }
  if(act==='buy'){
    const item=SHOP.find(i=>i.id===b.dataset.id);
    if(player.coins<item.price){toast('Faltam moedas. Cumpra missões e minijogos para ganhar mais!');return}
    player.coins-=item.price;player.items.push(item.id);savePlayer();renderHud();toast(item.name+' agora é seu!');PANELS.loja();
  }
});
function chestChallenge(){
  const dirs=[['Norte','⬆️'],['Sul','⬇️'],['Leste','➡️'],['Oeste','⬅️']];
  const target=dirs[Math.floor(Math.random()*4)];
  openPanel('Baú · Rosa dos Ventos',`<img src="assets/rosa-dos-ventos.webp" alt="" style="height:170px;object-fit:contain;display:block;margin:auto">
    <p class="quiz-q">Para abrir o baú em ${PLACES[place].name}, aponte para o <b>${target[0]}</b>.</p>
    <div class="options" style="grid-template-columns:1fr 1fr;display:grid">${dirs.map(d=>`<button data-dir="${d[0]}">${d[1]} ${d[0]}</button>`).join('')}</div>
    <p class="feedback" hidden></p>`);
  $$('#panel-body [data-dir]').forEach(b=>b.onclick=()=>{
    const right=b.dataset.dir===target[0];b.classList.add(right?'right':'wrong');
    const f=$('#panel-body .feedback');f.hidden=false;
    f.textContent=right?'🎉 O baú se abriu!':'🧭 Direção errada. Olhe a rosa dos ventos: norte para cima, sul para baixo, leste à direita, oeste à esquerda.';
    if(right)reward(40,50,'Tesouro encontrado!');
  });
}
$('#chest').onclick=chestChallenge;
$('#npc').onclick=()=>openPanel('Mestre Atlas',`<img src="assets/npc-professor.webp" alt="" style="height:210px;object-fit:contain;display:block;margin:auto">
  <p class="quiz-q">“Bem-vindo a ${PLACES[place].name}, explorador! Cada lugar guarda uma pergunta sobre ele mesmo. Viaje, observe o cenário e responda para ganhar moedas e XP.”</p>
  <div class="options"><button data-act="quiz" data-place="${place}">Aceitar o desafio deste lugar</button></div>`);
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
  toast('Bem-vindo ao Porto dos Navegadores!');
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
