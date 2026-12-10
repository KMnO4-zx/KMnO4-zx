(() => {
  'use strict';

  // Each alternative pairs English and Chinese phrasing with its relative weight.
  // The two languages share facts
  // and rubrics, while their token boundaries follow their own wording.
  const briefs = [
    {
      title: ['Research', '研究方向'],
      brief: ['Introduce your role and name two research interests.', '介绍你的身份，并写出两个研究方向。'],
      slots: [
        [
          ['As an open-source developer,', '作为开源开发者，', 6],
          ['In my open-source work,', '做开源时，', 3],
          ['Alongside my open-source contributions,', '平时做开源，', 2],
        ], [
          ['I build tools', '我写工具', 6],
          ['I write software', '我做工具', 4],
          ['I develop tools', '我做一些工具', 3],
        ], [
          ['for language models.', '，方便大家动手用大模型。', 5],
          ['for working with LLMs.', '，帮大家跑通大模型实验。', 3],
          ['for people working with LLMs.', '，方便别人复现大模型实验。', 1],
        ], [
          ['As a researcher,', '眼下，', 5],
          ['In my research,', '这段时间，', 4],
          ['These days,', '最近，', 3],
        ], [
          ['I focus on', '我主要研究', 5],
          ['I study', '我在研究', 4],
          ['I’m interested in', '我最关心的是', 2],
        ], [
          ['Agentic RL', 'Agentic RL', 8],
          ['reinforcement learning for agents', '智能体强化学习', 4],
          ['agent reinforcement learning', '语言智能体的强化学习', 1],
        ], [
          ['and LLM post-training.', '和大模型后训练。', 7],
          ['alongside language-model post-training.', '，还有语言模型的后训练。', 3],
          ['in agentic systems.', '在智能体系统中的应用。', 2],
        ],
      ],
      checks: [
        { label: ['Open-source work and research', '开源与研究'], matches: [/open.source|开源/i, /research|study|研究/i] },
        { label: ['Agent RL and post-training', '智能体强化学习与后训练'], matches: [/Agentic RL|reinforcement learning|强化学习/i, /post-training|后训练/i] },
      ],
    },
    {
      title: ['Current work', '现在的工作'],
      brief: ['Name your university and lab, then describe your community work.', '说说你现在的学校和实验室，以及你做的社区工作。'],
      slots: [
        [
          ['I’m pursuing', '目前，', 6],
          ['I’m working toward', '现在，', 2],
          ['I’m studying for', '这段时间，', 3],
        ], [
          ['a PhD at Xidian University.', '我在西安电子科技大学读博。', 7],
          ['my PhD at Xidian University.', '我在西安电子科技大学攻读博士学位。', 3],
          ['a doctorate at Xidian University.', '我是西安电子科技大学的博士生。', 2],
        ], [
          ['At Emotion Machine Lab,', '在 Emotion Machine Lab，', 6],
          ['As a researcher at Emotion Machine Lab,', '作为 Emotion Machine Lab 的研究员，', 4],
          ['In my work at Emotion Machine Lab,', '在 Emotion Machine Lab 工作时，', 2],
        ], [
          ['I study', '我研究', 5],
          ['I investigate', '我关注', 3],
          ['I work on', '我主要做', 4],
          ['I explore', '我目前研究', 0.5],
          ['My research focuses on', '我的研究聚焦于', 0.5],
        ], [
          ['agentic systems.', '智能体系统。', 6],
          ['language agents.', '语言智能体。', 3],
          ['LLM post-training.', '大模型后训练。', 3],
        ], [
          ['I also spend time', '我也做', 5],
          ['Part of my week goes into', '我也花时间做', 2],
          ['My work also includes', '此外，我还参与', 3],
        ], [
          ['supporting developers and running community programs.', '开发者增长和社区运营。', 7],
          ['supporting open-source developers.', '开源开发者社区的运营。', 2],
          ['training language agents.', '语言智能体训练。', 3],
        ],
      ],
      checks: [
        { label: ['University and lab', '学校与实验室'], matches: [/Xidian University|西安电子科技大学/i, /Emotion Machine Lab/i] },
        { label: ['Community work', '社区工作'], matches: [/community|supporting open-source developers|社区/i] },
      ],
    },
    {
      title: ['Open source', '开源项目'],
      brief: ['Name three projects you help build and give the combined GitHub star count across your work.', '举出三个你参与的项目，并写出所有项目累计的 GitHub star 数。'],
      slots: [
        [
          ['I help maintain', '我参与维护', 6],
          ['I contribute to', '我参与建设', 5],
          ['I work on', '我做的项目包括', 3],
        ], [
          ['Happy-LLM, self-llm', 'Happy-LLM、self-llm', 8],
          ['self-llm, Happy-LLM', 'self-llm、Happy-LLM', 3],
          ['repositories such as Happy-LLM, self-llm', 'Happy-LLM 和 self-llm', 2],
          ['open-source projects like Happy-LLM, self-llm', 'self-llm 与 Happy-LLM', 0.5],
        ], [
          [', and agentic-rl-lab.', '，以及 agentic-rl-lab。', 7],
          [', and the agentic-rl-lab project.', '，还有 agentic-rl-lab。', 4],
          [', and other projects.', '等开源项目。', 2],
        ], [
          ['Across my open-source projects,', '把我参与的开源项目加在一起，', 6],
          ['Across the projects I help maintain,', '算上我参与维护的所有项目，', 5],
          ['Across the projects I contribute to,', '我参与建设和维护的开源项目', 2],
        ], [
          ['the total is', '累计获得了', 7],
          ['the combined count is', '一共获得了', 3],
          ['the tally stands at', '累计已有', 2],
        ], [
          ['100,000+ GitHub stars.', '100,000+ GitHub stars。', 8],
          ['at least 100,000 stars on GitHub.', '至少 100,000 个 GitHub stars。', 2],
          ['100,000+ stars on GitHub.', '超过 100,000 个 GitHub stars。', 3],
        ],
      ],
      checks: [
        { label: ['Names three projects', '提到三个项目'], matches: [/Happy-LLM/i, /self-llm/i, /agentic-rl-lab/i] },
        { label: ['Combined star count', '累计 star 数'], matches: [/100,000/i, /GitHub/i, /stars/i, /total|across|counting|累计|所有|加在一起|一共/i] },
      ],
    },
    {
      title: ['Earlier work', '过往经历'],
      brief: ['Name two earlier research teams and where your first-author paper appeared.', '写出此前工作的两个研究团队，以及一作论文的发表场合。'],
      slots: [
        [
          ['Earlier,', '此前，', 6],
          ['Before my current roles,', '在现在这份工作之前，', 4],
          ['In previous work,', '之前做研究时，', 2],
        ], [
          ['I was a research assistant', '我在', 7],
          ['I worked as a research assistant', '我曾在', 4],
          ['I did research', '我也在', 2],
          ['I conducted research', '我当时在', 0.25],
          ['I spent time as a research assistant', '那时我在', 0.25],
        ], [
          ['at Westlake University’s AGI Lab', '西湖大学 AGI Lab', 5],
          ['in the AGI Lab at Westlake University', '西湖大学的 AGI Lab', 4],
          ['at the AGI Lab of Westlake University', '西湖大学 AGI Lab', 2],
        ], [
          ['and at Yunqi Academy of Engineering.', '和云栖工程研究院担任过研究助理。', 7],
          ['and also at Yunqi Academy of Engineering.', '、云栖工程研究院做过研究助理。', 3],
          ['on multimodal model safety.', '做过研究助理，研究多模态模型安全。', 2],
        ], [
          ['My first-author paper,', '我的一作论文', 6],
          ['A paper I first-authored,', '我以一作身份发表的论文', 3],
          ['My paper as first author,', '我担任第一作者的论文', 3],
        ], [
          ['Hard to Read, Easy to Jailbreak,', '《Hard to Read, Easy to Jailbreak》', 1],
        ], [
          ['appeared in', '发表于', 6],
          ['was published in', '收录于', 4],
          ['came out in', '发表在', 3],
        ], [
          ['Findings of ACL 2026.', 'Findings of ACL 2026。', 1],
        ],
      ],
      checks: [
        { label: ['Westlake and Yunqi', '西湖与云栖'], matches: [/Westlake University|西湖大学/i, /Yunqi Academy|云栖工程研究院/i] },
        { label: ['First author and venue', '一作与发表场合'], matches: [/first.author|一作|第一作者/i, /Findings of ACL 2026/i] },
      ],
    },
  ];

  const defaultSeed = 195;
  // These lexical units anchor the weighted phrase choices. The policy can emit
  // them as smaller pieces, carrying the original whitespace into the next token.
  const pieces = /\s*(?:\p{Script=Han}+|[A-Za-z0-9]+(?:[-’',][A-Za-z0-9]+)*(?:\+)?|[^\s])/gu;
  const chineseWords = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;

  function tokenize(text) {
    const tokens = [];
    for (const [piece] of text.matchAll(pieces)) {
      if (!/\p{Script=Han}/u.test(piece)) {
        tokens.push(piece);
        continue;
      }
      const word = piece.trimStart();
      const segments = chineseWords ? Array.from(chineseWords.segment(word), part => part.segment) : Array.from(word);
      segments[0] = piece.slice(0, piece.length - word.length) + segments[0];
      tokens.push(...segments);
    }
    return tokens;
  }

  function randomSource(seed) {
    let state = seed;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let bits = Math.imul(state ^ (state >>> 15), state | 1);
      bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
      return ((bits ^ (bits >>> 14)) >>> 0) / 0x100000000;
    };
  }

  function distribution(weights) {
    const total = [...weights.values()].reduce((sum, weight) => sum + weight, 0);
    return Array.from(weights, ([token, weight]) => {
      const p = weight / total;
      return { token, p, logp: Math.log(p) };
    }).sort((left, right) => right.p - left.p);
  }

  function draw(candidates, random) {
    let threshold = random();
    return candidates.find(({p}) => (threshold -= p) < 0) || candidates[candidates.length - 1];
  }

  // Preserve the original slot draws, including their RNG consumption on
  // forced words. Token segmentation uses an entirely separate random stream.
  function chooseWording(alternatives, random) {
    let remaining = alternatives;
    for (let at = 0; at < remaining[0].words.length; at++) {
      const weights = new Map();
      for (const {words, weight} of remaining) {
        weights.set(words[at], (weights.get(words[at]) || 0) + weight);
      }
      const selected = draw(distribution(weights), random).token;
      remaining = remaining.filter(({words}) => words[at] === selected);
    }
    return remaining[0];
  }

  // The local tokenizer can emit a whole lexical unit or shorter pieces.
  // CJK pieces may also cross a word boundary within an uninterrupted Han run.
  function nextPieces(phrase, offset) {
    const end = phrase.ends.find(boundary => boundary > offset);
    const whole = phrase.text.slice(offset, end);
    const word = whole.trimStart();
    const space = whole.slice(0, whole.length - word.length);
    const cuts = new Set();
    const add = length => {
      if (length > 0 && length < word.length) cuts.add(space + word.slice(0, length));
    };
    let wholeShare;
    const han = /^\p{Script=Han}+$/u.test(word);
    if (han) {
      for (let n = 1; n < word.length; n++) add(n);
      const adjacent = phrase.text.slice(end).match(/^\p{Script=Han}+/u)?.[0] || '';
      for (let n = 1; n <= Math.min(adjacent.length, 8 - word.length); n++) {
        cuts.add(whole + adjacent.slice(0, n));
      }
      wholeShare = word.length === 1 ? .92 : .46;
    } else if (/[A-Za-z0-9]/.test(word)) {
      const suffix = word.match(/(?:training|source|ware|ship|ments?|ing|tions?|ers?|ed|ly|s)$/i);
      const prefix = word.match(/^(?:multi|post|open|first|pre|re)/i);
      const join = word.search(/[-’',]|(?<=[a-z])(?=[A-Z])/);
      if (join > 0) add(join);
      if (suffix && suffix.index >= 2) add(suffix.index);
      if (prefix) add(prefix[0].length);
      add(Math.ceil(word.length / 2));
      add(Math.min(3, word.length - 1));
      add(1);
      for (let n = 2; n <= Math.min(10, word.length - 1); n++) add(n);
      wholeShare = word.length <= 3 ? .80 : word.length >= 8 ? .55 : .66;
    }
    const pieces = [...cuts];
    if (!pieces.length) return [{ token: whole, p: 1 }];
    const ranks = pieces.map((token, i) => {
      const rank = 6 / (i + 1);
      // Merging into the next Han word is possible but less common than
      // splitting a compound at one of its own characters.
      return han && token.length > whole.length && word.length > 1 ? rank / 5 : rank;
    });
    const sum = ranks.reduce((total, rank) => total + rank, 0);
    return [{ token: whole, p: wholeShare }, ...pieces.map((token, i) => ({
      token, p: (1 - wholeShare) * ranks[i] / sum
    }))];
  }

  function sampleSlot(alternatives, wordingRandom, pieceRandom) {
    const wording = chooseWording(alternatives, wordingRandom);
    let possible = alternatives.map(phrase => ({ phrase, mass: phrase.weight }));
    const steps = [];
    let offset = 0;
    while (offset < wording.text.length) {
      const weights = new Map();
      const predictions = possible.map(({phrase, mass}) => {
        const pieces = nextPieces(phrase, offset);
        for (const {token, p} of pieces) {
          weights.set(token, (weights.get(token) || 0) + mass * p);
        }
        return { phrase, mass, pieces };
      });
      const chosen = predictions.find(state => state.phrase === wording);
      const {token} = draw(chosen.pieces, pieceRandom);
      const startsWord = offset === 0 || wording.ends.includes(offset);
      const wordAligned = startsWord && wording.ends.includes(offset + token.length);
      steps.push({ token, candidates: distribution(weights), wordAligned });
      // A prefix can occur under multiple wordings with different segmentation
      // probabilities. Bayes' rule carries those likelihoods to the next draw.
      possible = [];
      for (const {phrase, mass, pieces} of predictions) {
        const match = pieces.find(piece => piece.token === token);
        if (match) possible.push({ phrase, mass: mass * match.p / weights.get(token) });
      }
      offset += token.length;
    }
    return steps;
  }

  // In English a slot normally starts on a word boundary. In Chinese, Latin
  // terms get a separating space where they meet Chinese text.
  function separator(before, next, lang) {
    if (!before || /^[\p{P}\p{S}]/u.test(next)) return '';
    if (lang === 'en') return ' ';
    const latin = /[A-Za-z0-9+]/;
    const word = /[A-Za-z0-9+\p{Script=Han}]/u;
    const previous = before.slice(-1);
    if (word.test(previous) && word.test(next[0]) && (latin.test(previous) || latin.test(next[0]))) return ' ';
    return '';
  }

  const grammars = new Map();
  function grammar(lang) {
    if (!grammars.has(lang)) {
      const i = lang === 'zh' ? 1 : 0;
      grammars.set(lang, briefs.map(brief => brief.slots.map(rows =>
        rows.map(row => ({
          weight: row[2],
          tokens: tokenize(row[i]),
        }))
      )));
    }
    return grammars.get(lang);
  }

  function createBatch(seed = defaultSeed, language = 'en') {
    const lang = language.startsWith('zh') ? 'zh' : 'en';
    const label = lang === 'zh' ? 1 : 0;
    const plans = grammar(lang);
    const trajectories = briefs.map((brief, i) => {
      const laneSeed = (seed >>> 0) + Math.imul(i, 0x9e3779b9);
      const wordingRandom = randomSource(laneSeed);
      const pieceRandom = randomSource(laneSeed ^ 0x85ebca6b);
      const steps = [];
      for (const choices of plans[i]) {
        const previous = steps.length ? steps[steps.length - 1].token : '';
        const alternatives = choices.map(({weight, tokens}) => {
          const words = [separator(previous, tokens[0], lang) + tokens[0], ...tokens.slice(1)];
          let end = 0;
          const ends = words.map(word => (end += word.length));
          return {weight, words, ends, text: words.join('')};
        });
        steps.push(...sampleSlot(alternatives, wordingRandom, pieceRandom));
      }
      const text = steps.map(step => step.token).join('');
      const criteria = brief.checks.map(rule => rule.label[label]);
      return { title: brief.title[label], brief: brief.brief[label], criteria, text, steps };
    });
    return { seed: seed >>> 0, lang, trajectories, maxSteps: Math.max(...trajectories.map(t => t.steps.length)) };
  }

  function evaluate(index, text, language) {
    const label = language.startsWith('zh') ? 1 : 0;
    const checks = briefs[index].checks.map(rule => ({
      label: rule.label[label], pass: rule.matches.every(pattern => pattern.test(text))
    }));
    return { checks, reward: checks.filter(check => check.pass).length / checks.length };
  }

  window.RolloutModel = { createBatch, defaultSeed, evaluate };
})();
