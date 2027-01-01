const grid = '<defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#adccc1" stroke-width="1.2"/></pattern></defs><rect width="264" height="144" fill="url(#grid)"/>';

// Unit length is the same along both axes. The two endpoints (-1,-1)
// and (3,1) are measured from (96,72) in 24 px steps.
const figures = {
  slope: '<svg viewBox="0 0 264 144">' + grid +
    '<path d="M96 136V5M5 72H259M92 11L96 5L100 11M253 68L259 72L253 76M92 48H100M120 68V76" fill="none" stroke="#173d39" stroke-width="1.8"/>' +
    '<path d="M8 128L248 8" stroke="#126451" stroke-width="3"/>' +
    '<g fill="#f7c45c" stroke="#173d39" stroke-width="2"><circle cx="72" cy="96" r="5"/><circle cx="168" cy="48" r="5"/></g>' +
    '<g fill="#173d39" font-size="15"><text x="83" y="88">0</text><text x="116" y="89">1</text><text x="82" y="53">1</text><text x="246" y="63">x</text><text x="104" y="14">y</text></g></svg>',
  midline: '<svg viewBox="0 0 240 132">' +
    '<path d="M20 114L142 20L214 114Z" fill="#eef5ee" stroke="#163e3d" stroke-width="2.5"/>' +
    '<path d="M81 67L142 20L178 67Z" fill="#ffde92" stroke="#126451" stroke-width="2.5"/>' +
    '<g fill="#173d39" font-size="16"><text x="6" y="126">A</text><text x="218" y="126">B</text><text x="137" y="15">C</text><text x="63" y="63">D</text><text x="184" y="67">E</text></g></svg>',
  axis: '<svg class="axis" viewBox="0 0 280 68">' +
    '<path d="M12 34H268M260 28L268 34L260 40M50 28V40M140 28V40M230 28V40" fill="none" stroke="#163e3d" stroke-width="2"/>' +
    '<circle cx="104" cy="34" r="5" fill="#126451"/><g fill="#163e3d" text-anchor="middle" font-size="17"><text x="50" y="58">−1</text><text x="140" y="58">0</text><text x="230" y="58">1</text><text x="104" y="20">a</text></g></svg>'
};

export function diagram(id, explain = false) {
  if (id === 'triangle') {
    const height = '<path d="M144 120H192V48" stroke="#9a5015" stroke-width="2.4" stroke-dasharray="5 3" fill="none"/>' +
      '<path d="M180 120V108H192" fill="none" stroke="#9a5015" stroke-width="2"/>';
    return '<svg viewBox="0 0 240 144" role="img" aria-label="Основание занимает четыре клетки. Верхняя вершина на три клетки выше основания и на две правее его конца.">' + grid +
      '<path d="M48 120H144L192 48Z" stroke="#126451" stroke-width="3" fill="#10755c26"/>' +
      (explain ? height : '') + '</svg>';
  }
  return id ? figures[id].replace('<svg ', '<svg aria-hidden="true" ') : '';
}

// Only the completed report shows capacity and the five unseated passengers.
export function busExperiment(raw) {
  const count = Math.min(8, Math.max(5, Math.floor(Number(raw.replace(',', '.')) || 6)));
  const box = document.createElement('div');
  box.className = 'experiment';
  box.innerHTML = '<label>Число автобусов <strong></strong><input aria-label="Число автобусов" type="range" min="5" max="8" step="1"></label>' +
    '<svg viewBox="0 0 336 43" aria-hidden="true"><rect x="0" y="6" width="336" height="18" rx="4" fill="#d8e7df"/><g></g>' +
    '<path d="M259.5 0V29" stroke="#87340b" stroke-width="2"/><text x="259.5" y="42" fill="#87340b" font-size="13" text-anchor="middle">173 человека</text></svg><output></output>';
  const slider = box.querySelector('input');
  slider.value = count;
  slider.oninput = () => {
    const n = Number(slider.value);
    const spare = 28 * n - 173;
    box.querySelector('strong').textContent = n;
    box.querySelector('g').innerHTML = Array.from({length:n}, (_,i) =>
      '<rect x="' + i*42 + '" y="6" width="41" height="18" rx="3" fill="#126451"/>').join('');
    box.querySelector('output').textContent = (28 * n) + ' мест. ' + (spare < 0 ?
      'Не хватает мест для ' + Math.abs(spare) + ' пассажиров.' : 'Свободных мест — ' + spare + '.');
  };
  slider.oninput();
  return box;
}
