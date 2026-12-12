'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={
  get(k,d){try{return JSON.parse(localStorage.getItem('expgeo:'+k))??d}catch{return d}},
  set(k,v){localStorage.setItem('expgeo:'+k,JSON.stringify(v))}
};
let gender='m', player=null, place='amazonia';
const floaters=[], bursts=[]; let fadeAlpha=0, audioCtx=null;
function sfx(kind='ok'){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
  const notes=kind==='win'?[523,659,784,1047]:kind==='bad'?[220,174]:[659,880];
  notes.forEach((f,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=f;
    g.gain.setValueAtTime(.12,audioCtx.currentTime+i*.09);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+i*.09+.35);
    o.connect(g).connect(audioCtx.destination);o.start(audioCtx.currentTime+i*.09);o.stop(audioCtx.currentTime+i*.09+.4)});}catch{}}
function floater(text,color='#ffe9ad'){const w=$('#floaters');if(!w)return;const d=document.createElement('div');d.className='floater';d.textContent=text;d.style.color=color;w.appendChild(d);setTimeout(()=>d.remove(),1800)}
function burst(){const w=$('#floaters');if(!w)return;for(let i=0;i<18;i++){const d=document.createElement('i');d.className='confetti';d.style.left=(42+Math.random()*16)+'%';d.style.background=['#ffc53d','#7be495','#5fc6e8','#ff9a9a'][i%4];d.style.animationDelay=(Math.random()*.25)+'s';w.appendChild(d);setTimeout(()=>d.remove(),1900)}}

const PLACES={
  porto:{name:'Porto dos Navegadores',img:'assets/porto.webp',q:{t:'No porto, o Capitão Rota aponta para onde o Sol nasce. Que direção é essa na rosa dos ventos?',o:['Norte','Leste','Oeste','Sul'],a:1,why:'O Sol nasce no leste. Na rosa dos ventos, leste fica à direita de quem olha para o norte.'}},
  brasil:{name:'Terras do Brasil',img:'assets/sala-brasil.webp',q:{t:'Dona Iara guarda os rios do Brasil. Qual é o maior rio do país em volume de água?',o:['Rio São Francisco','Rio Paraná','Rio Amazonas','Rio Tocantins'],a:2,why:'O Amazonas é o maior rio do mundo em volume de água e atravessa o norte do Brasil.'}},
  amazonia:{name:'Amazônia',img:'assets/mundo-amazonia.webp',q:{t:'Na floresta, a bússola gira perto de uma árvore gigante. Em que região do Brasil fica a maior parte da Amazônia?',o:['Nordeste','Norte','Sul','Centro-Oeste'],a:1,why:'A maior parte da Amazônia brasileira fica na Região Norte.'}},
  egito:{name:'Egito e Saara',img:'assets/oasis.webp',q:{t:'À sombra da pirâmide, um escriba mostra o rio que permitiu a agricultura no deserto. Que rio é esse?',o:['Rio Nilo','Rio Eufrates','Rio Jordão','Rio Congo'],a:0,why:'O Nilo atravessa o Egito e suas cheias fertilizavam as margens no meio do Saara.'}},
  japao:{name:'Japão',img:'assets/sala-japao.webp',q:{t:'Do templo dá para ver o Monte Fuji. O Japão é formado principalmente por quê?',o:['Um deserto','Ilhas','Uma planície continental','Geleiras'],a:1,why:'O Japão é um arquipélago, um conjunto de ilhas no Oceano Pacífico.'}},
  europa:{name:'Europa Medieval',img:'assets/sala-europa.webp',q:{t:'No castelo, o mapa antigo mostra o continente onde fica Portugal. Qual é?',o:['África','Ásia','Europa','Oceania'],a:2,why:'Portugal fica no sudoeste da Europa, de frente para o Oceano Atlântico.'}},
  polo:{name:'Polo Norte',img:'assets/sala-polo.webp',q:{t:'A aurora dança sobre o gelo. No Polo Norte, para que direção aponta qualquer caminho que sai de lá?',o:['Norte','Sul','Leste','Oeste'],a:1,why:'No ponto mais ao norte da Terra, todas as direções levam para o sul.'}},
  everest:{name:'Everest, Ásia',img:'assets/sala-everest.webp',q:{t:'O vento corta a montanha mais alta do mundo. Em que cordilheira fica o Everest?',o:['Andes','Alpes','Himalaia','Atlas'],a:2,why:'O Everest fica no Himalaia, na Ásia, entre Nepal e China.'}},
  oceania:{name:'Oceania',img:'assets/sala-oceania.webp',q:{t:'O vulcão da ilha solta fumaça sobre o mar. Qual é o maior país da Oceania?',o:['Nova Zelândia','Austrália','Fiji','Papua-Nova Guiné'],a:1,why:'A Austrália é o maior país da Oceania em território.'}}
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

/* Banco maior: 12 perguntas por lugar (3 originais + 9). Dificuldade cresce a cada 4. */
const Q=(t,o,a,why)=>({t,o,a,why});
const BANK_EXTRA={
 porto:[
  Q('A maré sobe e desce no porto por causa principalmente de quê?',['Do vento nas velas','Da atração da Lua','Das ondas dos navios','Da chuva'],1,'A gravidade da Lua puxa a água dos oceanos e forma as marés.'),
  Q('Para que serve um farol na entrada de um porto?',['Decorar a praia','Guiar os navios e avisar de perigo','Medir a chuva','Aquecer o mar'],1,'O farol orienta a navegação à noite e marca rochas e entradas seguras.'),
  Q('A linha do Equador divide a Terra em quais hemisférios?',['Leste e Oeste','Norte e Sul','Ártico e Antártico','Atlântico e Pacífico'],1,'Acima do Equador é o hemisfério Norte; abaixo, o Sul, onde fica a maior parte do Brasil.'),
  Q('Num mapa, 1 cm vale 10 km. Uma distância de 4 cm no mapa vale quanto na realidade?',['14 km','40 km','4 km','100 km'],1,'Escala: 4 × 10 km = 40 km.'),
  Q('O meridiano de Greenwich é a referência para medir o quê?',['Latitude','Altitude','Longitude','Temperatura'],2,'A partir de Greenwich medimos a longitude, para leste ou para oeste.'),
  Q('Um navio que sai do Brasil para a Europa atravessa qual oceano?',['Pacífico','Índico','Atlântico','Ártico'],2,'Brasil e Europa são banhados pelo Oceano Atlântico.'),
  Q('Se o vento sopra DO sul, ele está indo para qual direção?',['Sul','Norte','Leste','Oeste'],1,'O vento recebe o nome de onde vem: vento sul sopra em direção ao norte.'),
  Q('Latitude 0° é a linha de qual referência?',['Trópico de Capricórnio','Equador','Greenwich','Círculo Polar'],1,'Latitude zero é a linha do Equador.'),
  Q('Um porto de exportação serve principalmente para quê?',['Guardar navios velhos','Enviar produtos do país para o exterior','Pescar no rio','Fazer chuva'],1,'Portos exportam mercadorias, como soja, minério e café, para outros países.')],
 brasil:[
  Q('Qual é o maior estado do Brasil em território?',['Pará','Mato Grosso','Amazonas','Bahia'],2,'O Amazonas é o maior estado brasileiro, maior que muitos países.'),
  Q('Qual é a capital de Minas Gerais?',['Ouro Preto','Belo Horizonte','Uberlândia','Juiz de Fora'],1,'Belo Horizonte é a capital mineira, planejada no fim do século XIX.'),
  Q('O Cerrado, com árvores tortuosas e estação seca, fica principalmente em qual região?',['Sul','Nordeste','Centro-Oeste','Norte'],2,'O Cerrado domina o Centro-Oeste, como Goiás, Mato Grosso e o Distrito Federal.'),
  Q('O rio São Francisco é conhecido como “rio da integração nacional” porque atravessa principalmente qual região seca?',['Sul','Nordeste','Sudeste','Centro-Oeste'],1,'Ele nasce em Minas e corta o sertão nordestino levando água.'),
  Q('São Paulo, Rio de Janeiro, Minas Gerais e Espírito Santo formam qual região?',['Sul','Centro-Oeste','Nordeste','Sudeste'],3,'Esses quatro estados formam a Região Sudeste, a mais populosa do Brasil.'),
  Q('O Pantanal, maior planície alagável do mundo, fica em quais estados?',['AM e PA','MT e MS','BA e SE','RS e SC'],1,'O Pantanal fica em Mato Grosso e Mato Grosso do Sul.'),
  Q('Em qual região do Brasil o inverno é mais frio, com geada e até neve?',['Norte','Nordeste','Sul','Centro-Oeste'],2,'O Sul, mais longe do Equador, tem os invernos mais frios do país.'),
  Q('Qual estado brasileiro NÃO faz fronteira com nenhum outro país e fica no litoral do Nordeste, com capital Salvador?',['Bahia','Acre','Roraima','Paraná'],0,'A Bahia é litorânea e não faz fronteira internacional.'),
  Q('A capital do Mato Grosso, estado da sua escola, é qual cidade?',['Goiânia','Campo Grande','Cuiabá','Porto Velho'],2,'Cuiabá é a capital de Mato Grosso, no coração da América do Sul.')],
 amazonia:[
  Q('Qual é a capital do Amazonas, onde acontece o Encontro das Águas?',['Belém','Manaus','Macapá','Boa Vista'],1,'Em Manaus, o rio Negro e o Solimões correm lado a lado sem se misturar.'),
  Q('No Encontro das Águas, quais rios se encontram?',['Amazonas e Paraná','Negro e Solimões','Madeira e Tapajós','Xingu e Tocantins'],1,'As águas escuras do Negro e as barrentas do Solimões formam o Amazonas.'),
  Q('A seringueira, árvore típica da Amazônia, produz o quê?',['Cacau','Látex, para fazer borracha','Azeite','Papel'],1,'Do látex da seringueira se faz borracha natural.'),
  Q('Área de floresta que alaga na cheia dos rios amazônicos é chamada de quê?',['Caatinga','Várzea','Pampa','Restinga'],1,'A várzea alaga na cheia e recebe nutrientes do rio.'),
  Q('O açaí, fruto roxo muito consumido no Brasil, nasce em qual ambiente?',['Deserto','Palmeira da floresta amazônica','Montanha gelada','Praia do Sul'],1,'O açaizeiro é uma palmeira típica das áreas úmidas da Amazônia.'),
  Q('Por que desmatar a Amazônia pode diminuir as chuvas em outras regiões do Brasil?',['Porque a floresta “fabrica” umidade que viaja pelo ar','Porque as árvores seguram as nuvens com as raízes','Porque sem árvores o Sol apaga','Não tem relação'],0,'A floresta libera vapor d’água que forma os “rios voadores” e leva chuva ao Centro-Sul.'),
  Q('A bacia do rio Amazonas é a maior do mundo em quê?',['Altitude','Volume de água e área drenada','Número de praias','Água salgada'],1,'Nenhum rio carrega tanta água quanto o Amazonas.'),
  Q('A pororoca é um fenômeno em que o mar entra pelo rio formando uma onda. Ela acontece perto de quê?',['Nascente nos Andes','Foz do Amazonas','Cataratas do Iguaçu','Pantanal'],1,'Perto da foz, a maré do Atlântico empurra a água do rio de volta.'),
  Q('Qual destas é uma árvore gigante símbolo da Amazônia?',['Araucária','Samaúma','Cacto','Palmeira imperial'],1,'A samaúma pode passar de 50 metros e é chamada de rainha da floresta.')],
 egito:[
  Q('O rio Nilo deságua em qual mar?',['Mar Vermelho','Mediterrâneo','Mar Morto','Oceano Índico'],1,'O Nilo forma um delta e deságua no Mar Mediterrâneo.'),
  Q('As pirâmides mais famosas do Egito ficam em qual lugar?',['Luxor','Gizé','Alexandria','Assuã'],1,'Em Gizé ficam as pirâmides de Quéops, Quéfren e Miquerinos.'),
  Q('Qual é a capital atual do Egito?',['Cairo','Alexandria','Tebas','Mênfis'],0,'O Cairo, às margens do Nilo, é a capital egípcia.'),
  Q('Um oásis no deserto é o quê?',['Uma montanha de areia','Um lugar com água e vegetação no meio do deserto','Um tipo de camelo','Uma tempestade'],1,'Onde há água subterrânea, surgem palmeiras e povoados no deserto.'),
  Q('O delta de um rio se forma quando ele…',['Nasce na montanha','Se divide em vários braços ao chegar no mar','Congela no inverno','Passa por uma cachoeira'],1,'No delta, o rio deposita sedimentos e se espalha em braços, como o Nilo.'),
  Q('O Canal de Suez, no Egito, liga quais mares?',['Mediterrâneo e Vermelho','Vermelho e Morto','Mediterrâneo e Negro','Cáspio e Aral'],0,'Suez encurta a viagem de navio entre Europa e Ásia.'),
  Q('Por que quase toda a população do Egito vive perto do Nilo?',['Porque o resto é deserto sem água','Porque lá faz frio','Porque é proibido morar longe','Porque o rio é de ouro'],0,'Fora do vale do Nilo, o Saara quase não permite agricultura nem cidades.'),
  Q('O Egito faz fronteira a leste com qual mar, famoso pelos corais?',['Mediterrâneo','Mar Vermelho','Mar Negro','Mar Cáspio'],1,'O Mar Vermelho banha o leste do Egito.'),
  Q('As cheias do Nilo eram importantes para os egípcios porque…',['Traziam peixes voadores','Depositavam lama fértil para plantar','Apagavam as pirâmides','Congelavam o rio'],1,'A lama das cheias fertilizava as margens no meio do deserto.')],
 japao:[
  Q('Qual é a maior ilha do Japão, onde fica Tóquio?',['Hokkaido','Honshu','Kyushu','Shikoku'],1,'Honshu é a maior ilha japonesa e concentra a maior parte da população.'),
  Q('O Monte Fuji é um vulcão. Por que o Japão tem tantos vulcões e terremotos?',['Porque fica sobre encontro de placas tectônicas','Porque chove muito','Porque é uma ilha pequena','Porque fica perto do Polo'],0,'O Japão está no “Anel de Fogo”, onde placas da Terra se encontram.'),
  Q('Qual ilha japonesa, ao norte, é famosa pelo inverno rigoroso e pela neve?',['Honshu','Okinawa','Hokkaido','Kyushu'],2,'Hokkaido, ao norte, tem invernos longos e muita neve.'),
  Q('O Japão é um dos países que mais consome peixe. Isso tem relação com quê?',['Ser cercado pelo mar','Ter muitos desertos','Ficar no Equador','Ter rios congelados'],0,'Como arquipélago, o Japão vive voltado para o mar e para a pesca.'),
  Q('Um tsunami é…',['Um vento do deserto','Uma onda gigante causada por terremoto no mar','Uma chuva de verão','Um tipo de vulcão'],1,'Terremotos submarinos podem gerar tsunamis, palavra de origem japonesa.'),
  Q('Qual é a moeda do Japão?',['Won','Yuan','Iene','Dólar'],2,'A moeda japonesa é o iene.'),
  Q('O Japão fica em qual hemisfério, em relação à linha do Equador?',['Sul','Norte','Nos dois ao mesmo tempo','Em nenhum'],1,'O Japão fica no hemisfério Norte, como a Europa e os Estados Unidos.'),
  Q('As cerejeiras floridas, símbolo do Japão, florescem em qual estação?',['Inverno','Primavera','Outono seco','Estação das chuvas'],1,'Na primavera, as sakuras florescem e os japoneses fazem piquenique sob elas.'),
  Q('Qual país fica mais perto do Japão, do outro lado do mar, ao oeste?',['Brasil','Coreia do Sul','Austrália','Índia'],1,'A Coreia do Sul é a vizinha mais próxima do Japão.')],
 europa:[
  Q('Qual rio atravessa várias capitais europeias, como Viena e Budapeste?',['Reno','Danúbio','Sena','Tâmisa'],1,'O Danúbio corta a Europa Central e deságua no Mar Negro.'),
  Q('A cordilheira dos Alpes fica em qual parte da Europa?',['Norte gelado','Centro-sul, entre França, Suíça, Itália e Áustria','Litoral de Portugal','Ilhas gregas'],1,'Os Alpes são as montanhas mais famosas da Europa.'),
  Q('Qual é a capital da França?',['Londres','Paris','Madri','Roma'],1,'Paris, às margens do rio Sena, é a capital francesa.'),
  Q('O Mar Mediterrâneo banha o sul da Europa e o norte de qual continente?',['Ásia','África','América','Oceania'],1,'O Mediterrâneo separa a Europa da África.'),
  Q('Portugal e Espanha ficam em qual península?',['Escandinava','Itálica','Ibérica','Balcânica'],2,'A Península Ibérica abriga Portugal e Espanha.'),
  Q('A Itália tem o formato de qual objeto no mapa?',['Uma bota','Um chapéu','Uma estrela','Uma ilha redonda'],0,'A Itália é uma península em forma de bota no Mediterrâneo.'),
  Q('O clima predominante em grande parte da Europa é…',['Equatorial','Temperado, com estações bem marcadas','Desértico','Polar'],1,'A Europa tem clima temperado: verão quente e inverno frio.'),
  Q('A União Europeia é um bloco de países europeus. Sua sede principal fica em qual cidade?',['Paris','Bruxelas','Berlim','Lisboa'],1,'Bruxelas, na Bélgica, concentra as principais instituições da UE.'),
  Q('Os países escandinavos, como Noruega e Suécia, ficam em qual parte da Europa?',['Sul','Norte','Leste','Ilhas do Mediterrâneo'],1,'A Escandinávia fica no norte europeu, com invernos longos e aurora boreal.')],
 polo:[
  Q('O urso-polar vive em qual região do planeta?',['Antártida','Ártico, ao redor do Polo Norte','Himalaia','Patagônia'],1,'Ursos-polares vivem no Ártico; na Antártida não há ursos.'),
  Q('As luzes coloridas no céu do Polo Norte são chamadas de quê?',['Arco-íris','Aurora boreal','Eclipse','Estrela cadente'],1,'A aurora boreal acontece quando partículas do Sol atingem a atmosfera polar.'),
  Q('No inverno do Polo Norte acontece a “noite polar”, que é…',['Uma noite de festa','Semanas sem o Sol nascer','Uma tempestade','Um eclipse todo dia'],1,'Perto dos polos, no inverno o Sol pode ficar semanas abaixo do horizonte.'),
  Q('Se o gelo do Ártico e da Groenlândia derreter muito, o que pode acontecer com o nível do mar?',['Baixar','Subir e alagar cidades costeiras','Virar água doce no deserto','Nada'],1,'O derretimento eleva o nível dos oceanos e ameaça cidades litorâneas.'),
  Q('Os povos originários do Ártico, como os inuítes, vivem tradicionalmente de quê?',['Agricultura tropical','Caça e pesca no gelo','Mineração de ouro','Plantio de café'],1,'Inuítes caçam focas e pescam, adaptados ao frio extremo.'),
  Q('A latitude do Polo Norte é…',['0°','45° Norte','90° Norte','90° Sul'],2,'O Polo Norte fica a 90° de latitude norte.'),
  Q('No verão do Polo Norte, o Sol…',['Nunca nasce','Fica visível dia e noite, o “sol da meia-noite”','Nasce no oeste','Fica vermelho o dia todo'],1,'É o sol da meia-noite: o Sol não se põe por semanas.'),
  Q('A Groenlândia, maior ilha do mundo, fica perto de qual polo?',['Polo Sul','Polo Norte','Equador','Nenhum'],1,'A Groenlândia fica no Ártico, coberta por uma enorme camada de gelo.'),
  Q('Por que pinguins NÃO vivem no Polo Norte?',['Porque faz calor','Porque pinguins vivem no hemisfério Sul, como na Antártida','Porque têm medo de ursos apenas','Porque voam para o sul no verão'],1,'Pinguins são do sul; no norte, quem reina é o urso-polar.')],
 everest:[
  Q('A altitude do Everest é de aproximadamente…',['3.000 m','5.500 m','8.849 m','12.000 m'],2,'O Everest tem cerca de 8.849 metros, o teto do mundo.'),
  Q('Katmandu é a capital de qual país do Himalaia?',['Índia','Nepal','Butão','Paquistão'],1,'Katmandu é a capital do Nepal, porta de entrada para o Everest.'),
  Q('As monções são ventos que trazem muita chuva para o Himalaia em qual época?',['Inverno seco','Verão','Outono','Primavera gelada'],1,'No verão, as monções despejam chuva sobre o sul da Ásia.'),
  Q('As geleiras do Himalaia são importantes porque…',['Guardam água que alimenta grandes rios','Servem de estrada','Produzem sal','Aquecem a montanha'],0,'O gelo derretido alimenta rios como Ganges e Indo.'),
  Q('Os sherpas são conhecidos por quê?',['Navegar no Pacífico','Guiar escaladores nas montanhas do Himalaia','Pescar no Ártico','Construir pirâmides'],1,'Sherpas são guias de altitude famosos pela resistência nas montanhas.'),
  Q('Perto do topo do Everest, o maior perigo para o corpo é…',['Calor','Pouco oxigênio no ar','Chuva tropical','Areia'],1,'Em grande altitude o ar é rarefeito e falta oxigênio.'),
  Q('O Himalaia se formou pelo encontro de quais placas?',['Placa Indiana com a Euroasiática','Placa do Pacífico com a de Nazca','Placa Africana com a Sul-Americana','Nenhuma, foi um vulcão'],0,'A Índia “bate” na Ásia e empurra as montanhas para cima até hoje.'),
  Q('Qual rio sagrado da Índia nasce nas geleiras do Himalaia?',['Nilo','Ganges','Amazonas','Danúbio'],1,'O Ganges nasce no Himalaia e atravessa a Índia.'),
  Q('Uma avalanche é…',['Uma onda do mar','Uma massa de neve que desce a montanha de repente','Um vento do deserto','Uma erupção'],1,'Avalanches são deslizamentos rápidos de neve, muito perigosos.')],
 oceania:[
  Q('Qual é a capital da Nova Zelândia?',['Auckland','Wellington','Sydney','Suva'],1,'Wellington é a capital neozelandesa; Auckland é a maior cidade.'),
  Q('A Grande Barreira de Corais, maior estrutura viva do planeta, fica perto de qual país?',['Nova Zelândia','Austrália','Fiji','Japão'],1,'Ela fica na costa nordeste da Austrália, no Mar de Coral.'),
  Q('O canguru é um animal típico de qual país?',['Nova Zelândia','Austrália','Papua-Nova Guiné','Samoa'],1,'Canguros são marsupiais típicos da Austrália.'),
  Q('Fiji é um país formado por…',['Um deserto','Ilhas no Oceano Pacífico Sul','Montanhas geladas','Uma península'],1,'Fiji é um arquipélago vulcânico do Pacífico Sul.'),
  Q('Grande parte do interior da Austrália é…',['Floresta tropical','Deserto e áreas secas','Geleira','Pântano'],1,'O centro australiano é seco, com desertos como o Simpson.'),
  Q('Sydney, maior cidade australiana, é famosa por quê?',['Pela ópera em forma de velas e pela baía','Pelas pirâmides','Pelo gelo','Pela floresta amazônica'],0,'A Ópera de Sydney fica na baía, cartão-postal da Austrália.'),
  Q('Os maoris são o povo originário de qual país?',['Austrália','Nova Zelândia','Fiji','Tonga'],1,'Os maoris chegaram à Nova Zelândia séculos antes dos europeus.'),
  Q('Muitas ilhas da Oceania têm vulcões porque ficam…',['No Anel de Fogo do Pacífico','Perto do Polo Sul','No meio do Atlântico','Sobre o Saara'],0,'O Anel de Fogo concentra vulcões e terremotos ao redor do Pacífico.'),
  Q('A Oceania fica em qual hemisfério, em relação ao Equador?',['Principalmente no Sul','Principalmente no Norte','Exatamente sobre o Equador','No Polo Norte'],0,'Austrália e Nova Zelândia ficam no hemisfério Sul, como o Brasil.')]
};
function questionBank(placeKey){
  const p=PLACES[placeKey]||PLACES[place];
  return [p.q,...(EXTRA[placeKey]||[]),...(BANK_EXTRA[placeKey]||[])]
    .map((q,i)=>({...q,id:placeKey+':banco:'+i,diff:Math.min(3,Math.floor(i/4)+1)}));
}
function ensureProgress(){
  if(!player)return;
  player.done=player.done||[];player.seenQuestions=player.seenQuestions||[];
  player.phases=player.phases||{};player.genCount=player.genCount||0;player.chestsFound=player.chestsFound||[];
  player.quest=player.quest||0;player.animalsMet=player.animalsMet||[];player.npcSeen=player.npcSeen||[];
  player.signsRead=player.signsRead||[];player.missionsClaimed=player.missionsClaimed||[];
  player.achievementsClaimed=player.achievementsClaimed||[];player.eventClaims=player.eventClaims||{};player.blocks=player.blocks||[];
  player.items=player.items||[];if(typeof ensureEquipped==='function')ensureEquipped();
  player.reinoTeam=player.reinoTeam||null;player.reinoStats=player.reinoStats||{rounds:0,correct:0,total:0,tiles:0,wins:0};
  player.turma=player.turma||'1º EM';player.bimestre=player.bimestre||1;player.place=player.place||'amazonia';
  // migra desafios antigos: pergunta já respondida certa não volta
  player.done.forEach(k=>{const m=k.match(/^(\w+):desafio:(\d+)$/);
    if(m){const id=m[1]+':banco:'+m[2];if(!player.seenQuestions.includes(id))player.seenQuestions.push(id)}});
}
function phaseOf(placeKey){ensureProgress();return (player&&player.phases[placeKey])||1}
function phaseReward(base,phase){return Math.round(base*(1+(phase-1)*.6))}
const DIRS8=['norte','nordeste','leste','sudeste','sul','sudoeste','oeste','noroeste'];
function shuffleOptions(opts,rightText){
  const arr=[...opts].sort(()=>Math.random()-.5);
  return {o:arr,a:arr.indexOf(rightText)};
}
function generatedQuestion(placeKey,phase){
  ensureProgress();
  const p=PLACES[placeKey]||PLACES[place],n=++player.genCount;
  const kind=n%5;let q;
  if(kind===0){ // rosa dos ventos com rumos variados
    const from=Math.floor(Math.random()*8),turn=[1,2,3,4][Math.floor(Math.random()*4)],dir=Math.random()<.5?1:-1;
    const ans=DIRS8[(from+dir*turn+16)%8];
    const wrong=DIRS8.filter(d=>d!==ans).sort(()=>Math.random()-.5).slice(0,3);
    const s=shuffleOptions([ans,...wrong].map(d=>d[0].toUpperCase()+d.slice(1)),ans[0].toUpperCase()+ans.slice(1));
    q={t:`Em ${p.name}, você está virado para o ${DIRS8[from]} e gira ${turn*45}° para a ${dir>0?'direita':'esquerda'}. Para qual direção você fica virado?`,
       ...s,why:`Na rosa dos ventos, cada giro de 45° muda para a direção vizinha: ${DIRS8[from]} → ${ans}.`};
  }else if(kind===1){ // escala de mapa
    const cm=[2,3,4,5,6,8][Math.floor(Math.random()*6)],scale=[5,10,20,25,50][Math.floor(Math.random()*5)]*(phase>2?2:1);
    const ans=cm*scale,s=shuffleOptions([ans,ans+scale,Math.max(1,ans-scale),ans*2].map(v=>v+' km'),ans+' km');
    q={t:`No mapa de ${p.name}, 1 cm vale ${scale} km. A trilha mede ${cm} cm no mapa. Quantos km ela tem de verdade?`,
       ...s,why:`Escala: ${cm} × ${scale} km = ${ans} km.`};
  }else if(kind===2){ // fusos horários
    const diff=[2,3,4,5,6,7,8][Math.floor(Math.random()*7)],hour=[9,10,14,15,16][Math.floor(Math.random()*5)];
    const ans=(hour+diff)%24,s=shuffleOptions([ans,(ans+1)%24,(ans+23)%24,(hour+24-diff)%24].map(v=>v+'h'),ans+'h');
    q={t:`Um lugar a leste de ${p.name} está ${diff} fusos à frente. Se aí são ${hour}h, que horas são nesse lugar?`,
       ...s,why:`Para leste o relógio adianta: ${hour}h + ${diff}h = ${ans}h.`};
  }else if(kind===3){ // coordenadas
    const lat=[5,12,18,23,30,42][Math.floor(Math.random()*6)],south=Math.random()<.6;
    const ans=south?'Hemisfério Sul':'Hemisfério Norte';
    const s=shuffleOptions([ans,south?'Hemisfério Norte':'Hemisfério Sul','Sobre o Equador','Polo Norte'],ans);
    q={t:`Um ponto de ${p.name} está a ${lat}° de latitude ${south?'sul':'norte'}. Em qual hemisfério ele fica?`,
       ...s,why:`Latitude ${south?'sul':'norte'} fica no ${ans}, ${south?'abaixo':'acima'} da linha do Equador.`};
  }else{ // distância e tempo de viagem
    const dist=[60,90,120,150,180,240][Math.floor(Math.random()*6)]*(phase>1?2:1),speed=[30,40,60][Math.floor(Math.random()*3)];
    const ans=dist/speed,s=shuffleOptions([ans,ans+1,Math.max(1,ans-1),ans*2].map(v=>v+' horas'),ans+' horas');
    q={t:`De ${p.name} até o próximo acampamento são ${dist} km. Viajando a ${speed} km por hora, quanto tempo dura a viagem?`,
       ...s,why:`Tempo = distância ÷ velocidade: ${dist} ÷ ${speed} = ${ans} horas.`};
  }
  return {...q,id:placeKey+':gerada:'+n+':'+q.t.length,diff:Math.min(5,phase)};
}
function drawQuestions(placeKey,count=3){
  ensureProgress();
  const phase=phaseOf(placeKey),seen=new Set(player?player.seenQuestions:[]);
  const bank=questionBank(placeKey).filter(q=>!seen.has(q.id));
  const wantDiff=Math.min(3,phase);
  bank.sort((a,b)=>Math.abs(a.diff-wantDiff)-Math.abs(b.diff-wantDiff)||Math.random()-.5);
  const picked=bank.slice(0,count);
  while(picked.length<count)picked.push(generatedQuestion(placeKey,phase));
  if(player){picked.forEach(q=>{if(!player.seenQuestions.includes(q.id))player.seenQuestions.push(q.id)});savePlayer()}
  return picked;
}

const SHOP=[
  {id:'chapeu',slot:'cabeca',name:'Chapéu de explorador',price:40,img:'assets/chapeu.webp'},
  {id:'espada-madeira',slot:'arma',name:'Espada de madeira',price:50,img:'assets/espada-madeira.webp'},
  {id:'mochila',slot:'costas',name:'Mochila de explorador',price:70,img:'assets/mochila.webp'},
  {id:'armadura-couro',slot:'armadura',name:'Armadura de couro',price:80,img:'assets/armadura-couro.webp'},
  {id:'bussola',slot:'acessorio',name:'Bússola antiga',price:90,img:'assets/bussola.webp'},
  {id:'mapa-antigo',slot:'acessorio',name:'Mapa antigo enrolado',price:100,img:'assets/mapa-antigo.webp'},
  {id:'botas',slot:'pes',name:'Botas de trilha',price:110,img:'assets/botas.webp'},
  {id:'espada-ferro',slot:'arma',name:'Espada de ferro',price:140,img:'assets/espada-ferro.webp'},
  {id:'escudo-simples',slot:'escudo',name:'Escudo simples',price:150,img:'assets/escudo-simples.webp'},
  {id:'armadura-bronze',slot:'armadura',name:'Armadura de bronze',price:180,img:'assets/armadura-bronze.webp'},
  {id:'capa',slot:'costas',name:'Capa de explorador',price:200,img:'assets/capa.webp'},
  {id:'escudo-ouro',slot:'escudo',name:'Escudo de ouro',price:220,img:'assets/escudo-ouro.webp'},
  {id:'elmo',slot:'cabeca',name:'Elmo de explorador',price:240,img:'assets/elmo.webp'},
  {id:'armadura-prata',slot:'armadura',name:'Armadura de prata',price:260,img:'assets/armadura-prata.webp'},
  {id:'espada-ouro',slot:'arma',name:'Espada de ouro',price:300,img:'assets/espada-ouro.webp'},
  {id:'armadura-ouro',slot:'armadura',name:'Armadura de ouro',price:350,img:'assets/armadura-ouro.webp'},
  {id:'cajado',slot:'arma',name:'Cajado do explorador',price:160,img:'assets/kit-ilha/ilha-cajado.webp'},
  {id:'lanterna',slot:'acessorio',name:'Lanterna da expedição',price:120,img:'assets/kit-ilha/ilha-lanterna.webp'},
  {id:'barco',slot:'transporte',name:'Barco pequeno',price:420,img:'assets/barco.webp'},
  {id:'armadura-lendaria',slot:'armadura',name:'Armadura lendária',price:480,img:'assets/armadura-lendaria.webp'},
  {id:'espada-lendaria',slot:'arma',name:'Espada lendária',price:500,img:'assets/espada-lendaria.webp'},
  {id:'balao',slot:'transporte',name:'Balão',price:650,img:'assets/balao.webp'},
  {id:'caravela',slot:'transporte',name:'Caravela',price:800,img:'assets/caravela.webp'}
];
function artSrc(name){return (window.ART&&window.ART[name])||('assets/'+name+'.webp')}
/* Equipamento: comprar já equipa no boneco (tabuleiro e telas de lugar).
   Um item por slot; comprar outro do mesmo slot troca o equipado e o
   antigo continua guardado, podendo equipar de novo na loja. */
const SLOT_LABELS={cabeca:'Cabeça',arma:'Arma',escudo:'Escudo',armadura:'Armadura',costas:'Costas',acessorio:'Acessório',pes:'Pés',transporte:'Transporte'};
const SLOT_ORDER=['costas','transporte','armadura','pes','escudo','arma','acessorio','cabeca'];
const ITEM_ART={'chapeu':'ilha-chapeu-de-explorador','espada-madeira':'ilha-espada','espada-ferro':'ilha-espada','espada-ouro':'ilha-espada','espada-lendaria':'ilha-espada','mochila':'ilha-mochila','bussola':'ilha-bussola','mapa-antigo':'ilha-mapa','botas':'ilha-bota','escudo-simples':'ilha-escudo','escudo-ouro':'ilha-escudo','capa':'ilha-capa','cajado':'ilha-cajado','lanterna':'ilha-lanterna'};
function itemArt(item){return artSrc(ITEM_ART[item.id]||item.id)}
function ensureEquipped(){
  if(!player)return;
  player.items=player.items||[];
  if(!player.equipped||typeof player.equipped!=='object'||Array.isArray(player.equipped)){
    // Migração de quem já tinha comprado: equipa o mais recente de cada slot.
    player.equipped={};
    player.items.forEach(id=>{const it=SHOP.find(i=>i.id===id);if(it)player.equipped[it.slot]=it.id});
  }
  Object.keys(player.equipped).forEach(slot=>{
    const it=SHOP.find(i=>i.id===player.equipped[slot]);
    if(!it||it.slot!==slot||!player.items.includes(it.id))delete player.equipped[slot];
  });
}
function equippedItems(){
  if(!player)return[];
  ensureEquipped();
  return SLOT_ORDER.map(slot=>SHOP.find(i=>i.id===player.equipped[slot])).filter(Boolean);
}
function isEquipped(id){return !!(player&&player.equipped&&Object.values(player.equipped).includes(id))}
function equipItem(id){
  const it=SHOP.find(i=>i.id===id);if(!it||!player.items.includes(id))return null;
  ensureEquipped();player.equipped[it.slot]=it.id;savePlayer();return it;
}
function unequipItem(id){
  const it=SHOP.find(i=>i.id===id);if(!it)return null;
  ensureEquipped();if(player.equipped[it.slot]===id)delete player.equipped[it.slot];
  savePlayer();return it;
}
function equipmentOverlayHTML(){
  return equippedItems().map(i=>`<img class="equip-item equip-${i.slot} equip-${i.id}" src="${itemArt(i)}" alt="" title="${i.name} equipado" aria-hidden="true">`).join('');
}
function equipmentListHTML(){
  const eq=equippedItems();
  if(!eq.length)return '<p class="note equip-empty">Nenhum equipamento no boneco ainda. Compre na Loja: a espada, o chapéu e a armadura já entram equipados.</p>';
  return `<div class="equip-list" aria-label="Equipamentos do boneco">${eq.map(i=>`<span class="equip-chip"><img src="${itemArt(i)}" alt=""><small>${SLOT_LABELS[i.slot]}</small><b>${i.name}</b></span>`).join('')}</div>`;
}
function refreshGameView(){
  if(!player||typeof view==='undefined')return;
  if(view==='board')renderBoard();else renderPlace();
}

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
  const stage=typeof evolutionStage==='function'?evolutionStage(player.xp):{key:'heroi',name:'Explorador'};
  const img=artSrc(stage.key+'-'+(player.gender==='f'?'f':'m'));
  const heroEl=$('#hero');if(heroEl)heroEl.src=img;$('#hud-avatar').src=img;
  $('#hud-class').textContent=stage.name+' · Nível '+level(player.xp)+' · '+player.matricula;
}
function reward(coins,xp,msg){
  const before=level(player.xp);
  player.coins+=coins;player.xp+=xp;savePlayer();renderHud();
  toast(msg+`  +${coins} moedas · +${xp} XP`);
  floater(`+${xp} XP · +${coins} 🪙`);burst();sfx('ok');
  if(level(player.xp)>before)setTimeout(()=>{toast('⭐ Você subiu para o nível '+level(player.xp)+'!');sfx('win');burst()},900);
}
function openPanel(title,html){$('#panel-title').textContent=title;$('#panel-body').innerHTML=html;$('#panel-wrap').hidden=false}
function closePanel(){$('#panel-wrap').hidden=true}
$('#panel-close').onclick=closePanel;
$('#panel-wrap').addEventListener('click',e=>{if(e.target.id==='panel-wrap')closePanel()});

function quiz(placeKey,rewardCoins=30,rewardXp=40,session=null){
  ensureProgress();
  const p=PLACES[placeKey]||PLACES[place];
  const phase=phaseOf(placeKey);
  if(!session)session={questions:drawQuestions(placeKey,3),i:0,correct:0,phase,
    coins:phaseReward(rewardCoins,phase),xp:phaseReward(rewardXp,phase)};
  const questions=session.questions,i=session.i,q=questions[i],last=i===questions.length-1;
  openPanel('Desafio · '+p.name+' · Fase '+session.phase,
    `<p class="note">Pergunta ${i+1} de ${questions.length} · valendo 🪙 ${session.coins} e ⭐ ${session.xp} XP nesta fase</p><p class="quiz-q">${q.t}</p><div class="options">${q.o.map((o,j)=>`<button type="button" data-i="${j}">${o}</button>`).join('')}</div><p class="feedback" hidden></p><p><button type="button" class="primary" data-next hidden>${last?'Concluir fase ✓':'Próxima pergunta ➜'}</button></p>`);
  let answered=false;
  $$('#panel-body .options button').forEach(btn=>btn.onclick=()=>{
    if(answered)return;answered=true;
    const right=+btn.dataset.i===q.a;
    $$('#panel-body .options button').forEach(b=>{b.disabled=true;if(+b.dataset.i===q.a)b.classList.add('right')});
    if(!right)btn.classList.add('wrong');
    const f=$('#panel-body .feedback');f.hidden=false;
    f.textContent=(right?'✅ Você acertou! ':'💡 Ainda não. ')+q.why;
    if(right){session.correct++;
      reward(Math.max(1,Math.round(session.coins/questions.length)),
             Math.max(1,Math.round(session.xp/questions.length)),
             'Fase '+session.phase+', pergunta '+(i+1)+'!');
      if(placeKey==='amazonia'&&typeof advanceStory==='function')advanceStory(Math.min(4,2+i));
    }else sfx('bad');
    const next=$('#panel-body [data-next]');next.hidden=false;next.focus();
    next.onclick=()=>{
      if(!last){session.i++;quiz(placeKey,rewardCoins,rewardXp,session)}
      else{
        closePanel();
        if(session.correct>=2&&player){
          player.phases[placeKey]=session.phase+1;savePlayer();
          toast('🏆 Fase '+session.phase+' de '+p.name+' concluída com '+session.correct+'/'+questions.length+'! Próxima fase vale mais XP e moedas, com perguntas novas.');
          sfx('win');burst();
        }else toast('Fase '+session.phase+' de '+p.name+': '+session.correct+'/'+questions.length+'. Acerte pelo menos 2 para avançar de fase — as perguntas serão outras!');
          if(typeof view!=='undefined'){if(view==='board')renderBoard();else renderPlace()}
      }
    };
  });
}

const PANELS={
  missoes(){
    ensureProgress();
    const m=nextMission();
    openPanel('Missões em cadeia',`
      ${m?`<div class="card"><h3>🧭 Próxima: ${m.title}</h3><p>${m.desc}</p><p>Recompensa: 🪙 ${m.coins} · ⭐ ${m.xp} XP</p>
      ${m.test()?`<button data-act="claim" data-id="${m.id}">Receber recompensa 🎁</button>`:'<button data-act="board">Ir ao tabuleiro</button>'}</div>`
      :'<p class="note">🏆 Todas as missões da cadeia cumpridas!</p>'}
      <div class="grid" style="margin-top:12px">
      <div class="card"><img src="assets/sala-brasil.webp" alt=""><h3>Missão #1 · Tribunal das Imagens</h3><p>Como a arte do século XVI inventou o “Novo Mundo”.</p><button data-act="tribunal">Começar fase ${phaseOf('tribunal')}</button></div>
      <div class="card"><img src="assets/sala-amazonia.webp" alt=""><h3>Desafio do lugar atual</h3><p>${PLACES[place].name}, perguntas sempre novas.</p><button data-act="quiz" data-place="${place}">Jogar fase ${phaseOf(place)}</button></div>
      <div class="card"><img src="assets/mapa-mundi.webp" alt=""><h3>Atividade da turma</h3><p>${player.turma} · ${player.bimestre}º bimestre, sem repetir.</p><button data-act="turma">Fazer atividade</button></div>
      </div>
      <div class="mission-list" style="margin-top:12px">${MISSION_CHAIN.map(x=>`<span class="${player.missionsClaimed.includes(x.id)?'done':x.test()?'ready':''}">${player.missionsClaimed.includes(x.id)?'✅':x.test()?'🎁':'⬜'} ${x.title}</span>`).join('')}</div>`);
  },
  minijogos(){
    openPanel('Minijogos',`<div class="grid">
      <div class="card reino-card-entry"><div class="reino-entry-art" aria-hidden="true"><i class="hex h-red"></i><i class="hex h-blue"></i><i class="hex h-green"></i><i class="hex h-yellow"></i></div><h3>👑 Reino das Cores</h3><p>Em equipe: acerte Geografia sem repetir, junte bandeiras e toque na fronteira para espalhar a cor da sua equipe antes do tempo acabar.</p><button data-act="reino">Entrar no reino</button></div>
      <div class="card"><img src="assets/sala-amazonia.webp" alt=""><h3>Escape Room</h3><p>Ache o objeto escondido, responda e abra a porta.</p><button data-act="escape">Jogar</button></div>
      <div class="card"><img src="assets/rosa-dos-ventos.webp" class="item" alt=""><h3>Rosa dos Ventos</h3><p>Ouça a pista, gire a agulha e abra o baú.</p><button data-act="chest">Jogar</button></div>
      <div class="card"><img src="assets/sala-brasil.webp" alt=""><h3>Desafio rápido</h3><p>Perguntas do lugar onde você está: ${PLACES[place].name}.</p><button data-act="quiz" data-place="${place}">Jogar</button></div>
      <div class="card"><img src="assets/npc-vilao.webp" class="item" alt=""><h3>Verdadeiro ou Falso</h3><p>Tribunal das Imagens, fase ${phaseOf('tribunal')}.</p><button data-act="tribunal">Jogar</button></div>
    </div>`);
  },
  viajar(){closePanel();showBoard()},
  loja(){
    ensureEquipped();
    openPanel('Loja do explorador',`<p class="note">Você tem <b>${player.coins} moedas</b>. Ao comprar, o item <b>já entra equipado no boneco</b>, na página inicial e nas telas de lugar. Um item por lugar do corpo: comprar outra espada troca a espada equipada, e a antiga fica guardada para equipar quando quiser.</p>
      <h3 class="equip-title">🧍 Equipado no boneco agora</h3>${equipmentListHTML()}
      <div class="grid" style="margin-top:14px">${SHOP.map(i=>{
      const own=player.items.includes(i.id),eq=isEquipped(i.id);
      const status=eq?'✅ Equipado no boneco':own?'Guardado na mochila':'🪙 '+i.price+' moedas';
      const btn=eq?`<button data-act="unequip" data-id="${i.id}">Desequipar</button>`
        :own?`<button data-act="equip" data-id="${i.id}">Equipar</button>`
        :`<button data-act="buy" data-id="${i.id}">Comprar e equipar</button>`;
      return `<div class="card ${eq?'equipped':''}"><img class="item" src="${itemArt(i)}" alt=""><h3>${i.name}</h3><p>${SLOT_LABELS[i.slot]} · ${status}</p>${btn}</div>`}).join('')}</div>`);
  },
  construir(){
    const blocks=player.blocks||[];
    openPanel('Construir meu mundinho',`<p class="note">Toque num quadrado para colocar um bloco. Toque de novo para tirar.</p>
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
closePanel();goPlace(b.dataset.place);
  }
  if(act==='quiz')quiz(b.dataset.place||place);
  if(act==='turma')curriculumQuiz();
  if(act==='board'){closePanel();showBoard()}
  if(act==='claim'){closePanel();claimMission(b.dataset.id)}
  if(act==='chest')chestChallenge();
  if(act==='escape')escapeRoom();
  if(act==='tribunal')tribunal();
  if(act==='reino')reinoPanel();
  if(act==='buy'){
    const item=SHOP.find(i=>i.id===b.dataset.id);
    if(player.items.includes(item.id)){equipItem(item.id);refreshGameView();toast('⚔️ '+item.name+' equipado no boneco!');PANELS.loja();return}
    if(player.coins<item.price){toast('Faltam moedas. Cumpra missões e minijogos para ganhar mais!');return}
    player.coins-=item.price;player.items.push(item.id);equipItem(item.id);
    savePlayer();renderHud();refreshGameView();sfx('win');burst();
    toast('⚔️ '+item.name+' comprado e já equipado no boneco!');PANELS.loja();
  }
  if(act==='equip'){
    const item=equipItem(b.dataset.id);if(item){refreshGameView();toast('⚔️ '+item.name+' equipado no boneco!');PANELS.loja()}
  }
  if(act==='unequip'){
    const item=unequipItem(b.dataset.id);if(item){refreshGameView();toast(item.name+' guardado na mochila.');PANELS.loja()}
  }
});

const TRIBUNAL_EXTRA=[
  {t:'Lorde Gravura: “Os mapas antigos eram perfeitos, iguais aos de satélite!” Verdadeiro ou falso?',a:false,why:'Mapas antigos tinham erros enormes: costas inventadas, ilhas que não existiam e monstros no mar.'},
  {t:'Gravadores europeus copiavam imagens uns dos outros, espalhando os mesmos erros. Verdadeiro ou falso?',a:true,why:'Uma imagem inventada era copiada por muitos livros e virava “verdade” para a Europa inteira.'},
  {t:'Os povos indígenas da América já conheciam e mapeavam seu território antes dos europeus. Verdadeiro ou falso?',a:true,why:'Indígenas conheciam rios, caminhos e estações muito antes da chegada europeia.'},
  {t:'No século XVI, todo europeu sabia exatamente o tamanho da América. Verdadeiro ou falso?',a:false,why:'Levou séculos para mapear o continente; no início, achavam que era parte da Ásia.'},
  {t:'Uma imagem pode mentir mesmo parecendo muito realista. Verdadeiro ou falso?',a:true,why:'É a lição do Tribunal: desenho bonito não é prova. Hoje vale para fotos e vídeos também.'},
  {t:'De Bry viajou pessoalmente para desenhar cada cena da América. Verdadeiro ou falso?',a:false,why:'De Bry nunca cruzou o Atlântico: gravou a partir de relatos de outros.'}
];
const TRIBUNAL=[
  {t:'Lorde Gravura ri: “Theodore de Bry desenhou a América sem nunca ter pisado nela!” Verdadeiro ou falso?',a:true,why:'De Bry gravou imagens da América a partir de relatos, sem viajar para cá. Eram as “Fake News do século XVI”.'},
  {t:'Nos mapas antigos, os desenhistas colocavam monstros marinhos nos oceanos desconhecidos. Verdadeiro ou falso?',a:true,why:'Sem câmeras nem viagens para todo lugar, a imaginação preenchia os vazios dos mapas com monstros e criaturas inventadas.'},
  {t:'No século XVI, os europeus já tinham câmeras fotográficas para registrar a América. Verdadeiro ou falso?',a:false,why:'Não havia fotografia: o registro era desenho e gravura, feitos a partir de relatos, e muita coisa era inventada.'}
];
function tribunal(session=null){
  ensureProgress();
  const phase=phaseOf('tribunal');
  if(!session){
    const seen=new Set(player?player.seenQuestions:[]);
    const all=[...TRIBUNAL,...TRIBUNAL_EXTRA].map((q,i)=>({...q,id:'tribunal:banco:'+i}))
      .filter(q=>!seen.has(q.id)).sort(()=>Math.random()-.5);
    const questions=all.slice(0,3);
    while(questions.length<3){const g=generatedQuestion('brasil',phase);questions.push({...g,t:g.t+' (Verdadeiro ou falso: a resposta é “'+g.o[g.a]+'”.)',a:true})}
    if(player){questions.forEach(q=>{if(!player.seenQuestions.includes(q.id))player.seenQuestions.push(q.id)});savePlayer()}
    session={questions,i:0,correct:0,phase,coins:phaseReward(50,phase),xp:phaseReward(70,phase)};
  }
  const i=session.i,q=session.questions[i],last=i===session.questions.length-1;
  openPanel('Missão #1 · Tribunal das Imagens · Fase '+session.phase,`<img src="assets/npc-vilao.webp" alt="Lorde Gravura" style="height:170px;object-fit:contain;display:block;margin:auto">
    <p class="note">Pergunta ${i+1} de ${session.questions.length} · valendo 🪙 ${session.coins} e ⭐ ${session.xp} XP</p>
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
    if(right){session.correct++;
      reward(Math.max(1,Math.round(session.coins/session.questions.length)),
             Math.max(1,Math.round(session.xp/session.questions.length)),'Tribunal, fase '+session.phase+'!');
    }else sfx('bad');
    const next=$('#panel-body [data-next]');next.hidden=false;next.focus();
    next.onclick=()=>{
      if(!last){session.i++;tribunal(session)}
      else{closePanel();
        if(session.correct>=2&&player){player.phases.tribunal=session.phase+1;savePlayer();
          toast('🏆 Tribunal fase '+session.phase+' concluída! A próxima vale mais XP, com perguntas novas.');sfx('win')}
        else toast('Tribunal: '+session.correct+'/'+session.questions.length+'. Acerte 2 para avançar de fase.')}
    };
  });
}

/* Baú com sentido: pista da história + referência do cenário.
   O aluno gira a agulha da rosa dos ventos até apontar da referência
   (samaúma, ponte, rio...) para o lugar da pista. Nada de botão com a
   resposta escrita do lado. Alterna com pergunta de Geografia da
   Amazônia sorteada sem repetir para aquele aluno. */
const CHEST_DIRS=[
  {name:'norte',short:'N',angle:0},{name:'nordeste',short:'NE',angle:45},
  {name:'leste',short:'L',angle:90},{name:'sudeste',short:'SE',angle:135},
  {name:'sul',short:'S',angle:180},{name:'sudoeste',short:'SO',angle:225},
  {name:'oeste',short:'O',angle:270},{name:'noroeste',short:'NO',angle:315}];
const CHEST_REFS=[
  {name:'samaúma gigante',icon:'🌳'},{name:'ponte de madeira',icon:'🌉'},
  {name:'pedra grande do rio',icon:'🪨'},{name:'placa antiga da trilha',icon:'🪧'},
  {name:'acampamento da margem',icon:'⛺'},{name:'porto da canoa',icon:'🛶'}];
const CHEST_TARGETS=[
  {name:'cachoeira escondida',icon:'💦'},{name:'ninho da arara',icon:'🦜'},
  {name:'vitória-régia do lago',icon:'🪷'},{name:'pedra do boto',icon:'🐬'},
  {name:'açaizeiro carregado',icon:'🌴'},{name:'curva do rio que canta',icon:'🌊'}];
function chestSnapAngle(deg){return ((Math.round(deg/45)*45)%360+360)%360}
function chestDirFromAngle(deg){return CHEST_DIRS[chestSnapAngle(deg)/45]}
function chestVector(angle){const r=angle*Math.PI/180;return {x:Math.sin(r),y:-Math.cos(r)}}
function pickChestOrientation(){
  ensureProgress();
  if(player){player.seenChestChallenges=player.seenChestChallenges||[]}
  const seen=new Set(player?player.seenChestChallenges:[]);
  const combos=[];
  CHEST_REFS.forEach((ref,ri)=>CHEST_TARGETS.forEach((target,ti)=>CHEST_DIRS.forEach((dir,di)=>{
    const id=`orient:${ri}:${ti}:${di}`;
    if(!seen.has(id))combos.push({id,ref,target,dir});
  })));
  const picked=combos.length?combos[Math.floor(Math.random()*combos.length)]
    :{id:'orient:extra:'+Date.now(),ref:CHEST_REFS[0],target:CHEST_TARGETS[0],dir:CHEST_DIRS[Math.floor(Math.random()*8)]};
  if(player){player.seenChestChallenges.push(picked.id);savePlayer()}
  return picked;
}
function chestChallenge(chestId=null,attempt=0){
  ensureProgress();
  const chestPhase=1+Math.floor(foundChests().length/6);
  const title=chestId!==null?`Baú perdido ${chestId+1} da Amazônia`:'Baú da Amazônia';
  const finish=right=>{
    const next=$('#panel-body [data-next]'),close=$('#panel-body [data-close]'),retry=$('#panel-body [data-retry]');
    if(right){
      reward(phaseReward(40,chestPhase),phaseReward(50,chestPhase),'Tesouro encontrado!');
      if(chestId!==null&&player){player.chestsFound=player.chestsFound||[];
        if(!player.chestsFound.includes(chestId))player.chestsFound.push(chestId);
        savePlayer()}
      next.hidden=false;close.hidden=false;next.focus();
      next.onclick=()=>{closePanel();if(view==='place')renderPlace();else renderBoard()};
    }else{
      sfx('bad');retry.hidden=false;close.hidden=false;retry.focus();
      retry.onclick=()=>chestChallenge(chestId,attempt+1);
    }
    close.onclick=()=>closePanel();
  };
  const buttons=`<p><button type="button" class="primary" data-next hidden>Caçar próximo baú 🧭</button>
    <button type="button" class="primary" data-retry hidden>Ouvir outra pista da Dona Iara 🌿</button>
    <button type="button" class="ghost" data-close hidden>Voltar</button></p>`;
  // Alterna: orientação no cenário / pergunta da Amazônia sem repetir.
  const orientation=((chestId===null?Math.floor(Math.random()*2):chestId)+attempt)%2===0;
  if(!orientation){
    const q=drawQuestions('amazonia',1)[0];
    const intros=[
      'Dona Iara guarda a chave deste baú e só entrega para quem conhece a floresta:',
      'Na tampa do baú, a Dona Iara gravou uma pergunta sobre a Amazônia:',
      'O rio sussurra uma pergunta. Acertando, a fechadura do baú se abre:'];
    openPanel(title,`<p class="note">${intros[attempt%intros.length]}</p>
      <p class="quiz-q">${q.t}</p>
      <div class="options">${q.o.map((o,i)=>`<button data-opt="${i}">${o}</button>`).join('')}</div>
      <p class="feedback" hidden></p>${buttons}`);
    let answered=false;
    $$('#panel-body [data-opt]').forEach(b=>b.onclick=()=>{
      if(answered)return;answered=true;
      const right=+b.dataset.opt===q.a;
      $$('#panel-body [data-opt]').forEach(x=>{x.disabled=true;if(+x.dataset.opt===q.a)x.classList.add('right')});
      if(!right)b.classList.add('wrong');
      const f=$('#panel-body .feedback');f.hidden=false;
      f.textContent=(right?'🎉 O baú se abriu! ':'🌿 A fechadura não cedeu. ')+q.why;
      finish(right);
    });
    return;
  }
  const {ref,target,dir}=pickChestOrientation();
  const v=chestVector(dir.angle);
  const tx=50+v.x*36,ty=50+v.y*36;
  let needle=chestSnapAngle(dir.angle+[90,135,180,225,270][Math.floor(Math.random()*5)]);
  openPanel(title,`
    <p class="note">Dona Iara sussurra: “Você está junto da <b>${ref.name}</b>. Ouça o canto que vem da <b>${target.name}</b> e aponte a agulha da rosa dos ventos para lá. O <b>N</b> do mapa marca o norte.”</p>
    <div class="chest-play">
      <div class="chest-scene" aria-label="Mapa da cena: ${ref.name} no centro e ${target.name} ao redor">
        <span class="scene-north">N ↑</span><span class="scene-river"></span>
        <span class="scene-tree" style="left:12%;top:18%">🌿</span>
        <span class="scene-tree" style="left:82%;top:74%">🌿</span>
        <span class="scene-tree" style="left:16%;top:80%">🍃</span>
        <span class="scene-point ref" style="left:50%;top:50%"><i>${ref.icon}</i><small>${ref.name}</small></span>
        <span class="scene-point target" style="left:${tx}%;top:${ty}%"><i>${target.icon}</i><small>${target.name}</small></span>
      </div>
      <div class="rose-wrap">
        <div class="rose" id="chest-rose" role="slider" tabindex="0" aria-label="Rosa dos ventos: arraste a agulha ou use as setas do teclado">
          ${CHEST_DIRS.map(d=>`<span class="rose-dir" style="--a:${d.angle}deg">${d.short}</span>`).join('')}
          <span class="rose-needle" id="chest-needle"><i></i></span>
          <span class="rose-center"></span>
        </div>
        <p class="note rose-read">Arraste a agulha até apontar da ${ref.name} para a ${target.name}.</p>
        <button type="button" class="primary" id="chest-confirm">Abrir o baú com essa direção 🔓</button>
      </div>
    </div>
    <p class="feedback" hidden></p>${buttons}`);
  const rose=$('#chest-rose'),needleEl=$('#chest-needle'),read=$('#panel-body .rose-read');
  const drawNeedle=()=>{needleEl.style.transform=`rotate(${needle}deg)`;
    read.textContent=`Agulha apontando para ${chestDirFromAngle(needle).name}. Confira no mapa: da ${ref.name} até a ${target.name}.`};
  drawNeedle();
  let dragging=false,answered=false;
  const setFromEvent=e=>{
    const r=rose.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
    if(Math.hypot(dx,dy)<8)return;
    needle=chestSnapAngle(Math.atan2(dx,-dy)*180/Math.PI);drawNeedle();
  };
  rose.addEventListener('pointerdown',e=>{if(answered)return;dragging=true;rose.setPointerCapture(e.pointerId);setFromEvent(e)});
  rose.addEventListener('pointermove',e=>{if(dragging&&!answered)setFromEvent(e)});
  ['pointerup','pointercancel'].forEach(ev=>rose.addEventListener(ev,()=>dragging=false));
  rose.addEventListener('keydown',e=>{
    if(answered)return;
    if(e.key==='ArrowRight'||e.key==='ArrowUp'){needle=chestSnapAngle(needle+45);drawNeedle();e.preventDefault()}
    if(e.key==='ArrowLeft'||e.key==='ArrowDown'){needle=chestSnapAngle(needle-45);drawNeedle();e.preventDefault()}
  });
  $('#chest-confirm').onclick=()=>{
    if(answered)return;answered=true;
    const right=needle===dir.angle;
    $('#chest-confirm').disabled=true;rose.classList.toggle('right',right);rose.classList.toggle('wrong',!right);
    const f=$('#panel-body .feedback');f.hidden=false;
    const vertical=dir.angle===0||dir.angle===180?'':(v.y<0?'para cima no mapa':'para baixo no mapa');
    const horizontal=dir.angle===90||dir.angle===270?'':(v.x>0?'à direita':'à esquerda');
    const where=[vertical,horizontal].filter(Boolean).join(' e ');
    f.textContent=right
      ?`🎉 O baú se abriu! A ${target.name} fica a ${dir.name} da ${ref.name}${where?` (${where})`:''}, e a voz do rio voltou um pouco mais.`
      :`🧭 A fechadura não cedeu. Olhe o mapa de novo: a ${target.name} fica a ${dir.name} da ${ref.name}${where?` (${where})`:''}. Norte é para cima, leste à direita, sul para baixo e oeste à esquerda.`;
    finish(right);
  };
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
$$('.gender-btn').forEach(b=>b.onclick=()=>{gender=b.dataset.gender;$$('.gender-btn').forEach(x=>x.classList.toggle('active',x===b));$('.login-hero').src=artSrc(gender==='f'?'heroi-f':'heroi-m')});
$('#form-aluno').onsubmit=e=>{
  e.preventDefault();
  const mat=$('#matricula').value.trim(),sen=$('#senha-aluno').value.trim();
  if(!mat)return;
  if(sen!==mat){toast('Senha: digite sua matrícula de novo.');return}
  player=store.get('player:'+mat,null)||{matricula:mat,name:'Explorador '+mat,gender,coins:100,xp:0,items:[],done:[],blocks:[],seenQuestions:[],phases:{},genCount:0,chestsFound:[]};
  ensureProgress();
  player.gender=gender;savePlayer();show('world');enterGame();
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
    body.innerHTML=`<h3>Desempenho dos alunos</h3>${players.length?`<table><tr><th>Matrícula</th><th>Explorador</th><th>Nível</th><th>XP</th><th>Moedas</th><th>Turma</th><th>Nota atividades</th></tr>${players.map(p=>{const ls=store.get('launches',[]).filter(l=>String(l.matricula)===String(p.matricula));const avg=ls.length?(ls.reduce((s,l)=>s+(+l.nota||0),0)/ls.length).toFixed(1).replace('.',',')+' / 8':'—';return `<tr><td>${p.matricula}</td><td>${p.name}</td><td>${level(p.xp)}</td><td>${p.xp}</td><td>${p.coins}</td><td>${p.turma||'—'} · ${p.bimestre||1}º bim</td><td>${avg}</td></tr>`}).join('')}</table>`:'<p class="note">Nenhum aluno entrou neste aparelho ainda.</p>'}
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
      const stu=store.get('player:'+$('#photo-mat').value.trim(),null);
      if(stu){stu.xp=(stu.xp||0)+50;stu.coins=(stu.coins||0)+30;store.set('player:'+stu.matricula,stu)}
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
  if(tab==='reino'){renderTeacherReino(body);return}
  if(tab==='turmas'){
    body.innerHTML=`<h3>Turmas e planejamento</h3><p class="note">Planejamento separado por turma e ano, sem misturar conteúdos. O 1º bimestre de Geografia do 1º ano do Ensino Médio já é a base: habilidades EM13CHS101, EM13CHS104, EM13CHS103, EM13CHS106 e EM13CHS206, com Geografia como ciência espacial, localização no espaço geográfico e elementos básicos de um mapa, adaptado em missões RPG.</p>
    <p class="note">Os outros bimestres e turmas entram importando o planejamento oficial de cada um, mantendo as habilidades e adaptando o resto para o jogo.</p>`;
  }
}


/* ===== Novo formato simples: Tabuleiro da Expedição + telas por lugar =====
   Sem mundo aberto gigante, sem câmera, sem colisão quebrada.
   O aluno anda num tabuleiro/mapa de lugares, entra numa tela separada
   de cada lugar, caminha com setas/WASD ou toque até a plaquinha, o NPC,
   o animal, o baú ou o portal de desafio, e aperta E ou toca para interagir.
   A ideia principal continua: nota por atividades dinâmicas, boneco
   evoluindo, XP, moedas, missões em cadeia, minijogos, quizzes sem repetir. */
const PLACE_ORDER=['porto','brasil','amazonia','egito','japao','europa','polo','everest','oceania'];
const PLACE_INFO={
 porto:{sheet:'explorador',npc:'Capitão Rota',npcImg:'assets/npc-explorador-antigo.webp',sign:'Plaquinha do porto: o Sol nasce no leste e se põe no oeste. A agulha da bússola aponta para o norte.',animal:'Gaivota do porto',animalFact:'Gaivotas usam o vento e a costa para se orientar, como os navegadores usavam as estrelas.',tip:'Aprenda a rosa dos ventos aqui: N, NE, L, SE, S, SO, O e NO.'},
 brasil:{sheet:'professor',npc:'Dona Iara',npcImg:'assets/rosa-dos-ventos.webp',sign:'Plaquinha das Terras do Brasil: 5 regiões, 26 estados e o Distrito Federal. Cuiabá é a capital de Mato Grosso.',animal:'Tucano',animalFact:'O tucano espalha sementes pela floresta e ajuda novas árvores a nascer.',tip:'Rios, regiões, capitais e biomas do Brasil.'},
 amazonia:{sheet:'professor',npc:'Mestre Atlas',npcImg:'assets/npc-professor.webp',sign:'Plaquinha da floresta: “O rio que parou de cantar”. A samaúma é a rainha da floresta.',animal:'Arara-azul',animalFact:'A arara come frutos e espalha sementes voando longe pela floresta.',tip:'Clima equatorial, rios voadores, várzea e Encontro das Águas.'},
 egito:{sheet:'professor',npc:'Escriba do Nilo',npcImg:'assets/npc-professor.webp',sign:'Plaquinha do deserto: sem o rio Nilo, quase não haveria cidades no Egito.',animal:'Camelo',animalFact:'O camelo guarda gordura na corcova e aguenta dias sem beber água no deserto.',tip:'Saara, delta, oásis e o Canal de Suez.'},
 japao:{sheet:'professor',npc:'Guardiã do Templo',npcImg:'assets/npc-professor.webp',sign:'Plaquinha do templo: o Japão é um arquipélago no Anel de Fogo do Pacífico.',animal:'Macaco-da-neve',animalFact:'Macacos japoneses tomam banho em águas termais para fugir do frio.',tip:'Ilhas, vulcões, terremotos e tsunamis.'},
 europa:{sheet:'explorador',npc:'Cavaleira do Castelo',npcImg:'assets/npc-explorador-antigo.webp',sign:'Plaquinha do castelo: Portugal e Espanha ficam na Península Ibérica, de frente para o Atlântico.',animal:'Lobo-europeu',animalFact:'Lobos voltaram a viver em várias florestas da Europa depois de quase sumirem.',tip:'Alpes, Danúbio, Mediterrâneo e clima temperado.'},
 polo:{sheet:'explorador',npc:'Guardião do Gelo',npcImg:'assets/npc-explorador-antigo.webp',sign:'Plaquinha do gelo: no Polo Norte, qualquer caminho leva para o sul.',animal:'Urso-polar',animalFact:'O urso-polar vive no Ártico. Pinguim é do hemisfério Sul, não daqui!',tip:'Aurora boreal, noite polar e sol da meia-noite.'},
 everest:{sheet:'professor',npc:'Guia Sherpa',npcImg:'assets/npc-professor.webp',sign:'Plaquinha da montanha: o Everest tem cerca de 8.849 m, no Himalaia.',animal:'Panda-vermelho',animalFact:'O panda-vermelho vive nas florestas frias das montanhas da Ásia.',tip:'Altitude, geleiras, monções e placas tectônicas.'},
 oceania:{sheet:'explorador',npc:'Navegadora do Pacífico',npcImg:'assets/npc-explorador-antigo.webp',sign:'Plaquinha da ilha: a Austrália é o maior país da Oceania; a capital é Camberra.',animal:'Canguru',animalFact:'O canguru carrega o filhote na bolsa e é símbolo da Austrália.',tip:'Ilhas do Pacífico, corais e vulcões.'}
};
/* Atividade da turma por bimestre (conteúdo de Geografia, sem repetir) */
const CURRICULUM={
 1:[Q('Geografia é a ciência que estuda principalmente o quê?',['Só os planetas','O espaço geográfico e a relação entre sociedade e natureza','Só os rios','As línguas antigas'],1,'Geografia estuda o espaço geográfico: natureza, sociedade e como se relacionam.'),
    Q('Qual elemento NÃO pode faltar num mapa?',['Desenho de monstro','Título, legenda, escala e orientação','Foto do autor','Rima'],1,'Mapa precisa de título, legenda, escala, orientação e fonte.'),
    Q('A rosa dos ventos serve para quê?',['Medir a chuva','Mostrar as direções: norte, sul, leste e oeste','Contar habitantes','Medir altitude'],1,'Ela orienta a leitura do mapa pelas direções cardeais e colaterais.'),
    Q('Paisagem natural é aquela…',['Feita só por prédios','Formada principalmente pela natureza','Sem nenhum ser vivo','Dentro de um shopping'],1,'Paisagem natural tem pouca ou nenhuma ação humana; a cultural é transformada pelas pessoas.'),
    Q('Lugar, em Geografia, é…',['Qualquer ponto do planeta sem significado','O espaço vivido, com o qual a pessoa tem ligação','Só a capital do país','O fundo do mar'],1,'Lugar é onde a vida acontece e cria identidade: casa, escola, bairro.')],
 2:[Q('O que é uma bacia hidrográfica?',['Uma banheira grande','A área onde as águas escorrem para um rio principal','Um lago salgado','Uma cachoeira'],1,'Todos os riachos da área drenam para o rio principal da bacia.'),
    Q('Clima é diferente de tempo porque clima é…',['O que acontece só hoje','A média das condições ao longo de muitos anos','Sempre chuva','Só a temperatura do meio-dia'],1,'Tempo é o momento; clima é o padrão de muitos anos.'),
    Q('Qual bioma brasileiro é conhecido pelas árvores tortuosas e estação seca?',['Amazônia','Cerrado','Mata Atlântica','Pampa'],1,'O Cerrado, no Centro-Oeste, tem árvores de casca grossa e troncos tortos.'),
    Q('Relevo é…',['O conjunto das formas da superfície: montanhas, planaltos, planícies','Só o fundo do oceano','O vento','A população'],0,'Relevo são as formas da superfície terrestre.'),
    Q('A linha do Equador passa por qual região do Brasil?',['Sul','Norte','Sudeste','Nordeste'],1,'O Equador corta o norte do Brasil, perto de Macapá e da Amazônia.')],
 3:[Q('Urbanização é…',['O crescimento das cidades e da população urbana','Plantar árvores na cidade','Mudar para o campo','Construir estradas de terra'],0,'Urbanização é quando a população urbana cresce mais que a rural.'),
    Q('Êxodo rural é a saída de pessoas…',['Da cidade para o campo','Do campo para a cidade','Do Brasil para o exterior','Da praia para a montanha'],1,'Muita gente sai do campo buscando emprego e serviços na cidade.'),
    Q('Agricultura familiar é feita principalmente por…',['Grandes empresas estrangeiras','Famílias que trabalham na própria terra','Robôs','Pescadores do oceano'],1,'A família planta, colhe e vende, produzindo boa parte da comida do Brasil.'),
    Q('Um mapa temático mostra…',['Só estradas','Um tema específico, como clima, população ou relevo','Apenas o contorno do país','Fotos aéreas'],1,'Mapas temáticos destacam um assunto com cores e símbolos.'),
    Q('Densidade demográfica é…',['A altura das pessoas','Habitantes divididos pela área','O número de cidades','A idade média'],1,'É quantas pessoas vivem, em média, em cada km².')],
 4:[Q('Globalização é…',['O isolamento dos países','A integração econômica, cultural e tecnológica entre países','Só o comércio local','O fim das fronteiras naturais'],1,'Produtos, informações e culturas circulam pelo mundo todo.'),
    Q('Bloco econômico é…',['Um prédio de bancos','Um grupo de países que facilita o comércio entre si','Uma montanha de dinheiro','Um tipo de mapa'],1,'Mercosul e União Europeia são exemplos de blocos econômicos.'),
    Q('Energia renovável é aquela que…',['Acaba rápido','Se renova na natureza, como sol, vento e água','Vem só do petróleo','Polui muito'],1,'Sol, vento, água e biomassa se renovam.'),
    Q('Desenvolvimento sustentável busca…',['Gastar tudo hoje','Atender o presente sem acabar com o futuro','Parar todo o progresso','Só plantar árvores'],1,'Usar os recursos com cuidado para as próximas gerações.'),
    Q('O Brasil faz parte de qual bloco econômico sul-americano?',['União Europeia','Mercosul','OTAN','ASEAN'],1,'O Mercosul reúne países da América do Sul, como Brasil e Argentina.')]
};
function evolutionStage(xp){
  if(xp>=1800)return{key:'mestre',name:'Mestre Explorador'};
  if(xp>=1000)return{key:'guerreiro',name:'Guerreiro Geo'};
  if(xp>=400)return{key:'heroi',name:'Herói Geo'};
  return{key:'iniciante',name:'Explorador Iniciante'};
}
function heroImg(){const s=evolutionStage(player?player.xp:0);return artSrc(s.key+'-'+(player&&player.gender==='f'?'f':'m'))}
/* Kit RPG top-down do Andrei: folhas 4x4 (linhas: frente, costas, esquerda, direita) */
function heroSheet(){const s=evolutionStage(player?player.xp:0);return artSrc('kit-'+s.key+'-'+(player&&player.gender==='f'?'f':'m'))}
function sheetStyle(src,row=0,col=0){return `background-image:url(${src});background-size:400% 400%;background-position:${col*100/3}% ${row*100/3}%;background-repeat:no-repeat`}
const NPC_SHEET={professor:'kit-npc-professor',vilao:'kit-npc-vilao',explorador:'kit-npc-explorador'};
function npcSheet(info){return artSrc(NPC_SHEET[info.sheet]||'kit-npc-professor')}
function gradeSummary(){
  if(!player)return{count:0,avg:null};
  const mine=store.get('launches',[]).filter(l=>String(l.matricula)===String(player.matricula));
  if(!mine.length)return{count:0,avg:null};
  return{count:mine.length,avg:mine.reduce((s,l)=>s+(+l.nota||0),0)/mine.length};
}
const MISSION_CHAIN=[
 {id:'atlas',title:'Falar com um NPC',desc:'Entre num lugar e converse com o personagem de lá.',test:()=> (player.npcSeen||[]).length>=1,coins:20,xp:30},
 {id:'placa',title:'Ler uma plaquinha',desc:'Ande até a plaquinha de um lugar e leia a dica.',test:()=> (player.signsRead||[]).length>=1,coins:20,xp:30},
 {id:'desafio1',title:'Completar um desafio',desc:'Acerte pelo menos 2 de 3 num desafio de lugar.',test:()=> PLACE_ORDER.some(k=>phaseOf(k)>=2),coins:40,xp:60},
 {id:'bau1',title:'Abrir um baú',desc:'Use a rosa dos ventos ou responda e abra um baú.',test:()=> (player.chestsFound||[]).length>=1,coins:40,xp:60},
 {id:'animal',title:'Conhecer um animal',desc:'Visite o animal de um lugar e aprenda a curiosidade.',test:()=> (player.animalsMet||[]).length>=1,coins:30,xp:50},
 {id:'tribunal',title:'Tribunal das Imagens',desc:'Complete uma fase da Missão #1.',test:()=> phaseOf('tribunal')>=2,coins:50,xp:80},
 {id:'lugares3',title:'Explorar 3 lugares',desc:'Avance de fase em 3 lugares diferentes do tabuleiro.',test:()=> PLACE_ORDER.filter(k=>phaseOf(k)>=2).length>=3,coins:80,xp:120},
 {id:'nivel5',title:'Chegar ao nível 5',desc:'Junte XP com atividades e evolua seu boneco.',test:()=> level(player.xp)>=5,coins:100,xp:100}
];
function nextMission(){
  ensureProgress();
  return MISSION_CHAIN.find(m=>!(player.missionsClaimed||[]).includes(m.id))||null;
}
function claimMission(id){
  const m=MISSION_CHAIN.find(x=>x.id===id);if(!m||!m.test())return;
  if(player.missionsClaimed.includes(id))return;
  player.missionsClaimed.push(id);savePlayer();
  reward(m.coins,m.xp,'Missão cumprida: '+m.title+'!');
  renderBoard();
}
let view='board'; // board | place
let heroSpot={x:50,y:72,face:1,dir:0,frame:0,moving:false};
const SPOTS=[
 {id:'sign',x:16,y:66,icon:'🪧',label:'Plaquinha'},
 {id:'npc',x:36,y:62,icon:'💬',label:'NPC'},
 {id:'animal',x:58,y:64,icon:'🐾',label:'Animal'},
 {id:'chest',x:76,y:66,icon:'🧰',label:'Baú'},
 {id:'quiz',x:90,y:62,icon:'🌀',label:'Desafio'}
];
function enterGame(){
  ensureProgress();
  place=player.place||'amazonia';
  view='board';renderHud();renderBoard();
  toast('Bem-vindo à sua ilha, '+evolutionStage(player.xp).name+'! Faça atividades, ganhe XP e veja a ilha crescer.');
}
function showBoard(){view='board';renderBoard();window.scrollTo({top:0,behavior:'smooth'})}
function goPlace(k){
  place=k;if(player){player.place=k;savePlayer()}
  view='place';heroSpot={x:50,y:74,face:1,dir:0,frame:0,moving:false};renderPlace();
  window.scrollTo({top:0,behavior:'smooth'});
  toast('Você chegou a '+PLACES[k].name+' · Fase '+phaseOf(k));
}

/* ===== Ilha do aluno: cresce com XP, conquistas, itens e construções =====
   Página inicial própria do aluno, com arte do kit RPG do Andrei.
   Pontos de ilha = XP + fases avançadas + missões + conquistas + itens.
   Cada construção aparece na ilha ao atingir sua pontuação; a próxima
   aparece como sombra com o que falta. Conquistas dão recompensa ao
   resgatar e eventos semanais dão bônus por uma tarefa da semana. */
const ISLAND_BUILDINGS=[
 {id:'barraca',name:'Barraca do acampamento',art:'ilha-barraca',need:0,x:27,y:64,h:88},
 {id:'fogueira',name:'Fogueira da turma',art:'ilha-fogueira',need:90,x:40,y:76,h:62},
 {id:'placa',name:'Placa da expedição',art:'ilha-placa-de-madeira-vazia',need:180,x:63,y:70,h:78},
 {id:'arvore',name:'Árvore guardiã',art:'ilha-arvore-guardia',need:300,x:15,y:62,h:132},
 {id:'arbusto',name:'Jardim da ilha',art:'ilha-jardim',need:450,x:74,y:80,h:66},
 {id:'casa',name:'Casa do explorador',art:'ilha-casa-do-explorador',need:650,x:82,y:60,h:112},
 {id:'globo',name:'Globo dos continentes',art:'ilha-globo-dos-continentes',need:900,x:55,y:58,h:76},
 {id:'pedra',name:'Pedra dos mapas',art:'ilha-pedra-dos-mapas',need:1150,x:8,y:82,h:58},
 {id:'telescopio',name:'Observatório',art:'ilha-observatorio-com-telescopio',need:1450,x:92,y:76,h:84},
 {id:'ponte',name:'Ponte do porto',art:'ilha-ponte-do-porto',need:1800,x:35,y:90,h:62},
 {id:'portal',name:'Portal das missões',art:'ilha-portal-das-missoes',need:2200,x:68,y:52,h:104},
 {id:'bau',name:'Baú do tesouro',art:'ilha-bau-do-tesouro',need:2700,x:48,y:86,h:66}
];
const ISLAND_STAGES=[
 {need:0,name:'Acampamento inicial'},{need:180,name:'Clareira da expedição'},
 {need:450,name:'Vila do explorador'},{need:900,name:'Ilha dos continentes'},
 {need:1450,name:'Ilha observatório'},{need:2200,name:'Ilha lendária'}
];
function islandScore(){
  if(!player)return 0;
  ensureProgress();
  const phases=PLACE_ORDER.reduce((sum,k)=>sum+Math.max(0,phaseOf(k)-1),0);
  return Math.round((player.xp||0)+phases*60+(player.missionsClaimed||[]).length*80
    +(player.achievementsClaimed||[]).length*50+(player.items||[]).length*40
    +(player.chestsFound||[]).length*30);
}
function islandInfo(){
  const score=islandScore();
  const unlocked=ISLAND_BUILDINGS.filter(b=>score>=b.need);
  const next=ISLAND_BUILDINGS.find(b=>score<b.need)||null;
  const stage=[...ISLAND_STAGES].reverse().find(x=>score>=x.need)||ISLAND_STAGES[0];
  const prevNeed=unlocked.length?unlocked[unlocked.length-1].need:0;
  const pct=next?Math.min(100,Math.max(0,(score-prevNeed)/(next.need-prevNeed)*100)):100;
  return{score,unlocked,next,stage,pct,grow:Math.min(1,score/2700)};
}
const ACHIEVEMENTS=[
 {id:'primeiro-npc',icon:'💬',name:'Primeira conversa',desc:'Fale com um NPC de um lugar.',cur:()=>(player.npcSeen||[]).length,target:1,coins:20},
 {id:'primeira-placa',icon:'🪧',name:'Leitor de plaquinhas',desc:'Leia a plaquinha de um lugar.',cur:()=>(player.signsRead||[]).length,target:1,coins:20},
 {id:'primeiro-desafio',icon:'🌀',name:'Primeiro desafio',desc:'Avance de fase em 1 lugar.',cur:()=>PLACE_ORDER.filter(k=>phaseOf(k)>=2).length,target:1,coins:30},
 {id:'explorador-3',icon:'🗺️',name:'Explorador de 3 lugares',desc:'Avance de fase em 3 lugares.',cur:()=>PLACE_ORDER.filter(k=>phaseOf(k)>=2).length,target:3,coins:60},
 {id:'explorador-9',icon:'🌍',name:'Volta ao mundo',desc:'Avance de fase nos 9 lugares.',cur:()=>PLACE_ORDER.filter(k=>phaseOf(k)>=2).length,target:9,coins:150},
 {id:'cacador-bau',icon:'🧰',name:'Caçador de baús',desc:'Abra 1 baú da rosa dos ventos.',cur:()=>(player.chestsFound||[]).length,target:1,coins:40},
 {id:'amigo-animais',icon:'🐾',name:'Amigo dos animais',desc:'Conheça animais de 3 lugares.',cur:()=>(player.animalsMet||[]).length,target:3,coins:50},
 {id:'tribunal',icon:'⚖️',name:'Juiz das imagens',desc:'Avance uma fase do Tribunal das Imagens.',cur:()=>Math.max(0,phaseOf('tribunal')-1),target:1,coins:50},
 {id:'primeiro-item',icon:'⚔️',name:'Primeiro equipamento',desc:'Compre e equipe 1 item da loja.',cur:()=>(player.items||[]).length,target:1,coins:30},
 {id:'colecionador',icon:'🎒',name:'Colecionador',desc:'Tenha 5 itens na mochila.',cur:()=>(player.items||[]).length,target:5,coins:80},
 {id:'bem-equipado',icon:'🛡️',name:'Bem equipado',desc:'Equipe itens em 4 lugares do corpo.',cur:()=>equippedItems().length,target:4,coins:80},
 {id:'nivel-5',icon:'⭐',name:'Nível 5',desc:'Chegue ao nível 5 com XP das atividades.',cur:()=>level(player.xp||0),target:5,coins:80},
 {id:'perguntas-15',icon:'❓',name:'Cabeça cheia de Geografia',desc:'Veja 15 perguntas diferentes, sem repetir.',cur:()=>(player.seenQuestions||[]).length,target:15,coins:60},
 {id:'missoes-4',icon:'🧭',name:'Missões em cadeia',desc:'Resgate 4 missões da cadeia.',cur:()=>(player.missionsClaimed||[]).length,target:4,coins:80},
 {id:'nota-lancada',icon:'🎓',name:'Nota na ilha',desc:'Tenha 1 atividade lançada pelo professor (foto + QR).',cur:()=>gradeSummary().count,target:1,coins:60},
 {id:'reino-cores',icon:'👑',name:'Defensor do reino',desc:'Acerte 5 perguntas no Reino das Cores, junte bandeiras e conquiste territórios com sua equipe.',cur:()=>((player.reinoStats||{}).correct||0),target:5,coins:70},
 {id:'construtor',icon:'🧱',name:'Construtor',desc:'Coloque 10 blocos no seu mundinho.',cur:()=>(player.blocks||[]).length,target:10,coins:50}
];
function achievementState(a){
  const cur=Math.min(a.cur(),a.target),done=cur>=a.target;
  const claimed=(player.achievementsClaimed||[]).includes(a.id);
  return{cur,done,claimed};
}
function claimAchievement(id){
  const a=ACHIEVEMENTS.find(x=>x.id===id);if(!a)return;
  const st=achievementState(a);if(!st.done||st.claimed)return;
  player.achievementsClaimed.push(id);savePlayer();
  reward(a.coins,30,'🏆 Conquista: '+a.name+'!');
  renderBoard();
}
const ISLAND_EVENTS=[
 {id:'rosa',icon:'🧭',name:'Festival da Rosa dos Ventos',desc:'Leia uma plaquinha em qualquer lugar e resgate o bônus da semana.',test:()=>(player.signsRead||[]).length>=1,act:'place',place:'amazonia',label:'Ir ler uma plaquinha',coins:40,xp:30},
 {id:'mare',icon:'🌊',name:'Maré de Perguntas',desc:'Avance de fase em um lugar do mapa e resgate o bônus da semana.',test:()=>PLACE_ORDER.some(k=>phaseOf(k)>=2),act:'place',place:'porto',label:'Ir ao Porto dos Navegadores',coins:50,xp:40},
 {id:'estrelas',icon:'🔭',name:'Noite das Estrelas',desc:'Converse com um NPC e resgate o bônus da semana.',test:()=>(player.npcSeen||[]).length>=1,act:'place',place:'everest',label:'Ir ao Everest',coins:40,xp:30},
 {id:'feira',icon:'🛒',name:'Feira do Porto',desc:'Tenha um item equipado no boneco e resgate o bônus da semana.',test:()=>equippedItems().length>=1,act:'loja',label:'Abrir a loja',coins:40,xp:30},
 {id:'tesouro',icon:'🧰',name:'Semana do Tesouro',desc:'Abra um baú da rosa dos ventos e resgate o bônus da semana.',test:()=>(player.chestsFound||[]).length>=1,act:'chest',label:'Abrir um baú',coins:60,xp:40}
];
function currentEvent(){
  const now=new Date(),start=new Date(now.getFullYear(),0,1);
  const week=Math.floor(((now-start)/86400000+start.getDay())/7);
  const ev=ISLAND_EVENTS[week%ISLAND_EVENTS.length];
  const key=now.getFullYear()+'-semana-'+week+'-'+ev.id;
  const claimed=!!(player.eventClaims&&player.eventClaims[key]);
  return{...ev,key,claimed,done:ev.test()};
}
function islandHTML(){
  const info=islandInfo(),ev=currentEvent(),stage=evolutionStage(player.xp);
  const doneAch=ACHIEVEMENTS.filter(a=>achievementState(a).done).length;
  const transport=SHOP.filter(i=>i.slot==='transporte'&&player.items.includes(i.id));
  return `<section class="island-card" aria-label="Minha ilha">
   <div class="island-head">
     <div><h2>🏝️ Ilha de ${player.name||('Explorador '+player.matricula)}</h2>
     <p class="note">${info.stage.name} · ${info.score} pontos de ilha · ⭐ ${player.xp} XP · nível ${level(player.xp)}</p></div>
     <span class="pill island-pill">🏠 ${info.unlocked.length}/${ISLAND_BUILDINGS.length} construções</span>
     <span class="pill island-pill">🏆 ${doneAch}/${ACHIEVEMENTS.length} conquistas</span>
   </div>
   <div class="island-scene">
     <img class="island-bg" src="${artSrc('ilha-ilha-do-aluno')}" alt="Ilha do aluno">
     <span class="island-sun" aria-hidden="true">☀️</span>
     <span class="island-cloud c1" aria-hidden="true">☁️</span><span class="island-cloud c2" aria-hidden="true">☁️</span>
     <div class="island-land" style="width:${58+info.grow*38}%;height:${52+info.grow*30}%">
       ${ISLAND_BUILDINGS.map(b=>{
         const has=info.score>=b.need,isNext=info.next&&info.next.id===b.id;
         if(!has&&!isNext)return '';
         return `<figure class="island-building ${has?'unlocked':'next'}" style="left:${b.x}%;top:${b.y}%;z-index:${Math.round(b.y)}" title="${b.name}${has?'':' · faltam '+(b.need-info.score)+' pontos'}">
           <img src="${artSrc(b.art)}" alt="" style="height:${b.h}px">
           <figcaption>${has?b.name:'🔒 '+b.name}</figcaption></figure>`}).join('')}
       <div class="hero-stage island-hero" role="img" aria-label="Seu boneco equipado na ilha">
         <div class="hero-big sheet-hero" style="${sheetStyle(heroSheet(),0,0)}"></div>
         ${equipmentOverlayHTML()}
       </div>
     </div>
     ${transport.map((i,n)=>`<img class="island-transport t${n}" src="${itemArt(i)}" alt="${i.name}" title="${i.name}">`).join('')}
     <div class="island-event-chip">${ev.icon} Evento da semana: <b>${ev.name}</b></div>
   </div>
   <div class="island-progress">
     <div class="xp-track island-track"><i style="width:${info.pct}%"></i></div>
     <p class="note">${info.next?`Próxima construção: <b>${info.next.name}</b> — faltam <b>${info.next.need-info.score} pontos de ilha</b>. Ganhe pontos com XP das atividades, fases, missões, conquistas e itens.`:'🏆 Ilha completa! Todas as construções apareceram. Continue avançando as fases e evoluindo o boneco.'}</p>
   </div>
   <div class="island-event">
     <div><h3>${ev.icon} ${ev.name}</h3><p class="note">${ev.desc} Recompensa: 🪙 ${ev.coins} · ⭐ ${ev.xp} XP, uma vez nesta semana.</p></div>
     ${ev.claimed?'<span class="pill">✅ Bônus da semana resgatado</span>'
       :ev.done?`<button class="primary small" data-event-claim="1">Resgatar bônus 🎁</button>`
       :`<button class="ghost" data-event-act="${ev.act}" data-event-place="${ev.place||''}">${ev.label} ➜</button>`}
   </div>
   <p class="note island-hero-note">${stage.name} equipado na sua ilha. Compre na Loja e o item já aparece no boneco aqui e nas telas de lugar.</p>
  </section>`;
}
function achievementsHTML(){
  const done=ACHIEVEMENTS.filter(a=>achievementState(a).done).length;
  return `<section class="achievements-card" aria-label="Conquistas">
   <h2>🏆 Conquistas <small>${done}/${ACHIEVEMENTS.length}</small></h2>
   <p class="note">Conquistas de explorar, responder, equipar, construir e tirar nota. Resgate para ganhar moedas e fazer a ilha crescer.</p>
   <div class="achievement-grid">${ACHIEVEMENTS.map(a=>{
     const st=achievementState(a),pct=Math.round(st.cur/a.target*100);
     return `<article class="achievement ${st.done?'done':''} ${st.claimed?'claimed':''}">
       <span class="achievement-icon">${st.done?a.icon:'🔒'}</span>
       <div><h3>${a.name}</h3><p>${a.desc}</p>
       <div class="xp-track achievement-track"><i style="width:${pct}%"></i></div>
       <small>${st.cur}/${a.target} · recompensa 🪙 ${a.coins}</small></div>
       ${st.claimed?'<span class="achievement-state">✅</span>'
         :st.done?`<button class="primary small" data-achievement="${a.id}">Resgatar</button>`
         :'<span class="achievement-state">⬜</span>'}
     </article>`}).join('')}</div>
  </section>`;
}

function renderBoard(){
  if(!player)return;
  ensureProgress();renderHud();
  const stage=evolutionStage(player.xp),g=gradeSummary(),m=nextMission();
  const owned=SHOP.filter(i=>player.items.includes(i.id));
  $('#board').hidden=view!=='board';
  $('#place-screen').hidden=view!=='place';
  $('#board').innerHTML=`
   ${islandHTML()}
   <div class="board-top">
     <div class="hero-card">
       <div class="hero-info">
         <h2>${stage.name}</h2>
         <p class="note">Nível ${level(player.xp)} · ⭐ ${player.xp} XP · 🪙 ${player.coins} moedas</p>
         <div class="xp-track"><i style="width:${(player.xp%200)/2}%"></i></div>
         <p class="note">${player.xp>=1800?'Evolução máxima!':('Faltam '+(player.xp<400?400-player.xp:player.xp<1000?1000-player.xp:1800-player.xp)+' XP para evoluir o boneco.')}</p>
         <p class="note">🎓 Nota das atividades: <b>${g.avg===null?'ainda sem lançamento':g.avg.toFixed(1).replace('.',',')+' / 8'}</b>${g.count?' ('+g.count+' atividade(s) lançada(s) pelo professor)':' — o professor lança pela foto do caderno + cartão QR.'}</p>
         <h3 class="equip-title">🧍 Equipado no boneco</h3>
         ${equipmentListHTML()}
         ${owned.length?`<p class="note equip-owned-note">Na mochila: ${owned.length} item(ns). Troque o equipamento na Loja.</p><div class="owned">${owned.map(i=>`<img class="${isEquipped(i.id)?'is-equipped':''}" src="${itemArt(i)}" title="${i.name}${isEquipped(i.id)?' (equipado)':''}" alt="${i.name}">`).join('')}</div>`:''}
         <div class="turma-row">
           <label>Turma <select id="sel-turma">${['6º ano','7º ano','8º ano','9º ano','1º EM','2º EM','3º EM'].map(t=>`<option ${player.turma===t?'selected':''}>${t}</option>`).join('')}</select></label>
           <label>Bimestre <select id="sel-bim">${[1,2,3,4].map(b=>`<option value="${b}" ${+player.bimestre===b?'selected':''}>${b}º</option>`).join('')}</select></label>
           <button class="primary small" id="btn-turma">Atividade da turma 📚</button>
         </div>
       </div>
     </div>
     <div class="mission-card">
       <h3>🧭 Próxima missão</h3>
       ${m?`<p><b>${m.title}</b></p><p class="note">${m.desc}</p><p class="note">Recompensa: 🪙 ${m.coins} · ⭐ ${m.xp} XP</p>
       ${m.test()?`<button class="primary small" data-claim="${m.id}">Receber recompensa 🎁</button>`:'<p class="note">Faça a missão jogando nos lugares do tabuleiro.</p>'}`
       :'<p>🏆 Você cumpriu todas as missões da cadeia! Continue avançando as fases dos lugares.</p>'}
       <div class="mission-list">${MISSION_CHAIN.map(x=>{
         const done=player.missionsClaimed.includes(x.id),ready=!done&&x.test();
         return `<span class="${done?'done':ready?'ready':''}">${done?'✅':ready?'🎁':'⬜'} ${x.title}</span>`}).join('')}</div>
     </div>
   </div>
   ${reinoBoardHTML()}
   ${achievementsHTML()}
   <div class="kit-map" role="group" aria-label="Mapa da Expedição">
     <img src="${artSrc('kit-mapa')}" alt="Mapa RPG da Expedição Geo">
     ${[['porto',86,78],['brasil',47,52],['amazonia',58,24],['egito',18,42],['japao',90,30],['europa',14,76],['polo',42,10],['everest',10,14],['oceania',74,62]].map(([k,x,y],i)=>`<button type="button" class="map-pin ${k===place?'current':''}" data-place="${k}" style="left:${x}%;top:${y}%" title="${PLACES[k].name}"><b>${i+1}</b><small>${PLACES[k].name}</small></button>`).join('')}
   </div>
   <h2 class="board-title">🗺️ Lugares da Expedição</h2>
   <p class="note board-sub">Toque num lugar para entrar. Dentro dele, ande com <b>setas/WASD</b> ou toque nos pontos: plaquinha, NPC, animal, baú e desafio. Perguntas sempre novas, sem repetir para você.</p>
   <div class="trail">${PLACE_ORDER.map((k,i)=>{
     const p=PLACES[k],info=PLACE_INFO[k],ph=phaseOf(k);
     return `${i?'<div class="trail-link"></div>':''}
     <button type="button" class="node ${k===place?'current':''}" data-place="${k}">
       <img src="${p.img}" alt="">
       <span class="node-num">${i+1}</span>
       <strong>${p.name}</strong>
       <small>Fase ${ph} · ${'⭐'.repeat(Math.min(5,ph-1))}${ph===1?'comece aqui':''}</small>
       <small>${info.tip}</small>
     </button>`}).join('')}
   </div>`;
  $$('#board .node,#board .map-pin').forEach(b=>b.onclick=()=>goPlace(b.dataset.place));
  $$('#board [data-achievement]').forEach(b=>b.onclick=()=>claimAchievement(b.dataset.achievement));
  const evClaim=$('#board [data-event-claim]');
  if(evClaim)evClaim.onclick=()=>{
    const ev=currentEvent();if(ev.claimed||!ev.done)return;
    player.eventClaims[ev.key]=new Date().toISOString();savePlayer();
    reward(ev.coins,ev.xp,ev.icon+' '+ev.name+'!');renderBoard();
  };
  const evAct=$('#board [data-event-act]');
  if(evAct)evAct.onclick=()=>{
    const act=evAct.dataset.eventAct;
    if(act==='place')goPlace(evAct.dataset.eventPlace||place);
    else if(act==='loja')PANELS.loja();
    else if(act==='chest')chestChallenge();
  };
  const reinoBtn=$('#board [data-reino-open]');if(reinoBtn)reinoBtn.onclick=()=>reinoPanel();
  const claim=$('#board [data-claim]');if(claim)claim.onclick=()=>claimMission(claim.dataset.claim);
  $('#sel-turma').onchange=e=>{player.turma=e.target.value;savePlayer();toast('Turma: '+player.turma)};
  $('#sel-bim').onchange=e=>{player.bimestre=+e.target.value;savePlayer();toast(player.bimestre+'º bimestre selecionado')};
  $('#btn-turma').onclick=()=>curriculumQuiz();
}
function renderPlace(){
  if(!player)return;
  ensureProgress();renderHud();
  const p=PLACES[place],info=PLACE_INFO[place];
  $('#board').hidden=true;$('#place-screen').hidden=false;
  $('#place-screen').innerHTML=`
   <div class="place-head">
     <button class="ghost" id="btn-back">⬅ Minha ilha</button>
     <h2>${p.name} <small>· Fase ${phaseOf(place)}</small></h2>
     <span class="pill">⭐ ${player.xp} XP</span><span class="pill">🪙 ${player.coins}</span>
   </div>
   <div class="scene" id="scene" style="background-image:url(${p.img})" aria-label="Cenário de ${p.name}">
     <div class="scene-shade"></div>
     ${[['kit-arvore',6,58,150],['kit-casa',24,56,120],['kit-barraca',47,55,110],['kit-fogueira',63,58,74],['kit-globo',84,55,76],['kit-arbusto',96,60,84],['kit-pedra',2,88,72],['kit-telescopio',97,86,82]].map(([n,x,y,h])=>`<img class="scene-decor" src="${artSrc(n)}" alt="" style="left:${x}%;top:${y}%;height:${h}px;z-index:${Math.round(y)}">`).join('')}
     ${SPOTS.map(s=>`<button type="button" class="spot" data-spot="${s.id}" style="left:${s.x}%;top:${s.y}%">
        <span class="spot-icon kit">${s.id==='npc'?`<i class="sheet-npc" style="${sheetStyle(npcSheet(info),0,0)}"></i>`:s.id==='chest'?`<img src="${artSrc('kit-bau')}" alt="">`:s.id==='sign'?`<img src="${artSrc('kit-placa')}" alt="">`:s.id==='quiz'?`<img src="${artSrc('kit-portal')}" alt="">`:s.icon}</span>
        <small>${s.id==='npc'?info.npc:s.id==='animal'?info.animal:s.label}</small></button>`).join('')}
     <div id="scene-hero" role="img" aria-label="Seu explorador equipado">
       <div class="scene-hero-sprite" style="${sheetStyle(heroSheet(),0,0)}"></div>
       ${equipmentOverlayHTML()}
     </div>
     <div id="scene-prompt" hidden></div>
   </div>
   <p class="note scene-hint">⌨️ Setas ou WASD para andar · <b>E</b> para interagir · no celular, toque no ponto para ir até ele.</p>
   <div class="place-actions">
     <button class="primary small" data-act-place="quiz">🌀 Desafio do lugar (3 perguntas)</button>
     <button class="ghost" data-act-place="sign">🪧 Plaquinha</button>
     <button class="ghost" data-act-place="npc">💬 Falar com ${info.npc}</button>
     <button class="ghost" data-act-place="animal">🐾 ${info.animal}</button>
     <button class="ghost" data-act-place="chest">🧰 Baú</button>
     <button class="ghost" data-act-place="turma">📚 Atividade da turma</button>
   </div>`;
  $('#btn-back').onclick=showBoard;
  $$('#place-screen .spot').forEach(b=>b.onclick=()=>walkToSpot(b.dataset.spot,true));
  $$('#place-screen [data-act-place]').forEach(b=>b.onclick=()=>interactSpot(b.dataset.actPlace));
  positionHero();updatePrompt();
}
function positionHero(){
  const h=$('#scene-hero');if(!h)return;
  h.style.left=heroSpot.x+'%';h.style.top=heroSpot.y+'%';
  const scale=.78+(heroSpot.y-52)/40*.45;
  const hh=Math.round(132*scale);h.style.height=hh+'px';h.style.width=Math.round(hh*.72)+'px';
  const sprite=h.querySelector('.scene-hero-sprite');
  if(sprite)sprite.style.backgroundPosition=`${(heroSpot.moving?heroSpot.frame:0)*100/3}% ${heroSpot.dir*100/3}%`;
  h.dataset.dir=heroSpot.dir;
  h.style.transform='translate(-50%,-100%)';
  h.style.zIndex=String(10+Math.round(heroSpot.y));
}
function nearestSpot(){
  let best=null,bd=1e9;
  SPOTS.forEach(s=>{const d=Math.hypot(s.x-heroSpot.x,(s.y-heroSpot.y)*1.6);if(d<bd){bd=d;best=s}});
  return bd<=13?best:null;
}
function updatePrompt(){
  const el=$('#scene-prompt');if(!el)return;
  const s=nearestSpot();
  if(!s){el.hidden=true;return}
  const info=PLACE_INFO[place];
  const label=s.id==='npc'?info.npc:s.id==='animal'?info.animal:s.label;
  el.hidden=false;el.textContent='E · '+label;
  el.style.left=s.x+'%';el.style.top=(s.y-16)+'%';
}
let walkTimer=null;
function walkToSpot(id,interact=false){
  const s=SPOTS.find(x=>x.id===id);if(!s)return;
  clearInterval(walkTimer);
  walkTimer=setInterval(()=>{
    const dx=s.x-heroSpot.x,dy=(s.y+7)-heroSpot.y;
    if(Math.abs(dx)<1.2&&Math.abs(dy)<1.2){clearInterval(walkTimer);heroSpot.moving=false;heroSpot.dir=0;positionHero();updatePrompt();if(interact)interactSpot(id);return}
    heroSpot.face=dx<0?-1:1;heroSpot.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?2:3):(dy<0?1:0);heroSpot.moving=true;heroSpot.frame=(heroSpot.frame+1)%4;
    heroSpot.x+=Math.max(-1.6,Math.min(1.6,dx*.18));
    heroSpot.y+=Math.max(-1.1,Math.min(1.1,dy*.18));
    heroSpot.x=Math.max(5,Math.min(95,heroSpot.x));
    heroSpot.y=Math.max(54,Math.min(90,heroSpot.y));
    positionHero();updatePrompt();
  },30);
}
function interactSpot(id){
  const info=PLACE_INFO[place],p=PLACES[place];
  if(id==='quiz'){quiz(place);return}
  if(id==='chest'){chestChallenge();return}
  if(id==='turma'){curriculumQuiz();return}
  if(id==='sign'){
    if(!player.signsRead.includes(place)){player.signsRead.push(place);savePlayer();reward(10,15,'Plaquinha lida!')}
    openPanel('🪧 Plaquinha · '+p.name,`<img src="${artSrc('kit-placa')}" alt="" style="height:120px;object-fit:contain;display:block;margin:auto">
      <p class="quiz-q">${info.sign}</p><p class="note">${info.tip}</p>
      <p><button class="primary" onclick="closePanel();quiz('${place}')">Fazer o desafio do lugar ➜</button></p>`);
    return;
  }
  if(id==='animal'){
    if(!player.animalsMet.includes(place)){player.animalsMet.push(place);savePlayer();reward(15,25,'Você conheceu: '+info.animal+'!')}
    openPanel('🐾 '+info.animal+' · '+p.name,`<p class="quiz-q">${info.animalFact}</p>
      <p class="note">Os animais mostram como a natureza de cada lugar funciona. Cuide deles na expedição!</p>
      <p><button class="primary" onclick="closePanel();quiz('${place}')">Desafio de ${p.name} ➜</button></p>`);
    return;
  }
  if(id==='npc')npcPanel();
}
function npcPanel(){
  const info=PLACE_INFO[place],p=PLACES[place];
  if(!player.npcSeen.includes(place)){player.npcSeen.push(place);savePlayer();reward(10,20,'Você falou com '+info.npc+'!')}
  const lines={
    dica:`Dica de ${info.npc}: ${info.tip} Leia a plaquinha antes do desafio, ela ajuda nas perguntas.`,
    missao:`Sua próxima missão: ${(nextMission()||{}).title||'avançar as fases dos lugares'}. ${(nextMission()||{}).desc||''}`,
    nota:`Sua nota vem das atividades: desafios aqui no jogo e a foto do caderno com seu cartão QR, que o professor lança de 0 a 8. XP e moedas fazem seu boneco evoluir.`,
    lugar:`Estamos em ${p.name}, fase ${phaseOf(place)}. Cada fase tem perguntas novas, sem repetir, e vale mais XP e moedas.`
  };
  openPanel('💬 '+info.npc+' · '+p.name,`
    <div class="sheet-npc-big" style="${sheetStyle(npcSheet(info),0,0)}" role="img" aria-label="${info.npc}"></div>
    <div class="npc-log"><p class="npc-msg npc" id="npc-text">Olá, ${evolutionStage(player.xp).name}! Eu sou ${info.npc}. Pergunte o que quiser sobre ${p.name}, a missão ou a nota.</p></div>
    <div class="npc-chips">
      <button data-npc="dica">💡 Dica do lugar</button>
      <button data-npc="missao">🧭 Minha missão</button>
      <button data-npc="nota">🎓 Como ganho nota?</button>
      <button data-npc="lugar">📍 Onde estamos?</button>
    </div>
    <p><button class="primary" onclick="closePanel();quiz('${place}')">Fazer o desafio ➜</button></p>`);
  $$('#panel-body [data-npc]').forEach(b=>b.onclick=()=>{$('#npc-text').textContent=lines[b.dataset.npc];sfx('ok')});
}
function curriculumQuiz(session=null){
  ensureProgress();
  const bim=+player.bimestre||1;
  if(!session){
    const seen=new Set(player.seenQuestions);
    const bank=(CURRICULUM[bim]||CURRICULUM[1]).map((q,i)=>({...q,id:'turma:'+bim+':'+i})).filter(q=>!seen.has(q.id)).sort(()=>Math.random()-.5);
    const questions=bank.slice(0,3);
    while(questions.length<3)questions.push(generatedQuestion(place,phaseOf(place)));
    questions.forEach(q=>{if(!player.seenQuestions.includes(q.id))player.seenQuestions.push(q.id)});savePlayer();
    session={questions,i:0,correct:0,bim};
  }
  const i=session.i,q=session.questions[i],last=i===session.questions.length-1;
  openPanel(`📚 Atividade da turma · ${player.turma||'sua turma'} · ${session.bim}º bimestre`,
    `<p class="note">Pergunta ${i+1} de ${session.questions.length} · conteúdo do bimestre, sem repetir</p>
     <p class="quiz-q">${q.t}</p><div class="options">${q.o.map((o,j)=>`<button type="button" data-i="${j}">${o}</button>`).join('')}</div>
     <p class="feedback" hidden></p><p><button type="button" class="primary" data-next hidden>${last?'Concluir atividade ✓':'Próxima ➜'}</button></p>`);
  let answered=false;
  $$('#panel-body .options button').forEach(btn=>btn.onclick=()=>{
    if(answered)return;answered=true;
    const right=+btn.dataset.i===q.a;
    $$('#panel-body .options button').forEach(b=>{b.disabled=true;if(+b.dataset.i===q.a)b.classList.add('right')});
    if(!right)btn.classList.add('wrong');
    const f=$('#panel-body .feedback');f.hidden=false;
    f.textContent=(right?'✅ Você acertou! ':'💡 Ainda não. ')+q.why;
    if(right){session.correct++;reward(15,25,'Atividade da turma!')}else sfx('bad');
    const next=$('#panel-body [data-next]');next.hidden=false;next.focus();
    next.onclick=()=>{
      if(!last){session.i++;curriculumQuiz(session)}
      else{closePanel();toast('📚 Atividade da turma concluída: '+session.correct+'/'+session.questions.length+' acertos.');if(view==='board')renderBoard();else renderPlace()}
    };
  });
}
/* Teclado: setas/WASD andam na tela do lugar; E interage. */
const heldKeys=new Set();
document.addEventListener('keydown',e=>{
  if(view!=='place'||!$('#world').classList.contains('active')||!$('#panel-wrap').hidden)return;
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement&&document.activeElement.tagName||''))return;
  const k=e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
  if(k==='e'||k==='enter'){const s=nearestSpot();if(s)interactSpot(s.id);return}
  heldKeys.add(k);
});
document.addEventListener('keyup',e=>heldKeys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>heldKeys.clear());
setInterval(()=>{
  if(view!=='place'||!heldKeys.size||!$('#panel-wrap').hidden)return;
  let dx=0,dy=0;
  if(heldKeys.has('arrowleft')||heldKeys.has('a'))dx-=1;
  if(heldKeys.has('arrowright')||heldKeys.has('d'))dx+=1;
  if(heldKeys.has('arrowup')||heldKeys.has('w'))dy-=1;
  if(heldKeys.has('arrowdown')||heldKeys.has('s'))dy+=1;
  if(!dx&&!dy)return;
  clearInterval(walkTimer);
  if(dx)heroSpot.face=dx<0?-1:1;
  heroSpot.dir=dx?(dx<0?2:3):(dy<0?1:0);heroSpot.moving=true;heroSpot.frame=(heroSpot.frame+1)%4;
  let nx=Math.max(5,Math.min(95,heroSpot.x+dx*1.15)),ny=Math.max(56,Math.min(90,heroSpot.y+dy*.8));
  const blocked=[[6,58],[24,56],[47,55],[63,58],[84,55]].some(([bx,by])=>Math.hypot(nx-bx,(ny-by)*1.7)<6);
  if(!blocked){heroSpot.x=nx;heroSpot.y=ny}
  positionHero();updatePrompt();
},30);
/* Compatibilidade com painéis antigos */
function setWorldPlace(k){goPlace(k)}
function advanceStory(){}
function updateHuntHud(){}
function foundChests(){return player?(player.chestsFound||[]):[]}

/* ===== Minijogo ao vivo: Reino das Cores (equipes) =====
   Inspirado na dinâmica de espalhar a cor do reino respondendo perguntas,
   com arte e tabuleiro próprios (nada copiado do Kahoot).
   Aluno: entra numa equipe do nosso RPG (arara, boto, preguiça ou onça),
   vê tabuleiro hexagonal, capitais/torres, tempo e placar, e responde
   Geografia sem repetir. Acerto rende bandeira; ele toca num hexágono
   brilhando da fronteira para conquistar território e espalhar a cor da
   equipe. Fechar um cerco reivindica a área cercada (capital inimiga
   resiste). Tutorial curto de 4 passos explica a dinâmica.
   Professor: painel próprio para iniciar/encerrar a rodada, ver equipes,
   placar, tabuleiro, perguntas usadas e lançar a nota da atividade (0 a 8).

   TEMPO REAL (depois, com Supabase): hoje é localStorage neste aparelho, com
   equipes do aparelho e guardiões simulados jogando pelas outras cores —
   NÃO é multiplayer real entre aparelhos. Para virar ao vivo de verdade:
   criar tabelas reino_rounds / reino_teams / reino_cells / reino_answers,
   o professor cria a rodada, os alunos entram pelo código da turma, cada
   resposta grava em reino_answers e o servidor (ou uma função) pinta a célula;
   todos assinam Supabase Realtime nessas tabelas e redesenham placar e
   tabuleiro. Os pontos de troca são reinoLoad()/reinoSave() abaixo e os
   guardiões simulados em reinoTick(), que somem quando houver alunos reais. */
const REINO_TEAMS=[
 {id:'vermelho',name:'Equipe Arara Rubi',mascot:'🦜',icon:'🦜',color:'#e5484d',dark:'#8c2b2b',capital:'Torre da Arara',motto:'Voa alto e marca o caminho',mascotArt:'ilha-arara-vermelha',towerArt:'ilha-torre-bandeira-vermelha',flagArt:'ilha-bandeirinha-vermelha'},
 {id:'azul',name:'Equipe Boto Safira',mascot:'🐬',icon:'🐬',color:'#3e8ef7',dark:'#1d4e89',capital:'Torre do Boto',motto:'Segue o rio e avança junto',mascotArt:'ilha-boto-azul',towerArt:'ilha-torre-bandeira-azul',flagArt:'ilha-bandeirinha-azul'},
 {id:'verde',name:'Equipe Preguiça Esmeralda',mascot:'🦥',icon:'🦥',color:'#3cb371',dark:'#1e6b43',capital:'Torre da Preguiça',motto:'Passo firme, floresta protegida',mascotArt:'ilha-preguica-verde',towerArt:'ilha-torre-bandeira-verde',flagArt:'ilha-bandeirinha-verde'},
 {id:'amarelo',name:'Equipe Onça Âmbar',mascot:'🐆',icon:'🐆',color:'#f2b705',dark:'#9a7203',capital:'Torre da Onça',motto:'Olho vivo na fronteira',mascotArt:'ilha-onca-ambar',towerArt:'ilha-torre-bandeira-ambar',flagArt:'ilha-bandeirinha-ambar'}
];
/* Capitais/torres: ponto de partida de cada equipe e território protegido. */
const REINO_CAPITALS={'-3,0':'vermelho','3,-3':'azul','-3,3':'verde','3,0':'amarelo'};
const REINO_TUTORIAL=[
 {icon:'🚩',title:'Acerte e junte bandeiras',text:'Cada resposta certa de Geografia coloca 1 bandeira na sua mochila. Três acertos seguidos rendem 1 bandeira extra de sequência.'},
 {icon:'👆',title:'Toque na fronteira',text:'Com bandeira na mão, os hexágonos encostados no território da sua equipe acendem. Toque em um deles para fincar a bandeira, conquistar aquele pedaço e espalhar a cor do time.'},
 {icon:'🏰',title:'Faça seu império crescer',text:'Sua equipe parte da própria torre, que ninguém consegue tomar. Quando o relógio zerar, vence quem tiver pintado mais territórios no mapa.'},
 {icon:'⭕',title:'Cerque para reivindicar',text:'Feche um anel da sua cor em volta de uma área: tudo que ficar preso lá dentro passa para a sua equipe de uma vez. Só a torre rival resiste ao cerco.'}
];
const REINO_RADIUS=3;
const REINO_DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
function reinoCells(){
  const cells=[];
  for(let q=-REINO_RADIUS;q<=REINO_RADIUS;q++)
    for(let r=Math.max(-REINO_RADIUS,-q-REINO_RADIUS);r<=Math.min(REINO_RADIUS,-q+REINO_RADIUS);r++)
      cells.push({q,r,id:q+','+r});
  return cells;
}
function reinoLoad(){return store.get('reino',null)}
function reinoSave(state){store.set('reino',state)}
function reinoNewBoard(){
  const board={};
  reinoCells().forEach(c=>board[c.id]=null);
  // capitais/torres nos cantos, cada uma com um território vizinho
  Object.entries(REINO_CAPITALS).forEach(([id,team])=>board[id]=team);
  board['-2,0']='vermelho';board['2,-2']='azul';board['-2,2']='verde';board['2,0']='amarelo';
  return board;
}
function reinoStartRound(opts={}){
  const duration=opts.duration||120;
  const prev=reinoLoad();
  const state={
    roundId:'rodada-'+Date.now(),status:'running',
    startedAt:Date.now(),endsAt:Date.now()+duration*1000,duration,
    tema:opts.tema||'turma',bimestre:opts.bimestre||(player?+player.bimestre||1:1),
    place:opts.place||place||'amazonia',turma:opts.turma||(player?player.turma:''),
    board:reinoNewBoard(),members:(prev&&prev.members)||{},
    points:{vermelho:0,azul:0,verde:0,amarelo:0},botFlags:{vermelho:0,azul:0,verde:0,amarelo:0},
    results:{},questions:[],log:['🏁 Rodada iniciada! Acertem, juntem bandeiras e conquistem a fronteira.'],
    lastBotAt:Date.now(),winner:null,gradeLaunched:{}
  };
  reinoSave(state);return state;
}
function reinoTiles(state,team){return Object.values(state.board).filter(v=>v===team).length}
function reinoFlagsAvailable(state,team){
  const dosAlunos=Object.values(state.results||{}).filter(r=>r.team===team)
    .reduce((n,r)=>n+(r.flags||0),0);
  return dosAlunos+((state.botFlags||{})[team]||0);
}
function reinoScoreboard(state){
  return REINO_TEAMS.map(t=>({...t,tiles:reinoTiles(state,t.id),
    points:(state.points||{})[t.id]||0,flags:reinoFlagsAvailable(state,t.id)}))
    .sort((a,b)=>b.tiles-a.tiles||b.points-a.points);
}
function reinoFrontier(state,team){
  const out=new Set();
  reinoCells().forEach(c=>{
    if(state.board[c.id]!==team)return;
    REINO_DIRS.forEach(([dq,dr])=>{
      const id=(c.q+dq)+','+(c.r+dr);
      // fronteira conquistável: encostada no time e sem ser torre rival
      if(id in state.board&&state.board[id]!==team&&REINO_CAPITALS[id]!==state.board[id])out.add(id);
    });
  });
  return[...out];
}
/* Cerco: componentes que não encostam na borda do mapa estão cercados.
   Reivindica o interior para a equipe, menos torres rivais. */
function reinoClaimEnclosed(state,team){
  const byId={};reinoCells().forEach(c=>byId[c.id]=c);
  const seen=new Set(),claimed=[];
  reinoCells().forEach(start=>{
    if(seen.has(start.id)||state.board[start.id]===team)return;
    const comp=[],queue=[start];seen.add(start.id);let touchesEdge=false;
    while(queue.length){
      const c=queue.pop();comp.push(c);
      if(Math.max(Math.abs(c.q),Math.abs(c.r),Math.abs(c.q+c.r))>=REINO_RADIUS)touchesEdge=true;
      REINO_DIRS.forEach(([dq,dr])=>{
        const id=(c.q+dq)+','+(c.r+dr),n=byId[id];
        if(n&&!seen.has(id)&&state.board[id]!==team){seen.add(id);queue.push(n)}
      });
    }
    if(!touchesEdge)comp.forEach(c=>{
      if(REINO_CAPITALS[c.id]&&REINO_CAPITALS[c.id]!==team)return; // torre resiste
      state.board[c.id]=team;claimed.push(c.id);
    });
  });
  return claimed;
}
/* Finca uma bandeira: cellId escolhido pelo aluno tocando na fronteira,
   ou sorteado para os guardiões simulados. */
function reinoPaint(state,team,cellId){
  const frontier=reinoFrontier(state,team);
  if(!frontier.length)return null;
  let id=cellId;
  if(id){if(!frontier.includes(id))return null}
  else{
    const neutral=frontier.filter(x=>!state.board[x]);
    const pool=neutral.length?neutral:frontier;
    id=pool[Math.floor(Math.random()*pool.length)];
  }
  const stolen=state.board[id];
  state.board[id]=team;
  const claimed=reinoClaimEnclosed(state,team);
  return{id,stolen,claimed};
}
function reinoFinish(state){
  if(state.status==='finished')return state;
  state.status='finished';state.endsAt=Math.min(state.endsAt,Date.now());
  const board=reinoScoreboard(state);
  state.winner=board[0]&&board[0].tiles>0?board[0].id:null;
  const w=REINO_TEAMS.find(t=>t.id===state.winner);
  state.log.unshift(w?('🏆 '+w.icon+' '+w.name+' venceu com '+board[0].tiles+' territórios!'):'🏁 Rodada encerrada.');
  reinoSave(state);
  // recompensa final uma vez por aluno neste aparelho
  if(player&&state.results[player.matricula]&&!state.results[player.matricula].rewarded){
    const r=state.results[player.matricula];r.rewarded=true;reinoSave(state);
    ensureProgress();
    player.reinoStats.rounds++;player.reinoStats.correct+=r.correct;player.reinoStats.total+=r.total;
    player.reinoStats.tiles+=r.tiles;
    const won=state.winner&&r.team===state.winner;
    if(won)player.reinoStats.wins++;
    savePlayer();
    reward(won?60:25,won?90:40,won?'👑 Seu reino venceu o Reino das Cores!':'👑 Reino das Cores encerrado!');
  }
  return state;
}
/* Guardiões simulados: jogam pelas outras cores neste aparelho.
   Saem de cena quando o Supabase Realtime trouxer alunos de verdade. */
function reinoTick(state){
  if(!state||state.status!=='running')return state;
  if(Date.now()>=state.endsAt)return reinoFinish(state);
  if(Date.now()-(state.lastBotAt||0)<3800)return state;
  state.lastBotAt=Date.now();
  const myTeam=player?player.reinoTeam:null;
  const bots=REINO_TEAMS.filter(t=>t.id!==myTeam);
  const bot=bots[Math.floor(Math.random()*bots.length)];
  if(Math.random()<.82){
    state.botFlags=state.botFlags||{};
    state.botFlags[bot.id]=(state.botFlags[bot.id]||0)+1; // guardião acertou e ganhou bandeira
    const painted=reinoPaint(state,bot.id);
    if(painted){
      state.botFlags[bot.id]--;
      const ganhou=1+painted.claimed.length;
      state.points[bot.id]=(state.points[bot.id]||0)+10*ganhou;
      state.log.unshift(bot.mascot+' Guardião simulado da '+bot.name+' fincou uma bandeira e conquistou '+ganhou+' território'+(ganhou>1?'s':'')+(painted.claimed.length?' cercado'+(painted.claimed.length>1?'s':'')+'!':painted.stolen?' roubado!':'.'));
      state.log=state.log.slice(0,8);
    }
  }
  reinoSave(state);return state;
}
function reinoJoin(teamId){
  ensureProgress();player.reinoTeam=teamId;savePlayer();
  let state=reinoLoad();
  if(!state){state={status:'idle',board:reinoNewBoard(),members:{},points:{},results:{},questions:[],log:[]};reinoSave(state)}
  state.members=state.members||{};
  state.members[player.matricula]={name:player.name||('Explorador '+player.matricula),team:teamId,turma:player.turma||''};
  reinoSave(state);return state;
}
function reinoDrawQuestion(state){
  ensureProgress();
  const seen=new Set(player.seenQuestions);
  let pool=[];
  if(state.tema==='lugar')pool=questionBank(state.place||place);
  else pool=(CURRICULUM[state.bimestre]||CURRICULUM[1]).map((q,i)=>({...q,id:'turma:'+state.bimestre+':'+i}));
  // completa com os lugares para a rodada não travar
  PLACE_ORDER.forEach(k=>{pool=pool.concat(questionBank(k))});
  const fresh=pool.filter(q=>!seen.has(q.id)&&!(state.questions||[]).some(x=>x.id===q.id));
  let q;
  if(fresh.length)q=fresh[Math.floor(Math.random()*fresh.length)];
  else q=generatedQuestion(state.place||place,phaseOf(state.place||place));
  if(!player.seenQuestions.includes(q.id))player.seenQuestions.push(q.id);
  savePlayer();
  state.questions=state.questions||[];
  state.questions.push({id:q.id,t:q.t,by:player.matricula,team:player.reinoTeam,quando:new Date().toISOString()});
  reinoSave(state);
  return q;
}
function reinoGrade(r){
  if(!r||!r.total)return 0;
  const acc=r.correct/r.total;
  const nota=Math.min(8,Math.round((acc*6+Math.min(2,r.tiles*.25))*2)/2);
  return nota;
}
function reinoBoardHTML(){
  const state=reinoLoad();
  const running=state&&state.status==='running';
  const mine=player&&player.reinoTeam?REINO_TEAMS.find(t=>t.id===player.reinoTeam):null;
  return `<section class="reino-card" aria-label="Reino das Cores">
    <div class="reino-card-head">
      <div><h2>👑 Reino das Cores</h2>
      <p class="note">Minijogo em equipe do nosso RPG: acerte Geografia sem repetir, junte 🚩 bandeiras e toque nos hexágonos da fronteira para conquistar território. Cerque uma área para reivindicar tudo de uma vez. Vale XP, moedas e nota de atividade.</p></div>
      <span class="pill">${running?'🔴 Rodada ao vivo neste aparelho':mine?mine.mascot+' '+mine.name:'Escolha sua equipe'}</span>
    </div>
    ${state&&state.board?reinoScoreHTML(state):''}
    <p><button class="primary small" data-reino-open="1">${running?'Entrar na rodada 👑':'Jogar Reino das Cores 👑'}</button>
    <span class="note">Nesta versão a rodada é local/simulada neste aparelho; com o Supabase ela vira ao vivo com a turma inteira.</span></p>
  </section>`;
}
function reinoScoreHTML(state){
  return `<div class="reino-score">${reinoScoreboard(state).map((t,i)=>`
    <div class="reino-team ${player&&player.reinoTeam===t.id?'mine':''}" style="--team:${t.color};--team-dark:${t.dark}">
      <span>${i===0&&state.status==='finished'?'🏆':`<img class="reino-mascot-img" src="${artSrc(t.mascotArt)}" alt="">`}</span>
      <div><b>${t.name}</b><small>${t.tiles} territórios · 🚩 ${t.flags} bandeira${t.flags===1?'':'s'} · ${t.points} pontos</small>
      <small>🏰 ${t.capital}</small></div>
    </div>`).join('')}</div>`;
}
/* opts.placingTeam: fronteira dessa equipe vira botão tocável (fincar bandeira) */
function reinoHexHTML(state,opts={}){
  const cells=reinoCells();
  const frontier=opts.placingTeam?new Set(reinoFrontier(state,opts.placingTeam)):[];
  const myTeam=opts.placingTeam?REINO_TEAMS.find(t=>t.id===opts.placingTeam):null;
  return `<div class="reino-board" role="group" aria-label="Tabuleiro hexagonal do Reino das Cores">
    ${cells.map(c=>{
      const owner=state.board[c.id],team=REINO_TEAMS.find(t=>t.id===owner);
      const capital=REINO_CAPITALS[c.id]?REINO_TEAMS.find(t=>t.id===REINO_CAPITALS[c.id]):null;
      const canPlace=frontier.has(c.id);
      const x=50+(c.q+c.r/2)*13.2,y=50+c.r*11.4;
      const label=capital?capital.capital+' da '+capital.name+' (torre protegida)'
        :canPlace?'Conquistar este território para a '+myTeam.name+' com 1 bandeira'
        :team?'Território da '+team.name:'Território livre';
      const face=capital?`<img class="reino-tower-img" src="${artSrc(capital.towerArt)}" alt="">`:canPlace?`<img class="reino-flag-img" src="${artSrc(myTeam.flagArt)}" alt="">`:owner?`<img class="reino-mascot-img small" src="${artSrc(team.mascotArt)}" alt="">`:'⬡';
      const style=`left:${x}%;top:${y}%;${team?`background:linear-gradient(160deg,${team.color},${team.dark})`:''}${canPlace?`;--team:${myTeam.color}`:''}`;
      const cls=`reino-hex ${owner?'owned':''} ${capital?'capital':''} ${canPlace?'frontier':''}`;
      return canPlace
        ?`<button type="button" class="${cls}" data-reino-cell="${c.id}" title="${label}" aria-label="${label}" style="${style}">${face}</button>`
        :`<i class="${cls}" title="${label}" aria-label="${label}" style="${style}">${face}</i>`;
    }).join('')}
  </div>`;
}
function reinoTutorialHTML(step){
  const t=REINO_TUTORIAL[step];
  return `<div class="reino-tutorial">
    <div class="reino-tutorial-art" aria-hidden="true">${t.icon}</div>
    <p class="reino-tutorial-step">Passo ${step+1} de ${REINO_TUTORIAL.length}</p>
    <h3>${t.title}</h3><p>${t.text}</p>
    <div class="reino-tutorial-dots" aria-hidden="true">${REINO_TUTORIAL.map((_,i)=>`<i class="${i===step?'on':''}"></i>`).join('')}</div>
    <div class="reino-controls">
      <button type="button" class="ghost" id="reino-tut-prev" ${step===0?'disabled':''}>← Anterior</button>
      <button type="button" class="primary" id="reino-tut-next">${step===REINO_TUTORIAL.length-1?'Entendi, jogar! 👑':'Avançar →'}</button>
      <button type="button" class="ghost" id="reino-tut-skip">Pular tutorial</button>
    </div>
  </div>`;
}
/* Símbolos próprios do nosso RPG para as 4 alternativas */
const REINO_OPTION_SYMBOLS=[
 {icon:'🧭',label:'Bússola',color:'#e5484d',dark:'#8c2b2b'},
 {icon:'🗺️',label:'Mapa',color:'#3e8ef7',dark:'#1d4e89'},
 {icon:'⛰️',label:'Montanha',color:'#3cb371',dark:'#1e6b43'},
 {icon:'🌊',label:'Rio',color:'#f2b705',dark:'#9a7203'}
];
function reinoQuestionPlace(q,state){
  const key=String(q&&q.id||'').split(':')[0];
  return PLACES[key]?key:(state&&PLACES[state.place]?state.place:place);
}
function reinoFooterHTML(team,r){
  return `<footer class="reino-footer" style="--team:${team.color};--team-dark:${team.dark}">
    <span class="reino-footer-team"><img class="reino-mascot-img" src="${artSrc(team.mascotArt)}" alt=""><b>${team.name}</b></span>
    <span class="reino-footer-student">🧑‍🎓 ${player.name||('Explorador '+player.matricula)} · matrícula ${player.matricula}</span>
    <span class="reino-footer-count">🚩 ${r.flags||0} bandeira${(r.flags||0)===1?'':'s'} · ✅ ${r.correct||0}/${r.total||0} acertos</span>
  </footer>`;
}
function reinoQuestionHTML(q,state,session){
  const placeKey=reinoQuestionPlace(q,state),pl=PLACES[placeKey];
  const img=artSrc(pl.img.replace(/^assets\//,'').replace(/\.webp$/,''));
  return `<article class="reino-quiz">
    <figure class="reino-quiz-media">
      <img src="${img}" alt="Cenário de ${pl.name}" onerror="this.remove()">
      <figcaption>📍 ${pl.name}</figcaption>
    </figure>
    <p class="reino-quiz-q">${q.t}</p>
    <div class="reino-options">${q.o.map((o,j)=>{const sym=REINO_OPTION_SYMBOLS[j%4];
      return `<button type="button" class="reino-option ${session.answered&&j===q.a?'right':''} ${session.answered&&session.picked===j&&j!==q.a?'wrong':''}"
        data-reino-opt="${j}" ${session.answered?'disabled':''}
        style="--opt:${sym.color};--opt-dark:${sym.dark}" aria-label="Alternativa ${sym.label}: ${o}">
        <span class="reino-option-symbol" aria-hidden="true">${sym.icon}</span><span>${o}</span></button>`}).join('')}
    </div>
  </article>`;
}
/* Tela de preparação: bandeiras recém-ganhas na cor da equipe */
function reinoPrepareHTML(team,r,session){
  const earned=session.earned||1;
  return `<section class="reino-prepare" style="--team:${team.color};--team-dark:${team.dark}">
    <p class="reino-prepare-kicker">${team.mascot} ${team.name}</p>
    <h3>Prepare-se para fincar ${earned>1?'suas bandeiras':'sua bandeira'}!</h3>
    <div class="reino-prepare-flags" aria-label="${earned} bandeira${earned>1?'s':''} ganha${earned>1?'s':''}">
      ${Array.from({length:earned},()=>`<span class="reino-big-flag"><img src="${artSrc(team.flagArt)}" alt=""><i><img class="reino-mascot-img small" src="${artSrc(team.mascotArt)}" alt=""></i></span>`).join('')}
    </div>
    <p>Você ganhou <b>${earned} bandeira${earned>1?'s':''}</b>${session.bonus?' (inclui a extra da sequência de acertos!)':''}
       e agora tem <b>🚩 ${r.flags||0}</b> na mochila.</p>
    ${session.feedback?`<p class="feedback">${session.feedback}</p>`:''}
    <p class="note">Na próxima tela, toque num hexágono brilhando da fronteira para conquistar território para a ${team.name}. Feche um cerco para reivindicar a área cercada.</p>
    <div class="reino-controls reino-prepare-actions">
      <button type="button" class="primary" id="reino-prepare-next">Seguinte: fincar no tabuleiro 🚩</button>
      <button type="button" class="ghost" id="reino-prepare-save">Guardar e voltar ao quiz</button>
    </div>
  </section>`;
}
let reinoTimer=null,reinoSession=null,reinoTutorialStep=null;
function reinoStopTimer(){if(reinoTimer)clearInterval(reinoTimer);reinoTimer=null}
function reinoPanel(){
  ensureProgress();
  let state=reinoLoad();
  if(state)state=reinoTick(state);
  // Tutorial curto de 4 passos: primeira vez automático, depois pelo botão
  if(reinoTutorialStep===null&&!player.reinoTutorialSeen)reinoTutorialStep=0;
  if(reinoTutorialStep!==null){
    openPanel('👑 Reino das Cores · como jogar',reinoTutorialHTML(reinoTutorialStep));
    const finish=()=>{player.reinoTutorialSeen=true;savePlayer();reinoTutorialStep=null;reinoPanel()};
    $('#reino-tut-prev').onclick=()=>{reinoTutorialStep=Math.max(0,reinoTutorialStep-1);reinoPanel()};
    $('#reino-tut-next').onclick=()=>{
      if(reinoTutorialStep>=REINO_TUTORIAL.length-1)finish();
      else{reinoTutorialStep++;reinoPanel()}
    };
    $('#reino-tut-skip').onclick=finish;
    return;
  }
  const myTeam=player.reinoTeam?REINO_TEAMS.find(t=>t.id===player.reinoTeam):null;
  if(!myTeam){
    openPanel('👑 Reino das Cores · escolha sua equipe',`
      <p class="note">Acerte perguntas de Geografia para juntar 🚩 bandeiras, toque na fronteira para conquistar território e faça o império da sua equipe crescer. Quem tiver mais territórios quando o tempo acabar vence.</p>
      <div class="reino-pick">${REINO_TEAMS.map(t=>`
        <button type="button" class="reino-pick-btn" data-reino-team="${t.id}" style="--team:${t.color};--team-dark:${t.dark}">
          <span><img class="reino-pick-img" src="${artSrc(t.mascotArt)}" alt=""></span><b>${t.name}</b><img class="reino-pick-tower" src="${artSrc(t.towerArt)}" alt=""><small>🏰 ${t.capital}</small><small>${t.motto}</small>
          <small>${state&&state.board?reinoTiles(state,t.id)+' territórios agora':'pronto para jogar'}</small>
        </button>`).join('')}</div>
      <p><button type="button" class="ghost" id="reino-how">📖 Como jogar (tutorial)</button></p>
      <p class="note">Nesta versão as equipes são deste aparelho, com guardiões simulados nas outras cores. Com o Supabase, a turma inteira joga ao vivo, cada um no seu aparelho.</p>`);
    $$('#panel-body [data-reino-team]').forEach(b=>b.onclick=()=>{
      reinoJoin(b.dataset.reinoTeam);
      toast(REINO_TEAMS.find(t=>t.id===b.dataset.reinoTeam).mascot+' Você entrou na '+REINO_TEAMS.find(t=>t.id===b.dataset.reinoTeam).name+'!');
      reinoPanel();
    });
    $('#reino-how').onclick=()=>{reinoTutorialStep=0;reinoPanel()};
    return;
  }
  if(!state||state.status==='idle'||state.status==='finished'&&!reinoSession){
    const last=state&&state.status==='finished'?state:null;
    const lastR=last&&last.results[player.matricula];
    openPanel('👑 Reino das Cores · '+myTeam.name,`
      ${last?`<p class="quiz-q">${last.log[0]||'Rodada encerrada.'}</p>${reinoHexHTML(last)}${reinoScoreHTML(last)}
        ${lastR?`<p class="note">Seu resultado: ${lastR.correct}/${lastR.total} acertos · 🚩 ${lastR.flagsEarned||0} bandeiras ganhas · ${lastR.tiles} territórios conquistados · nota sugerida <b>${reinoGrade(lastR).toFixed(1).replace('.',',')} / 8</b>${last.gradeLaunched&&last.gradeLaunched[player.matricula]?' · ✅ nota lançada pelo professor':' · aguardando o professor lançar no painel dele'}.</p>`:''}`:''}
      <p class="note">Você é da ${myTeam.mascot} <b>${myTeam.name}</b>, cuja torre é a 🏰 ${myTeam.capital}. O professor inicia a rodada no painel dele; aqui você também pode iniciar uma rodada local simulada para treinar, com guardiões jogando pelas outras equipes.</p>
      <div class="reino-controls">
        <label>Tempo <select id="reino-duration"><option value="60">1 minuto</option><option value="120" selected>2 minutos</option><option value="180">3 minutos</option></select></label>
        <label>Tema <select id="reino-tema"><option value="turma">Atividade da turma (${player.bimestre}º bimestre)</option><option value="lugar">Lugar atual (${PLACES[place].name})</option></select></label>
        <button type="button" class="primary" id="reino-start">Iniciar rodada local ▶</button>
        <button type="button" class="ghost" id="reino-change">Trocar de equipe</button>
        <button type="button" class="ghost" id="reino-how">📖 Como jogar</button>
      </div>
      ${lastR?reinoFooterHTML(myTeam,lastR):''}`);
    $('#reino-start').onclick=()=>{
      reinoSession=null;
      reinoStartRound({duration:+$('#reino-duration').value,tema:$('#reino-tema').value,bimestre:+player.bimestre||1,place,turma:player.turma});
      reinoJoin(player.reinoTeam);
      reinoPanel();
    };
    $('#reino-change').onclick=()=>{player.reinoTeam=null;savePlayer();reinoPanel()};
    $('#reino-how').onclick=()=>{reinoTutorialStep=0;reinoPanel()};
    return;
  }
  /* Rodada rodando — fluxo do aluno:
     responder no quiz → ganhar bandeiras → tela de preparação →
     fincar no tabuleiro tocando na fronteira → voltar ao quiz. */
  if(!reinoSession||reinoSession.roundId!==state.roundId)
    reinoSession={roundId:state.roundId,stage:'quiz',placed:false,q:reinoDrawQuestion(state),
      answered:false,picked:null,feedback:'',earned:0,bonus:false};
  const nextQuestion=()=>{
    const st=reinoLoad();
    if(!st||st.status!=='running'||$('#panel-wrap').hidden)return;
    reinoSession.stage='quiz';reinoSession.q=reinoDrawQuestion(st);
    reinoSession.answered=false;reinoSession.picked=null;
    reinoSession.feedback='';reinoSession.earned=0;reinoSession.bonus=false;reinoSession.placed=false;
    render();
  };
  const render=()=>{
    let st=reinoLoad();if(!st)return;
    st=reinoTick(st);
    if(st.status==='finished'){reinoStopTimer();reinoSession=null;reinoPanel();if(view==='board')renderBoard();return}
    const left=Math.max(0,Math.ceil((st.endsAt-Date.now())/1000));
    const mm=String(Math.floor(left/60)),ss=String(left%60).padStart(2,'0');
    const r=st.results[player.matricula]||{correct:0,total:0,tiles:0,flags:0,flagsEarned:0};
    const head=`<div class="reino-live-head">
        <span class="reino-clock ${left<=15?'urgent':''}">⏱ ${mm}:${ss}</span>
        <span class="pill">${myTeam.mascot} ${r.correct}/${r.total} acertos · ${r.tiles} conquistados por você</span>
        <span class="pill">🚩 ${r.flags||0} bandeira${(r.flags||0)===1?'':'s'} na mochila</span>
        <span class="pill">Nota sugerida até agora: ${reinoGrade(r).toFixed(1).replace('.',',')} / 8</span>
      </div>`;
    let body='';
    if(reinoSession.stage==='prepare'){
      body=head+reinoPrepareHTML(myTeam,r,reinoSession);
    }else if(reinoSession.stage==='place'){
      body=head+`
        <p class="quiz-q">🚩 Finque sua bandeira, ${myTeam.mascot} ${myTeam.name}!
          <span class="reino-flag-counter" aria-label="${r.flags||0} bandeiras disponíveis">🚩 × ${r.flags||0}</span></p>
        <p class="note">Toque num hexágono brilhando da fronteira para conquistar aquele território e espalhar a cor da equipe. Fechar um cerco reivindica a área cercada; a torre rival não cai.</p>
        ${reinoHexHTML(st,{placingTeam:player.reinoTeam})}
        ${reinoScoreHTML(st)}
        <p class="note reino-log">${(st.log||[])[0]||''}</p>
        ${reinoSession.feedback?`<p class="feedback">${reinoSession.feedback}</p>`:''}
        <div class="reino-place-actions">
          ${reinoSession.placed?'<button type="button" class="primary reino-next-big" id="reino-place-next">Próximo: voltar ao quiz →</button>':''}
          <button type="button" class="ghost" id="reino-place-save">Guardar bandeiras e voltar ao quiz</button>
        </div>`;
    }else{
      body=head+`
        ${reinoHexHTML(st)}
        ${reinoScoreHTML(st)}
        <p class="note reino-log">${(st.log||[])[0]||''}</p>
        ${reinoQuestionHTML(reinoSession.q,st,reinoSession)}
        ${reinoSession.feedback?`<p class="feedback">${reinoSession.feedback}</p>`:''}
        ${(r.flags||0)>0&&!reinoSession.answered?`<p><button type="button" class="primary small" id="reino-use-flag">🚩 Fincar bandeira agora (${r.flags} na mochila)</button></p>`:''}
        <p class="note">Perguntas sem repetir para você. Cada acerto rende 🚩 1 bandeira (3 seguidos rendem 1 extra) para conquistar território no tabuleiro.</p>`;
    }
    openPanel('👑 Reino das Cores · '+myTeam.name,body+reinoFooterHTML(myTeam,r));
    // --- quiz: responder ---
    $$('#panel-body [data-reino-opt]').forEach(btn=>btn.onclick=()=>{
      if(reinoSession.answered||reinoSession.stage!=='quiz')return;
      reinoSession.answered=true;reinoSession.picked=+btn.dataset.reinoOpt;
      let st2=reinoLoad();st2=reinoTick(st2);
      if(st2.status!=='running'){reinoSession=null;reinoPanel();return}
      const q=reinoSession.q,right=reinoSession.picked===q.a;
      const res=st2.results[player.matricula]||(st2.results[player.matricula]=
        {name:player.name,team:player.reinoTeam,correct:0,total:0,tiles:0,flags:0,flagsEarned:0,streak:0,rewarded:false});
      res.flags=res.flags||0;res.flagsEarned=res.flagsEarned||0;res.streak=res.streak||0;
      res.total++;
      if(right){
        res.correct++;res.streak++;
        reinoSession.bonus=res.streak%3===0;
        reinoSession.earned=reinoSession.bonus?2:1;
        res.flags+=reinoSession.earned;res.flagsEarned+=reinoSession.earned;
        st2.log.unshift(myTeam.mascot+' Você acertou e ganhou '+reinoSession.earned+' bandeira'+(reinoSession.earned>1?'s':'')+' para a '+myTeam.name+'!');
        reinoSession.feedback='✅ Acertou! '+q.why;
        sfx('win');
      }else{
        res.streak=0;reinoSession.earned=0;reinoSession.bonus=false;
        reinoSession.feedback='💡 Ainda não. '+q.why;
        sfx('bad');
      }
      st2.log=st2.log.slice(0,8);reinoSave(st2);
      render();
      setTimeout(()=>{
        if($('#panel-wrap').hidden||!reinoSession)return;
        if(right){reinoSession.stage='prepare';render()}
        else nextQuestion();
      },1600);
    });
    // --- preparação: seguinte / guardar ---
    const prepNext=$('#reino-prepare-next');
    if(prepNext)prepNext.onclick=()=>{reinoSession.stage='place';reinoSession.placed=false;reinoSession.feedback='';render()};
    const prepSave=$('#reino-prepare-save');
    if(prepSave)prepSave.onclick=nextQuestion;
    const useFlag=$('#reino-use-flag');
    if(useFlag)useFlag.onclick=()=>{reinoSession.stage='place';reinoSession.placed=false;reinoSession.feedback='';render()};
    const placeSave=$('#reino-place-save');
    if(placeSave)placeSave.onclick=nextQuestion;
    const placeNext=$('#reino-place-next');
    if(placeNext)placeNext.onclick=nextQuestion;
    // --- tabuleiro: fincar tocando na fronteira ---
    $$('#panel-body [data-reino-cell]').forEach(btn=>btn.onclick=()=>{
      let st2=reinoLoad();st2=reinoTick(st2);
      if(st2.status!=='running'){reinoSession=null;reinoPanel();return}
      const res=st2.results[player.matricula];
      if(!res||!(res.flags>0)){reinoSession.feedback='🚩 Sem bandeiras na mochila: acerte uma pergunta para ganhar.';render();return}
      const painted=reinoPaint(st2,player.reinoTeam,btn.dataset.reinoCell);
      if(!painted){reinoSession.feedback='Esse hexágono não está na fronteira da sua equipe. Toque num brilhando.';render();return}
      res.flags--;
      const ganhou=1+painted.claimed.length;
      res.tiles+=ganhou;
      st2.points[player.reinoTeam]=(st2.points[player.reinoTeam]||0)+10*ganhou;
      st2.log.unshift(myTeam.mascot+' Você fincou uma bandeira e conquistou '+ganhou+' território'+(ganhou>1?'s':'')+
        (painted.claimed.length?' — cerco fechado, área cercada reivindicada!':painted.stolen?' roubado de outra equipe!':' para a '+myTeam.name+'!'));
      st2.log=st2.log.slice(0,8);reinoSave(st2);
      sfx('win');burst();
      reinoSession.feedback='🚩 Território conquistado!'+(painted.claimed.length?' O cerco rendeu +'+painted.claimed.length+' de uma vez!':'')+
        (res.flags>0?' Ainda tem '+res.flags+' bandeira'+(res.flags>1?'s':'')+': finque outra nos hexágonos com bandeirinha ou toque em Próximo para voltar ao quiz.':' Mochila vazia: toque em Próximo para voltar ao quiz.');
      reinoSession.placed=true;
      render();
    });
  };
  render();
  reinoStopTimer();
  reinoTimer=setInterval(()=>{
    if($('#panel-wrap').hidden){reinoStopTimer();return}
    if(reinoSession&&(reinoSession.answered||reinoSession.stage!=='quiz'))return; // não redesenha no meio do fluxo
    render();
  },1000);
}
/* Painel do professor: outra visão da mesma rodada */
let reinoTeacherTimer=null;
function renderTeacherReino(body){
  let state=reinoLoad();
  if(state)state=reinoTick(state);
  const players=allPlayers();
  const members=state&&state.members?Object.entries(state.members):[];
  const results=state&&state.results?Object.entries(state.results):[];
  const left=state&&state.status==='running'?Math.max(0,Math.ceil((state.endsAt-Date.now())/1000)):0;
  body.innerHTML=`<h3>👑 Reino das Cores · painel do professor</h3>
   <p class="note">Para o aluno aparece o jogo: pergunta com imagem e 4 alternativas grandes, tela de preparação com as bandeiras ganhas, tabuleiro para fincar tocando na fronteira e rodapé com aluno/equipe. Aqui você vê o comando da rodada. Aqui você comanda a rodada e lança a nota. Nesta versão a rodada é <b>local/simulada neste aparelho</b> (equipes deste aparelho + guardiões simulados); com o Supabase Realtime, a turma inteira entra ao vivo, cada um no seu aparelho, e este painel mostra todo mundo em tempo real.</p>
   <div class="reino-controls">
     <label>Tempo <select id="t-reino-duration"><option value="60">1 minuto</option><option value="120" selected>2 minutos</option><option value="180">3 minutos</option><option value="300">5 minutos</option></select></label>
     <label>Tema <select id="t-reino-tema"><option value="turma">Atividade da turma (bimestre)</option><option value="lugar">Lugar do tabuleiro</option></select></label>
     <label>Bimestre <select id="t-reino-bim">${[1,2,3,4].map(b=>`<option value="${b}">${b}º</option>`).join('')}</select></label>
     <label>Lugar <select id="t-reino-place">${PLACE_ORDER.map(k=>`<option value="${k}">${PLACES[k].name}</option>`).join('')}</select></label>
     <button type="button" class="primary" id="t-reino-start">${state&&state.status==='running'?'Reiniciar rodada':'Iniciar rodada'} ▶</button>
     ${state&&state.status==='running'?'<button type="button" class="ghost" id="t-reino-stop">Encerrar agora</button>':''}
   </div>
   ${state?`<p class="note">Estado: <b>${state.status==='running'?'🔴 rodando · faltam '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):state.status==='finished'?'🏁 encerrada':'aguardando início'}</b>
     · tema ${state.tema==='lugar'?PLACES[state.place].name:'turma · '+(state.bimestre||1)+'º bimestre'}${state.turma?' · '+state.turma:''}</p>
     ${reinoHexHTML(state)}${reinoScoreHTML(state)}
     <h4>Equipes neste aparelho</h4>
     <div class="reino-teams-teacher">${REINO_TEAMS.map(t=>{
       const ms=members.filter(([,m])=>m.team===t.id);
       return `<div class="reino-team" style="--team:${t.color};--team-dark:${t.dark}"><span>${t.mascot}</span>
         <div><b>${t.name}</b><small>🏰 ${t.capital} · 🚩 ${reinoFlagsAvailable(state,t.id)} bandeiras disponíveis</small><small>${ms.length?ms.map(([mat,m])=>m.name+' ('+mat+')').join(', '):'nenhum aluno neste aparelho · guardião simulado joga'}</small></div></div>`}).join('')}</div>
     <h4>Resultados e nota da atividade (0 a 8)</h4>
     ${results.length?`<table><tr><th>Matrícula</th><th>Aluno</th><th>Reino</th><th>Acertos</th><th>Bandeiras ganhas/na mochila</th><th>Territórios</th><th>Nota</th><th></th></tr>
       ${results.map(([mat,r])=>{const t=REINO_TEAMS.find(x=>x.id===r.team);
         const launched=state.gradeLaunched&&state.gradeLaunched[mat];
         return `<tr><td>${mat}</td><td>${r.name||mat}</td><td>${t?t.icon+' '+t.name:r.team}</td>
         <td>${r.correct}/${r.total}</td><td>🚩 ${r.flagsEarned||0} / ${r.flags||0}</td><td>${r.tiles}</td>
         <td><input class="reino-grade" data-mat="${mat}" type="number" min="0" max="8" step="0.5" value="${reinoGrade(r)}" ${launched?'disabled':''}></td>
         <td>${launched?'✅ lançada':'<button type="button" class="primary small" data-reino-launch="'+mat+'">Lançar nota</button>'}</td></tr>`}).join('')}</table>
       <p><button type="button" class="ghost" id="t-reino-launch-all">Lançar todas as notas sugeridas</button></p>`
       :'<p class="note">Nenhum aluno respondeu ainda nesta rodada. O aluno entra em Minijogos → Reino das Cores, escolhe a equipe, responde, ganha bandeiras e finca no tabuleiro.</p>'}
     <h4>Perguntas usadas nesta rodada (${(state.questions||[]).length})</h4>
     ${(state.questions||[]).length?`<ol class="reino-questions">${state.questions.map(q=>{const t=REINO_TEAMS.find(x=>x.id===q.team);return `<li>${q.t} <small>(${t?t.icon+' '+t.name:''} · matrícula ${q.by})</small></li>`}).join('')}</ol>`:'<p class="note">Nenhuma pergunta ainda.</p>'}
     <p class="note">${(state.log||[]).join('<br>')}</p>`
   :'<p class="note">Nenhuma rodada ainda. Inicie uma rodada e peça para os alunos entrarem em Minijogos → Reino das Cores neste aparelho. Alunos conhecidos neste aparelho: '+players.length+'.</p>'}`;
  const start=$('#t-reino-start');
  if(start)start.onclick=()=>{
    reinoStartRound({duration:+$('#t-reino-duration').value,tema:$('#t-reino-tema').value,
      bimestre:+$('#t-reino-bim').value,place:$('#t-reino-place').value});
    renderTeacherReino(body);
  };
  const stop=$('#t-reino-stop');
  if(stop)stop.onclick=()=>{const st=reinoLoad();if(st)reinoFinish(st);renderTeacherReino(body)};
  const launch=mat=>{
    const st=reinoLoad();if(!st||!st.results[mat])return;
    if(st.gradeLaunched&&st.gradeLaunched[mat])return;
    const input=body.querySelector('.reino-grade[data-mat="'+mat+'"]');
    const nota=Math.max(0,Math.min(8,input?+input.value:reinoGrade(st.results[mat])));
    const launches=store.get('launches',[]);
    launches.push({matricula:mat,atividade:'Reino das Cores · '+(REINO_TEAMS.find(t=>t.id===st.results[mat].team)||{}).name,
      nota,quando:new Date().toISOString()});
    store.set('launches',launches);
    st.gradeLaunched=st.gradeLaunched||{};st.gradeLaunched[mat]=nota;reinoSave(st);
    const stu=store.get('player:'+mat,null);
    if(stu){stu.xp=(stu.xp||0)+40;stu.coins=(stu.coins||0)+25;store.set('player:'+mat,stu);
      if(player&&String(player.matricula)===String(mat)){player.xp=stu.xp;player.coins=stu.coins;renderHud()}}
  };
  $$('#teacher-body [data-reino-launch]').forEach(b=>b.onclick=()=>{launch(b.dataset.reinoLaunch);renderTeacherReino(body)});
  const all=$('#t-reino-launch-all');
  if(all)all.onclick=()=>{results.forEach(([mat])=>launch(mat));renderTeacherReino(body)};
  clearInterval(reinoTeacherTimer);
  if(state&&state.status==='running'){
    reinoTeacherTimer=setInterval(()=>{
      const active=document.querySelector('.ttab.active');
      if(!active||active.dataset.ttab!=='reino'||!$('#teacher').classList.contains('active')){
        clearInterval(reinoTeacherTimer);return;
      }
      // não redesenha enquanto o professor digita uma nota
      if(/INPUT|SELECT/.test(document.activeElement&&document.activeElement.tagName||''))return;
      renderTeacherReino(body);
    },4000);
  }
}
