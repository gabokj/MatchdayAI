export const WRITING_STYLES = [
  'Criativo',
  'Divertido',
  'Jornalístico',
  'Provocativo',
  'Direto',
];

export const ASSISTANT_MODES = [
  {
    id: 'criativo',
    label: 'Matchday AI',
    badge: 'Criativo',
    description: 'Ideias leves, dinâmicas e originais para estúdio e digital.',
  },
  {
    id: 'editorial',
    label: 'Matchday AI',
    badge: 'Editorial',
    description: 'Pautas profundas, contrapontos e ângulos de debate.',
  },
  {
    id: 'social',
    label: 'Matchday AI',
    badge: 'Social',
    description: 'Textos rápidos, enquetes e formatos interativos para a torcida.',
  },
];

export const HOME_SUGGESTIONS = [
  {
    id: 'sug-1',
    icon: 'Flame',
    title: 'Criar um desafio para apresentadores',
    description: 'Dinâmica rápida de 60 segundos para animar a bancada.',
    prompt:
      'Crie uma brincadeira de 60 segundos sobre futebol feminino para dois apresentadores.',
    category: 'Desafio',
  },
  {
    id: 'sug-2',
    icon: 'MessageSquareQuote',
    title: 'Gerar perguntas para um debate pré-jogo',
    description: 'Ganchos afiados para esquentar a transmissão antes da bola rolar.',
    prompt:
      'Gere perguntas provocativas para um debate pré-jogo da Seleção Brasileira na Copa do Mundo Feminina 2027.',
    category: 'Debate',
  },
  {
    id: 'sug-3',
    icon: 'HelpCircle',
    title: 'Criar um quiz sobre a Copa',
    description: 'Rodada de perguntas com gabarito e curiosidades históricas.',
    prompt:
      'Crie um quiz interativo de 5 perguntas sobre a história da Copa do Mundo Feminina rumo ao Brasil 2027.',
    category: 'Quiz',
  },
  {
    id: 'sug-4',
    icon: 'BarChart3',
    title: 'Preparar uma enquete para torcedores',
    description: 'Opções prontas para engajar a audiência ao vivo nas redes.',
    prompt:
      'Prepare uma enquete criativa para torcedores sobre a atmosfera dos estádios brasileiros na Copa 2027.',
    category: 'Enquete',
  },
];

export const CHALLENGE_FORMATS = [
  {
    id: 'eu-duvido',
    name: 'Eu Duvido',
    icon: 'Flame',
    duration: '60 segundos',
    description:
      'Provocação direta entre apresentadores para citar nomes, seleções ou marcas históricas contra o relógio.',
    fields: [
      { key: 'tema', label: 'Tema do desafio', placeholder: 'Ex: Seleções que já jogaram a Copa Feminina' },
      { key: 'participantes', label: 'Participantes', placeholder: 'Ex: Dois apresentadores no estúdio' },
      { key: 'meta', label: 'Meta numérica', placeholder: 'Ex: 8 respostas em 60 segundos' },
    ],
  },
  {
    id: 'quem-sou-eu',
    name: 'Quem Sou Eu?',
    icon: 'Sparkles',
    duration: '2 a 3 minutos',
    description:
      'Dicas progressivas — da mais difícil à mais óbvia — para adivinhar uma jogadora, técnica ou seleção.',
    fields: [
      { key: 'tema', label: 'Foco das pistas', placeholder: 'Ex: Estrelas brasileiras ou campeãs mundiais' },
      { key: 'dificuldade', label: 'Nível de dificuldade', placeholder: 'Ex: Médio — público geral + fãs' },
      { key: 'participantes', label: 'Quem participa', placeholder: 'Ex: Bancada + comentários ao vivo' },
    ],
  },
  {
    id: 'quiz-copa',
    name: 'Quiz da Copa',
    icon: 'Trophy',
    duration: '3 a 5 minutos',
    description:
      'Rodada rápida de perguntas de múltipla escolha com curiosidades marcantes rumo ao Brasil 2027.',
    fields: [
      { key: 'tema', label: 'Recorte histórico', placeholder: 'Ex: Curiosidades das sedes brasileiras' },
      { key: 'quantidade', label: 'Número de perguntas', placeholder: 'Ex: 4 perguntas rápidas' },
      { key: 'tom', label: 'Clima da rodada', placeholder: 'Ex: Competitivo e bem-humorado' },
    ],
  },
  {
    id: 'desafio-relampago',
    name: 'Desafio Relâmpago',
    icon: 'Zap',
    duration: '45 segundos',
    description:
      'Bate-bola sem pensar muito: escolhas rápidas, "isso ou aquilo" e palpites quentes para esquentar o bloco.',
    fields: [
      { key: 'tema', label: 'Tema do bate-bola', placeholder: 'Ex: Palpites de mata-mata e estádios' },
      { key: 'participantes', label: 'Convidado ou dupla', placeholder: 'Ex: Comentarista convidada' },
      { key: 'ritmo', label: 'Regra especial', placeholder: 'Ex: Só 3 segundos por resposta' },
    ],
  },
];

export const READY_PRODUCTION_SHEETS = [
  {
    id: 'sheet-1',
    code: 'MD-27 · DESAFIO 01',
    format: 'Eu Duvido',
    duration: '60 segundos',
    title: 'EU DUVIDO — DESAFIO DAS SELEÇÕES',
    provocation:
      '“Eu duvido que você consiga citar 8 seleções que já disputaram uma Copa do Mundo Feminina em apenas 60 segundos!”',
    rules: [
      'Dois participantes frente a frente na bancada.',
      'Um minuto no cronômetro regressivo na tela.',
      'Não pode repetir seleções já citadas.',
      'Cada resposta válida soma um ponto; erro passa a vez.',
    ],
    productionNote:
      'GC sugerido: "EU DUVIDO · 60s NO RELÓGIO". Subir trilha acelerada nos últimos 15 segundos.',
  },
  {
    id: 'sheet-2',
    code: 'MD-27 · QUEM SOU EU 02',
    format: 'Quem Sou Eu?',
    duration: '2 min 30s',
    title: 'QUEM SOU EU? — ÍCONES DO FUTEBOL FEMININO',
    provocation:
      '“Cinco pistas na tela. Quanto antes você acertar a personagem misteriosa, mais pontos leva para casa!”',
    rules: [
      'Pista 1 (5 pts): Já marcou gol decisivo em grande torneio internacional.',
      'Pista 2 (4 pts): Vestiu a camisa de clubes da Europa e dos EUA.',
      'Pista 3 (3 pts): É referência de velocidade e drible pelo lado do campo.',
      'Pista 4 (2 pts): Chega como um dos rostos da geração rumo a 2027.',
    ],
    productionNote:
      'Mostrar silhueta verde e preta no telão e revelar a foto apenas quando alguém acertar ou acabar o tempo.',
  },
  {
    id: 'sheet-3',
    code: 'MD-27 · RELÂMPAGO 03',
    format: 'Desafio Relâmpago',
    duration: '45 segundos',
    title: 'SEM PIPOCAR — PALPITE RELÂMPAGO 2027',
    provocation:
      '“Você tem 45 segundos para escolher sem pensar duas vezes: quem chega mais forte no Brasil em 2027?”',
    rules: [
      'Apresentador dispara 6 duelos rápidos de seleções ou cenários.',
      'Convidado só pode responder com um nome, sem justificar na hora.',
      'Ao final, a bancada escolhe a resposta mais polêmica para debater.',
    ],
    productionNote:
      'Usar efeito sonoro de campainha a cada escolha e placar rápido na lateral.',
  },
  {
    id: 'sheet-4',
    code: 'MD-27 · QUIZ 04',
    format: 'Quiz da Copa',
    duration: '4 minutos',
    title: 'QUIZ DAS SEDES — BRASIL 2027',
    provocation:
      '“A Copa Feminina chega pela primeira vez à América do Sul. Será que a bancada domina os palcos do torneio?”',
    rules: [
      'Quatro perguntas sobre estádios, recordes de público e estreias históricas.',
      'Bancada vota em placas A, B ou C ao mesmo tempo.',
      'Torcida no chat participa antes da revelação do gabarito.',
    ],
    productionNote:
      'Abrir QR Code da enquete ao vivo 30 segundos antes da primeira pergunta.',
  },
];

export const TOPIC_CATEGORIES = [
  'Todos',
  'Pré-jogo',
  'Pós-jogo',
  'Histórias de seleções',
  'Curiosidades',
  'Futebol feminino',
  'Debate entre apresentadores',
];

export const INITIAL_TOPICS = [
  {
    id: 'top-1',
    category: 'Pré-jogo',
    title: 'O fator casa no Brasil 2027: combustível ou pressão extra?',
    context:
      'Pela primeira vez na história, a Copa do Mundo Feminina será sediada na América do Sul. Jogar diante de estádios lotados no Brasil muda o ritmo emocional da equipe.',
    mainQuestion:
      'O apoio maciço da torcida brasileira será o grande diferencial competitivo da Seleção ou pode aumentar a ansiedade nos jogos decisivos?',
    followUpQuestions: [
      'Como a comissão técnica deve preparar o elenco para a estreia em casa?',
      'Qual seleção visitante costuma se sentir mais confortável em ambientes hostis?',
      'Em que momento do jogo o grito da arquibancada realmente vira vantagem tática?',
    ],
    counterpoints: [
      'Jogar em casa impulsionou Inglaterra (Euro 2022) e Austrália (2023) a campanhas históricas.',
      'Por outro lado, expectativas altas demais já travaram seleções favoritas em estreias de Copa.',
    ],
  },
  {
    id: 'top-2',
    category: 'Debate entre apresentadores',
    title: 'Posse de bola europeia ou transição veloz: qual estilo vence 2027?',
    context:
      'Enquanto seleções europeias apostam em controle territorial e linhas altas, equipes sul-americanas e africanas têm crescido com transições explosivas.',
    mainQuestion:
      'No clima e nos gramados do Brasil, o jogo de posse dominante ainda é o favorito ao título ou a intensidade vertical pode surpreender?',
    followUpQuestions: [
      'O calor e a umidade em sedes do Norte e Nordeste favorecem qual modelo de jogo?',
      'A profundidade do banco de reservas será mais decisiva que o 11 inicial?',
    ],
    counterpoints: [
      'A Espanha provou em 2023 que controle técnico reduz desgaste físico em jogos longos.',
      'Seleções de transição rápida punem linhas adiantadas em poucos toques e inflamam o estádio.',
    ],
  },
  {
    id: 'top-3',
    category: 'Histórias de seleções',
    title: 'A ascensão das estreantes e novas forças fora do eixo tradicional',
    context:
      'A ampliação do torneio abriu espaço para seleções que transformaram sua estrutura interna e passaram a competir de igual para igual com potências.',
    mainQuestion:
      'Qual seleção fora do top 5 histórico tem mais potencial para se tornar a grande história afetiva da Copa de 2027?',
    followUpQuestions: [
      'O que mudou no investimento de base dessas federações nos últimos quatro anos?',
      'Como a presença de jogadoras em grandes ligas acelerou essa evolução?',
    ],
    counterpoints: [
      'O salto físico e tático encurtou a distância na fase de grupos.',
      'No mata-mata, porém, experiência em jogos grandes ainda pesa muito para as campeãs.',
    ],
  },
  {
    id: 'top-4',
    category: 'Pós-jogo',
    title: 'Leitura de banco: quando a substituição muda o roteiro do jogo',
    context:
      'Em partidas equilibradas de Copa do Mundo, os últimos 25 minutos frequentemente decidem classificações.',
    mainQuestion:
      'Qual alteração tática foi a verdadeira virada de chave da partida — e o que o adversário deixou de responder?',
    followUpQuestions: [
      'A mudança funcionou pelo ajuste de posicionamento ou pelo frescor físico?',
      'Quem entrou no segundo tempo pediu passagem para virar titular no próximo jogo?',
    ],
    counterpoints: [
      'Às vezes a substituição apenas colhe o desgaste acumulado pelo plano inicial.',
      'Trocar cedo demais também pode quebrar o ritmo de uma equipe que estava criando chances.',
    ],
  },
  {
    id: 'top-5',
    category: 'Futebol feminino',
    title: 'Nova geração de ídolos: quem assume o protagonismo na arquibancada?',
    context:
      'A Copa no Brasil será o maior palco de visibilidade já vivido pelo futebol feminino no país, conectando crianças e novos fãs às jogadoras.',
    mainQuestion:
      'Como as transmissões podem contar histórias humanas das atletas para além dos 90 minutos?',
    followUpQuestions: [
      'Quais narrativas de origem e superação mais aproximam a torcida jovem?',
      'Como equilibrar análise tática rigorosa com entretenimento acessível?',
    ],
    counterpoints: [
      'Histórias pessoais ampliam o alcance, mas o foco precisa manter o respeito técnico ao jogo.',
      'O equilíbrio ideal une estatística simples, bastidores leves e celebração do talento em campo.',
    ],
  },
  {
    id: 'top-6',
    category: 'Curiosidades',
    title: 'De 1991 a 2027: recordes improváveis das Copas Femininas',
    context:
      'De jogos de 80 minutos na primeira edição a arenas lotadas com mais de 75 mil pessoas, a evolução da Copa Feminina rende pautas surpreendentes.',
    mainQuestion:
      'Qual curiosidade histórica da Copa do Mundo Feminina mais surpreende até quem acompanha futebol todos os dias?',
    followUpQuestions: [
      'Quais recordes têm maior chance de cair em solo brasileiro em 2027?',
      'Como usar curiosidades curtas para segurar a audiência no intervalo?',
    ],
    counterpoints: [
      'Dados históricos funcionam melhor quando conectados a uma personagem em campo hoje.',
      'Evitar excesso de números soltos: transformar cada dado em pergunta para a bancada.',
    ],
  },
];

export const SOCIAL_FORMATS = [
  { id: 'Enquetes', label: 'Enquetes' },
  { id: 'Perguntas', label: 'Perguntas para torcedores' },
  { id: 'Legendas', label: 'Legendas' },
  { id: 'Chamadas', label: 'Chamadas para interação' },
  { id: 'Quiz Stories', label: 'Quiz para stories' },
];

export const INITIAL_SOCIAL_POSTS = [
  {
    id: 'soc-1',
    format: 'Enquetes',
    handle: '@matchdayai',
    tag: 'Pré-jogo · Ao vivo',
    text: 'A Copa do Mundo Feminina 2027 é no Brasil! Qual vai ser o fator decisivo para a Seleção ir longe diante da nossa torcida?',
    options: [
      { label: 'Pressão da arquibancada lotada', votes: 46 },
      { label: 'Velocidade no ataque pelos lados', votes: 31 },
      { label: 'Força do banco de reservas', votes: 23 },
    ],
    copyText:
      'A Copa do Mundo Feminina 2027 é no Brasil! Qual vai ser o fator decisivo para a Seleção ir longe diante da nossa torcida?\n\nA) Pressão da arquibancada lotada\nB) Velocidade no ataque pelos lados\nC) Força do banco de reservas',
  },
  {
    id: 'soc-2',
    format: 'Quiz Stories',
    handle: '@matchdayai',
    tag: 'Interativo · Stories',
    text: 'QUIZ RÁPIDO 2027: Em qual ano foi disputada a primeira Copa do Mundo Feminina oficial da FIFA?',
    quizOptions: [
      { label: '1987', correct: false },
      { label: '1991', correct: true },
      { label: '1995', correct: false },
      { label: '1999', correct: false },
    ],
    explanation: 'A primeira edição oficial aconteceu em 1991, na China — com os EUA campeões.',
    copyText:
      'QUIZ RÁPIDO 2027: Em qual ano foi disputada a primeira Copa do Mundo Feminina oficial da FIFA?\nA) 1987\nB) 1991 (Correta)\nC) 1995\nD) 1999',
  },
  {
    id: 'soc-3',
    format: 'Perguntas',
    handle: '@matchdayai',
    tag: 'Comunidade · Debate',
    text: 'Valendo ingresso simbólico na arquibancada dos sonhos: qual seleção você mais quer ver jogando de perto em um estádio brasileiro em 2027 — além do Brasil?\n\nConta nos comentários e marca quem vai com você!',
    copyText:
      'Valendo ingresso simbólico na arquibancada dos sonhos: qual seleção você mais quer ver jogando de perto em um estádio brasileiro em 2027 — além do Brasil? Conta nos comentários e marca quem vai com você!',
  },
  {
    id: 'soc-4',
    format: 'Legendas',
    handle: '@matchdayai',
    tag: 'Feed · Editorial leve',
    text: 'Contagem regressiva em modo Copa. ✨⚽\n\nO Brasil vai respirar futebol feminino em 2027: estádios pulsando, novas histórias nascendo e a chance de transformar cada partida em memória coletiva.\n\nQual momento você já imagina acontecendo por aqui?',
    copyText:
      'Contagem regressiva em modo Copa.\n\nO Brasil vai respirar futebol feminino em 2027: estádios pulsando, novas histórias nascendo e a chance de transformar cada partida em memória coletiva.\n\nQual momento você já imagina acontecendo por aqui?',
  },
  {
    id: 'soc-5',
    format: 'Chamadas',
    handle: '@matchdayai',
    tag: 'Segunda tela · Transmissão',
    text: 'O pré-jogo começou quente no estúdio! Mande sua pergunta com a tag #MatchdayAI — as duas melhores vão ao ar no bloco de debate antes do apito inicial.',
    copyText:
      'O pré-jogo começou quente no estúdio! Mande sua pergunta com a tag #MatchdayAI — as duas melhores vão ao ar no bloco de debate antes do apito inicial.',
  },
  {
    id: 'soc-6',
    format: 'Enquetes',
    handle: '@matchdayai',
    tag: 'Intervalo · Opinião',
    text: 'Se você pudesse escolher o palco da grande abertura de 2027, qual clima combinaria mais com o primeiro apito?',
    options: [
      { label: 'Estádio histórico clássico lotado', votes: 54 },
      { label: 'Festa noturna sob refletores e música', votes: 32 },
      { label: 'Clima de domingo à tarde em família', votes: 14 },
    ],
    copyText:
      'Se você pudesse escolher o palco da grande abertura de 2027, qual clima combinaria mais com o primeiro apito?\n- Estádio histórico clássico lotado\n- Festa noturna sob refletores e música\n- Clima de domingo à tarde em família',
  },
];

export const INITIAL_LIBRARY_ITEMS = [
  {
    id: 'lib-1',
    title: 'EU DUVIDO — DESAFIO DAS SELEÇÕES',
    category: 'Desafio',
    date: 'Hoje · 13:40',
    favorite: true,
    tone: 'Divertido',
    duration: '60 segundos',
    provocation:
      '“Eu duvido que você consiga citar 8 seleções que já disputaram uma Copa do Mundo Feminina em apenas 60 segundos!”',
    sections: [
      {
        heading: 'Regras',
        items: [
          'Dois participantes na bancada.',
          'Um minuto no cronômetro regressivo.',
          'Não pode repetir respostas.',
          'Cada resposta válida vale um ponto.',
        ],
      },
    ],
    tip: 'Ideal para abrir o segundo bloco do pré-jogo com energia alta.',
  },
  {
    id: 'lib-2',
    title: 'Debate Pré-Jogo: Pressão ou combustível em casa?',
    category: 'Debate',
    date: 'Ontem · 18:15',
    favorite: true,
    tone: 'Provocativo',
    duration: '6 minutos',
    provocation:
      '“Jogar a primeira Copa Feminina da América do Sul em casa transforma o Brasil em favorito imediato ou eleva o peso emocional da estreia?”',
    sections: [
      {
        heading: 'Perguntas para a bancada',
        items: [
          'O que aprendemos com a campanha da Austrália jogando em casa em 2023?',
          'Como blindar jogadoras mais jovens da euforia da arquibancada?',
          'A estreia precisa ser de intensidade máxima ou controle emocional?',
        ],
      },
    ],
    tip: 'Fechar o bloco abrindo a enquete da torcida no telão.',
  },
  {
    id: 'lib-3',
    title: 'Quiz Relâmpago: Curiosidades rumo a 2027',
    category: 'Quiz',
    date: '06 dez · 16:05',
    favorite: false,
    tone: 'Competitivo',
    duration: '4 minutos',
    provocation:
      '“Três perguntas rápidas para testar quem realmente conhece a trajetória das Copas Femininas.”',
    sections: [
      {
        heading: 'Perguntas e gabarito',
        items: [
          '1. Qual país sediou a primeira Copa Feminina da FIFA em 1991? (Resposta: China)',
          '2. Quantas seleções passaram a disputar o torneio a partir de 2023? (Resposta: 32 seleções)',
          '3. Qual edição marcou a primeira sede na América do Sul? (Resposta: Brasil 2027)',
        ],
      },
    ],
    tip: 'Usar trilha de suspense entre a leitura da pergunta e a resposta.',
  },
  {
    id: 'lib-4',
    title: 'Enquete ao vivo: Qual setor decide a Copa?',
    category: 'Conteúdo social',
    date: '05 dez · 11:20',
    favorite: false,
    tone: 'Descontraído',
    duration: 'Post instantâneo',
    provocation:
      '“No mata-mata da Copa 2027, o que pesa mais para levantar a taça: meio-campo dominante, pontas velozes ou goleira decisiva?”',
    sections: [
      {
        heading: 'Opções da enquete',
        items: [
          'Meio-campo que controla o ritmo',
          'Ataque rápido no 1 contra 1',
          'Goleira iluminada nos pênaltis',
        ],
      },
    ],
    tip: 'Publicar 30 minutos antes do apito inicial e ler o resultado no intervalo.',
  },
];

export const INITIAL_HISTORY = [
  {
    id: 'conv-1',
    title: 'Brincadeira de 60s para apresentadores',
    date: 'Hoje · 14:05',
    category: 'Desafio',
    preview:
      'Crie uma brincadeira de 60 segundos sobre futebol feminino para dois apresentadores.',
    messages: [
      {
        id: 'm-1',
        role: 'user',
        text: 'Crie uma brincadeira de 60 segundos sobre futebol feminino para dois apresentadores.',
      },
      {
        id: 'm-2',
        role: 'assistant',
        data: {
          kicker: 'DESAFIO DE ESTÚDIO · 60 SEGUNDOS',
          title: 'EU DUVIDO — DESAFIO DAS SELEÇÕES',
          category: 'Desafio',
          tone: 'Divertido',
          duration: '60 segundos',
          provocation:
            '“Eu duvido que você consiga citar 8 seleções que já disputaram uma Copa do Mundo Feminina em apenas 60 segundos!”',
          sections: [
            {
              heading: 'Regras',
              items: [
                'Dois participantes.',
                'Um minuto no cronômetro.',
                'Não pode repetir respostas.',
                'Cada resposta válida vale um ponto.',
              ],
            },
            {
              heading: 'Sugestão de ritmo',
              items: [
                'Comece com contagem regressiva de 3 segundos e trilha vibrante.',
                'Se um apresentador travar por mais de 4 segundos, o outro pode roubar a vez.',
              ],
            },
          ],
          tip: 'Dica de produção: exiba os escudos ou nomes validados em uma lista lateral para engajar quem assiste.',
        },
      },
    ],
  },
  {
    id: 'conv-2',
    title: 'Perguntas de debate pré-jogo Brasil 2027',
    date: 'Ontem · 19:20',
    category: 'Debate',
    preview:
      'Quero 4 perguntas afiadas para abrir o debate pré-jogo sobre o Brasil jogando em casa.',
    messages: [
      {
        id: 'm-21',
        role: 'user',
        text: 'Quero 4 perguntas afiadas para abrir o debate pré-jogo sobre o Brasil jogando em casa.',
      },
      {
        id: 'm-22',
        role: 'assistant',
        data: {
          kicker: 'PAUTA PRÉ-JOGO · DEBATE DE BANCADA',
          title: 'BRASIL 2027: O PESO E A FORÇA DE JOGAR EM CASA',
          category: 'Debate',
          tone: 'Provocativo',
          duration: '5 a 7 minutos',
          provocation:
            '“Jogar uma Copa Feminina diante de estádios lotados no Brasil é o maior empurrão da história ou o teste emocional mais difícil da geração?”',
          sections: [
            {
              heading: 'Perguntas principais',
              items: [
                'Qual ajuste tático é indispensável para o Brasil controlar os primeiros 15 minutos da estreia?',
                'A energia da arquibancada favorece um jogo mais vertical ou mais cadenciado?',
                'Qual jogadora tem o perfil mental ideal para chamar a responsabilidade quando o jogo apertar?',
                'Quem chega mais preparada para calar um estádio brasileiro no mata-mata?',
              ],
            },
          ],
          tip: 'Dica de condução: peça para cada comentarista escolher uma palavra-chave antes de desenvolver a resposta.',
        },
      },
    ],
  },
  {
    id: 'conv-3',
    title: 'Quiz interativo para o intervalo',
    date: '06 dez · 15:42',
    category: 'Quiz',
    preview:
      'Monte um quiz rápido com 3 perguntas curiosas sobre a Copa do Mundo Feminina.',
    messages: [
      {
        id: 'm-31',
        role: 'user',
        text: 'Monte um quiz rápido com 3 perguntas curiosas sobre a Copa do Mundo Feminina.',
      },
      {
        id: 'm-32',
        role: 'assistant',
        data: {
          kicker: 'QUIZ DA COPA · INTERVALO',
          title: 'TRIVIA RELÂMPAGO — RUMO AO BRASIL 2027',
          category: 'Quiz',
          tone: 'Competitivo',
          duration: '3 minutos',
          provocation:
            '“Três perguntas rápidas no intervalo: quem acertar todas leva o título simbólico de especialista da rodada!”',
          sections: [
            {
              heading: 'Rodada de perguntas',
              items: [
                '1. Em que ano aconteceu a primeira Copa do Mundo Feminina oficial? → 1991 (China).',
                '2. Quantas seleções passaram a disputar a fase final a partir de 2023? → 32 seleções.',
                '3. Qual edição inaugura a Copa Feminina na América do Sul? → Brasil 2027.',
              ],
            },
          ],
          tip: 'Dica visual: solte um cronômetro de 10 segundos por pergunta antes de revelar a resposta.',
        },
      },
    ],
  },
];
