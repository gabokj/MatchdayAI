// Local demonstrative AI response engine — 100% frontend, zero external APIs.

const STYLE_NOTES = {
  Criativo: 'Abordagem original com gancho visual e ritmo de entretenimento.',
  Divertido: 'Tom leve, descontraído e com espaço para humor espontâneo na bancada.',
  Jornalístico: 'Recorte editorial preciso, com contexto claro e perguntas objetivas.',
  Provocativo: 'Gatilhos de opinião forte para gerar contraste imediato entre comentaristas.',
  Direto: 'Estrutura enxuta e pronta para leitura rápida no teleprompter ou ficha.',
};

export function generateChatResponse(prompt, writingStyle = 'Criativo', variant = 0) {
  const lower = prompt.toLowerCase();
  const styleTip = STYLE_NOTES[writingStyle] || STYLE_NOTES.Criativo;

  // 1. Challenge / Brincadeira / Eu Duvido
  if (
    lower.includes('brincadeira') ||
    lower.includes('desafio') ||
    lower.includes('60 segundos') ||
    lower.includes('eu duvido') ||
    lower.includes('apresentador')
  ) {
    if (variant % 2 === 0) {
      return {
        kicker: `DESAFIO DE ESTÚDIO · ESTILO ${writingStyle.toUpperCase()}`,
        title: 'EU DUVIDO — DESAFIO DAS SELEÇÕES',
        category: 'Desafio',
        tone: writingStyle,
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
            heading: 'Dinâmica sugerida',
            items: [
              'O desafiante aposta quantas seleções consegue citar antes do tempo começar.',
              'Se bater a meta, dobra a pontuação; se travar, o ponto vai para o colega de bancada.',
            ],
          },
        ],
        tip: `${styleTip} Sugestão de GC: "EU DUVIDO · 60 SEGUNDOS NA BANCADA".`,
      };
    }

    return {
      kicker: `VERSÃO ALTERNATIVA · ESTILO ${writingStyle.toUpperCase()}`,
      title: 'DESAFIO RELÂMPAGO — ESCALAÇÃO DA MEMÓRIA',
      category: 'Desafio',
      tone: writingStyle,
      duration: '60 segundos',
      provocation:
        '“Em 60 segundos, cite 6 momentos inesquecíveis ou estrelas do futebol feminino sem repetir país nem clube!”',
      sections: [
        {
          heading: 'Regras',
          items: [
            'Alternância rápida entre os dois apresentadores a cada resposta.',
            'Limite máximo de 5 segundos por turno.',
            'Quem repetir ou travar perde a rodada e paga um palpite ousado para 2027.',
          ],
        },
        {
          heading: 'Virada de entretenimento',
          items: [
            'Nos últimos 15 segundos, cada acerto vale o dobro.',
            'Audiência no chat vota em quem se saiu melhor sob pressão.',
          ],
        },
      ],
      tip: `${styleTip} Excelente para transição entre pré-jogo e abertura da transmissão.`,
    };
  }

  // 2. Debate / Pré-jogo / Pós-jogo / Perguntas
  if (
    lower.includes('debate') ||
    lower.includes('pré-jogo') ||
    lower.includes('pre-jogo') ||
    lower.includes('pós-jogo') ||
    lower.includes('pauta')
  ) {
    if (variant % 2 === 0) {
      return {
        kicker: `PAUTA DE DEBATE · ESTILO ${writingStyle.toUpperCase()}`,
        title: 'ESQUENTA BRASIL 2027 — QUEM ASSUME O PROTAGONISMO?',
        category: 'Debate',
        tone: writingStyle,
        duration: '5 a 7 minutos',
        provocation:
          '“Com a Copa do Mundo Feminina chegando ao Brasil, o fator casa transforma a Seleção em favorita natural ou amplia o nível de cobrança desde o primeiro minuto?”',
        sections: [
          {
            heading: 'Perguntas para conduzir o debate',
            items: [
              'Qual virtude tática do Brasil pode desequilibrar contra as potências europeias?',
              'O apoio da torcida lotando estádios pesa mais nos primeiros 15 minutos ou quando o jogo empata?',
              'Qual seleção adversária menos comentada pode roubar a cena em solo brasileiro?',
              'Se você pudesse escolher um único ajuste antes da estreia, qual seria?',
            ],
          },
          {
            heading: 'Contrapontos prontos para a bancada',
            items: [
              'A favor do fator casa: energia da arquibancada impulsionou campanhas históricas em 2023.',
              'Ponto de cautela: expectativas altas exigem controle emocional nos momentos de oscilação.',
            ],
          },
        ],
        tip: `${styleTip} Encerre o bloco convidando a torcida a responder no chat.`,
      };
    }

    return {
      kicker: `PAUTA ALTERNATIVA · ESTILO ${writingStyle.toUpperCase()}`,
      title: 'CHOQUE DE ESTILOS — POSSE EUROPEIA VS. VERTICALIDADE',
      category: 'Debate',
      tone: writingStyle,
      duration: '6 minutos',
      provocation:
        '“Nos gramados e no clima do Brasil em 2027, o controle de posse ainda dita as regras ou a velocidade de transição vai surpreender?”',
      sections: [
        {
          heading: 'Perguntas-chave',
          items: [
            'Como a temperatura e a umidade das sedes influenciam a pressão alta?',
            'Qual equipe consegue alternar melhor entre defender em bloco e acelerar no contra-ataque?',
            'O banco de reservas será mais decisivo do que o time titular?',
          ],
        },
      ],
      tip: `${styleTip} Use um gráfico simples de comparação para abrir a discussão.`,
    };
  }

  // 3. Quiz
  if (lower.includes('quiz') || lower.includes('trivia') || lower.includes('perguntas sobre a copa')) {
    if (variant % 2 === 0) {
      return {
        kicker: `QUIZ INTERATIVO · ESTILO ${writingStyle.toUpperCase()}`,
        title: 'QUIZ DA COPA — EDIÇÃO RUMO AO BRASIL 2027',
        category: 'Quiz',
        tone: writingStyle,
        duration: '4 minutos',
        provocation:
          '“Cinco perguntas rápidas para descobrir quem na bancada (e no chat) realmente domina a história da Copa do Mundo Feminina!”',
        sections: [
          {
            heading: 'Perguntas & Gabarito',
            items: [
              '1. Em qual país foi realizada a primeira Copa do Mundo Feminina oficial da FIFA em 1991? → China.',
              '2. Qual seleção conquistou o título mundial de 2023? → Espanha.',
              '3. A partir de qual edição o torneio passou a contar com 32 seleções? → 2023.',
              '4. Qual país recebe a primeira Copa Feminina da história na América do Sul? → Brasil (2027).',
              '5. Quantos minutos durava cada partida na edição inaugural de 1991? → 80 minutos.',
            ],
          },
        ],
        tip: `${styleTip} Dê 8 segundos no relógio para cada pergunta antes de revelar o gabarito.`,
      };
    }

    return {
      kicker: `QUIZ ALTERNATIVO · ESTILO ${writingStyle.toUpperCase()}`,
      title: 'VERDADE OU MITO — COPA FEMININA 2027',
      category: 'Quiz',
      tone: writingStyle,
      duration: '3 minutos',
      provocation:
        '“Sem múltipla escolha: apenas Verdade ou Mito em 5 segundos para testar o reflexo da bancada!”',
      sections: [
        {
          heading: 'Afirmações da rodada',
          items: [
            '1. O Brasil já disputou todas as edições da Copa do Mundo Feminina desde 1991. → VERDADE.',
            '2. A final da primeira Copa Feminina foi decidida nos pênaltis. → MITO (EUA 2x1 Noruega).',
            '3. A Copa de 2027 será a décima edição da história do torneio. → VERDADE.',
          ],
        },
      ],
      tip: `${styleTip} Peça para os apresentadores levantarem plaquinhas simultaneamente.`,
    };
  }

  // 4. Enquete / Torcedores / Social
  if (
    lower.includes('enquete') ||
    lower.includes('torcedor') ||
    lower.includes('social') ||
    lower.includes('stories') ||
    lower.includes('legenda')
  ) {
    if (variant % 2 === 0) {
      return {
        kicker: `CONTEÚDO SOCIAL · ESTILO ${writingStyle.toUpperCase()}`,
        title: 'ENQUETE AO VIVO — A ENERGIA DOS ESTÁDIOS EM 2027',
        category: 'Conteúdo social',
        tone: writingStyle,
        duration: 'Interação imediata',
        provocation:
          '“A Copa Feminina 2027 vai tomar conta do Brasil! O que mais vai arrepiar nos estádios durante o torneio?”',
        sections: [
          {
            heading: 'Opções da enquete',
            items: [
              'A) O hino nacional cantado à capela por 60 mil vozes',
              'B) A festa das torcidas visitantes nas ruas das cidades-sede',
              'C) Golaços e viradas emocionantes no mata-mata',
              'D) Nova geração de fãs indo ao estádio pela primeira vez',
            ],
          },
          {
            heading: 'Chamada para comentários',
            items: [
              '“Vote na enquete e conta aqui embaixo: qual jogo dos sonhos você quer assistir de perto em 2027?”',
            ],
          },
        ],
        tip: `${styleTip} Publique no início da transmissão e comente o resultado parcial no intervalo.`,
      };
    }

    return {
      kicker: `SOCIAL ALTERNATIVO · ESTILO ${writingStyle.toUpperCase()}`,
      title: 'DUELO DA TORCIDA — QUEM CHEGA NA FINAL?',
      category: 'Conteúdo social',
      tone: writingStyle,
      duration: 'Post rápido',
      provocation:
        '“Palpite antecipado que vale print: qual confronto você aposta para a grande decisão de 2027?”',
      sections: [
        {
          heading: 'Opções sugeridas',
          items: [
            'Brasil x Espanha — técnica e festa',
            'Brasil x Estados Unidos — clássico histórico',
            'Brasil x Inglaterra — intensidade máxima',
            'Outra surpresa (comente qual!)',
          ],
        },
      ],
      tip: `${styleTip} Incentive o público a salvar o post para conferir o palpite depois.`,
    };
  }

  // 5. Fallback creative football entertainment idea
  return {
    kicker: `IDEIA MATCHDAY AI · ESTILO ${writingStyle.toUpperCase()}`,
    title:
      variant % 2 === 0
        ? 'CONCEITO CRIATIVO — COPA DO MUNDO FEMININA 2027'
        : 'NOVA ABORDAGEM — ROTEIRO DE ENTRETENIMENTO 2027',
    category: 'Pauta criativa',
    tone: writingStyle,
    duration: '3 a 5 minutos',
    provocation: `“${prompt.trim().slice(0, 140)}${prompt.length > 140 ? '...' : ''}”`,
    sections: [
      {
        heading: 'Ângulo sugerido pelo Matchday AI',
        items: [
          'Abertura com pergunta direta para conectar o tema ao clima da Copa de 2027 no Brasil.',
          'Desenvolvimento em dois blocos rápidos: opinião da bancada + participação imediata da torcida.',
          'Fechamento com um desafio relâmpago ou enquete para manter a conversa viva após o bloco.',
        ],
      },
      {
        heading: 'Ganchos prontos para uso',
        items: [
          '“O que muda quando o futebol feminino ocupa o centro da conversa nacional?”',
          '“Qual história merece ganhar destaque antes mesmo do primeiro apito?”',
        ],
      },
    ],
    tip: `${styleTip} Você pode salvar esta estrutura na biblioteca ou transformá-la em ficha de produção.`,
  };
}

export function generateStructuredContent({ context, format, objective, tone, instructions, variant = 0 }) {
  const customHook = instructions?.trim()
    ? `Recorte solicitado: ${instructions.trim()}`
    : `Foco especial em ${context} com objetivo de ${objective.toLowerCase()}.`;

  const formatTitles = {
    Desafio: variant % 2 === 0 ? `DESAFIO EM ESTÚDIO — ${context.toUpperCase()}` : `BATE-BOLA RELÂMPAGO — ${context.toUpperCase()}`,
    Quiz: variant % 2 === 0 ? `QUIZ TEMÁTICO — ${context.toUpperCase()}` : `RODADA VERDADE OU MITO — ${context.toUpperCase()}`,
    Debate: `DEBATE DE BANCADA — ${context.toUpperCase()}`,
    'Pauta pré-jogo': `ESQUENTA PRÉ-JOGO — ${context.toUpperCase()}`,
    'Pauta pós-jogo': `LEITURA PÓS-JOGO — ${context.toUpperCase()}`,
    Enquete: `ENQUETE DA TORCIDA — ${context.toUpperCase()}`,
    'Conteúdo social': `ROTEIRO SOCIAL — ${context.toUpperCase()}`,
  };

  return {
    kicker: `${format.toUpperCase()} · TOM ${tone.toUpperCase()}`,
    title: formatTitles[format] || `${format.toUpperCase()} — ${context.toUpperCase()}`,
    category: format,
    tone,
    duration: format === 'Enquete' || format === 'Conteúdo social' ? 'Publicação rápida' : '3 a 5 minutos',
    provocation: `“Como transformar ${context.toLowerCase()} em um momento memorável para ${objective.toLowerCase()} a audiência com tom ${tone.toLowerCase()}?”`,
    sections: [
      {
        heading: 'Direcionamento criativo',
        items: [
          customHook,
          `Formato estruturado como ${format.toLowerCase()}, pensado para ritmo fluido e leitura clara.`,
          `Tom ${tone.toLowerCase()} calibrado para aproximar bancada e torcedores.`,
        ],
      },
      {
        heading: 'Roteiro em 3 passos',
        items: [
          '1. Abertura (20s): lance a provocação principal com pergunta direta para despertar curiosidade.',
          '2. Desenvolvimento (2 min): alterne argumentos rápidos, dados marcantes ou escolhas sob cronômetro.',
          '3. Interação final (40s): puxe a resposta da torcida e encerre com uma frase de impacto.',
        ],
      },
    ],
    tip: `Sugestão Matchday AI: destaque uma palavra-chave no GC da tela para reforçar o objetivo de "${objective}".`,
  };
}

export function generateChallengeResult(formatObj, values) {
  const tema = values.tema?.trim() || 'Copa do Mundo Feminina 2027';
  const participantes = values.participantes?.trim() || 'Dois apresentadores';
  const extra = values.meta || values.dificuldade || values.quantidade || values.ritmo || 'Ritmo dinâmico';

  return {
    kicker: `FICHA DE DESAFIO · ${formatObj.name.toUpperCase()}`,
    title: `${formatObj.name.toUpperCase()} — ${tema.toUpperCase()}`,
    category: 'Desafio',
    tone: 'Divertido',
    duration: formatObj.duration,
    provocation: `“Valendo ponto na bancada: vamos encarar o formato ${formatObj.name} com o tema ${tema}!”`,
    sections: [
      {
        heading: 'Configuração da dinâmica',
        items: [
          `Participantes: ${participantes}.`,
          `Duração sugerida: ${formatObj.duration}.`,
          `Parâmetro escolhido: ${extra}.`,
        ],
      },
      {
        heading: 'Regras rápidas',
        items: [
          'Apresentador líder lê o desafio em voz alta e dispara o cronômetro na tela.',
          'Respostas repetidas não pontuam e passam a vez imediatamente.',
          'Ao final do tempo, a audiência decide o destaque da rodada.',
        ],
      },
    ],
    tip: 'Pronto para ir ao ar: você pode copiar esta ficha ou salvar direto na Biblioteca.',
  };
}

export function formatResponseAsText(data) {
  const lines = [
    data.title,
    '',
    data.provocation ? `Destaque: ${data.provocation}` : '',
    '',
  ];

  (data.sections || []).forEach((sec) => {
    lines.push(`${sec.heading.toUpperCase()}:`);
    sec.items.forEach((item) => lines.push(`- ${item}`));
    lines.push('');
  });

  if (data.tip) {
    lines.push(`Observação: ${data.tip}`);
  }

  return lines.filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n').trim();
}
