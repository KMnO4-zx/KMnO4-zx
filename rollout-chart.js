/* A compact categorical distribution for one step of one rollout. */
(() => {
  'use strict';

  const limit = 32;
  const labels = {
    en: {
      lane: 'Rollout', waiting: 'Sampling…', selected: 'Sampled', distribution: 'Next-token probabilities', peak: 'Tallest bar', rank: 'Rank',
      subset: total => `Top ${limit} of ${total}, arranged by token`, extra: rank => `Extra sampled candidate, rank ${rank}`
    },
    zh: {
      lane: '轨迹', waiting: '采样中…', selected: '已采样', distribution: '下一词元概率', peak: '最高柱', rank: '排名',
      subset: total => `共 ${total} 个候选，按词元顺序绘制概率最高的 ${limit} 个`, extra: rank => `额外显示的采样词元，概率排名第 ${rank}`
    }
  };

  const stylesheet = `
    .token-glyph-host { container-type: inline-size; min-width: 0; }
    .token-glyph {
      --tg-color: var(--lane-color, var(--chart-selected, #ac472d));
      display: grid; grid-template-columns: 2.8rem minmax(0, 1fr); gap: .65rem;
      align-items: center; min-height: 70px; padding: .28rem .1rem;
      color: var(--folio-ink, #193933); font-family: var(--mono, monospace); font-variant-numeric: tabular-nums;
    }
    .token-glyph[data-lane="B"] { --tg-color: var(--lane-color, #276b64); }
    .token-glyph[data-lane="C"] { --tg-color: var(--lane-color, #70558c); }
    .token-glyph[data-lane="D"] { --tg-color: var(--lane-color, #805f21); }
    body.xmas .token-glyph[data-lane="B"] { --tg-color: var(--lane-color, #9bd5bd); }
    body.xmas .token-glyph[data-lane="C"] { --tg-color: var(--lane-color, #d3b8e8); }
    body.xmas .token-glyph[data-lane="D"] { --tg-color: var(--lane-color, #eed08b); }
    .tg-id { display: grid; gap: .25rem; justify-items: start; align-content: center; color: var(--tg-color); }
    .tg-letter { font: italic 500 1.35rem/.9 var(--serif, Georgia, serif); }
    .tg-lane { font: 500 .59rem/1 var(--mono, monospace); color: var(--folio-muted, #4f675f); }
    .tg-body { min-width: 0; position: relative; }
    .tg-plot { display: flex; align-items: stretch; position: relative; height: 35px; --tg-ink: min(82%, 8px);
      border-bottom: 1px solid var(--folio-rule, #becdc1); }
    .tg-hit { flex: 1 1 0; min-width: 0; position: relative; display: flex; align-items: flex-end; justify-content: center;
      appearance: none; border: 0; cursor: pointer; margin: 0; padding: 0; background: transparent; }
    .tg-hit:focus-visible { outline: 1px solid var(--tg-color); outline-offset: 0; background: var(--folio-rule-soft, #d9e0d4); }
    .tg-hit { --tg-stroke: color-mix(in srgb, var(--tg-color) 48%, var(--folio-rule, #becdc1)); }
    .tg-hit:has([data-sampled]) { --tg-stroke: var(--tg-color); }
    .tg-hit[data-positive]::after { content: ''; position: absolute; bottom: -1px; left: 50%; transform: translateX(-50%);
      height: 1px; width: var(--tg-ink); background: var(--tg-stroke); pointer-events: none; }
    .tg-hit[data-extra] { margin-inline-start: 3px; }
    .tg-hit[data-extra]::before { content: ''; position: absolute; inset-inline-start: -2px; bottom: 0; height: 100%;
      border-inline-start: 1px dotted var(--folio-rule, #becdc1); pointer-events: none; }
    .tg-bar { flex: none; display: block; width: var(--tg-ink); height: 100%; border-radius: 1px 1px 0 0; pointer-events: none;
      background: var(--tg-stroke);
      transform: scaleY(var(--tg-height)); transform-origin: center bottom; transition: transform 160ms ease-out; }
    .tg-bar[data-sampled] { background: var(--tg-color); }
    .tg-hit:hover .tg-bar, .tg-hit:focus-visible .tg-bar { background: var(--folio-ink, #193933); }
    .tg-hit:hover .tg-bar[data-sampled], .tg-hit:focus-visible .tg-bar[data-sampled] { background: var(--tg-color); }
    .tg-readout { display: flex; gap: .45rem; justify-content: flex-end; align-items: baseline; min-width: 0; height: 1.3rem; padding-top: .27rem;
      font: 500 .73rem/1.2 var(--mono, monospace); color: var(--folio-muted, #4f675f); }
    .tg-token { flex: 0 1 auto; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; color: var(--tg-color); font: inherit; }
    .tg-readout > span { flex-shrink: 0; white-space: nowrap; }
    .tg-extra { font-size: .93em; }
    .tg-extra[hidden] { display: none; }
    @container (max-width: 220px) {
      .token-glyph { grid-template-columns: 1.85rem minmax(0, 1fr); grid-template-rows: 29px 29px;
        align-content: center; gap: 2px .38rem; }
      .tg-body { display: contents; }
      .tg-id { grid-area: 1 / 1; gap: 1px; }
      .tg-letter { font-size: 1.18rem; }
      .tg-plot { grid-area: 1 / 2; height: 29px; --tg-ink: min(84%, 5px); }
      .tg-readout { grid-area: 2 / 1 / 3 / -1; display: grid; align-self: stretch; align-content: start;
        grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: repeat(2, 1fr); gap: 1px .25rem;
        padding: 0; height: auto; font-size: .64rem; line-height: 1.25; text-align: end; }
      .tg-token { grid-area: 1 / 1 / 2 / -1; font-size: .7rem; }
      .tg-probability { grid-area: 2 / 1 / 3 / -1; }
      .tg-readout:has(.tg-extra:not([hidden])) .tg-probability { grid-column-end: 2; }
      .tg-extra { grid-area: 2 / 2; font-size: inherit; }
    }
    @media (prefers-reduced-motion: reduce) { .tg-bar { transition: none; } }
  `;

  function add(parent, tag, className) {
    const node = document.createElement(tag);
    node.className = className;
    parent.appendChild(node);
    return node;
  }

  function displayToken(token) {
    return '“' + (token.trim() || token.replace(/ /g, '␣').replace(/\t/g, '⇥').replace(/\n/g, '↵')) + '”';
  }

  function formatP(p) {
    return p > 0 && p < .01 ? p.toPrecision(2) : p.toFixed(2);
  }

  function create(container) {
    if (!document.getElementById('token-glyph-styles')) {
      const style = document.createElement('style');
      style.id = 'token-glyph-styles';
      style.textContent = stylesheet;
      document.head.appendChild(style);
    }
    container.classList.add('token-glyph-host');
    const glyph = add(container, 'div', 'token-glyph');
    glyph.setAttribute('role', 'group');
    const id = add(glyph, 'div', 'tg-id');
    id.setAttribute('aria-hidden', 'true');
    const letter = add(id, 'span', 'tg-letter');
    const laneName = add(id, 'span', 'tg-lane');
    const body = add(glyph, 'div', 'tg-body');
    const plot = add(body, 'div', 'tg-plot');
    const readout = add(body, 'div', 'tg-readout');
    const word = add(readout, 'code', 'tg-token');
    const probability = add(readout, 'span', 'tg-probability');
    const logp = add(readout, 'span', 'tg-extra');
    const columns = [];
    let values = [], sampled, hovered = -1, text = labels.en;

    function showValue() {
      const focused = columns.findIndex(({ button }) => button === document.activeElement);
      const inspected = hovered >= 0 ? hovered : focused;
      const candidate = values[inspected] || sampled;
      word.textContent = candidate ? displayToken(candidate.token) : text.waiting;
      probability.textContent = candidate ? 'p=' + formatP(candidate.p) : '';
      logp.hidden = inspected < 0 || !candidate;
      logp.textContent = candidate ? 'ln p=' + candidate.logp.toFixed(2).replace('-', '−') : '';
      readout.title = candidate ? JSON.stringify(candidate.token) + ' · p=' + candidate.p + ' · ln p=' + candidate.logp : '';
    }

    function focusColumn(index) {
      columns.forEach(({ button }, i) => { button.tabIndex = i === index ? 0 : -1; });
      columns[index].button.focus({ preventScroll: true });
    }

    function addColumn(index) {
      const button = add(plot, 'button', 'tg-hit');
      button.type = 'button';
      const bar = add(button, 'i', 'tg-bar');
      bar.setAttribute('aria-hidden', 'true');
      button.onpointerenter = () => { hovered = index; showValue(); };
      button.onpointerleave = () => { hovered = -1; showValue(); };
      button.onfocus = () => { hovered = -1; showValue(); };
      button.onblur = () => queueMicrotask(showValue);
      button.onclick = () => focusColumn(index);
      button.onkeydown = event => {
        let target = index;
        if (event.key === 'ArrowLeft') target = Math.max(0, index - 1);
        else if (event.key === 'ArrowRight') target = Math.min(columns.length - 1, index + 1);
        else if (event.key === 'Home') target = 0;
        else if (event.key === 'End') target = columns.length - 1;
        else return;
        event.preventDefault();
        hovered = -1;
        focusColumn(target);
      };
      return { button, bar };
    }

    function render({ candidates = [], token, step = 0, lane = 0, lang = 'en' }) {
      text = labels[String(lang).startsWith('zh') ? 'zh' : 'en'];
      const name = Number.isInteger(lane) ? String.fromCharCode(65 + lane) : lane;
      glyph.dataset.lane = name;
      letter.textContent = name;
      laneName.textContent = text.lane;
      // The sampler supplies its full distribution in descending probability order.
      // Pick the highest probabilities first, then give their bars token order.
      const sampledIndex = token == null ? -1 : candidates.findIndex(c => c.token === token);
      sampled = candidates[sampledIndex];
      values = candidates.slice(0, limit);
      const ranks = new Map(values.map((candidate, i) => [candidate, i + 1]));
      values.sort((a, b) => a.token < b.token ? -1 : a.token > b.token ? 1 : 0);
      const extra = sampledIndex >= limit;
      if (extra) {
        values.push(sampled);
        ranks.set(sampled, sampledIndex + 1);
      }
      const peak = candidates[0]?.p || 0;
      const title = text.lane + ' ' + name + ' · t=' + step + ' · ' + text.distribution;
      glyph.setAttribute('aria-label', title);
      const scale = [
        peak && text.peak + ' p=' + formatP(peak),
        candidates.length > limit && text.subset(candidates.length),
        extra && text.extra(sampledIndex + 1)
      ].filter(Boolean).join(' · ');
      glyph.setAttribute('aria-description', scale);
      plot.title = title + (scale ? ' · ' + scale : '');
      while (columns.length < values.length) columns.push(addColumn(columns.length));
      while (columns.length > values.length) columns.pop().button.remove();
      if (hovered >= values.length) hovered = -1;
      const focused = columns.findIndex(({ button }) => button === document.activeElement);
      const tabStop = focused >= 0 ? focused : Math.max(0, values.indexOf(sampled));
      values.forEach((candidate, index) => {
        const { button, bar } = columns[index];
        button.tabIndex = index === tabStop ? 0 : -1;
        button.dataset.token = candidate.token;
        button.dataset.p = candidate.p;
        button.dataset.logp = candidate.logp;
        button.dataset.rank = ranks.get(candidate);
        const selected = candidate === sampled;
        button.toggleAttribute('data-extra', selected && extra);
        button.toggleAttribute('data-positive', candidate.p > 0);
        const full = JSON.stringify(candidate.token) + ' · p=' + formatP(candidate.p) + ' · ln p=' + candidate.logp.toFixed(3);
        const rank = selected && extra ? text.extra(sampledIndex + 1) : text.rank + ' ' + ranks.get(candidate);
        button.title = (selected ? text.selected + ' · ' : '') + full + ' · ' + rank;
        button.setAttribute('aria-label', button.title);
        bar.style.setProperty('--tg-height', peak ? candidate.p / peak : 0);
        bar.toggleAttribute('data-sampled', selected);
      });
      showValue();
    }

    return { render };
  }

  window.TokenInspector = { create };
})();
