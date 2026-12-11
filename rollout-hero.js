/* Four independent writing timelines share a clock so pause and replay stay in sync. */
(() => {
  'use strict';
  const studio = document.getElementById('text-studio');
  if (!studio || !window.RolloutModel || !window.TokenInspector) return;
  const root = studio.closest('.about-studio');
  const get = selector => root.querySelector(selector);
  const model = window.RolloutModel;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 740px)');
  const letters = ['A', 'B', 'C', 'D'];
  const replayInterval = 45_000;
  const ghostInterval = 160;
  const locale = () => document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  const strings = {
    en: {
      pause: 'Pause', play: 'Resume', replay: 'Replay', follow: 'Follow rollout',
      prior: 'Inspect previous token', next: 'Inspect next token',
      scored: 'scored', achieved: 'passed', average: 'Batch mean', open: 'Open',
      pending: 'Pending', score: 'Reward', passed: 'Passed', missed: 'Missing', checksPassed: 'criteria met'
    },
    zh: {
      pause: '暂停', play: '继续', replay: '重播', follow: '跟随 Rollout',
      prior: '查看上一个 token', next: '查看下一个 token',
      scored: '已评分', achieved: '已达成', average: '本批均值', open: '打开',
      pending: '待评分', score: '得分', passed: '通过', missed: '未满足', checksPassed: '项要求已满足'
    }
  };
  const sourceLinks = [
    { match: ['Happy-LLM'], url: 'https://github.com/datawhalechina/happy-llm' },
    { match: ['self-llm'], url: 'https://github.com/datawhalechina/self-llm' },
    { match: ['agentic-rl-lab'], url: 'https://github.com/datawhalechina/agentic-rl-lab' },
    { match: ['Hard to Read, Easy to Jailbreak', 'Findings of ACL 2026'], url: 'https://aclanthology.org/2026.findings-acl.983/' }
  ];
  const play = get('.play-toggle');
  const prev = get('.previous-token');
  const next = get('.next-token');
  const thread = get('.sample-thread');
  let seed = model.defaultSeed;
  let batch, lang, copy, lanes, duration;
  let elapsed = 0, since = null, timer, lineFrame;
  let running = false, visible = false, selected = 0, pinned = null;
  let inspectIndex = 0, lastCompleted = -1;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const rewardList = el('div', 'reward-list');
  const rewardCaption = get('.reward-caption');
  const rewardTotal = get('.reward-total');
  get('.reward-detail').replaceChildren(rewardList);
  const rewardRows = letters.map((letter, index) => {
    const row = el('div', 'reward-row');
    row.dataset.lane = letter;
    const heading = el('h3');
    const pick = el('button', 'reward-pick');
    pick.type = 'button';
    pick.setAttribute('aria-controls', 'rollout-' + letter);
    pick.onclick = () => {
      choose(index);
      const lane = lanes[index];
      lane.host.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth', block: 'nearest' });
      if (narrow.matches) lane.select.focus({ preventScroll: true });
    };
    const title = el('span', 'reward-title');
    const score = el('span', 'reward-score mono');
    const status = el('span', 'reward-status');
    status.setAttribute('aria-hidden', 'true');
    pick.append(el('span', 'reward-letter', letter), title, score, status);
    heading.append(pick);
    const list = el('ul', 'reward-checks');
    row.append(heading, list);
    rewardList.append(row);
    return { row, pick, title, score, status, list, checks: [] };
  });

  function prepareRewards() {
    rewardRows.forEach((view, i) => {
      const route = batch.trajectories[i];
      view.title.textContent = route.title;
      route.criteria.forEach((criterion, j) => {
        if (!view.checks[j]) {
          const item = el('li', 'reward-check');
          const mark = el('span', 'check-mark');
          mark.setAttribute('role', 'img');
          const label = el('span', 'check-label');
          item.append(mark, label);
          view.list.append(item);
          view.checks.push({ item, mark, label });
        }
        view.checks[j].label.textContent = criterion;
      });
    });
    lastCompleted = -1;
  }
  function noise(text, salt) {
    return Array.from(text, (char, i) => {
      let alphabet;
      if (/\p{Script=Han}/u.test(char)) alphabet = '云木文山川知日月石言';
      else if (/[A-Za-z]/.test(char)) alphabet = 'eanoirslcmuvxz';
      else if (/\d/.test(char)) alphabet = '0123456789';
      else return char;
      const glyph = alphabet[(salt * 3 + char.codePointAt(0) + i * 3) % alphabet.length];
      return /[A-Z]/.test(char) ? glyph.toUpperCase() : glyph;
    }).join('');
  }
  function makeLane(route, index) {
    const host = el('article', 'stream-lane');
    host.id = 'rollout-' + letters[index];
    host.style.setProperty('--row', index + 2);
    const meta = el('div', 'lane-meta');
    const select = el('button', 'lane-pick', 'Rollout ' + letters[index]);
    select.type = 'button';
    select.setAttribute('aria-label', copy.follow + ' ' + letters[index] + ' · ' + route.title);
    select.title = route.brief;
    select.onclick = () => choose(index);
    const monitor = el('button', 'mini-lane');
    monitor.type = 'button';
    const counter = el('span', 'mini-count');
    monitor.append(el('b', '', letters[index]), counter);
    monitor.setAttribute('aria-label', select.getAttribute('aria-label'));
    monitor.onclick = () => {
      choose(index);
      host.scrollIntoView({behavior: motion.matches ? 'instant' : 'smooth', block: 'start'});
    };
    const status = el('span', 'lane-state mono');
    meta.append(select, status);
    const title = el('h2', '', route.title);
    const body = el('p', 'stream-text');
    body.setAttribute('aria-hidden', 'true');
    host.append(meta, title, el('p', 'sr-only', route.text), body);

    const refs = new Map();
    for (const ref of sourceLinks) {
      const term = ref.match.find(term => route.text.includes(term));
      if (term) refs.set(route.text.indexOf(term) + term.length, {term, url: ref.url});
    }
    const words = [], links = [], times = [];
    let offset = 0, unit;
    let at = 65 + index * 18;
    route.steps.forEach(({token, candidates}, i) => {
      const word = token.trimStart();
      const space = token.slice(0, token.length - word.length);
      if (space) body.append(space);
      const punctuation = /^[.,;:!?，。；：！？、）]$/u.test(word);
      const joinsLatinWord = !space && i > 0 && /[A-Za-z0-9’'-]$/.test(route.steps[i - 1].token) && /^[A-Za-z0-9’'-]/.test(word);
      if (!unit || space || (!punctuation && !joinsLatinWord)) {
        unit = el('span', 'word-unit');
        body.append(unit);
      }
      const span = el('span', 'piece', word);
      span.dataset.word = i;
      unit.append(span);
      words.push(span);
      offset += token.length;
      const ref = refs.get(offset);
      if (ref) {
        const link = el('a', 'source-link pending', '↗');
        link.href = ref.url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.title = copy.open + ' ' + ref.term;
        link.setAttribute('aria-label', link.title);
        // The static paragraph is announced once; its source link is also exposed below.
        link.tabIndex = -1;
        unit.append(link);
        links.push({link, i});
      }
      at += (candidates.length > 1 ? 109 : 52) + (i * 13 + index * 7) % 32 + (punctuation ? 42 : 0);
      times.push(at);
    });
    for (const {link} of links) {
      const accessible = link.cloneNode(false);
      accessible.className = 'sr-source';
      accessible.textContent = link.title;
      accessible.tabIndex = 0;
      host.append(accessible);
    }
    host.addEventListener('click', event => {
      if (event.target.closest('a, button') || window.getSelection()?.toString()) return;
      const word = event.target.closest('.piece.written');
      choose(index, word ? Number(word.dataset.word) : null);
    });
    const plot = el('div', 'lane-plot');
    plot.style.setProperty('--row', index + 2);
    const inspector = window.TokenInspector.create(plot);
    function inspectPlot() {
      const drawn = lanes[index].last;
      choose(index, drawn >= 0 ? drawn : null);
    }
    plot.addEventListener('focusin', inspectPlot);
    plot.addEventListener('click', inspectPlot);
    const svgNS = 'http://www.w3.org/2000/svg';
    const group = document.createElementNS(svgNS, 'g');
    const branch = document.createElementNS(svgNS, 'path');
    const curve = document.createElementNS(svgNS, 'path');
    const point = document.createElementNS(svgNS, 'circle');
    group.dataset.lane = letters[index];
    branch.setAttribute('class', 'policy-branch');
    curve.setAttribute('class', 'token-curve');
    point.setAttribute('r', '2.2');
    group.append(branch, curve, point);
    return {host, select, status, monitor, counter, words, links, times, plot, inspector, group, branch, curve, point,
      restingStep: bestBranch(route.steps), count: 0, last: -1, ghostTick: -1, shown: null, evaluation: null};
  }

  function bestBranch(steps) {
    // At rest, connect to a readable word with a rich set of actual alternatives.
    let best = 0, largest = 0;
    steps.forEach(({token, candidates, wordAligned}, i) => {
      if (wordAligned && /[\p{L}\p{N}]{2}/u.test(token) && candidates.length > largest) {
        best = i;
        largest = candidates.length;
      }
    });
    return best;
  }

  function drawThread() {
    cancelAnimationFrame(lineFrame);
    lineFrame = requestAnimationFrame(() => {
      const frame = studio.getBoundingClientRect();
      const origin = get('.policy-symbol').getBoundingClientRect();
      const mobile = narrow.matches;
      const rootX = (mobile ? origin.right : origin.left) - frame.left;
      const rootY = origin.top + origin.height * .55 - frame.top;
      for (const lane of lanes) {
        const bounds = lane.plot.querySelector('.tg-plot').getBoundingClientRect();
        const inletX = bounds.right - frame.left + 3;
        const inletY = bounds.top + bounds.height * .65 - frame.top;
        const fan = mobile ? 9 : Math.max(16, (rootX - inletX) * .58);
        lane.branch.setAttribute('d', mobile
          ? `M ${rootX} ${rootY} C ${rootX + fan} ${rootY}, ${inletX + fan} ${inletY}, ${inletX} ${inletY}`
          : `M ${rootX} ${rootY} C ${rootX - fan} ${rootY}, ${inletX + fan} ${inletY}, ${inletX} ${inletY}`);

        const bar = lane.plot.querySelector('[data-sampled]');
        const word = lane.words[lane.last];
        lane.group.classList.toggle('has-sample', Boolean(bar && word));
        if (!bar || !word) continue;
        const rect = bar.getBoundingClientRect(), target = word.getBoundingClientRect();
        const x1 = rect.left + rect.width / 2 - frame.left, y1 = rect.bottom - frame.top;
        const x2 = target.left + target.width / 2 - frame.left, y2 = target.top - frame.top + 1;
        // Let the line leave the bar gently and arc above the paragraph on its way in.
        const span = Math.abs(x1 - x2);
        const lift = mobile ? Math.min(30, 12 + span * .08) : Math.min(87, 20 + span * .08);
        const shoulder = Math.min(19, lift * .45);
        const approachY = Math.min(y1 + shoulder, y2 - lift);
        lane.curve.setAttribute('d', `M ${x1} ${y1} C ${x1} ${y1 + shoulder}, ${x2} ${approachY}, ${x2} ${y2}`);
        lane.point.setAttribute('cx', x2);
        lane.point.setAttribute('cy', y2);
      }
    });
  }

  function paintInspector(lane, i) {
    const route = batch.trajectories[i];
    const done = lane.count === lane.words.length;
    const pending = !lane.count;
    const step = (i === selected ? pinned : null) ?? (done ? lane.restingStep : Math.max(0, lane.count - 1));
    if (i === selected) {
      inspectIndex = step;
      get('.inspect-state').textContent = 'Rollout ' + letters[i] + ' · t=' + (step + 1);
      prev.disabled = pending || step === 0;
      next.disabled = step >= lane.count - 1;
    }
    const key = (pending ? 'waiting-' : '') + step;
    if (lane.shown === key) return;
    lane.shown = key;
    lane.words[lane.last]?.classList.remove('picked');
    lane.last = pending ? -1 : step;
    if (!pending) lane.words[step].classList.add('picked');
    const sample = route.steps[step];
    lane.inspector.render({lane: i, step: step + 1, candidates: sample.candidates, token: pending ? null : sample.token, lang});
    drawThread();
  }

  function paintReward(completed) {
    if (lastCompleted === completed) return;
    lastCompleted = completed;
    let achieved = 0;
    let sum = 0;
    rewardRows.forEach((view, i) => {
      const result = lanes[i].evaluation;
      const state = !result ? 'pending' : result.reward === 1 ? 'pass' : 'miss';
      view.row.dataset.state = state;
      view.score.textContent = result ? result.reward.toFixed(2) : copy.pending;
      view.status.textContent = !result ? '·' : state === 'pass' ? '✓' : '✗';
      let description = copy.pending;
      if (result) {
        const passed = result.checks.filter(check => check.pass).length;
        description = copy.score + ' ' + view.score.textContent + ' · ' + passed + ' / ' + result.checks.length + ' ' + copy.checksPassed;
        sum += result.reward;
        if (state === 'pass') achieved++;
      }
      view.pick.setAttribute('aria-label', copy.follow + ' ' + letters[i] + ' · ' + view.title.textContent + ' · ' + description);
      view.checks.forEach(({item, mark}, j) => {
        const check = result?.checks[j];
        item.dataset.state = !check ? 'pending' : check.pass ? 'pass' : 'miss';
        mark.textContent = !check ? '·' : check.pass ? '✓' : '✗';
        mark.setAttribute('aria-label', !check ? copy.pending : check.pass ? copy.passed : copy.missed);
      });
    });
    const done = completed === lanes.length;
    rewardTotal.classList.toggle('settled', done);
    rewardTotal.textContent = done ? String(sum / lanes.length) : '—';
    rewardTotal.setAttribute('aria-label', copy.average + ' · ' + (done ? rewardTotal.textContent : copy.pending));
    rewardCaption.textContent = (done ? achieved : completed) + '/' + lanes.length + ' ' + (done ? copy.achieved : copy.scored);
  }

  function paint() {
    let completed = 0;
    lanes.forEach((lane, i) => {
      const limit = lane.words.length, old = lane.count;
      while (lane.count < limit && lane.times[lane.count] <= elapsed) lane.count++;
      if (lane.count !== old || old === 0) {
        lane.words[old]?.classList.remove('frontier');
        for (let n = old; n < lane.count; n++) {
          lane.words[n].classList.add('written');
          if (running) lane.words[n].classList.add('arriving');
        }
        lane.words[lane.count]?.classList.add('frontier');
        lane.links.forEach(({link, i}) => link.classList.toggle('pending', i >= lane.count));
      }
      const ghostTick = Math.floor(elapsed / ghostInterval + i / lanes.length);
      if (ghostTick !== lane.ghostTick) {
        lane.ghostTick = ghostTick;
        for (let n = lane.count; n < limit; n++) {
          lane.words[n].dataset.ghost = noise(lane.words[n].textContent, n + i + ghostTick);
        }
      }
      const done = lane.count === limit;
      if (done) {
        completed++;
        if (!lane.evaluation) {
          const text = batch.trajectories[i].steps.slice(0, lane.count).map(step => step.token).join('');
          lane.evaluation = model.evaluate(i, text, lang);
        }
      }
      lane.status.textContent = done ? 'r = ' + lane.evaluation.reward : lane.count + ' / ' + limit;
      lane.status.classList.toggle('complete', done);
      lane.counter.textContent = done ? '✓' : lane.count + '/' + limit;
      lane.monitor.style.setProperty('--progress', 100 * lane.count / limit + '%');
    });
    if (completed === lanes.length) running = false;
    lanes.forEach(paintInspector);
    paintReward(completed);
    const action = running ? 'pause' : completed === lanes.length ? 'replay' : 'play';
    play.dataset.action = action;
    play.textContent = copy[action];
    play.setAttribute('aria-label', copy[action]);
  }

  function capture() {
    if (since !== null) elapsed += performance.now() - since;
    since = null;
    clearTimeout(timer);
  }
  function schedule() {
    capture();
    paint();
    if (!visible || document.hidden) return;
    // The same visible-time clock covers generation and the hold on its final frame.
    if (!running) {
      if (elapsed < duration || pinned !== null || motion.matches) return;
      if (elapsed >= replayInterval) { mount(false, true); return; }
    }
    since = performance.now();
    timer = setTimeout(schedule, running ? 32 : replayInterval - elapsed);
  }
  function tint() {
    lanes.forEach((lane, i) => {
      const color = getComputedStyle(lane.host).getPropertyValue('--lane-color');
      lane.plot.style.setProperty('--lane-color', color);
      lane.group.style.color = color;
      rewardRows[i].row.style.setProperty('--lane-color', color);
    });
    get('.parallel-watch').style.setProperty('--current-lane', lanes[selected].group.style.color);
  }
  function choose(index, word = null) {
    capture();
    if (word !== null) running = false;
    selected = index;
    pinned = word;
    lanes.forEach((lane, i) => {
      lane.host.classList.toggle('chosen', i === selected);
      lane.group.classList.toggle('traced', i === selected);
      lane.select.setAttribute('aria-pressed', String(i === selected));
      lane.monitor.setAttribute('aria-pressed', String(i === selected));
      rewardRows[i].pick.setAttribute('aria-pressed', String(i === selected));
    });
    tint();
    schedule();
  }

  function mount(complete = motion.matches, autoplay = !motion.matches) {
    capture();
    lang = locale();
    copy = strings[lang];
    batch = model.createBatch(seed, lang);
    lanes = batch.trajectories.map(makeLane);
    get('.paragraphs').replaceChildren(...lanes.map(lane => lane.host));
    get('.policy-charts').replaceChildren(...lanes.map(lane => lane.plot));
    thread.replaceChildren(...lanes.map(lane => lane.group));
    const watch = get('.parallel-watch');
    watch.replaceChildren(...lanes.map(lane => lane.monitor));
    watch.hidden = false;
    watch.setAttribute('aria-label', lang === 'zh' ? '四段并行生成进度' : 'Four parallel rollouts');
    get('.analysis-rail').hidden = false;
    get('.reward-pane').hidden = false;
    get('.studio-actions').hidden = false;
    duration = Math.max(...lanes.map(lane => lane.times[lane.times.length - 1]));
    elapsed = complete ? duration : 0;
    running = autoplay && !complete;
    pinned = null;
    prepareRewards();
    prev.setAttribute('aria-label', copy.prior);
    next.setAttribute('aria-label', copy.next);
    prev.title = copy.prior;
    next.title = copy.next;
    choose(selected);
  }

  play.onclick = () => {
    capture();
    if (elapsed >= duration) { mount(false, true); return; }
    running = !running;
    if (running) pinned = null;
    schedule();
  };
  get('.resample').onclick = () => {
    seed = (seed + 1 + Math.floor(Math.random() * 0xffffffff)) >>> 0;
    mount();
  };
  prev.onclick = () => choose(selected, Math.max(0, inspectIndex - 1));
  next.onclick = () => choose(selected, Math.min(lanes[selected].count - 1, inspectIndex + 1));
  document.addEventListener('site-language-change', () => {
    if (lang !== locale()) mount(elapsed >= duration || motion.matches, running);
  });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => {
    if (motion.matches) mount(true, false);
    else schedule();
  });
  mount();
  new MutationObserver(tint).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new ResizeObserver(drawThread).observe(studio);
  document.fonts?.addEventListener('loadingdone', drawThread);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(root);
})();
