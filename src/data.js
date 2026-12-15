/**
 * Real Clínica Desporfisio data + Patient-Friendly Home Exercises with YouTube video links
 * + Clinical self-care helpers + Fixed QR download configuration.
 */
export const CLINIC = {
  name: "Clínica de Reabilitação Desporfisio",
  shortName: "Desporfisio",
  slogan: "Movimento hoje, mais vida sempre!",
  whatsappNumber: "5561982801057",
  phoneFormatted: "(61) 98280-1057",
  address: "QNM 5, Conjunto P, Lote 26 — Setor M (Ceilândia)",
  cep: "CEP 72215-066",
  hours: "Segunda a Sexta · 07:00 às 18:00",
  instagram: "https://www.instagram.com/clinicadesporfisio/",
  facebook: "https://www.facebook.com/506635739383697",
  officialSite: "https://clinicadesporfisio.com.br/",
  // Fixed smart-install URL printed on reception QR plaque (clean Desporfisio URL — future Option 1: app.clinicadesporfisio.com.br)
  appDownloadUrl: "https://desporfisio-app.pages.dev/baixar.html",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=QNM+5+Conjunto+P+Lote+26+Ceilandia+Brasilia+DF+72215-066",
};

export const VARIANTS = {
  ortopedia: {
    id: "ortopedia",
    short: "Ortopedia",
    bg: "#0E7C72",
    accent: "#8BF6E7",
    dot: "#24D1BE",
    img: "./assets/img/hero-ortopedia.png",
    title: "Fisioterapia Ortopédica",
    desc: "Coluna, articulações, tendinites e pós-operatório.",
    protocolId: "coluna",
  },
  pilates: {
    id: "pilates",
    short: "Pilates Clínico",
    bg: "#A34B38",
    accent: "#FFD4C2",
    dot: "#F29B7B",
    img: "./assets/img/hero-pilates.png",
    title: "Pilates Clínico & Postura",
    desc: "Fortalecimento do centro do corpo e postura sem dor.",
    protocolId: "pilates",
  },
  esportiva: {
    id: "esportiva",
    short: "Esportiva",
    bg: "#194C7F",
    accent: "#90D3FF",
    dot: "#74C7FF",
    img: "./assets/img/hero-esportiva.png",
    title: "Reabilitação Esportiva",
    desc: "Retorno seguro à corrida, tênis, futebol e academia.",
    protocolId: "joelho",
  },
  miofascial: {
    id: "miofascial",
    short: "Miofascial",
    bg: "#543670",
    accent: "#E4C5FF",
    dot: "#D6A6FF",
    img: "./assets/img/hero-miofascial.png",
    title: "Liberação Miofascial",
    desc: "Alívio de nós musculares, ombros e pescoço travados.",
    protocolId: "ombro",
  },
};

export const TEAM = [
  { id: "any", name: "Qualquer disponível", role: "Horário mais rápido", crefito: "Equipe Desporfisio", photo: "./assets/img/logo-desporfisio-light.png", isBrand: true },
  { id: "flavia", name: "Flávia", role: "Fisioterapeuta", crefito: "CREFITO 89789-F", photo: "./assets/img/equipe/flavia.jpg" },
  { id: "ludimila", name: "Ludimila", role: "Fisioterapeuta", crefito: "CREFITO 91595-F", photo: "./assets/img/equipe/ludimila.jpg" },
  { id: "sarah", name: "Sarah", role: "Fisioterapeuta", crefito: "CREFITO 253549-F", photo: "./assets/img/equipe/sarah.jpg" },
  { id: "cassiele", name: "Cassiele", role: "Fisioterapeuta", crefito: "CREFITO 304589-F", photo: "./assets/img/equipe/cassiele.jpg" },
  { id: "carina", name: "Carina", role: "Fisioterapeuta", crefito: "CREFITO 304590-F", photo: "./assets/img/equipe/carina.jpg" },
];

/**
 * Helper to create reliable Portuguese physiotherapy demonstration video links on YouTube.
 * Clinics can also drop in direct https://youtu.be/... links from their own channel later!
 */
const ytSearch = (query) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

export const EXERCISE_PROTOCOLS = [
  {
    id: "coluna",
    label: "Costas & Lombar",
    color: "#0E7C72",
    accent: "#8BF6E7",
    subtitle: "Movimentos leves para destravar e proteger a coluna em casa",
    exercises: [
      {
        id: "ex-costas-quatro-apoios",
        name: "Arredondar e abrir as costas de joelhos",
        benefit: "Destrava a lombar rígida ao acordar ou depois de ficar sentado",
        prescription: "3 séries · 10 movimentos bem lentos",
        durationSec: 45,
        position: "De joelhos e mãos no chão (quatro apoios)",
        steps: [
          "Apoie mãos e joelhos num tapete confortável.",
          "Solte o ar olhando para a barriga e arredondando as costas para cima.",
          "Puxe o ar olhando levemente à frente e relaxando o meio das costas.",
        ],
        safety: "Vá só até onde não dá fisgada. Movimento suave e sem pressa.",
        youtubeUrl: ytSearch("exercicio gato camelo fisioterapia dor lombar como fazer"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
      {
        id: "ex-elevar-quadril",
        name: "Elevar o quadril deitado (fortalecer costas)",
        benefit: "Dá firmeza para a coluna ao sentar, levantar e caminhar",
        prescription: "3 séries · 12 subidas suaves",
        durationSec: 40,
        position: "Deitado de barriga para cima, joelhos dobrados",
        steps: [
          "Deite com os pés apoiados no chão e braços relaxados ao lado do corpo.",
          "Suba o quadril devagar até alinhar joelhos, quadril e ombros.",
          "Segure 2 segundos no alto e desça vértebra por vértebra.",
        ],
        safety: "Não empurre o pescoço contra o chão — a força vem do glúteo.",
        youtubeUrl: ytSearch("exercicio ponte gluteo fisioterapia coluna lombar como fazer"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
      {
        id: "ex-abracar-joelho",
        name: "Abraçar um joelho deitado (alívio rápido)",
        benefit: "Relaxa na hora a pressão na parte baixa das costas",
        prescription: "2 vezes · 30 segundos cada perna",
        durationSec: 30,
        position: "Deitado de barriga para cima",
        steps: [
          "Deite de costas com os dois joelhos dobrados.",
          "Traga um joelho em direção ao peito e abrace suavemente com as mãos.",
          "Respire fundo 5 vezes soltando o peso das costas, depois troque a perna.",
        ],
        safety: "Sem puxar com força — sinta apenas um alívio agradável.",
        youtubeUrl: ytSearch("alongamento joelho ao peito alivio dor lombar fisioterapia"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
      {
        id: "ex-alongar-lateral",
        name: "Alongamento lateral apoiando o braço",
        benefit: "Abre a postura e fortalece a lateral do tronco (estilo Desporfisio)",
        prescription: "2 vezes · 20 segundos cada lado",
        durationSec: 20,
        position: "De lado num tapete, joelho de baixo apoiado",
        steps: [
          "Apoie o antebraço e o joelho de baixo no colchonete.",
          "Eleve o quadril suavemente mantendo o corpo alinhado.",
          "Estique o braço de cima em direção ao teto respirando fundo.",
        ],
        safety: "Se sentir o ombro cansar, faça apenas o alongamento sentado.",
        youtubeUrl: ytSearch("prancha lateral adaptada joelho apoiado fisioterapia iniciante"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
    ],
  },
  {
    id: "ombro",
    label: "Ombro & Pescoço",
    color: "#543670",
    accent: "#E4C5FF",
    subtitle: "Para soltar ombros travados, tendinite e tensão no pescoço",
    exercises: [
      {
        id: "ex-balancar-braco",
        name: "Balançar o braço solto inclinando o corpo",
        benefit: "Alivia a pressão dentro do ombro usando só o peso do braço",
        prescription: "2 vezes · 40 segundos cada lado",
        durationSec: 40,
        position: "Em pé, apoiando a mão boa numa mesa ou cadeira",
        steps: [
          "Apoie a mão do lado sem dor sobre uma mesa firme.",
          "Incline o corpo um pouco à frente deixando o outro braço totalmente solto.",
          "Balance suavemente o tronco para o braço desenhar pequenos círculos sem fazer força.",
        ],
        safety: "O braço precisa ficar relaxado — não tente girar usando força do ombro.",
        youtubeUrl: ytSearch("exercicio pendulo de codman ombro fisioterapia como fazer"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
      {
        id: "ex-subir-parede",
        name: "Subir e descer os braços encostados na parede",
        benefit: "Ajuda a levantar o braço mais alto sem beliscar o tendão",
        prescription: "3 séries · 10 subidas controladas",
        durationSec: 45,
        position: "Em pé de frente para a parede",
        steps: [
          "Encoste os antebraços ou pontas dos dedos na parede à sua frente.",
          "Deslize devagar para cima até a altura confortável, mantendo os ombros baixos.",
          "Desça controlando o movimento sem encolher o pescoço.",
        ],
        safety: "Pare antes do ponto onde começa dor aguda.",
        youtubeUrl: ytSearch("exercicio deslize na parede ombro fisioterapia manguito"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
      {
        id: "ex-alinhar-pescoco",
        name: "Alinhar o pescoço e o queixo (postura de tela)",
        benefit: "Tira o peso da nuca causado por celular e computador",
        prescription: "3 séries · 8 vezes (segure 5 segundos)",
        durationSec: 40,
        position: "Sentado com as costas apoiadas",
        steps: [
          "Olhe para um ponto fixo na altura dos olhos.",
          "Leve o queixo suavemente para trás (como fazendo um pequeno 'queixo duplo').",
          "Segure 5 segundos sentindo a nuca crescer e relaxe devagar.",
        ],
        safety: "Não abaixe a cabeça — o movimento é reto para trás.",
        youtubeUrl: ytSearch("exercicio retracao cervical dor no pescoco fisioterapia"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
    ],
  },
  {
    id: "joelho",
    label: "Joelho & Perna",
    color: "#194C7F",
    accent: "#90D3FF",
    subtitle: "Fortalecimento seguro para subir escadas, caminhar e voltar ao esporte",
    exercises: [
      {
        id: "ex-apertar-toalha",
        name: "Apertar a toalha embaixo do joelho deitado",
        benefit: "Ativa a musculatura da coxa sem dobrar nem machucar o joelho",
        prescription: "3 séries · 10 apertos (segure 5 segundos)",
        durationSec: 50,
        position: "Sentado ou deitado com a perna esticada",
        steps: [
          "Enrole uma toalha de rosto e coloque logo abaixo do joelho.",
          "Empurre o joelho contra a toalha contraindo a frente da coxa.",
          "Conte até 5 devagar e solte completamente antes de repetir.",
        ],
        safety: "Excelente inclusive em fases iniciais de recuperação.",
        youtubeUrl: ytSearch("exercicio isometrico quadriceps toalha embaixo joelho fisioterapia"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
      {
        id: "ex-sentar-levantar",
        name: "Sentar e levantar curtinho com apoio de cadeira",
        benefit: "Dá segurança ao joelho para escadas, caminhadas e agachar",
        prescription: "3 séries · 12 repetições",
        durationSec: 45,
        position: "Em pé na frente de uma cadeira firme",
        steps: [
          "Afaste os pés na largura do quadril com pontas levemente para frente.",
          "Desça o quadril para trás como se fosse sentar, sem deixar os joelhos caírem para dentro.",
          "Toque de leve o assento (ou pare antes) e suba empurrando o chão.",
        ],
        safety: "Mantenha os joelhos sempre apontando na direção dos dedos dos pés.",
        youtubeUrl: ytSearch("mini agachamento fisioterapia joelho como fazer corretamente"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
      {
        id: "ex-um-pe-so",
        name: "Equilíbrio em um pé só perto da parede",
        benefit: "Evita torções de tornozelo e dá firmeza ao pisar",
        prescription: "3 vezes · 30 segundos cada perna",
        durationSec: 30,
        position: "Em pé ao lado de uma parede ou cadeira de apoio",
        steps: [
          "Fique perto de um apoio para tocar com a mão se precisar.",
          "Tire um pé do chão mantendo o joelho de apoio levemente destravado.",
          "Olhe para um ponto fixo à frente por 30 segundos e troque o lado.",
        ],
        safety: "Use sempre um apoio por perto para garantir 100% de segurança.",
        youtubeUrl: ytSearch("exercicio equilibrio unipodal fisioterapia joelho tornozelo"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
    ],
  },
  {
    id: "pilates",
    label: "Pilates & Postura",
    color: "#A34B38",
    accent: "#FFD4C2",
    subtitle: "Respiração, barriga firme e alongamento guiado para fazer em casa",
    exercises: [
      {
        id: "ex-respirar-costelas",
        name: "Respiração funda abrindo as costelas",
        benefit: "Relaxa a musculatura tensa e ativa a proteção natural da coluna",
        prescription: "2 séries · 8 respirações lentas",
        durationSec: 45,
        position: "Sentado confortável ou deitado",
        steps: [
          "Coloque as mãos nas laterais das costelas.",
          "Puxe o ar pelo nariz sentindo as costelas abrirem para os lados.",
          "Solte o ar pela boca devagar puxando suavemente o umbigo para dentro.",
        ],
        safety: "Mantenha os ombros baixos e longe das orelhas.",
        youtubeUrl: ytSearch("respiracao pilates costal como fazer iniciante fisioterapia"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
      {
        id: "ex-alternar-deitado",
        name: "Alternar braço e perna deitado (abdômen firme)",
        benefit: "Fortalece o centro do corpo sem forçar a lombar",
        prescription: "3 séries · 10 movimentos alternados",
        durationSec: 45,
        position: "Deitado de costas, pernas dobradas no ar",
        steps: [
          "Deite de costas mantendo a lombar confortavelmente apoiada.",
          "Estique devagar o braço direito para trás e a perna esquerda à frente.",
          "Volte ao meio soltando o ar e alterne os lados sem arquear as costas.",
        ],
        safety: "Se a lombar descolar do chão, desça menos a perna.",
        youtubeUrl: ytSearch("exercicio dead bug pilates fisioterapia coluna iniciante"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
      {
        id: "ex-alcancar-pes",
        name: "Sentado, alcançar os pés soltando o ar",
        benefit: "Alonga toda a parte de trás das costas e pernas com leveza",
        prescription: "2 séries · 8 movimentos suaves",
        durationSec: 40,
        position: "Sentado com pernas esticadas (ou levemente dobradas)",
        steps: [
          "Sente-se crescendo a coluna como se um fio puxasse o topo da cabeça.",
          "Solte o ar levando as mãos devagar em direção aos pés, curvando só a parte alta.",
          "Volte empilhando a coluna devagar até sentar reto de novo.",
        ],
        safety: "Pode dobrar um pouquinho os joelhos se a parte de trás da coxa puxar muito.",
        youtubeUrl: ytSearch("alongamento coluna sentado spine stretch pilates iniciante"),
        youtubeLabel: "Ver como fazer no YouTube",
      },
    ],
  },
];

/**
 * Interactive Clinical Self-Care Helper: "Gelo ou Calor?" (Genuine Patient App Utility!)
 */
export const ICE_HEAT_GUIDE = {
  recente: {
    badge: "Use GELO (Crioterapia)",
    color: "#1B6B93",
    title: "Bolsa de gelo por 15 minutos",
    when: "Torções, batidas, inchaço, sensação de calor local ou dor que começou há menos de 48 horas.",
    how: "Envolva o gelo em um pano fino (nunca direto na pele), deixe de 15 a 20 min e faça pausas de 2 horas.",
  },
  tensao: {
    badge: "Use CALOR MORNO",
    color: "#B4553A",
    title: "Compressa morna por 15 a 20 minutos",
    when: "Rigidez muscular, nós nos ombros/pescoço, tensão no fim do dia ou desconforto crônico sem inchaço.",
    how: "Use bolsa de água morna (agradável, nunca queimando) para relaxar as fibras musculares antes de alongar.",
  },
  duvida: {
    badge: "Fale com sua fisioterapeuta",
    color: "#0E7C72",
    title: "Na dúvida, pergunte antes de aplicar",
    when: "Dor intensa que irradia para perna/braço, formigamento, pós-operatório recente ou alteração de sensibilidade.",
    how: "Mande uma mensagem rápida no WhatsApp da Desporfisio — orientamos você com segurança!",
  },
};

export const REVIEWS = [
  {
    quote: "Estava com um problema crônico no ombro há 4 meses devido ao jogo de tênis, e após 3 ortopedistas encontrei aqui a recuperação que precisava.",
    author: "Heleno Nobre",
  },
  {
    quote: "Cheguei na clínica com medo de não conseguir recuperar os movimentos do braço e em poucas sessões vi a evolução acontecer.",
    author: "Felipe",
  },
  {
    quote: "Atendimento humanizado, profissionais qualificados e dedicados. Melhor clínica de fisioterapia da Ceilândia!",
    author: "Cintia Queiroz & Rodrigo Corrêa",
  },
  {
    quote: "As mães dos meus pacientes sempre elogiam a Flávia e sua equipe. Sou muito satisfeita com o tratamento e a evolução.",
    author: "Dra. Gláucia Oliveira",
  },
];

export const DEFAULT_EVOLUTION_LOGS = [
  { id: "seed-1", date: "Sessão 1", pain: 7, mood: "Rigidez inicial", note: "Avaliação inicial e primeiro alívio miofascial." },
  { id: "seed-2", date: "Sessão 3", pain: 5, mood: "Mais leve", note: "Melhora na amplitude ao levantar o braço e dormir." },
  { id: "seed-3", date: "Sessão 6", pain: 3, mood: "Evoluindo bem", note: "Início do fortalecimento ativo sem dor aguda." },
  { id: "seed-4", date: "Sessão 8", pain: 2, mood: "Movimento livre", note: "Rotina retomada com exercícios guiados no app." },
];

export const TIME_SLOTS = [
  "07:00", "08:00", "09:00", "10:00", "11:00",
  "13:30", "14:30", "15:30", "16:30", "17:00",
];
