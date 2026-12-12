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
  {id:'chapeu',name:'Chapéu de explorador',price:40,img:'assets/chapeu.webp'},
  {id:'espada-madeira',name:'Espada de madeira',price:50,img:'assets/espada-madeira.webp'},
  {id:'mochila',name:'Mochila de explorador',price:70,img:'assets/mochila.webp'},
  {id:'armadura-couro',name:'Armadura de couro',price:80,img:'assets/armadura-couro.webp'},
  {id:'bussola',name:'Bússola antiga',price:90,img:'assets/bussola.webp'},
  {id:'mapa-antigo',name:'Mapa antigo enrolado',price:100,img:'assets/mapa-antigo.webp'},
  {id:'botas',name:'Botas de trilha',price:110,img:'assets/botas.webp'},
  {id:'espada-ferro',name:'Espada de ferro',price:140,img:'assets/espada-ferro.webp'},
  {id:'escudo-simples',name:'Escudo simples',price:150,img:'assets/escudo-simples.webp'},
  {id:'armadura-bronze',name:'Armadura de bronze',price:180,img:'assets/armadura-bronze.webp'},
  {id:'capa',name:'Capa de explorador',price:200,img:'assets/capa.webp'},
  {id:'escudo-ouro',name:'Escudo de ouro',price:220,img:'assets/escudo-ouro.webp'},
  {id:'elmo',name:'Elmo de explorador',price:240,img:'assets/elmo.webp'},
  {id:'armadura-prata',name:'Armadura de prata',price:260,img:'assets/armadura-prata.webp'},
  {id:'espada-ouro',name:'Espada de ouro',price:300,img:'assets/espada-ouro.webp'},
  {id:'armadura-ouro',name:'Armadura de ouro',price:350,img:'assets/armadura-ouro.webp'},
  {id:'barco',name:'Barco pequeno',price:420,img:'assets/barco.webp'},
  {id:'armadura-lendaria',name:'Armadura lendária',price:480,img:'assets/armadura-lendaria.webp'},
  {id:'espada-lendaria',name:'Espada lendária',price:500,img:'assets/espada-lendaria.webp'},
  {id:'balao',name:'Balão',price:650,img:'assets/balao.webp'},
  {id:'caravela',name:'Caravela',price:800,img:'assets/caravela.webp'}
];
function artSrc(name){return (window.ART&&window.ART[name])||('assets/'+name+'.webp')}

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
  const img=artSrc(player.xp>=1600?(player.gender==='f'?'mestre-f':'mestre-m'):(player.gender==='f'?'heroi-f':'heroi-m'));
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
      <div class="card"><img src="assets/sala-brasil.webp" alt=""><h3>Missão #1 · Tribunal das Imagens</h3><p>Como a arte do século XVI inventou o “Novo Mundo”.</p><button data-act="tribunal">Começar</button></div>
      <div class="card"><img src="assets/sala-amazonia.webp" alt=""><h3>Terras do Brasil</h3><p>Rios, biomas e capitais com Dona Iara. Perguntas sempre novas.</p><button data-act="quiz" data-place="brasil">Jogar fase ${phaseOf('brasil')}</button></div>
      <div class="card soon"><img src="assets/sala-saara.webp" alt=""><h3>Segredos do Nilo</h3><p>Em breve, uma missão de cada vez.</p><button disabled>Em breve</button></div>
    </div>`);
  },
  minijogos(){
    openPanel('Minijogos',`<div class="grid">
      <div class="card"><img src="assets/sala-amazonia.webp" alt=""><h3>Escape Room</h3><p>Ache o objeto escondido, responda e abra a porta.</p><button data-act="escape">Jogar</button></div>
      <div class="card"><img src="assets/rosa-dos-ventos.webp" class="item" alt=""><h3>Rosa dos Ventos</h3><p>Ouça a pista da Dona Iara, gire a agulha no mapa da floresta e abra o baú.</p><button data-act="chest">Jogar</button></div>
      <div class="card"><img src="assets/sala-brasil.webp" alt=""><h3>Verdadeiro ou Falso</h3><p>Desafio rápido do lugar onde você está.</p><button data-act="quiz" data-place="${place}">Jogar</button></div>
      <div class="card soon"><img src="assets/sala-oceania.webp" alt=""><h3>Corrida do Rio</h3><p>Em breve.</p><button disabled>Em breve</button></div>
    </div>`);
  },
  viajar(){
    openPanel('Viajar pelo mundo',`<div class="grid">${Object.entries(PLACES).map(([k,p])=>`
      <div class="card"><img src="${p.img}" alt=""><h3>${p.name}</h3><p>${k===place?'Você está aqui':'Teletransportar para cá'} · Fase ${phaseOf(k)}</p>
      <button data-act="travel" data-place="${k}" ${k===place?'disabled':''}>${k===place?'Aqui':'Viajar'}</button></div>`).join('')}
      <div class="card soon"><img src="assets/mapa-mundi.webp" alt=""><h3>Estados Unidos · Savana · Fundo do Oceano</h3><p>Em breve, um mundo de cada vez.</p><button disabled>Em breve</button></div>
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
$$('.gender-btn').forEach(b=>b.onclick=()=>{gender=b.dataset.gender;$$('.gender-btn').forEach(x=>x.classList.toggle('active',x===b));$('.login-hero').src=artSrc(gender==='f'?'heroi-f':'heroi-m')});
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

/* ===== Mundo explorável RPG: Amazônia com a arte do Andrei =====
   Cenário = acampamento na floresta tropical que ele mandou (mundo_rpg),
   personagem/NPC = spritesheets de movimento dele, placas/porta/baú/rosa
   dos ventos = assets RPG dele. Nada de personagem genérico desenhado. */
/* Mundo RPG expansivo de verdade: 7600x4300, camera seguindo o aluno e
   o cenario revelando conforme ele anda. A pintura dele vira o
   acampamento central (2600x1463, sem esticar), cercado de floresta,
   trilhas largas, rio e pontes para explorar em todas as direcoes.
   Escala unica: personagem 250 de altura, barraca ~305, mesa ~150,
   porta de missoes 310: tudo proporcional, nada gigante. */
const WORLD={w:7600,h:4300};
const CAMP={x:2500,y:1400,w:2600,h:1463};
const SPAWN={x:CAMP.x+830,y:CAMP.y+1020};
const heroPos={x:SPAWN.x,y:SPAWN.y,vx:0,vy:0,dir:1,moving:false,walkPhase:0,speed:0,face:'sul',dustT:0};
/* Trilhas largas (corredores livres de ~300) ligando acampamento,
   portais e pontes; arvores/pedras geradas nunca nascem nelas. */
const PATHS=[
 [[250,2550],[2350,2550],[3550,2525],[5100,2550],[6100,2620],[7350,2550]],
 [[3550,2525],[3550,1500],[3550,900],[3550,300]],
 [[3550,2525],[3800,3400],[4600,3600],[7350,3600]],
 [[2350,2550],[1900,3600],[900,3850]],
 [[5100,2550],[5850,2550]]
];
/* Rio a leste do acampamento: bloqueia, menos nas duas pontes. */
const RIVER=[[6250,-60],[6700,-60],[6580,1400],[6780,2600],[6520,4360],[6080,4360],[6240,2800],[6040,1500]];
const BRIDGES=[{x1:5980,y1:2560,x2:6980,y2:2540,r:150},{x1:5900,y1:3600,x2:6980,y2:3600,r:140}];
let lastFrame=0;
const cam={x:0,y:0}; let viewZoom=.65; const keys={}; let joyVec={x:0,y:0}, worldStarted=false, nearObj=null;
const STORY=[
 '🌿 Capítulo 1 · O rio que parou de cantar. Dona Iara chamou você: os rios da Amazônia perderam a voz.',
 '🧭 Mestre Atlas: “Siga as placas e os animais da floresta. Cada um guarda um pedaço do caminho até a Dona Iara.”',
 '🪧 Placa antiga: “Quem conhece o rio, conhece a floresta. O Amazonas corta a mata e leva vida para todo o Norte.”',
 '🪧 Placa da samaúma: “A árvore gigante guarda a chuva. Sem floresta, o rio enfraquece e a terra esquenta.”',
 '🎁 Há 24 baús perdidos na Amazônia! Siga a bússola, sinta o quente e frio e abra cada baú se orientando pela rosa dos ventos.'
];
/* Missões em cadeia da história: cada passo manda para o próximo personagem/animal. */
const QUESTS=[
 {target:'atlas',label:'Fale com o Mestre Atlas no acampamento'},
 {target:'sign0',label:'Leia a placa do rio'},
 {target:'arara',label:'Encontre a arara-vermelha na copa das árvores'},
 {target:'boto',label:'Ache o boto-cor-de-rosa no rio'},
 {target:'preguica',label:'Visite a preguiça na samaúma'},
 {target:'onca',label:'Siga os rastros da onça-pintada'},
 {target:'jacare',label:'Chegue ao jacaré-açu na margem do rio'},
 {target:'iara',label:'Leve as vozes da floresta até a Dona Iara'},
 {target:'done',label:'A voz do rio voltou! Continue caçando baús e subindo de fase'}
];
function questStage(){ensureProgress();return Math.min(player?player.quest||0:0,QUESTS.length-1)}
function advanceQuest(target){
 if(!player)return;
 if(QUESTS[questStage()]&&QUESTS[questStage()].target===target){
  player.quest=questStage()+1;savePlayer();renderStoryChip();
  toast('📜 Missão cumprida! Nova missão: '+QUESTS[questStage()].label);
  sfx('win');burst();
 }
}
/* Portais no cenário, com os objetos RPG dele (porta, pin, globo, telescópio...) */
/* Portais espalhados pelo mundo expansivo, na mesma escala do
   personagem (250 de altura): porta mais alta que ele, globo e
   telescopio na altura do peito/cabeca, obelisco um pouco abaixo. */
const PORTALS=[
 {id:'missoes',label:'Missões',art:'porta-madeira',x:2350,y:2550,w:190,h:310},
 {id:'minijogos',label:'Minijogos',art:'pin-missao',x:3550,y:900,w:150,h:150},
 {id:'viajar',label:'Viajar',art:'globo',x:5850,y:2550,w:185,h:185},
 {id:'loja',label:'Loja',art:'telescopio',x:4300,y:2550,w:180,h:180},
 {id:'construir',label:'Construir',art:'acampamento-icone',x:1900,y:3600,w:190,h:190},
 {id:'ranking',label:'Ranking',art:'obelisco',x:4600,y:3600,w:155,h:240}
];
const SIGNS=[
 {x:CAMP.x+980,y:CAMP.y+990,story:2,label:'Ler placa do rio',art:'placa-missao'},
 {x:CAMP.x+1680,y:CAMP.y+985,story:3,label:'Ler placa da samaúma',art:'placa-desafio'}
];
/* NPCs do material dele: Mestre Atlas (professor guia), Capitão Rota
   (explorador antigo com mapa) e Dona Iara junto à cachoeira. */
const NPCS=[
 {id:'atlas',name:'Mestre Atlas',x:CAMP.x+1330,y:CAMP.y+1045,sprite:'sprite-npc-professor',portrait:'assets/npc-professor.webp',label:'Conversar com Mestre Atlas'},
 {id:'rota',name:'Capitão Rota',x:5980,y:2820,sprite:'sprite-explorador-antigo',portrait:'assets/npc-explorador-antigo.webp',label:'Conversar com Capitão Rota'},
 {id:'iara',name:'Dona Iara',x:CAMP.x+2020,y:CAMP.y+705,sprite:null,portrait:null,label:'Conversar com Dona Iara'}
];
const NPC=NPCS[0];
/* Animais RPG da Amazônia: andam/voam/nadam pelo mundo, cada um com
   curiosidade de Geografia e missão ligada à história. */
const ANIMALS=[
 {id:'arara',name:'Arara-vermelha',home:{x:1500,y:900},rx:520,ry:150,speed:.16,size:1.15,
  curiosity:'A arara-vermelha espalha sementes pela floresta voando quilômetros por dia. Sem ela, muitas árvores da Amazônia não nascem longe da árvore-mãe.',
  q:{t:'A arara voa da copa para o rio, rumo ao nascer do sol. Para que direção ela voa?',o:['Oeste','Leste','Sul','Norte'],a:1,why:'O sol nasce no leste. Na rosa dos ventos, leste fica à direita de quem olha para o norte.'}},
 {id:'tucano',name:'Tucano',home:{x:4500,y:760},rx:460,ry:130,speed:.22,size:1,
  curiosity:'O bico enorme do tucano é leve, feito de queratina com espaços de ar. Ele alcança frutas nos galhos finos sem quebrar o galho.',
  q:{t:'O tucano mora na copa das árvores da Amazônia. Como se chama a camada mais alta da floresta?',o:['Sub-bosque','Dossel','Solo','Raiz'],a:1,why:'O dossel é o teto da floresta, formado pelas copas das árvores mais altas.'}},
 {id:'boto',name:'Boto-cor-de-rosa',home:{x:6420,y:1750},rx:150,ry:520,speed:.2,size:1.25,
  curiosity:'O boto-cor-de-rosa é o maior golfinho de rio do mundo e só existe nos rios da Amazônia. Na cheia, ele nada entre as árvores da floresta inundada.',
  q:{t:'O boto vive no rio Amazonas. Esse rio deságua em qual oceano?',o:['Pacífico','Atlântico','Índico','Ártico'],a:1,why:'O Amazonas atravessa o Norte do Brasil e deságua no Oceano Atlântico.'}},
 {id:'preguica',name:'Preguiça',home:{x:1650,y:2050},rx:180,ry:60,speed:.05,size:1.05,
  curiosity:'A preguiça desce da árvore só uma vez por semana e se move tão devagar que algas crescem no pelo dela, deixando-a verde e camuflada.',
  q:{t:'A preguiça vive na floresta equatorial. Como é o clima da Amazônia?',o:['Frio e seco','Quente e úmido','Desértico','Polar'],a:1,why:'Perto da linha do Equador faz calor e chove muito: clima equatorial, quente e úmido.'}},
 {id:'onca',name:'Onça-pintada',home:{x:1450,y:3350},rx:430,ry:220,speed:.13,size:1.3,
  curiosity:'A onça-pintada é o maior felino das Américas e adora nadar. As pintas de cada onça formam um desenho único, como uma impressão digital.',
  q:{t:'A onça precisa de muita floresta para caçar. O que acontece quando a floresta é desmatada?',o:['Ela ganha mais presas','Ela perde habitat e alimento','Nada muda','O rio cresce'],a:1,why:'Sem floresta, a onça perde abrigo e presas. Proteger o habitat protege o animal.'}},
 {id:'jacare',name:'Jacaré-açu',home:{x:6400,y:3300},rx:150,ry:260,speed:.1,size:1.35,
  curiosity:'O jacaré-açu é o maior jacaré das Américas, podendo passar de 4 metros. Ele regula os peixes do rio e abre caminho nas margens.',
  q:{t:'O jacaré vive na margem do rio. Na cheia, o rio Amazonas pode subir quantos metros?',o:['1 metro','5 metros','Mais de 10 metros','Não sobe'],a:2,why:'Na época das chuvas, o Amazonas pode subir mais de 10 metros e inundar a floresta.'}}
];
function animalPos(a,t=Date.now()){
 const s=t/1000*a.speed+a.home.x;
 if(a.id==='arara'||a.id==='tucano')return{x:a.home.x+Math.cos(s)*a.rx,y:a.home.y+Math.sin(s*1.7)*a.ry,dir:Math.cos(s+1.57)>=0?1:-1,flap:Math.sin(t/90)};
 if(a.id==='boto')return{x:a.home.x+Math.cos(s)*a.rx,y:a.home.y+Math.sin(s*2.3)*a.ry*.5-Math.abs(Math.sin(s*2.3))*46,dir:Math.cos(s+1.57)>=0?1:-1,jump:Math.abs(Math.sin(s*2.3))};
 if(a.id==='preguica')return{x:a.home.x+Math.sin(s)*a.rx,y:a.home.y+Math.sin(s*2)*10,dir:Math.cos(s)>=0?1:-1};
 return{x:a.home.x+Math.cos(s)*a.rx,y:a.home.y+Math.sin(s*1.3)*a.ry,dir:Math.cos(s+1.57)>=0?1:-1,step:Math.sin(t/160)};
}
/* Baus espalhados pelo mundo inteiro: explorar longe vale a pena. */
const TREASURE_CHESTS=Array.from({length:24},(_,i)=>{
  const col=i%6,row=Math.floor(i/6);
  return {id:i,x:520+col*1220+seeded(i+701)*620,y:520+row*980+seeded(i+801)*480,label:'Abrir baú perdido '+(i+1)};
});
function foundChests(){return player?(player.chestsFound||[]):[]}
/* Baú escondido de verdade: invisível de longe, só o mais perto aparece
   brilhando quando o aluno já está bem perto (bússola + quente/frio). */
const CHEST_REVEAL_RADIUS=260;
function chestReveal(chest,found,nearestId){
 if(found||!chest||chest.id!==nearestId)return 0;
 const d=chest.d??Math.hypot(chest.x-heroPos.x,chest.y-heroPos.y);
 if(d>CHEST_REVEAL_RADIUS)return 0;
 return Math.max(.25,Math.min(1,(CHEST_REVEAL_RADIUS-d)/95));
}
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
  const temp=c.d<280?'🔥 Muito quente!':c.d<560?'♨️ Quente':c.d<1050?'🌤️ Morno':c.d<1750?'❄️ Frio':'🧊 Muito frio';
  return {chest:c,dx,dy,dir:directionName(dx,dy),temp,steps:Math.max(1,Math.round(c.d/38))};
}
let huntTick=0;
function updateHuntHud(){
  const art=$('#compass-art');
  if(art&&!art.src)art.src=artSrc('rosa-dos-ventos');
  const el=$('#hunt-label'),arrow=$('#compass-arrow'); if(!el||!arrow)return;
  const info=huntInfo(),found=foundChests().length;
  if(!info){el.textContent='🏆 Todos os baús achados!';arrow.textContent='★';document.querySelectorAll('#compass .cdir').forEach(e=>e.classList.remove('active'));return}
  el.textContent=`${info.temp} · ande para ${info.dir} · ${found}/${TREASURE_CHESTS.length} baús`;
  const comp=$('#compass');if(comp)comp.classList.toggle('hot',info.chest.d<560);
  const deg=Math.atan2(info.dy,info.dx)*180/Math.PI;
  arrow.style.transform=`rotate(${deg}deg)`;
  const abbr={norte:'N',nordeste:'NE',leste:'L',sudeste:'SE',sul:'S',sudoeste:'SO',oeste:'O',noroeste:'NO'}[info.dir];
  document.querySelectorAll('#compass .cdir').forEach(el=>el.classList.toggle('active',el.dataset.dir===abbr));
}
function seeded(n){let x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
/* ===== Floresta expansiva ao redor do acampamento =====
   Arvores, pedras e arbustos gerados de forma deterministica pelo
   mundo inteiro, sempre longe das trilhas, do rio, do acampamento e
   dos pontos de interesse: caminho largo, sem prender o aluno. */
function _distToPaths(x,y){
 let d=Infinity;
 for(const path of PATHS)for(let i=1;i<path.length;i++)
  d=Math.min(d,_distSeg(x,y,path[i-1][0],path[i-1][1],path[i][0],path[i][1]));
 return d;
}
const SCENERY=[];
{
 const keepOut=[...PORTALS,...NPCS,...SIGNS,SPAWN,
  ...ANIMALS.map(a=>a.home)];
 for(let gx=0;gx<23;gx++)for(let gy=0;gy<13;gy++){
  const n=gx*31+gy*7;
  const x=260+gx*330+seeded(n+11)*190,y=300+gy*330+seeded(n+23)*190;
  if(x>CAMP.x-240&&x<CAMP.x+CAMP.w+240&&y>CAMP.y-240&&y<CAMP.y+CAMP.h+240)continue;
  if(x>5920&&x<6920)continue; // rio e margens livres
  if(_distToPaths(x,y)<330)continue;
  if(keepOut.some(o=>Math.hypot(o.x-x,o.y-y)<400))continue;
  const roll=seeded(n+37);
  if(roll<.62)SCENERY.push({kind:'tree',x,y,s:.85+seeded(n+41)*.55,seed:n});
  else if(roll<.78)SCENERY.push({kind:'rock',x,y,s:.8+seeded(n+43)*.7,seed:n});
  else if(roll<.92)SCENERY.push({kind:'bush',x,y,s:.8+seeded(n+47)*.6,seed:n});
 }
}
/* ===== Colisão sólida de verdade =====
   O personagem esbarra nas coisas: a colisão é nos pés dele (elipse),
   não num ponto, então ele não atravessa árvore, pedra, mesa, fogueira,
   mochila, barraca, NPC, animal grande, placa, portal nem a margem do
   rio. Andando na diagonal ele desliza ao redor, sem prender. As formas
   abaixo estão nas coordenadas da pintura dele (2600x1463) e são
   escaladas junto com o mundo. A ponte/píer e as pedras de travessia
   até a Dona Iara são andáveis; a água funda bloqueia. */
// COLLISION_START
const HERO_FOOT={rx:42,ry:19}; // pes do personagem de 250 de altura
/* Formas do acampamento nas coordenadas da pintura (2600x1463),
   deslocadas para onde a pintura fica no mundo. So a BASE de cada
   objeto bloqueia (tronco, pe da barraca, mesa, fogueira): nada de
   parede invisivel gigante prendendo o aluno. */
const _ellipse=(x,y,rx,ry)=>({type:'ellipse',x:CAMP.x+x,y:CAMP.y+y,rx,ry});
const _rect=(x,y,hw,hh,rot=0)=>({type:'rect',x:CAMP.x+x,y:CAMP.y+y,hw,hh,rot});
const _capsule=(x1,y1,x2,y2,r)=>({type:'capsule',x1:CAMP.x+x1,y1:CAMP.y+y1,x2:CAMP.x+x2,y2:CAMP.y+y2,r});
const _poly=pts=>({type:'poly',pts:pts.map(([x,y])=>[CAMP.x+x,CAMP.y+y])});
const STATIC_SOLIDS=[
 // bases dos troncos (a copa fica por cima, so o tronco esbarra)
 _ellipse(90,1180,80,150),_ellipse(950,930,90,60),_ellipse(1330,700,34,55),
 _ellipse(2385,960,70,110),_ellipse(2055,655,30,50),_ellipse(2225,735,36,58),
 // barraca (base), caixas, mochila, tronco caido: corredores largos entre eles
 _rect(620,880,245,48,-.03),_rect(260,985,115,48),_ellipse(930,920,40,32),
 _capsule(470,1210,720,1255,38),_ellipse(585,1230,62,48),
 // fogueira com pedras e chaleira
 _ellipse(900,1145,78,42),
 // mesa do acampamento e banquinho
 _rect(1370,930,195,44),_ellipse(1210,995,46,28),
 // cachoeira e paredao de pedra
 _poly([[1650,520],[2140,520],[2155,665],[2075,695],[1890,650],[1720,695],[1620,600]]),
 // pedras soltas e barco (casco solido; pier ao lado e andavel)
 _ellipse(1045,1355,105,48),_ellipse(725,1270,62,32),_ellipse(1115,1185,48,24),
 _ellipse(2425,965,78,38),_ellipse(1855,925,40,22),
 _capsule(2140,990,2380,1035,38),
 // plantas e raizes dos cantos da pintura
 _ellipse(150,1400,160,68),_ellipse(2455,1400,160,68),
 // agua funda da pintura (margem bloqueia; pier/travessia liberam)
 {type:'water',pts:[[1560,720],[1850,700],[2070,760],[2200,700],[2380,760],[2600,730],
   [2600,1463],[820,1463],[860,1280],[1120,1210],[1260,1160],[1450,1080],
   [1560,930],[1510,800]].map(([x,y])=>[CAMP.x+x,CAMP.y+y])},
 // rio expansivo a leste (pontes liberam a travessia)
 {type:'water',pts:RIVER,bridges:true},
 // floresta gerada: tronco de arvore, pedra e arbusto esbarram igual
 ...SCENERY.map(o=>({type:'ellipse',x:o.x,y:o.y,
   rx:o.kind==='tree'?36:o.kind==='rock'?58*o.s:52*o.s,
   ry:o.kind==='tree'?17:o.kind==='rock'?26*o.s:21*o.s})),
];
/* Áreas andáveis sobre a água: píer de madeira e pedras de travessia
   até a Dona Iara, na beira da cachoeira. Fora delas, é rio fundo. */
const WALKWAYS=[
 _poly([[1235,1105],[1760,1015],[1960,1215],[1435,1405]]),
 _capsule(1700,1075,1965,1040,72),_capsule(1965,1040,2050,900,56),
 _capsule(2050,900,2020,712,52),
];
const STEPPING_STONES=[[2050,900],[2035,805],[1985,725]]
 .map(([x,y])=>({x:CAMP.x+x,y:CAMP.y+y}));
function _distSeg(px,py,x1,y1,x2,y2){
 const dx=x2-x1,dy=y2-y1,len2=dx*dx+dy*dy||1;
 const t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/len2));
 return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));
}
function _inPoly(x,y,pts){
 let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const [xi,yi]=pts[i],[xj,yj]=pts[j];
  if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;
 }
 return inside;
}
function _polyDist(x,y,pts){
 let d=Infinity;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++)
  d=Math.min(d,_distSeg(x,y,pts[j][0],pts[j][1],pts[i][0],pts[i][1]));
 return d;
}
/* Quanto os pés estão dentro da forma (0 = livre). Serve para esbarrar,
   deslizar e também para sair se um animal grande encostar no aluno. */
function shapeDepth(shape,x,y){
 const {rx:hrx,ry:hry}=HERO_FOOT;
 if(shape.type==='ellipse'){
  const q=((x-shape.x)/(shape.rx+hrx))**2+((y-shape.y)/(shape.ry+hry))**2;
  return q<1?(1-Math.sqrt(q))*Math.min(shape.rx+hrx,shape.ry+hry):0;
 }
 if(shape.type==='rect'){
  const cos=Math.cos(-shape.rot),sin=Math.sin(-shape.rot);
  const lx=(x-shape.x)*cos-(y-shape.y)*sin,ly=(x-shape.x)*sin+(y-shape.y)*cos;
  const dx=Math.abs(lx)-shape.hw,dy=Math.abs(ly)-shape.hh;
  if(dx<=0&&dy<=0)return Math.min(-dx+hrx,-dy+hry);
  const q=(Math.max(dx,0)/hrx)**2+(Math.max(dy,0)/hry)**2;
  return q<1?(1-Math.sqrt(q))*Math.min(hrx,hry):0;
 }
 if(shape.type==='capsule'){
  const d=_distSeg(x,y,shape.x1,shape.y1,shape.x2,shape.y2);
  return Math.max(0,shape.r+hrx-d);
 }
 if(shape.type==='poly'||shape.type==='water'){
  if(shape.type==='water'&&(WALKWAYS.some(w=>w.type==='capsule'
      ?_distSeg(x,y,w.x1,w.y1,w.x2,w.y2)<=w.r
      :_inPoly(x,y,w.pts))
      ||(shape.bridges&&BRIDGES.some(b=>_distSeg(x,y,b.x1,b.y1,b.x2,b.y2)<=b.r))))return 0;
  const inside=_inPoly(x,y,shape.pts),d=_polyDist(x,y,shape.pts);
  return inside?d+hrx:Math.max(0,hrx-d);
 }
 return 0;
}
function dynamicSolids(now=Date.now(),opts={}){
 const solids=[];
 // NPCs: corpo sólido, aluno conversa de perto sem atravessar
 NPCS.forEach(n=>solids.push({type:'ellipse',x:n.x,y:n.y,rx:38,ry:18}));
 // animais grandes bloqueiam; arara/tucano voam e a preguiça fica no galho
 if(opts.animals!==false)ANIMALS.forEach(a=>{
  if(!['onca','jacare','boto'].includes(a.id))return;
  const pos=animalPos(a,now);
  const r={onca:[102,37],jacare:[138,39],boto:[118,37]}[a.id];
  solids.push({type:'ellipse',x:pos.x,y:pos.y,rx:r[0],ry:r[1]});
 });
 // base dos portais e das placas
 PORTALS.forEach(p=>solids.push({type:'ellipse',x:p.x,y:p.y,rx:p.w*.34,ry:20}));
 SIGNS.forEach(s=>solids.push({type:'ellipse',x:s.x,y:s.y,rx:45,ry:17}));
 // baú revelado também é sólido; escondido, o aluno pode passar por cima
 const near=opts.chests===false?null:nearestChest();
 if(opts.chests!==false)TREASURE_CHESTS.forEach(c=>{
  if(chestReveal(c,foundChests().includes(c.id),near?near.id:null)>0)
   solids.push({type:'ellipse',x:c.x,y:c.y,rx:52,ry:23});
 });
 return solids;
}
function collisionDepth(x,y,now=Date.now(),opts={}){
 if(x<HERO_FOOT.rx||y<HERO_FOOT.ry||x>WORLD.w-HERO_FOOT.rx||y>WORLD.h-HERO_FOOT.ry)
  return Math.max(HERO_FOOT.rx-x,HERO_FOOT.ry-y,x-(WORLD.w-HERO_FOOT.rx),y-(WORLD.h-HERO_FOOT.ry),1);
 let depth=0;
 for(const shape of STATIC_SOLIDS)depth=Math.max(depth,shapeDepth(shape,x,y));
 for(const shape of dynamicSolids(now,opts))depth=Math.max(depth,shapeDepth(shape,x,y));
 return depth;
}
function collides(x,y,now=Date.now()){return collisionDepth(x,y,now)>0}
/* Baú nunca nasce dentro de pedra/água/objeto: procura o ponto livre
   mais perto, em espiral, para a caça ser sempre alcançável. */
function placeChestsSafely(){
 TREASURE_CHESTS.forEach(c=>{
  if(!collides(c.x,c.y,Date.now(),{animals:false,chests:false}))return;
  outer:for(let r=50;r<=950;r+=50){
   for(let i=0;i<24;i++){
    const a=i/24*Math.PI*2,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r*.7;
    if(!collides(x,y,Date.now(),{animals:false,chests:false})){c.x=x;c.y=y;break outer}
   }
  }
 });
}
placeChestsSafely();
/* Anda em passinhos curtos (não atravessa nem em velocidade alta) e,
   ao esbarrar, tenta só o eixo X e só o eixo Y: desliza ao redor da
   árvore/mesa/NPC sem prender. Se um animal encostar e empurrar o
   aluno para dentro de algo, ele pode andar para fora (profundidade
   menor), nunca para mais fundo. */
function moveHero(dx,dy,now=Date.now()){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/7));
 for(let i=0;i<steps;i++){
  const sx=dx/steps,sy=dy/steps;
  const cur=collisionDepth(heroPos.x,heroPos.y,now);
  const tryMove=(mx,my)=>{
   const nx=heroPos.x+mx,ny=heroPos.y+my;
   if(collisionDepth(nx,ny,now)<=cur||collisionDepth(nx,ny,now)===0){
    heroPos.x=nx;heroPos.y=ny;return true;
   }
   return false;
  };
  if(!tryMove(sx,sy)&&!tryMove(sx,0)&&!tryMove(0,sy)){
   // canto entre dois sólidos: desliza pela tangente, sem prender
   const len=Math.hypot(sx,sy);
   if(len>0&&Math.abs(sx)>len*.25&&Math.abs(sy)>len*.25){
    // 8 direções de deslize: escolhe a livre que mais avança no rumo
    const options=[];
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2,mx=Math.cos(a)*len,my=Math.sin(a)*len;
     if((mx*sx+my*sy)>=0&&collisionDepth(heroPos.x+mx,heroPos.y+my,now)<=cur)
      options.push([mx,my,(mx*sx+my*sy)/len])}
    options.sort((a,b)=>b[2]-a[2]);
    if(options.length)tryMove(options[0][0],options[0][1]);
   }
  }
 }
 heroPos.x=Math.max(HERO_FOOT.rx,Math.min(WORLD.w-HERO_FOOT.rx,heroPos.x));
 heroPos.y=Math.max(HERO_FOOT.ry,Math.min(WORLD.h-HERO_FOOT.ry,heroPos.y));
}
// COLLISION_END
const imgs={};
['mundo-amazonia','heroi-m','heroi-f','mestre-m','mestre-f','sprite-heroi-m','sprite-heroi-f',
 'sprite-mestre-m','sprite-mestre-f','sprite-npc-professor','sprite-explorador-antigo',
 'bau','placa-missao','placa-desafio','porta-madeira','pin-missao','rosa-dos-ventos',
 'globo','obelisco','farol','telescopio','acampamento-icone'].forEach(n=>{
  const im=new Image();im.src=artSrc(n);imgs[n]=im});
function storyStage(){return player?(player.story||0):0}
function advanceStory(n){if(player&&n>storyStage()){player.story=n;savePlayer();renderStoryChip();toast(STORY[Math.min(n,STORY.length-1)])}}
function renderStoryChip(){
 const el=$('#story-chip');if(!el)return;
 el.textContent='📜 '+QUESTS[questStage()].label;
 el.title='História '+(Math.min(storyStage()+1,5))+'/5 · '+QUESTS[questStage()].label;
}
function storyIntro(){
 renderStoryChip();
 if(storyStage()===0)openPanel('🌿 O rio que parou de cantar',`<p class="quiz-q">Dona Iara chamou você para a Amazônia. Os rios perderam a voz, e só um explorador que conhece a floresta pode devolver o canto ao Amazonas.</p><p class="note">Ande com o joystick ou WASD/setas. Fale com o Mestre Atlas, leia as placas, conheça os animais, ache os baús e entre nos portais.</p><p><button class="primary" onclick="document.querySelector('#panel-wrap').hidden=true">Começar a explorar ➜</button></p>`);
}
function setWorldPlace(k){fadeAlpha=.92;heroPos.x=SPAWN.x;heroPos.y=SPAWN.y;heroPos.vx=0;heroPos.vy=0;cam.init=false;toast('✨ Você chegou a '+PLACES[k].name+' · Fase '+phaseOf(k)+'!')}
function interactables(){
 return [...PORTALS.map(p=>({...p,kind:'portal',label:'Entrar em '+p.label})),
  ...SIGNS.map((s,i)=>({...s,kind:'sign',signIdx:i})),
  ...NPCS.map(n=>({...n,kind:'npc'})),
  ...ANIMALS.map(a=>{const pos=animalPos(a);return{...a,...pos,kind:'animal',label:'Conhecer: '+a.name}}),
  ...TREASURE_CHESTS.filter(c=>chestReveal(c,foundChests().includes(c.id),(nearestChest()||{}).id)>0).map(c=>({...c,kind:'treasure'}))];
}
function doInteract(o){
 if(!o)return;
 if(o.kind==='portal')PANELS[o.id]();
 if(o.kind==='npc')npcChat(o.id);
 if(o.kind==='animal')animalMission(o.id);
 if(o.kind==='sign'){advanceStory(o.story);if(o.signIdx===0)advanceQuest('sign0');
  openPanel('Placa da floresta',`<p class="quiz-q">${STORY[o.story]}</p><div class="options"><button data-act="quiz" data-place="amazonia">Responder sobre a Amazônia</button></div>`)}
 if(o.kind==='treasure'){advanceStory(4);chestChallenge(o.id)}
}
/* ===== NPC falando com IA (no personagem, ligado à história/lugar/missão) =====
   Respostas inteligentes por intenção e contexto do aluno: missão atual,
   baús achados, fase, direção do próximo objetivo. Nunca repete a mesma
   resposta para o mesmo aluno. Com o Supabase, entra a IA de verdade. */
function questTargetPos(){
 const t=QUESTS[questStage()].target;
 const npc=NPCS.find(n=>n.id===t); if(npc)return npc;
 const an=ANIMALS.find(a=>a.id===t); if(an)return animalPos(an);
 if(t==='sign0')return SIGNS[0];
 return null;
}
function npcContext(){
 const info=huntInfo(),qp=questTargetPos();
 return {
  quest:QUESTS[questStage()].label,
  questDir:qp?directionName(qp.x-heroPos.x,qp.y-heroPos.y):null,
  chests:foundChests().length,phase:phaseOf('amazonia'),
  chestDir:info?info.dir:null,chestTemp:info?info.temp:null,
  animals:(player.animalsMet||[]).length,level:level(player.xp)
 };
}
const NPC_BRAIN={
 atlas:{voice:'Mestre Atlas',topics:[
  {k:['missao','missão','fazer','objetivo','agora'],r:c=>[
    `Sua missão agora, explorador: ${c.quest}. ${c.questDir?`Siga para ${c.questDir} e fique de olho nos animais e nas placas.`:'Você já devolveu a voz ao rio!'}`,
    `O mapa da história manda: ${c.quest}. Cada animal que você conhece devolve um pedaço do canto do rio.`]},
  {k:['bau','baú','tesouro','quente','frio'],r:c=>[
    `Você já achou ${c.chests} de 24 baús perdidos. O próximo está para ${c.chestDir||'perto'} — a bússola e o quente/frio te guiam, e a rosa dos ventos abre a fechadura.`]},
  {k:['bussola','bússola','direcao','direção','norte','leste','sul','oeste','rosa'],r:()=>[
    'Na rosa dos ventos: norte para cima, leste à direita, sul para baixo, oeste à esquerda. Entre eles ficam nordeste, sudeste, sudoeste e noroeste. O sol nasce no leste e se põe no oeste.',
    'Para se orientar na floresta, ache o norte primeiro. A agulha da bússola aponta para ele, e aí todas as outras direções aparecem.']},
  {k:['rio','amazonas','iara','historia','história','voz','cantar'],r:()=>[
    'O Amazonas é o maior rio do mundo em volume de água. A Dona Iara guarda os rios: quando a floresta sofre, o rio perde a voz. Sua missão é ouvir cada animal e devolver esse canto.',
    'Na cheia, o Amazonas sobe mais de 10 metros e inunda a floresta. É esse pulso das águas que alimenta peixes, botos e jacarés.']},
  {k:['animal','arara','boto','onca','onça','preguica','preguiça','tucano','jacare','jacaré'],r:c=>[
    `Você já conheceu ${c.animals} animais da floresta. Arara e tucano vivem no dossel, boto e jacaré no rio, preguiça na samaúma e a onça ronda a mata. Cada um tem uma missão para você.`]},
  {k:['pergunta','fase','xp','moeda','loja','nivel','nível'],r:c=>[
    `Você está na fase ${c.phase} da Amazônia e no nível ${c.level}. Acertar 2 de 3 perguntas sobe de fase, com perguntas novas e mais XP. Moedas compram equipamento na loja, no telescópio do acampamento.`]},
  {k:['clima','chuva','calor','floresta','arvore','árvore','samauma','samaúma'],r:()=>[
    'Aqui o clima é equatorial: quente e úmido, com chuva quase todo dia. A samaúma, árvore gigante, guarda a água e sustenta o dossel inteiro.']},
  {k:['ola','olá','oi','bom dia','boa tarde'],r:c=>[
    `Olá, explorador! O rio ainda sussurra baixinho. Sua missão: ${c.quest}.`,
    'Que bom te ver no acampamento! Pergunte da missão, dos baús, dos animais ou da rosa dos ventos.']},
  {k:['obrigado','valeu','tchau'],r:()=>['Boa exploração! E lembre: quem conhece o rio, conhece a floresta.']},
 ]},
 rota:{voice:'Capitão Rota',topics:[
  {k:['missao','missão','fazer','objetivo','agora'],r:c=>[
    `Marinheiro de rio, sua rota agora é: ${c.quest}. ${c.questDir?`Proa para ${c.questDir}, sem pressa e de olho na margem.`:'Rota cumprida, capitão!'}`]},
  {k:['bau','baú','tesouro','quente','frio'],r:c=>[
    `Baú perdido não se acha no grito, se acha na bússola: o próximo está para ${c.chestDir||'perto'}, ${c.chestTemp||''}. Você já tem ${c.chests} de 24.`]},
  {k:['bussola','bússola','direcao','direção','norte','leste','sul','oeste','rosa','mapa','escala'],r:()=>[
    'No mapa, norte para cima e leste à direita. Escala é a redução do mundo para o papel: 1 cm no mapa pode valer quilômetros no rio. Quem lê escala não se perde.',
    'Rosa dos ventos tem 8 direções: N, NE, L, SE, S, SO, O e NO. Decorou essas, navegou qualquer rio.']},
  {k:['rio','amazonas','barco','canoa','navegar','porto','viajar'],r:()=>[
    'O Amazonas nasce nos Andes e deságua no Atlântico, atravessando a maior floresta tropical do mundo. Do píer aqui você viaja para os outros mundos pelo globo.',
    'Na vazante o rio mostra as praias; na cheia, entra pela floresta. Capitão bom lê a estação antes de soltar a canoa.']},
  {k:['animal','boto','jacare','jacaré','peixe'],r:()=>[
    'Boto-cor-de-rosa só existe aqui, nos rios da Amazônia. E respeite o jacaré-açu na margem: ele é o guarda do rio, não bicho de estimação.']},
  {k:['ola','olá','oi','bom dia','boa tarde'],r:c=>[`Ahoy, explorador! Rota do dia: ${c.quest}. Pergunta o que quiser do rio e da bússola.`]},
  {k:['obrigado','valeu','tchau'],r:()=>['Bons ventos! E nada de navegar sem olhar a rosa dos ventos.']},
 ]},
 iara:{voice:'Dona Iara',topics:[
  {k:['missao','missão','fazer','objetivo','agora','voz','cantar','historia','história'],r:c=>[
    `Ouça o rio, explorador... Minha voz volta quando cada animal é conhecido. Sua missão: ${c.quest}.`,
    'Cada placa lida, cada animal ouvido, cada baú aberto devolve um fio do meu canto. Não tenha pressa: a floresta fala baixinho.']},
  {k:['bau','baú','tesouro','quente','frio'],r:c=>[
    `Os baús guardam pedaços da voz do rio. Você achou ${c.chests} de 24; o próximo sussurra para ${c.chestDir||'perto daqui'}. Siga o quente e frio.`]},
  {k:['rio','amazonas','agua','água','chuva','cheia'],r:()=>[
    'O Amazonas carrega mais água que qualquer rio do planeta. Quando a floresta cai, a chuva muda, o rio enfraquece e meu canto some.',
    'Na cheia, minhas águas abraçam as árvores. Botos nadam entre os troncos e os peixes comem frutas da floresta.']},
  {k:['animal','arara','boto','onca','onça','preguica','preguiça','tucano','jacare','jacaré'],r:c=>[
    `Arara espalha semente, boto guarda o rio, preguiça ensina paciência, onça equilibra a mata, jacaré vigia a margem. Você conheceu ${c.animals} deles.`]},
  {k:['bussola','bússola','direcao','direção','norte','leste','sul','oeste','rosa'],r:()=>[
    'Quem se orienta na floresta devolve a voz ao rio: norte para cima, leste onde o sol nasce, sul para baixo, oeste onde o sol dorme.']},
  {k:['ola','olá','oi','bom dia','boa tarde'],r:c=>[`Você veio... O rio sussurra seu nome. Sua missão: ${c.quest}. Pergunte do rio, dos animais e dos baús.`]},
  {k:['obrigado','valeu','tchau'],r:()=>['Vá com a correnteza, explorador. O rio lembra de quem o escuta.']},
 ]}
};
function npcReply(npcId,text){
 ensureProgress();
 const brain=NPC_BRAIN[npcId],c=npcContext();
 const t=(text||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 let pool=[];
 for(const topic of brain.topics){
  if(topic.k.some(k=>t.includes(norm(k)))){pool=topic.r(c);break}
 }
 if(!pool.length)pool=[
  `Boa pergunta. Aqui na Amazônia, tudo se liga: floresta, rio e animais. Sua missão agora é ${c.quest} — quer saber dos baús, dos animais ou da rosa dos ventos?`,
  `Hmm, o rio responde devagar. Pense no lugar onde você está: acampamento na floresta, rio à direita, cachoeira ao fundo. Pergunte da missão, do rio ou dos animais que eu te guio.`];
 const fresh=pool.filter((_,i)=>!player.npcSeen.includes(npcId+':'+pool[i].slice(0,40)));
 const reply=(fresh.length?fresh:pool)[Math.floor(Math.random()*(fresh.length?fresh:pool).length)];
 player.npcSeen.push(npcId+':'+reply.slice(0,40));savePlayer();
 return reply;
}
function npcChat(npcId){
 const npc=NPCS.find(n=>n.id===npcId);ensureProgress();
 if(npcId==='atlas'){advanceStory(1);advanceQuest('atlas')}
 if(npcId==='iara'&&QUESTS[questStage()].target==='iara'){
  advanceQuest('iara');advanceStory(4);
  reward(120,150,'A voz do rio voltou!');
 }
 const portrait=npc.portrait?`<img src="${npc.portrait}" alt="${npc.name}" style="height:150px;object-fit:contain;display:block;margin:auto;filter:drop-shadow(0 10px 14px #0008)">`
  :`<img src="${artSrc('rosa-dos-ventos')}" alt="Dona Iara" style="height:130px;object-fit:contain;display:block;margin:auto;filter:drop-shadow(0 0 22px #5fc6e8)">`;
 openPanel('💬 '+npc.name,`${portrait}
  <div id="npc-log" class="npc-log"></div>
  <div class="npc-chips">${['Qual é minha missão?','Onde está o próximo baú?','Me conta do rio','E os animais?','Como uso a rosa dos ventos?'].map(q=>`<button type="button" data-q="${q}">${q}</button>`).join('')}</div>
  <form id="npc-form" class="npc-form"><input id="npc-input" placeholder="Pergunte para ${npc.name}..." autocomplete="off"><button class="primary" type="submit">Perguntar</button></form>`);
 const log=$('#npc-log');
 const say=(who,text,cls)=>{const d=document.createElement('div');d.className='npc-msg '+cls;
  d.innerHTML=`<b>${who}:</b> `;d.appendChild(document.createTextNode(text));log.appendChild(d);log.scrollTop=log.scrollHeight};
 say(npc.name,npcReply(npcId,'olá'),'npc');
 const ask=q=>{if(!q.trim())return;say('Você',q,'you');
  setTimeout(()=>say(npc.name,npcReply(npcId,q),'npc'),350)};
 $$('#panel-body .npc-chips button').forEach(b=>b.onclick=()=>ask(b.dataset.q));
 $('#npc-form').onsubmit=e=>{e.preventDefault();const v=$('#npc-input').value;$('#npc-input').value='';ask(v)};
}
/* ===== Animais: curiosidade + missão em cadeia ===== */
function animalMission(animalId){
 const a=ANIMALS.find(x=>x.id===animalId);ensureProgress();
 const isQuest=QUESTS[questStage()].target===animalId;
 openPanel('🐾 '+a.name,`<p class="quiz-q">${a.curiosity}</p>
  <p class="note">${isQuest?'📜 Missão da história: responda e avance para o próximo passo!':'Conheça o animal e responda para ganhar moedas e XP.'}</p>
  <p class="quiz-q">${a.q.t}</p>
  <div class="options">${a.q.o.map((o,j)=>`<button type="button" data-i="${j}">${o}</button>`).join('')}</div>
  <p class="feedback" hidden></p>`);
 let done=false;
 $$('#panel-body .options button').forEach(btn=>btn.onclick=()=>{
  if(done)return;done=true;
  const right=+btn.dataset.i===a.q.a;
  $$('#panel-body .options button').forEach(b=>{b.disabled=true;if(+b.dataset.i===a.q.a)b.classList.add('right')});
  if(!right)btn.classList.add('wrong');
  const f=$('#panel-body .feedback');f.hidden=false;
  f.textContent=(right?'✅ Você acertou! ':'💡 Ainda não. ')+a.q.why;
  if(right){
   if(!player.animalsMet.includes(animalId)){player.animalsMet.push(animalId);savePlayer()}
   reward(isQuest?60:30,isQuest?80:40,a.name+' conhecido!');
   if(isQuest)setTimeout(()=>advanceQuest(animalId),600);
  }else sfx('bad');
 });
}
/* ===== Desenho dos animais RPG (elaborados, animados) ===== */
function drawAnimal(ctx,a,x,y,pos){
 const s=a.size*1.04,dir=pos.dir||1,t=Date.now();
 ctx.save();ctx.translate(x,y);ctx.scale(dir*s,s);ctx.lineCap='round';ctx.lineJoin='round';
 const shadow=(w)=>{ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(0,6,w,7,0,0,7);ctx.fill()};
 if(a.id==='arara'||a.id==='tucano'){
  const flap=Math.sin(t/90)*.9,arara=a.id==='arara';
  shadow(30);
  ctx.translate(0,-70+Math.sin(t/300)*6);
  const wing=(side)=>{ctx.save();ctx.rotate(side*flap*.55);
   const g=ctx.createLinearGradient(0,0,-70,30);
   g.addColorStop(0,arara?'#e33f2e':'#22303a');g.addColorStop(1,arara?'#2e6fe3':'#3d5a6b');
   ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);
   ctx.quadraticCurveTo(-46,-26-side*10,-78,6+side*16);ctx.quadraticCurveTo(-40,20,0,14);ctx.fill();ctx.restore()};
  wing(-1);wing(1);
  // cauda longa
  ctx.strokeStyle=arara?'#2e6fe3':'#22303a';ctx.lineWidth=9;
  ctx.beginPath();ctx.moveTo(-24,10);ctx.quadraticCurveTo(-70,26,-96,52);ctx.stroke();
  ctx.strokeStyle=arara?'#e33f2e':'#f5a623';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(-24,6);ctx.quadraticCurveTo(-64,18,-88,40);ctx.stroke();
  // corpo
  const bg=ctx.createLinearGradient(0,-24,0,26);
  bg.addColorStop(0,arara?'#ff6a4d':'#2c3e4a');bg.addColorStop(1,arara?'#c22a1a':'#16222b');
  ctx.fillStyle=bg;ctx.beginPath();ctx.ellipse(0,0,34,22,-.25,0,7);ctx.fill();
  if(!arara){ctx.fillStyle='#fff3d6';ctx.beginPath();ctx.ellipse(20,2,17,15,-.2,0,7);ctx.fill()}
  // cabeça e bico
  ctx.fillStyle=arara?'#e33f2e':'#22303a';ctx.beginPath();ctx.arc(32,-16,17,0,7);ctx.fill();
  if(arara){ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(40,-14,9,11,0,0,7);ctx.fill()}
  const beak=ctx.createLinearGradient(44,-24,86,-6);
  beak.addColorStop(0,arara?'#f2e3c8':'#ffc53d');beak.addColorStop(1,arara?'#8a7a5f':'#e05b2e');
  ctx.fillStyle=beak;ctx.beginPath();ctx.moveTo(44,-24);
  ctx.quadraticCurveTo(arara?66:92,-20,arara?60:84,arara?2:-2);
  ctx.quadraticCurveTo(52,-4,44,-8);ctx.fill();
  ctx.fillStyle='#14100c';ctx.beginPath();ctx.arc(38,-19,3.4,0,7);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(39,-20,1.2,0,7);ctx.fill();
 }else if(a.id==='boto'){
  shadow(44);
  ctx.translate(0,-16);ctx.rotate(Math.cos(t/500)*.18);
  const g=ctx.createLinearGradient(0,-30,0,26);
  g.addColorStop(0,'#f7a8c4');g.addColorStop(.6,'#ef7fae');g.addColorStop(1,'#d9578b');
  ctx.fillStyle=g;ctx.beginPath();
  ctx.moveTo(-62,4);ctx.quadraticCurveTo(-30,-30,26,-26);
  ctx.quadraticCurveTo(62,-20,74,-6);ctx.quadraticCurveTo(84,-2,74,3);
  ctx.quadraticCurveTo(40,20,-6,18);ctx.quadraticCurveTo(-44,16,-62,4);ctx.fill();
  // focinho comprido do boto
  ctx.beginPath();ctx.moveTo(66,-8);ctx.quadraticCurveTo(104,-6,108,0);ctx.quadraticCurveTo(88,6,66,4);ctx.fill();
  // nadadeira dorsal e peitorais
  ctx.fillStyle='#d9578b';ctx.beginPath();ctx.moveTo(-8,-24);ctx.quadraticCurveTo(4,-44,20,-26);ctx.quadraticCurveTo(6,-20,-8,-24);ctx.fill();
  ctx.save();ctx.rotate(Math.sin(t/220)*.3);ctx.beginPath();ctx.moveTo(18,12);ctx.quadraticCurveTo(6,36,-14,38);ctx.quadraticCurveTo(2,20,18,12);ctx.fill();ctx.restore();
  // cauda
  ctx.save();ctx.translate(-60,2);ctx.rotate(Math.sin(t/200)*.35);
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-26,-20,-40,-26);ctx.quadraticCurveTo(-30,-4,-38,14);ctx.quadraticCurveTo(-18,10,0,4);ctx.fill();ctx.restore();
  ctx.fillStyle='#571c33';ctx.beginPath();ctx.arc(58,-12,3.6,0,7);ctx.fill();
  ctx.strokeStyle='#b83a6e';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(72,2,10,.2,2.2);ctx.stroke();
  // gotas
  ctx.fillStyle='#bfeaffcc';
  for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(-30+i*22,26+Math.sin(t/180+i)*4,3,0,7);ctx.fill()}
 }else if(a.id==='preguica'){
  // galho da samaúma
  ctx.strokeStyle='#5b3a22';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(-86,-96);ctx.quadraticCurveTo(0,-108,86,-92);ctx.stroke();
  ctx.fillStyle='#2e8b47';
  for(let i=0;i<7;i++){ctx.beginPath();ctx.ellipse(-70+i*24,-108-Math.sin(i*2.1)*8,17,8,i,0,7);ctx.fill()}
  const sway=Math.sin(t/1400)*.06;ctx.rotate(sway);ctx.translate(0,-88);
  // braços longos pendurados
  ctx.strokeStyle='#7a6a52';ctx.lineWidth=13;
  ctx.beginPath();ctx.moveTo(-16,6);ctx.quadraticCurveTo(-34,-26,-30,-52);ctx.stroke();
  ctx.beginPath();ctx.moveTo(22,4);ctx.quadraticCurveTo(38,-24,34,-50);ctx.stroke();
  ctx.strokeStyle='#e8dcc0';ctx.lineWidth=4;
  [-30,34].forEach(x=>{for(let i=-1;i<2;i++){ctx.beginPath();ctx.moveTo(x+i*5,-52);ctx.quadraticCurveTo(x+i*7,-64,x+i*4,-70);ctx.stroke()}});
  // corpo peludo com algas verdes
  const g=ctx.createLinearGradient(0,-10,0,74);
  g.addColorStop(0,'#9a8668');g.addColorStop(1,'#6d5a40');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(2,34,34,44,0,0,7);ctx.fill();
  ctx.fillStyle='#6fae5a88';
  for(let i=0;i<9;i++){ctx.beginPath();ctx.ellipse(-22+((i*37)%48),8+((i*29)%58),10,6,i,0,7);ctx.fill()}
  // pernas dobradas
  ctx.strokeStyle='#7a6a52';ctx.lineWidth=12;
  ctx.beginPath();ctx.moveTo(-14,68);ctx.quadraticCurveTo(-34,86,-18,96);ctx.stroke();
  ctx.beginPath();ctx.moveTo(20,68);ctx.quadraticCurveTo(38,84,24,96);ctx.stroke();
  // rosto com máscara
  ctx.fillStyle='#e8dcc0';ctx.beginPath();ctx.ellipse(4,-2,23,20,0,0,7);ctx.fill();
  ctx.fillStyle='#5d4a33';
  ctx.beginPath();ctx.ellipse(-6,-4,7,10,.5,0,7);ctx.ellipse(15,-4,7,10,-.5,0,7);ctx.fill();
  ctx.fillStyle='#241a10';ctx.beginPath();ctx.arc(-5,-5,3,0,7);ctx.arc(14,-5,3,0,7);ctx.fill();
  ctx.fillStyle='#8a6a52';ctx.beginPath();ctx.ellipse(4,4,5,4,0,0,7);ctx.fill();
  ctx.strokeStyle='#5d4a33';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(4,7,9,.3,2.8);ctx.stroke();
 }else if(a.id==='onca'){
  shadow(52);
  const step=Math.sin(t/170),bodyY=-44+Math.abs(Math.sin(t/170))*3;
  // cauda
  ctx.strokeStyle='#d9932e';ctx.lineWidth=11;
  ctx.beginPath();ctx.moveTo(-52,bodyY+4);ctx.quadraticCurveTo(-92,bodyY-8,-96,bodyY-42+Math.sin(t/300)*8);ctx.stroke();
  ctx.fillStyle='#3a2a16';ctx.beginPath();ctx.arc(-96,bodyY-44+Math.sin(t/300)*8,8,0,7);ctx.fill();
  // pernas andando
  const leg=(x,ph)=>{ctx.strokeStyle='#c9822a';ctx.lineWidth=14;
   ctx.beginPath();ctx.moveTo(x,bodyY+18);ctx.lineTo(x+Math.sin(ph)*20,-18);ctx.lineTo(x+Math.sin(ph)*26,-2);ctx.stroke();
   ctx.fillStyle='#a86a20';ctx.beginPath();ctx.ellipse(x+Math.sin(ph)*26+6,-2,12,6,0,0,7);ctx.fill()};
  leg(-38,step);leg(38,-step);leg(-30,-step);leg(46,step);
  // corpo
  const g=ctx.createLinearGradient(0,bodyY-30,0,bodyY+30);
  g.addColorStop(0,'#f0aa3e');g.addColorStop(1,'#c9822a');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,bodyY,62,31,0,0,7);ctx.fill();
  ctx.fillStyle='#ffe3b0';ctx.beginPath();ctx.ellipse(6,bodyY+16,42,15,0,0,7);ctx.fill();
  // pintas roseta
  ctx.strokeStyle='#4a3010';ctx.lineWidth=3.4;
  for(let i=0;i<16;i++){const px=-48+((i*41)%96),py=bodyY-20+((i*23)%38);
   ctx.beginPath();ctx.arc(px,py,5+(i%3)*2,i,i+4.4);ctx.stroke()}
  // cabeça
  ctx.fillStyle='#f0aa3e';ctx.beginPath();ctx.arc(66,bodyY-16,27,0,7);ctx.fill();
  ctx.beginPath();ctx.arc(48,bodyY-38,10,0,7);ctx.arc(78,bodyY-40,10,0,7);ctx.fill();
  ctx.fillStyle='#7a4a16';ctx.beginPath();ctx.arc(48,bodyY-38,5,0,7);ctx.arc(78,bodyY-40,5,0,7);ctx.fill();
  ctx.fillStyle='#ffe3b0';ctx.beginPath();ctx.ellipse(78,bodyY-4,17,12,0,0,7);ctx.fill();
  ctx.fillStyle='#8c3a4a';ctx.beginPath();ctx.ellipse(90,bodyY-12,6,4.4,0,0,7);ctx.fill();
  ctx.fillStyle='#2e5d2a';ctx.beginPath();ctx.arc(72,bodyY-22,4.6,0,7);ctx.fill();
  ctx.fillStyle='#14100c';ctx.beginPath();ctx.arc(73,bodyY-22,2.2,0,7);ctx.fill();
  ctx.strokeStyle='#4a3010';ctx.lineWidth=2.6;
  for(let i=0;i<7;i++){ctx.beginPath();ctx.arc(50+((i*17)%34),bodyY-34+((i*13)%26),4,i,i+4);ctx.stroke()}
 }else if(a.id==='jacare'){
  shadow(70);
  const swim=Math.sin(t/420);
  // cauda ondulando
  ctx.fillStyle='#4a6b35';ctx.beginPath();ctx.moveTo(-58,-12);
  ctx.quadraticCurveTo(-110,-22+swim*10,-148,-8+swim*16);
  ctx.quadraticCurveTo(-104,4,-58,4);ctx.fill();
  ctx.fillStyle='#38542a';
  for(let i=0;i<6;i++){const tx=-70-i*14,ty=-16+swim*10*(i/6);
   ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-7,ty-13);ctx.lineTo(tx+7,ty-2);ctx.fill()}
  // corpo escamoso
  const g=ctx.createLinearGradient(0,-34,0,12);
  g.addColorStop(0,'#6b8f4a');g.addColorStop(1,'#3d5c2c');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,-12,72,24,0,0,7);ctx.fill();
  ctx.strokeStyle='#2e4720';ctx.lineWidth=2.4;
  for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(-52+i*15,-14,10,3.4,6);ctx.stroke()}
  ctx.fillStyle='#38542a';
  for(let i=0;i<9;i++){const px=-56+i*14;ctx.beginPath();ctx.moveTo(px,-30);ctx.lineTo(px+7,-44);ctx.lineTo(px+14,-29);ctx.fill()}
  // patas
  ctx.strokeStyle='#4a6b35';ctx.lineWidth=12;
  [[-40,4],[44,4]].forEach(([x,y],i)=>{ctx.beginPath();ctx.moveTo(x,y-6);
   ctx.lineTo(x+14,y+8+Math.sin(t/300+i*3)*3);ctx.stroke()});
  // cabeça e focinho largo
  ctx.fillStyle='#5d7f40';ctx.beginPath();ctx.ellipse(76,-16,36,19,0,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(112,-10,30,12,0,0,7);ctx.fill();
  ctx.fillStyle='#486632';ctx.beginPath();ctx.ellipse(112,-2,28,7,0,0,7);ctx.fill();
  // dentes
  ctx.fillStyle='#fff8e6';
  for(let i=0;i<7;i++){const tx=92+i*8;ctx.beginPath();ctx.moveTo(tx,-4);ctx.lineTo(tx+3,4);ctx.lineTo(tx+6,-4);ctx.fill()}
  // olhos no topo
  [[62,-34],[86,-36]].forEach(([x,y])=>{
   ctx.fillStyle='#5d7f40';ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill();
   ctx.fillStyle='#e8c53a';ctx.beginPath();ctx.arc(x,y-1,5.4,0,7);ctx.fill();
   ctx.fillStyle='#14100c';ctx.beginPath();ctx.ellipse(x,y-1,1.8,4.6,0,0,7);ctx.fill()});
  ctx.fillStyle='#2e4720';ctx.beginPath();ctx.arc(132,-16,3,0,7);ctx.arc(124,-18,3,0,7);ctx.fill();
 }
 ctx.restore();
 // nome quando perto
 const d=Math.hypot((x+cam.x)-heroPos.x,(y+cam.y)-heroPos.y);
 if(d<330){
  ctx.save();ctx.font='bold 12px system-ui';ctx.textAlign='center';
  const label=(QUESTS[questStage()].target===a.id?'📜 ':'')+a.name;
  const w=ctx.measureText(label).width+22;
  ctx.fillStyle='#06202bd9';ctx.beginPath();ctx.roundRect(x-w/2,y-118*s,w,26,13);ctx.fill();
  ctx.fillStyle='#fff';ctx.fillText(label,x,y-100*s);ctx.restore();
 }
}
function drawSprite(ctx,img,x,y,h,frameRow,moving,dir,phase){
 if(!img||!img.complete||!img.naturalWidth)return false;
 const cols=4,rows=3,fw=img.naturalWidth/cols,fh=img.naturalHeight/rows;
 const col=moving?Math.floor(phase/(Math.PI/2))%4:0;
 const w=h*fw/fh;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
 ctx.drawImage(img,col*fw,frameRow*fh,fw,fh,-w/2,-h,w,h);ctx.restore();
 return true;
}
function drawLabel(ctx,x,y,text,quest){
 ctx.save();ctx.font='bold 14px system-ui';ctx.textAlign='center';
 const label=(quest?'📜 ':'')+text,w=ctx.measureText(label).width+22;
 ctx.fillStyle=quest?'#7a4a00e6':'#06202bd9';
 ctx.beginPath();ctx.roundRect(x-w/2,y,w,26,13);ctx.fill();
 ctx.fillStyle='#fff';ctx.fillText(label,x,y+18);ctx.restore();
}
function drawWorld(){
 const c=$('#game'),ctx=c.getContext('2d');
 const dpr=Math.min(devicePixelRatio||1,2);
 if(c.width!==innerWidth*dpr){c.width=innerWidth*dpr;c.height=innerHeight*dpr}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const vw=innerWidth,vh=innerHeight;
 /* Camera RPG seguindo o aluno: personagem legivel (~145px no celular
    em pe) e o cenario revelando conforme ele anda pelo mundo grande. */
 viewZoom=vw<vh?.58:(vw<900?.66:.74);
 const viewW=vw/viewZoom,viewH=vh/viewZoom;
 ctx.setTransform(dpr*viewZoom,0,0,dpr*viewZoom,0,0);
 const lookX=heroPos.vx*.28,lookY=heroPos.vy*.28;
 const tx=Math.max(0,Math.min(Math.max(0,WORLD.w-viewW),heroPos.x+lookX-viewW/2)),
       ty=Math.max(0,Math.min(Math.max(0,WORLD.h-viewH),heroPos.y+lookY-viewH/2));
 if(!cam.init){cam.x=tx;cam.y=ty;cam.init=true}
 const camK=1-Math.exp(-(heroPos.frameDt||.016)*7);
 cam.x+=(tx-cam.x)*camK;cam.y+=(ty-cam.y)*camK;
 if(WORLD.w<viewW)cam.x=(WORLD.w-viewW)/2; if(WORLD.h<viewH)cam.y=(WORLD.h-viewH)/2;
 const X=x=>x-cam.x,Y=y=>y-cam.y;
 /* Chao da floresta expansiva: grama com manchas, trilhas largas de
    terra, rio a leste com pontes e, no centro, o acampamento da
    pintura dele sem esticar. So desenha o que a camera esta vendo. */
 const bg=imgs['mundo-amazonia'];
 const gg=ctx.createLinearGradient(0,0,0,viewH);
 gg.addColorStop(0,'#2c7a3e');gg.addColorStop(1,'#1d5c2e');
 ctx.fillStyle=gg;ctx.fillRect(0,0,viewW,viewH);
 for(let gx=Math.floor(cam.x/300);gx<=(cam.x+viewW)/300;gx++)
  for(let gy=Math.floor(cam.y/300);gy<=(cam.y+viewH)/300;gy++){
   const n=gx*131+gy*17,px=gx*300+seeded(n+3)*300,py=gy*300+seeded(n+5)*300;
   ctx.fillStyle=seeded(n+7)>.5?'rgba(255,255,190,.05)':'rgba(0,60,20,.09)';
   ctx.beginPath();ctx.ellipse(X(px),Y(py),120+seeded(n+9)*150,60+seeded(n+13)*80,seeded(n+15)*3,0,7);ctx.fill();
   // tufos e florzinhas (decoracao baixa, pode passar por cima)
   for(let i=0;i<4;i++){const fx=px+seeded(n+i*3+21)*260-130,fy=py+seeded(n+i*5+27)*260-130;
    ctx.strokeStyle='#3f9e4d';ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(X(fx),Y(fy));ctx.lineTo(X(fx)-6,Y(fy)-16);ctx.moveTo(X(fx),Y(fy));ctx.lineTo(X(fx)+6,Y(fy)-18);ctx.stroke();
    if(seeded(n+i+33)>.72){ctx.fillStyle=['#ff7eb0','#ffd166','#fff'][i%3];
     ctx.beginPath();ctx.arc(X(fx),Y(fy)-20,4.5,0,7);ctx.fill()}}
  }
 // trilhas de terra largas
 for(const path of PATHS){
  for(const [wdt,col] of [[300,'#8a6b42'],[262,'#b08c58'],[210,'#c2a06b']]){
   ctx.strokeStyle=col;ctx.lineWidth=wdt;ctx.lineJoin='round';ctx.lineCap='round';
   ctx.beginPath();path.forEach(([px,py],i)=>i?ctx.lineTo(X(px),Y(py)):ctx.moveTo(X(px),Y(py)));ctx.stroke();
  }
 }
 // rio a leste
 ctx.beginPath();RIVER.forEach(([px,py],i)=>i?ctx.lineTo(X(px),Y(py)):ctx.moveTo(X(px),Y(py)));ctx.closePath();
 const rg=ctx.createLinearGradient(X(6050),0,X(6800),0);
 rg.addColorStop(0,'#3fa8c9');rg.addColorStop(.5,'#57c2dc');rg.addColorStop(1,'#2f8fb4');
 ctx.fillStyle=rg;ctx.fill();ctx.strokeStyle='#d9c08a';ctx.lineWidth=16;ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=4;
 for(let i=0;i<26;i++){const ry2=((i*337+now*.03)%WORLD.h),rx2=6220+seeded(i+61)*380;
  ctx.beginPath();ctx.moveTo(X(rx2),Y(ry2));ctx.quadraticCurveTo(X(rx2+34),Y(ry2+16),X(rx2+72),Y(ry2));ctx.stroke()}
 // acampamento: pintura dele no tamanho certo, com sombra de clareira
 ctx.fillStyle='rgba(0,40,15,.35)';
 ctx.beginPath();ctx.ellipse(X(CAMP.x+CAMP.w/2),Y(CAMP.y+CAMP.h+26),CAMP.w*.52,64,0,0,7);ctx.fill();
 if(bg&&bg.complete&&bg.naturalWidth){
  const vx0=Math.max(cam.x,CAMP.x),vy0=Math.max(cam.y,CAMP.y);
  const vx1=Math.min(cam.x+viewW,CAMP.x+CAMP.w),vy1=Math.min(cam.y+viewH,CAMP.y+CAMP.h);
  if(vx1>vx0&&vy1>vy0)
   ctx.drawImage(bg,(vx0-CAMP.x)/CAMP.w*bg.naturalWidth,(vy0-CAMP.y)/CAMP.h*bg.naturalHeight,
    (vx1-vx0)/CAMP.w*bg.naturalWidth,(vy1-vy0)/CAMP.h*bg.naturalHeight,
    X(vx0),Y(vy0),vx1-vx0,vy1-vy0);
 }
 // pontes de madeira sobre o rio
 for(const b of BRIDGES){
  const ang=Math.atan2(b.y2-b.y1,b.x2-b.x1),len=Math.hypot(b.x2-b.x1,b.y2-b.y1);
  ctx.save();ctx.translate(X(b.x1),Y(b.y1));ctx.rotate(ang);
  ctx.fillStyle='#8a5f36';ctx.fillRect(0,-118,len,236);
  ctx.fillStyle='#a97643';
  for(let px=8;px<len-40;px+=58)ctx.fillRect(px,-110,46,220);
  ctx.fillStyle='#6d4826';ctx.fillRect(0,-128,len,16);ctx.fillRect(0,112,len,16);
  ctx.restore();
 }
 const now=Date.now();
 STEPPING_STONES.forEach(st=>{const x=X(st.x),y=Y(st.y);
  ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(x,y+7,52,15,0,0,7);ctx.fill();
  ctx.fillStyle='#8d99a0';ctx.beginPath();ctx.ellipse(x,y,52,20,0,0,7);ctx.fill();
  ctx.fillStyle='#aeb9bd';ctx.beginPath();ctx.ellipse(x-8,y-6,36,12,0,0,7);ctx.fill()});
 const entities=[];
 SCENERY.forEach(o=>{
  const x=X(o.x),y=Y(o.y);
  if(x<-420||y<-520||x>viewW+420||y>viewH+160)return;
  entities.push({y:o.y,draw:()=>{
   ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(x,y+10,(o.kind==='tree'?86:66)*o.s,15*o.s,0,0,7);ctx.fill();
   if(o.kind==='tree'){
    const th=300*o.s;
    ctx.fillStyle='#6b4423';ctx.beginPath();
    ctx.moveTo(x-26*o.s,y);ctx.quadraticCurveTo(x-13*o.s,y-th*.52,x-8*o.s,y-th*.72);
    ctx.lineTo(x+10*o.s,y-th*.72);ctx.quadraticCurveTo(x+15*o.s,y-th*.5,x+28*o.s,y);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#54331a';ctx.lineWidth=5*o.s;
    ctx.beginPath();ctx.moveTo(x,y-8);ctx.quadraticCurveTo(x-52*o.s,y+4,x-78*o.s,y+12);
    ctx.moveTo(x,y-8);ctx.quadraticCurveTo(x+52*o.s,y+4,x+78*o.s,y+12);ctx.stroke();
    const sway=Math.sin(now/1600+o.seed)*5;
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2+seeded(o.seed+i)*.8;
     const cx2=x+Math.cos(a)*88*o.s+sway,cy2=y-th*.78+Math.sin(a)*44*o.s;
     ctx.fillStyle=['#1e6b34','#2c8a44','#37a354','#256f3a'][i%4];
     ctx.beginPath();ctx.arc(cx2,cy2,(74+seeded(o.seed+i+9)*36)*o.s,0,7);ctx.fill()}
    ctx.fillStyle='#43b968';ctx.beginPath();ctx.arc(x-34*o.s+sway,y-th*.94,66*o.s,0,7);ctx.fill();
    ctx.fillStyle='rgba(255,255,190,.16)';ctx.beginPath();ctx.arc(x-52*o.s+sway,y-th*1.0,40*o.s,0,7);ctx.fill();
   }else if(o.kind==='rock'){
    ctx.fillStyle='#7d8a90';ctx.beginPath();
    ctx.moveTo(x-72*o.s,y+6);ctx.lineTo(x-46*o.s,y-52*o.s);ctx.lineTo(x+6*o.s,y-74*o.s);
    ctx.lineTo(x+58*o.s,y-40*o.s);ctx.lineTo(x+74*o.s,y+6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#9fb0b6';ctx.beginPath();
    ctx.moveTo(x-46*o.s,y-52*o.s);ctx.lineTo(x+6*o.s,y-74*o.s);ctx.lineTo(x+34*o.s,y-30*o.s);
    ctx.lineTo(x-12*o.s,y-22*o.s);ctx.closePath();ctx.fill();
    ctx.fillStyle='#4c9a52';ctx.beginPath();ctx.ellipse(x+18*o.s,y-58*o.s,30*o.s,11*o.s,-.3,0,7);ctx.fill();
   }else{
    for(let i=0;i<5;i++){const bx=x+(i-2)*34*o.s,by=y-24*o.s-Math.abs(2-i)*-6;
     ctx.fillStyle=['#2c8a44','#37a354','#1e6b34'][i%3];
     ctx.beginPath();ctx.arc(bx,by,(38+seeded(o.seed+i)*16)*o.s,0,7);ctx.fill()}
    ctx.fillStyle='#ff7eb0';
    for(let i=0;i<5;i++){ctx.beginPath();
     ctx.arc(x+(seeded(o.seed+i+4)*130-65)*o.s,y-(30+seeded(o.seed+i+8)*38)*o.s,5,0,7);ctx.fill()}
   }
  }});
 });
 PORTALS.forEach(p=>entities.push({y:p.y,draw:()=>{
  const x=X(p.x),y=Y(p.y),pulse=1+Math.sin(now/380+p.x)*.02,im=imgs[p.art],sc=1;
  if(x<-220||y<-280||x>viewW+220||y>viewH+120)return;
  ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(x,y+8,p.w*sc*.42,9,0,0,7);ctx.fill();
  if(im&&im.complete&&im.naturalWidth){
   ctx.save();ctx.translate(x,y);ctx.scale(pulse*sc,pulse*sc);
   ctx.drawImage(im,-p.w/2,-p.h,p.w,p.h);ctx.restore();
  }
  if(Math.hypot(p.x-heroPos.x,p.y-heroPos.y)<470)drawLabel(ctx,x,y+12,p.label,false);
 }}));
 SIGNS.forEach(s=>entities.push({y:s.y,draw:()=>{
  const x=X(s.x),y=Y(s.y),im=imgs[s.art];
  ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(x,y+7,38,9,0,0,7);ctx.fill();
  if(im&&im.complete&&im.naturalWidth)ctx.drawImage(im,x-70,y-110,140,105);
 }}));
 NPCS.forEach(n=>entities.push({y:n.y,draw:()=>{
  const x=X(n.x),y=Y(n.y),quest=QUESTS[questStage()].target===n.id;
  ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(x,y+8,42,12,0,0,7);ctx.fill();
  if(n.sprite){
   const talking=Math.floor(now/700)%4;
   drawSprite(ctx,imgs[n.sprite],x,y+Math.sin(now/600+n.x)*2,236,2,true,heroPos.x<n.x?-1:1,talking*Math.PI/2);
  }else{
   // Dona Iara: presença luminosa sobre o rio com a rosa dos ventos dele
   const im=imgs['rosa-dos-ventos'],bob=Math.sin(now/700)*8;
   const glow=ctx.createRadialGradient(x,y-80+bob,8,x,y-80+bob,110);
   glow.addColorStop(0,'rgba(140,230,255,.75)');glow.addColorStop(1,'rgba(140,230,255,0)');
   ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y-80+bob,110,0,7);ctx.fill();
   if(im&&im.complete&&im.naturalWidth){
    ctx.save();ctx.translate(x,y-80+bob);ctx.rotate(Math.sin(now/1600)*.08);
    ctx.drawImage(im,-62,-62,124,124);ctx.restore();
   }
   ctx.fillStyle='#dff6ff';
   for(let i=0;i<8;i++){const a=now/900+i*2.4;
    ctx.beginPath();ctx.arc(x+Math.cos(a)*58,y-80+bob+Math.sin(a)*44,3,0,7);ctx.fill()}
  }
  if(Math.hypot(n.x-heroPos.x,n.y-heroPos.y)<500)drawLabel(ctx,x,y+16,n.name,quest);
 }}));
 ANIMALS.forEach(a=>{const pos=animalPos(a,now);
  entities.push({y:pos.y,draw:()=>drawAnimal(ctx,a,X(pos.x),Y(pos.y),pos)})});
 const nearest=nearestChest();
 TREASURE_CHESTS.forEach(ch=>{
  const d=Math.hypot(ch.x-heroPos.x,ch.y-heroPos.y),found=foundChests().includes(ch.id);
  const reveal=chestReveal({...ch,d},found,nearest?nearest.id:null);
  if(reveal<=0)return; // escondido: nada de baú visível de longe nem vários na tela
  entities.push({y:ch.y,draw:()=>{
   const x=X(ch.x),y=Y(ch.y),im=imgs['bau'];
   if(x<-160||y<-160||x>viewW+160||y>viewH+160)return;
   const glow=ctx.createRadialGradient(x,y-36,6,x,y-36,86);
   glow.addColorStop(0,`rgba(255,213,94,${.55*reveal})`);glow.addColorStop(1,'rgba(255,213,94,0)');
   ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y-36,86,0,7);ctx.fill();
   ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(x,y+8,34,9,0,0,7);ctx.fill();
   ctx.save();ctx.globalAlpha=reveal;
   if(im&&im.complete&&im.naturalWidth)ctx.drawImage(im,x-58,y-98,116,116);
   ctx.restore();
   ctx.save();ctx.globalAlpha=reveal;ctx.font='20px system-ui';ctx.textAlign='center';
   ctx.fillText('✨',x+34,y-64+Math.sin(now/300+ch.id)*5);ctx.restore();
  }});
 });
 /* Personagem do aluno: explorador/exploradora dele, spritesheet dele */
 entities.push({y:heroPos.y,draw:()=>{
  const stepBob=heroPos.moving?Math.abs(Math.sin(heroPos.walkPhase))*6:Math.sin(now/600)*2;
  const heroName=player&&player.xp>=1600?(player.gender==='f'?'sprite-mestre-f':'sprite-mestre-m')
    :(player&&player.gender==='f'?'sprite-heroi-f':'sprite-heroi-m');
  const hx=X(heroPos.x),hy=Y(heroPos.y)-stepBob;
  const shadowScale=heroPos.moving?1-Math.abs(Math.sin(heroPos.walkPhase))*.18:1;
  ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(hx,Y(heroPos.y)+9,54*shadowScale,15*shadowScale,0,0,7);ctx.fill();
  drawSprite(ctx,imgs[heroName],hx,hy,250,heroPos.moving?1:0,heroPos.moving,heroPos.dir,heroPos.walkPhase);
 }});
 entities.sort((a,b)=>a.y-b.y).forEach(e=>e.draw());
 // vaga-lumes e folhas sobre o cenário dele
 for(let i=0;i<14;i++){const px=(seeded(i+901)*WORLD.w+now*.012*(1+seeded(i)))%WORLD.w,
   py=(seeded(i+1001)*WORLD.h+Math.sin(now/900+i)*26+now*.006)%WORLD.h,x=X(px),y=Y(py);
   if(x<-10||y<-10||x>viewW+10||y>viewH+10)continue;
   ctx.fillStyle=i%3?'#ffe9ad88':'#bfffc988';ctx.beginPath();ctx.arc(x,y,2+seeded(i+5)*2.4,0,7);ctx.fill()}
 for(let i=0;i<5;i++){const lx=(seeded(i+1101)*WORLD.w+Math.sin(now/700+i*2)*60+now*.02)%WORLD.w,
   ly=(seeded(i+1201)*WORLD.h+now*.03)%WORLD.h,x=X(lx),y=Y(ly);
   if(x<-20||y<-20||x>viewW+20||y>viewH+20)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate(now/600+i);ctx.fillStyle='#69b84dcc';
   ctx.beginPath();ctx.ellipse(0,0,7,3.4,0,0,7);ctx.fill();ctx.restore()}
 const day=.5+.5*Math.sin(now/24000);
 const lg=ctx.createRadialGradient(viewW*.78,viewH*.08,60,viewW*.78,viewH*.08,viewW*.95);
 lg.addColorStop(0,`rgba(255,214,120,${.06+day*.07})`);lg.addColorStop(1,'rgba(255,214,120,0)');
 ctx.fillStyle=lg;ctx.fillRect(0,0,viewW,viewH);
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
 if(fadeAlpha>0){ctx.fillStyle=`rgba(3,20,27,${fadeAlpha})`;ctx.fillRect(0,0,viewW,viewH);fadeAlpha=Math.max(0,fadeAlpha-.035)}
}

/* Minimapa: personagem, NPCs, animais, rio (pintura dele), portais e
   objetivo da missao. Bau escondido NAO aparece aqui de proposito:
   cacar bau e so pela bussola 3D e pelo quente/frio. */
function minimapPoint(x,y,w,h){return {x:x/WORLD.w*w,y:y/WORLD.h*h}}
function drawMinimap(){
 const mm=$('#minimap'); if(!mm)return;
 const mctx=mm.getContext('2d'),w=mm.width,h=mm.height,now=Date.now();
 mctx.clearRect(0,0,w,h);
 const bg=imgs['mundo-amazonia'];
 mctx.fillStyle='#1e6b3a';mctx.fillRect(0,0,w,h);
 mctx.strokeStyle='#c2a06b';mctx.lineWidth=2.4;mctx.lineJoin='round';
 for(const path of PATHS){mctx.beginPath();
  path.forEach(([px,py],i)=>{const q=minimapPoint(px,py,w,h);i?mctx.lineTo(q.x,q.y):mctx.moveTo(q.x,q.y)});mctx.stroke()}
 mctx.beginPath();RIVER.forEach(([px,py],i)=>{const q=minimapPoint(px,py,w,h);i?mctx.lineTo(q.x,q.y):mctx.moveTo(q.x,q.y)});
 mctx.closePath();mctx.fillStyle='#4db6d9';mctx.fill();
 if(bg&&bg.complete&&bg.naturalWidth){
  const c1=minimapPoint(CAMP.x,CAMP.y,w,h),c2=minimapPoint(CAMP.x+CAMP.w,CAMP.y+CAMP.h,w,h);
  mctx.globalAlpha=.95;mctx.drawImage(bg,c1.x,c1.y,c2.x-c1.x,c2.y-c1.y);mctx.globalAlpha=1}
 mctx.fillStyle='rgba(3,24,32,.28)';mctx.fillRect(0,0,w,h);
 const dot=(x,y,r,fill,ring)=>{const p=minimapPoint(x,y,w,h);
  mctx.beginPath();mctx.arc(p.x,p.y,r,0,7);mctx.fillStyle=fill;mctx.fill();
  if(ring){mctx.lineWidth=1.6;mctx.strokeStyle=ring;mctx.stroke()}return p};
 PORTALS.forEach(p=>{const q=minimapPoint(p.x,p.y,w,h);
  mctx.fillStyle='#ffc53d';mctx.fillRect(q.x-2.6,q.y-2.6,5.2,5.2);
  mctx.strokeStyle='#06202b';mctx.lineWidth=1;mctx.strokeRect(q.x-2.6,q.y-2.6,5.2,5.2)});
 ANIMALS.forEach(a=>{const pos=animalPos(a,now);dot(pos.x,pos.y,2.6,'#7be495','#06202b')});
 NPCS.forEach(n=>dot(n.x,n.y,3.2,'#5fc6e8','#fff'));
 const qp=questTargetPos();
 if(qp){const p=minimapPoint(qp.x,qp.y,w,h),pulse=5+Math.sin(now/280)*1.8;
  mctx.beginPath();mctx.arc(p.x,p.y,pulse,0,7);mctx.lineWidth=2.2;mctx.strokeStyle='#ff7a45';mctx.stroke();
  mctx.font='900 9px system-ui';mctx.textAlign='center';mctx.fillStyle='#fff';
  mctx.strokeStyle='#06202b';mctx.lineWidth=3;mctx.strokeText('!',p.x,p.y+3);mctx.fillText('!',p.x,p.y+3)}
 const viewW=innerWidth/viewZoom,viewH=innerHeight/viewZoom;
 const v1=minimapPoint(cam.x,cam.y,w,h),v2=minimapPoint(cam.x+viewW,cam.y+viewH,w,h);
 mctx.strokeStyle='rgba(255,255,255,.55)';mctx.lineWidth=1;
 mctx.strokeRect(v1.x,v1.y,Math.max(4,v2.x-v1.x),Math.max(4,v2.y-v1.y));
 const hp=dot(heroPos.x,heroPos.y,4,'#fff','#ffc53d');
 mctx.beginPath();mctx.moveTo(hp.x,hp.y);
 mctx.lineTo(hp.x+heroPos.dir*7,hp.y-2);mctx.lineWidth=2;mctx.strokeStyle='#ffc53d';mctx.stroke();
 mctx.font='900 10px system-ui';mctx.textAlign='left';mctx.fillStyle='#ffc53d';
 mctx.strokeStyle='#06202b';mctx.lineWidth=3;mctx.strokeText('N',4,12);mctx.fillText('N',4,12);
}
function stepWorld(now=performance.now()){
 const dt=Math.min(.05,Math.max(.001,(now-(lastFrame||now))/1000));lastFrame=now;heroPos.frameDt=dt;
 if($('#world').classList.contains('active')&&$('#panel-wrap').hidden){
  let dx=joyVec.x,dy=joyVec.y;
  if(keys.a||keys.arrowleft)dx-=1; if(keys.d||keys.arrowright)dx+=1;
  if(keys.w||keys.arrowup)dy-=1; if(keys.s||keys.arrowdown)dy+=1;
  const len=Math.hypot(dx,dy);
  const MAX_SPEED=545; // px/s no mundo expansivo: atravessa a floresta sem arrastar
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
  const interactRange=nearObj&&nearObj.kind==='treasure'?175:205;
  if(nearObj&&nearObj.d<interactRange){btn.hidden=false;btn.textContent=nearObj.label}else btn.hidden=true;
 }else{
  // Painel aberto ou fora do mundo: para sem guardar velocidade/tecla presa.
  heroPos.vx=0;heroPos.vy=0;heroPos.speed=0;heroPos.moving=false;
 }
 if(++huntTick%12===0)updateHuntHud();
 drawWorld();drawMinimap();requestAnimationFrame(stepWorld);
}
function startWorld(){
 if(worldStarted){renderStoryChip();updateHuntHud();return} worldStarted=true;renderStoryChip();updateHuntHud();
 // Teclado: setas e WASD (por posição física da tecla, funciona com Caps Lock
 // e layouts diferentes), diagonal normalizada em stepWorld, sem rolar a página.
 const KEYMAP={ArrowLeft:'arrowleft',ArrowRight:'arrowright',ArrowUp:'arrowup',ArrowDown:'arrowdown',
  KeyA:'a',KeyD:'d',KeyW:'w',KeyS:'s'};
 const typing=()=>{const t=document.activeElement;
  return t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable)};
 const inWorld=()=>$('#world').classList.contains('active')&&$('#panel-wrap').hidden;
 addEventListener('keydown',e=>{
  const k=KEYMAP[e.code]||KEYMAP[e.key];
  if(k&&inWorld()&&!typing()){e.preventDefault();keys[k]=true;return}
  if(e.key===' '&&inWorld()&&!typing())e.preventDefault();
  if((e.code==='KeyE'||e.key==='Enter')&&inWorld()&&!typing()&&nearObj&&!$('#interact').hidden){
   e.preventDefault();doInteract(nearObj)}});
 addEventListener('keyup',e=>{const k=KEYMAP[e.code]||KEYMAP[e.key];if(k)keys[k]=false});
 const clearKeys=()=>{for(const k in keys)keys[k]=false};
 addEventListener('blur',clearKeys);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys()});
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
  const wx=e.clientX/viewZoom+cam.x,wy=e.clientY/viewZoom+cam.y;
  const o=interactables().map(o=>({...o,d:Math.hypot(o.x-wx,o.y-wy)})).sort((a,b)=>a.d-b.d)[0];
  if(o&&o.d<180){ if(Math.hypot(o.x-heroPos.x,o.y-heroPos.y)<300)doInteract(o); else toast('Chegue mais perto: '+o.label) }
 });
 requestAnimationFrame(stepWorld);
}
