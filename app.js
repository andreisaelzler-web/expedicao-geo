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
function floater(text,color='#ffe9ad'){floaters.push({text,color,x:heroPos.x,y:heroPos.y-150,life:1})}
function burst(x=heroPos.x,y=heroPos.y-90){for(let i=0;i<26;i++)bursts.push({x,y,vx:(Math.random()-.5)*5,vy:-Math.random()*4-1,life:1,c:['#ffc53d','#7be495','#5fc6e8','#ff9a9a'][i%4]})}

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
      }
    };
  });
}

const PANELS={
  missoes(){
    openPanel('Missões',`<div class="grid">
      <div class="card"><img src="assets/brasil.jpg" alt=""><h3>Missão #1 · Tribunal das Imagens</h3><p>Como a arte do século XVI inventou o “Novo Mundo”.</p><button data-act="tribunal">Começar</button></div>
      <div class="card"><img src="assets/amazonia.jpg" alt=""><h3>Terras do Brasil</h3><p>Rios, biomas e capitais com Dona Iara. Perguntas sempre novas.</p><button data-act="quiz" data-place="brasil">Jogar fase ${phaseOf('brasil')}</button></div>
      <div class="card soon"><img src="assets/egito.jpg" alt=""><h3>Segredos do Nilo</h3><p>Em breve, uma missão de cada vez.</p><button disabled>Em breve</button></div>
    </div>`);
  },
  minijogos(){
    openPanel('Minijogos',`<div class="grid">
      <div class="card"><img src="assets/amazonia.jpg" alt=""><h3>Escape Room</h3><p>Ache o objeto escondido, responda e abra a porta.</p><button data-act="escape">Jogar</button></div>
      <div class="card"><img src="assets/rosa-dos-ventos.webp" class="item" alt=""><h3>Rosa dos Ventos</h3><p>Ouça a pista da Dona Iara, gire a agulha no mapa da floresta e abra o baú.</p><button data-act="chest">Jogar</button></div>
      <div class="card"><img src="assets/brasil.jpg" alt=""><h3>Verdadeiro ou Falso</h3><p>Desafio rápido do lugar onde você está.</p><button data-act="quiz" data-place="${place}">Jogar</button></div>
      <div class="card soon"><img src="assets/oceania.jpg" alt=""><h3>Corrida do Rio</h3><p>Em breve.</p><button disabled>Em breve</button></div>
    </div>`);
  },
  viajar(){
    openPanel('Viajar pelo mundo',`<div class="grid">${Object.entries(PLACES).map(([k,p])=>`
      <div class="card"><img src="${p.img}" alt=""><h3>${p.name}</h3><p>${k===place?'Você está aqui':'Teletransportar para cá'} · Fase ${phaseOf(k)}</p>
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
        savePlayer();advanceStory(4);updateHuntHud()}
      next.hidden=false;close.hidden=false;next.focus();
      next.onclick=()=>{closePanel();toast('🧭 Siga a bússola para o próximo baú perdido!')};
    }else{
      sfx('bad');retry.hidden=false;close.hidden=false;retry.focus();
      retry.onclick=()=>chestChallenge(chestId,attempt+1);
    }
    close.onclick=()=>closePanel();
  };
  const buttons=`<p><button type="button" class="primary" data-next hidden>Caçar próximo baú 🧭</button>
    <button type="button" class="primary" data-retry hidden>Ouvir outra pista da Dona Iara 🌿</button>
    <button type="button" class="ghost" data-close hidden>Voltar ao mundo</button></p>`;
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
$$('.gender-btn').forEach(b=>b.onclick=()=>{gender=b.dataset.gender;$$('.gender-btn').forEach(x=>x.classList.toggle('active',x===b));$('.login-hero').src=gender==='f'?'assets/heroi-f.webp':'assets/heroi-m.webp'});
$('#form-aluno').onsubmit=e=>{
  e.preventDefault();
  const mat=$('#matricula').value.trim(),sen=$('#senha-aluno').value.trim();
  if(!mat)return;
  if(sen!==mat){toast('Nesta primeira versão, a senha é a sua matrícula de novo.');return}
  player=store.get('player:'+mat,null)||{matricula:mat,name:'Explorador '+mat,gender,coins:100,xp:0,items:[],done:[],blocks:[],seenQuestions:[],phases:{},genCount:0,chestsFound:[]};
  ensureProgress();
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
const heroPos={x:1300,y:1050,vx:0,vy:0,dir:1,moving:false,walkPhase:0,speed:0,face:'sul',dustT:0};
let lastFrame=0;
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
  if(!info){el.textContent='🏆 Todos os baús achados!';arrow.textContent='★';document.querySelectorAll('#compass .cdir').forEach(e=>e.classList.remove('active'));return}
  el.textContent=`${info.temp} · ande para ${info.dir} · ${found}/${TREASURE_CHESTS.length} baús`;
  const comp=$('#compass');if(comp)comp.classList.toggle('hot',info.chest.d<380);
  const deg=Math.atan2(info.dy,info.dx)*180/Math.PI;
  arrow.style.transform=`rotate(${deg}deg)`;
  const abbr={norte:'N',nordeste:'NE',leste:'L',sudeste:'SE',sul:'S',sudoeste:'SO',oeste:'O',noroeste:'NO'}[info.dir];
  document.querySelectorAll('#compass .cdir').forEach(el=>el.classList.toggle('active',el.dataset.dir===abbr));
}
function seeded(n){let x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
const TREES=Array.from({length:150},(_,i)=>({x:80+seeded(i+1)*(WORLD.w-160),y:80+seeded(i+99)*(WORLD.h-160),r:26+seeded(i+7)*30,s:.8+seeded(i+3)*.7}))
 .filter(t=>Math.hypot(t.x-heroPos.x,t.y-heroPos.y)>220 && PORTALS.every(p=>Math.hypot(t.x-p.x,t.y-p.y)>170) && Math.abs(t.y-(900+Math.sin(t.x/420)*180))>120);
const ROCKS=Array.from({length:42},(_,i)=>({x:100+seeded(i+201)*(WORLD.w-200),y:100+seeded(i+301)*(WORLD.h-200),r:16+seeded(i+5)*22}));
const imgs={};['heroi-m','heroi-f','mestre-m','mestre-f','npc-professor','bau','sprite-heroi-m','sprite-heroi-f','sprite-mestre-m','sprite-mestre-f','sprite-npc-professor'].forEach(n=>{const im=new Image();im.src='assets/'+n+'.webp';imgs[n]=im});
function storyStage(){return player?(player.story||0):0}
function advanceStory(n){if(player&&n>storyStage()){player.story=n;savePlayer();renderStoryChip();toast(STORY[Math.min(n,STORY.length-1)])}}
function renderStoryChip(){$('#story-chip').textContent='🌿 História '+(Math.min(storyStage()+1,5))+'/5'}
function storyIntro(){
 renderStoryChip();
 if(storyStage()===0)openPanel('🌿 O rio que parou de cantar',`<p class="quiz-q">Dona Iara chamou você para a Amazônia. Os rios perderam a voz, e só um explorador que conhece a floresta pode devolver o canto ao Amazonas.</p><p class="note">Ande com o joystick ou WASD/setas. Fale com o Mestre Atlas, leia as placas, ache o baú e entre nos portais.</p><p><button class="primary" onclick="document.querySelector('#panel-wrap').hidden=true">Começar a explorar ➜</button></p>`);
}
function setWorldPlace(k){fadeAlpha=.92;heroPos.x=1300;heroPos.y=1050;cam.init=false;toast('✨ Você chegou a '+PLACES[k].name+' · Fase '+phaseOf(k)+'!')}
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
 return TREES.some(t=>Math.hypot(x-t.x,y-t.y)<t.r*.38+15)||ROCKS.some(r=>Math.hypot(x-r.x,y-r.y)<r.r*.72+12);
}
function moveHero(dx,dy){
 // Desliza ao longo de árvores/pedras em vez de prender: tenta eixo a eixo e passos menores.
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));
 for(let i=0;i<steps;i++){
  const sx=dx/steps,sy=dy/steps;
  if(!collides(heroPos.x+sx,heroPos.y))heroPos.x+=sx;
  if(!collides(heroPos.x,heroPos.y+sy))heroPos.y+=sy;
 }
 heroPos.x=Math.max(50,Math.min(WORLD.w-50,heroPos.x));
 heroPos.y=Math.max(50,Math.min(WORLD.h-50,heroPos.y));
}
function drawCanvasExplorer(ctx,hx,hy){
 // Fallback desenhado: pernas e braços balançam de verdade mesmo sem assets.
 const ph=heroPos.moving?heroPos.walkPhase:0, swing=heroPos.moving?Math.sin(ph)*20:0;
 const dir=heroPos.dir, female=player&&player.gender==='f';
 ctx.save();ctx.translate(hx,hy);ctx.scale(dir,1);ctx.lineCap='round';
 const leg=(a,col)=>{ctx.strokeStyle=col;ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(0,-52);ctx.lineTo(a,-24);ctx.lineTo(a*1.25,-2);ctx.stroke();
   ctx.fillStyle='#4a2d18';ctx.beginPath();ctx.ellipse(a*1.25+7,-2,12,6,0,0,7);ctx.fill()};
 leg(-swing,'#5d4a33');leg(swing,'#6d573c');
 const arm=(a,col)=>{ctx.strokeStyle=col;ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(0,-96);ctx.lineTo(a,-72);ctx.lineTo(a*1.15,-50);ctx.stroke();
   ctx.fillStyle='#e8b48c';ctx.beginPath();ctx.arc(a*1.15,-48,6,0,7);ctx.fill()};
 arm(swing*.75,'#d9c9a8');
 ctx.fillStyle=female?'#2e7d6b':'#4d7c3a';ctx.beginPath();ctx.roundRect(-22,-108,44,60,12);ctx.fill();
 ctx.fillStyle='#e8dcc0';ctx.beginPath();ctx.roundRect(-13,-104,26,48,8);ctx.fill();
 ctx.strokeStyle='#7a4a24';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-18,-104);ctx.lineTo(18,-58);ctx.stroke();
 ctx.fillStyle='#6b4423';ctx.fillRect(-22,-56,44,9);
 arm(-swing*.75,'#efe3c2');
 ctx.fillStyle='#e8b48c';ctx.beginPath();ctx.arc(0,-126,19,0,7);ctx.fill();
 if(female){ctx.fillStyle='#3a2417';ctx.beginPath();ctx.arc(-13,-122,12,0,7);ctx.fill()}
 ctx.fillStyle='#8a6238';ctx.beginPath();ctx.ellipse(0,-141,34,9,0,0,7);ctx.fill();
 ctx.beginPath();ctx.roundRect(-20,-162,40,24,9);ctx.fill();
 ctx.fillStyle='#2b2119';ctx.beginPath();ctx.arc(7,-126,2.6,0,7);ctx.fill();
 ctx.strokeStyle='#8a4b32';ctx.lineWidth=2;ctx.beginPath();ctx.arc(8,-118,6,.15,2.5);ctx.stroke();
 ctx.restore();
}
function drawWorld(){
 const c=$('#game'),ctx=c.getContext('2d');
 const dpr=Math.min(devicePixelRatio||1,2);
 if(c.width!==innerWidth*dpr){c.width=innerWidth*dpr;c.height=innerHeight*dpr}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const vw=innerWidth,vh=innerHeight;
 const lookX=heroPos.vx*.28,lookY=heroPos.vy*.28;
 const tx=Math.max(0,Math.min(Math.max(0,WORLD.w-vw),heroPos.x+lookX-vw/2)),ty=Math.max(0,Math.min(Math.max(0,WORLD.h-vh),heroPos.y+lookY-vh/2));
 if(!cam.init){cam.x=tx;cam.y=ty;cam.init=true}
 const camK=1-Math.exp(-(heroPos.frameDt||.016)*7);cam.x+=(tx-cam.x)*camK;cam.y+=(ty-cam.y)*camK; // câmera acompanha suave, independente do FPS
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
 const stepBob=heroPos.moving?Math.abs(Math.sin(heroPos.walkPhase))*6:Math.sin(Date.now()/600)*2;
 const heroName=player&&player.xp>=1600?(player.gender==='f'?'sprite-mestre-f':'sprite-mestre-m'):(player&&player.gender==='f'?'sprite-heroi-f':'sprite-heroi-m');
 const him=imgs[heroName],hx=X(heroPos.x),hy=Y(heroPos.y)-stepBob;
 const shadowScale=heroPos.moving?1-Math.abs(Math.sin(heroPos.walkPhase))*.18:1;
 ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(hx,Y(heroPos.y)+8,34*shadowScale,10*shadowScale,0,0,7);ctx.fill();
 if(him&&him.complete&&him.naturalWidth){
  // Spritesheet 4x3 do Andrei: linha 1 parado, linha 2 andando (pernas/braços), linha 3 falando.
  const cols=4,rows=3,fw=him.naturalWidth/cols,fh=him.naturalHeight/rows;
  const row=heroPos.moving?1:0;
  const col=heroPos.moving?Math.floor(heroPos.walkPhase/(Math.PI/2))%4:(Math.floor(Date.now()/900)%4===3?1:0);
  const lean=heroPos.moving?Math.max(-.06,Math.min(.06,heroPos.vx/5200)):0;
  ctx.save();ctx.translate(hx,hy);ctx.rotate(lean);ctx.scale(heroPos.dir,1);
  ctx.drawImage(him,col*fw,row*fh,fw,fh,-52,-140,104,140);ctx.restore();
 }else drawCanvasExplorer(ctx,hx,hy);
 TREES.filter(t=>t.y>=heroPos.y).forEach(drawTree);
 // partículas vivas: pólen/vaga-lumes, folhas caindo e borboletas
 const now=Date.now();
 for(let i=0;i<46;i++){const px=(seeded(i+901)*WORLD.w+now*.012*(1+seeded(i)))%WORLD.w,
   py=(seeded(i+1001)*WORLD.h+Math.sin(now/900+i)*26+now*.006)%WORLD.h,x=X(px),y=Y(py);
   if(x<-10||y<-10||x>vw+10||y>vh+10)continue;
   ctx.fillStyle=i%3?'#ffe9ad88':'#bfffc988';ctx.beginPath();ctx.arc(x,y,2+seeded(i+5)*2.4,0,7);ctx.fill()}
 for(let i=0;i<16;i++){const lx=(seeded(i+1101)*WORLD.w+Math.sin(now/700+i*2)*60+now*.02)%WORLD.w,
   ly=(seeded(i+1201)*WORLD.h+now*.03)%WORLD.h,x=X(lx),y=Y(ly);
   if(x<-20||y<-20||x>vw+20||y>vh+20)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate(now/600+i);ctx.fillStyle='#69b84dcc';
   ctx.beginPath();ctx.ellipse(0,0,7,3.4,0,0,7);ctx.fill();ctx.restore()}
 for(let i=0;i<7;i++){const bx=X(300+seeded(i+1301)*(WORLD.w-600)+Math.sin(now/1100+i*3)*90),
   by=Y(300+seeded(i+1401)*(WORLD.h-600)+Math.cos(now/900+i*2)*60);
   if(bx<-30||by<-30||bx>vw+30||by>vh+30)continue;
   const flap=Math.abs(Math.sin(now/90+i))*8;
   ctx.fillStyle=['#ff9ad5','#8fd0ff','#ffd95e'][i%3];
   ctx.beginPath();ctx.ellipse(bx-flap,by,8,5,-.6,0,7);ctx.ellipse(bx+flap,by,8,5,.6,0,7);ctx.fill()}
 // brilho do rio se movendo
 ctx.fillStyle='#ffffff55';
 for(let i=0;i<26;i++){const rx=(seeded(i+1501)*WORLD.w+now*.05)%WORLD.w,ry=880+Math.sin(rx/420)*180+seeded(i+1601)*44;
   const x=X(rx),y=Y(ry);if(x<-30||x>vw+30||y<-10||y>vh+10)continue;ctx.fillRect(x,y,26,3)}
 // luz do dia: véu quente que respira + raios suaves
 const day=.5+.5*Math.sin(now/24000);
 const lg=ctx.createRadialGradient(vw*.78,vh*.08,60,vw*.78,vh*.08,vw*.95);
 lg.addColorStop(0,`rgba(255,214,120,${.10+day*.10})`);lg.addColorStop(1,'rgba(255,214,120,0)');
 ctx.fillStyle=lg;ctx.fillRect(0,0,vw,vh);
 // explosões de recompensa e textos flutuantes (+XP)
 for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.x+=b.vx;b.y+=b.vy;b.vy+=.12;b.life-=.022;
   if(b.life<=0){bursts.splice(i,1);continue}
   ctx.globalAlpha=Math.max(0,b.life);ctx.fillStyle=b.c;
   ctx.beginPath();ctx.arc(X(b.x),Y(b.y),4,0,7);ctx.fill();ctx.globalAlpha=1}
 ctx.textAlign='center';
 for(let i=floaters.length-1;i>=0;i--){const f=floaters[i];f.y-=1.1;f.life-=.014;
   if(f.life<=0){floaters.splice(i,1);continue}
   ctx.globalAlpha=Math.max(0,f.life);ctx.font='900 21px system-ui';
   ctx.strokeStyle='#06202b';ctx.lineWidth=4;ctx.strokeText(f.text,X(f.x),Y(f.y));
   ctx.fillStyle=f.color;ctx.fillText(f.text,X(f.x),Y(f.y));ctx.globalAlpha=1}
 if(fadeAlpha>0){ctx.fillStyle=`rgba(3,20,27,${fadeAlpha})`;ctx.fillRect(0,0,vw,vh);fadeAlpha=Math.max(0,fadeAlpha-.035)}
}
function stepWorld(now=performance.now()){
 const dt=Math.min(.05,Math.max(.001,(now-(lastFrame||now))/1000));lastFrame=now;heroPos.frameDt=dt;
 if($('#world').classList.contains('active')&&$('#panel-wrap').hidden){
  let dx=joyVec.x,dy=joyVec.y;
  if(keys.a||keys.arrowleft)dx-=1; if(keys.d||keys.arrowright)dx+=1;
  if(keys.w||keys.arrowup)dy-=1; if(keys.s||keys.arrowdown)dy+=1;
  const len=Math.hypot(dx,dy);
  const MAX_SPEED=350; // px/s: anda de verdade, igual em qualquer FPS
  let tx=0,ty=0;
  if(len>.08){const mag=Math.min(1,len);tx=dx/len*MAX_SPEED*mag;ty=dy/len*MAX_SPEED*mag;
   heroPos.face=directionName(dx,dy);
   if(Math.abs(dx)>.18)heroPos.dir=dx<0?-1:1;}
  // Aceleração/freio suaves: responde rápido sem tranco nem deslizar demais.
  const accel=1-Math.exp(-dt*(len>.08?11:13));
  heroPos.vx+=(tx-heroPos.vx)*accel;heroPos.vy+=(ty-heroPos.vy)*accel;
  if(Math.hypot(heroPos.vx,heroPos.vy)<4&&len<=.08){heroPos.vx=0;heroPos.vy=0}
  heroPos.speed=Math.hypot(heroPos.vx,heroPos.vy);
  heroPos.moving=heroPos.speed>18;
  if(heroPos.moving){
   const mx=heroPos.vx*dt,my=heroPos.vy*dt,dist=Math.hypot(mx,my);
   heroPos.walkPhase+=dist*.055; // fase da passada ligada à distância andada
   moveHero(mx,my);
   heroPos.dustT-=dt;
   if(heroPos.dustT<=0){heroPos.dustT=.09;
    bursts.push({x:heroPos.x-heroPos.dir*10+(Math.random()-.5)*18,y:heroPos.y+5,vx:-heroPos.vx*.04+(Math.random()-.5)*.6,vy:-.35,life:.5,c:'#d8c49a'})}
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
 addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')||e.key===' ')e.preventDefault();keys[e.key.toLowerCase()]=true;
  if((e.key==='e'||e.key==='E'||e.key==='Enter')&&nearObj&&!$('#interact').hidden)doInteract(nearObj)});
 addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
 $('#interact').onclick=()=>doInteract(nearObj);
 const joy=$('#joy'),knob=joy.querySelector('i');let joyId=null;
 const setJoy=e=>{const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);
  const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}
  if(l<.08){dx=0;dy=0} // zona morta pequena: não anda sozinho, mas responde ao toque
  joyVec={x:dx,y:dy};
  knob.style.transform=`translate(calc(-50% + ${dx*38}px),calc(-50% + ${dy*38}px))`};
 joy.addEventListener('pointerdown',e=>{e.preventDefault();joyId=e.pointerId;joy.classList.add('active');
  try{joy.setPointerCapture(joyId)}catch(_){} setJoy(e)});
 joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId){e.preventDefault();setJoy(e)}});
 const endJoy=e=>{if(e&&joyId!==null&&e.pointerId!==joyId)return;joyId=null;joyVec={x:0,y:0};
  joy.classList.remove('active');knob.style.transform='translate(-50%,-50%)'};
 joy.addEventListener('pointerup',endJoy);joy.addEventListener('pointercancel',endJoy);
 addEventListener('pointerup',endJoy);addEventListener('blur',()=>endJoy());
 $('#game').addEventListener('pointerdown',e=>{
  const wx=e.clientX+cam.x,wy=e.clientY+cam.y;
  const o=interactables().map(o=>({...o,d:Math.hypot(o.x-wx,o.y-wy)})).sort((a,b)=>a.d-b.d)[0];
  if(o&&o.d<130){ if(Math.hypot(o.x-heroPos.x,o.y-heroPos.y)<230)doInteract(o); else toast('Chegue mais perto: '+o.label) }
 });
 requestAnimationFrame(stepWorld);
}
