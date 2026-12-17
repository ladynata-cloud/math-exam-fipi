// The fixed card and the reviewed generator share the same prompt grammar.
// The generator is preserved byte for byte. If its grammar ever changes,
// fall back to ordinary course help instead of modelling unrelated numbers.
window.OGE_SUBSTITUTION = function (task, fmt) {
  "use strict";
  if (task.id !== "n11-q2" && task.familyId !== "func-substitution") return null;
  const match = task.prompt.replace(/−/g,"-").replace(/,/g,".").match(
    /y = (-?(?:\d+(?:\.\d+)?)?)x(?: ([+-]) (\d+))?\. Найди y при x = (-?\d+)\.$/
  );
  if (!match) return null;
  const k = match[1] === "-" ? -1 : Number(match[1] || 1);
  const b = match[2] ? Number(match[2] + match[3]) : 0;
  const x = Number(match[4]), p = k * x, y = p + b;
  if (y !== task.answer || !Number.isSafeInteger(2*y) || Math.abs(b) > 5) return null;

  const term = k === 1 ? "x" : k === -1 ? "−x" : fmt(k) + "x";
  const factor = x < 0 ? "(" + fmt(x) + ")" : fmt(x);
  const product = fmt(k) + " · " + factor;
  const op = b < 0 ? "−" : "+", opposite = b < 0 ? "+" : "−";
  const size = Math.abs(b), tail = b ? " " + op + " " + size : "";
  const last = fmt(p) + tail;
  const direction = b < 0 ? "влево" : "вправо";
  const phrase = b < 0 ? "Вычитаем " + size : "Прибавляем " + size;
  function button(action, label, disabled) {
    return '<button type="button" class="cursor-interaction" data-action="sub-' + action + '"' + (disabled ? " disabled" : "") + '>' + label + '</button>';
  }
  function pair(first, second) {
    // The correct choice should not always be on the same side.
    return (Math.abs(x + b) % 2 ? first + second : second + first);
  }
  function model(offset) {
    const radius = Math.max(3, size);
    const position = i => 150 + i * (124 / radius);
    let marks = "";
    for (let i = -radius; i <= radius; i++) {
      const pos = position(i);
      marks += '<path d="M' + pos + ' 28v10" stroke="var(--soft)" stroke-width="1.5"/>';
      // Sparse labels avoid overlaps for e.g. −12,5 on small screens.
      if (radius <= 3 || i === 0 || Math.abs(i) === radius || i % 2 === 0 && radius === 4) {
        marks += '<text x="' + pos + '" y="55" fill="currentColor" text-anchor="middle" font-size="14">' + fmt(p+i) + '</text>';
      }
    }
    const label = "Старт " + fmt(p) + ". Сейчас " + fmt(p+offset) + ". Одно деление равно единице.";
    return '<svg viewBox="0 0 300 62" role="img" aria-label="' + label + '">' +
      '<path d="M9 33H291m-6 -4l6 4-6 4" stroke="currentColor" fill="none" stroke-width="1.6"/>' + marks +
      '<path d="M150 33H' + position(offset) + '" stroke="var(--accent)" stroke-width="5"/>' +
      '<circle cx="150" cy="33" r="5" fill="var(--paper)" stroke="var(--accent)" stroke-width="2"/>' +
      '<circle cx="' + position(offset) + '" cy="33" r="6" fill="var(--neg)"/>' +
      '<text x="' + position(offset) + '" y="18" fill="var(--neg)" text-anchor="middle" font-weight="bold" font-size="16">' + fmt(p+offset) + '</text></svg>';
  }

  // All targets here are integer multiples of 1/2. Compare by cross
  // multiplication so that neither rounding nor whitespace creates credit.
  function check(raw) {
    const text = String(raw).trim().replace(/[−–—]/g,"-").replace(",",".")
      .replace(/^([+-])\s+/, "$1").replace(/^([+-]?)\./, (all,sign)=>sign+"0.")
      .replace(/\s*[/⁄]\s*/g, "/");
    const m = /^([+-]?)(\d{1,32})(?:\.(\d{1,32})|\/(\d{1,32}))?$/.exec(text);
    if (!m) throw new Error("Запиши значение y одним числом. Можно ввести десятичную дробь или дробь через /.");
    const denominator = m[4] ? BigInt(m[4]) : 10n ** BigInt((m[3] || "").length);
    if (denominator === 0n) throw new Error("На ноль делить нельзя. Проверь знаменатель.");
    const twice = (m[1] === "-" ? -2n : 2n) * BigInt(m[2] + (m[3] || ""));
    return {
      ok: twice === BigInt(2*y) * denominator,
      // Only exact half-integers can match the authored diagnostic rows.
      value: twice % denominator === 0n ? Number(twice / denominator) / 2 : NaN
    };
  }

  function begin(s, value) {
    // A number alone cannot distinguish copying x, changing the sign of b
    // and moving in the wrong direction after a correct substitution.
    s.subStep = value === undefined || !b ? "method" : "last";
    if (b && value === p && p !== x) s.subStep = "sign";
    if (b && value !== x && value !== p && value === -p + b && value !== p - b) s.subStep = "product";
    s.subMiss = false;
    s.subOffset = 0;
    s.hint = true;
    s.revealed = false;
  }
  function move(s, action) {
    let next;
    switch (action) {
      case "given": case "other": next = "method"; break;
      case "insert": next = b ? "product" : "finish"; break;
      case "multiply": case "changed": next = "sign"; break;
      case "same": case "operation": next = "line"; break;
      case "left": case "right": case "reset":
        s.subOffset = action === "reset" ? 0 : Math.max(-size, Math.min(size, s.subOffset + (action === "left" ? -1 : 1)));
        return;
      case "back":
        next = {line:"sign",sign:"product",product:"method",finish:"method"}[s.subStep] || "method";
        break;
      case "point": case "swap":
        s.subPoint = action;
        return;
      default:
        s.subMiss = true;
        return;
    }
    s.subStep = next;
    s.subOffset = 0;
    s.subMiss = false;
  }

  function steps(s) {
    let question, controls, formula = "", help = "";
    const stage = s.subStep || "method";
    switch (stage) {
      case "last":
        question = "Какая строка была у тебя перед ответом?";
        controls = button("given", "Только x = " + fmt(x)) +
          (b ? pair(button("same", last), button("changed", fmt(p) + " " + opposite + " " + size)) : "") +
          button("other", "Другая запись");
        break;
      case "product":
        formula = "y = " + product + tail;
        question = "Чему равно " + product + "?";
        controls = pair(button("multiply", fmt(p)), button("wrong-product", fmt(p ? -p : k)));
        if (s.subMiss) help = p === 0 ? "Один множитель равен нулю. Как это влияет на произведение?" :
          (p < 0 ? "Знаки множителей разные. Выбери отрицательное число." :
          "Знаки множителей одинаковые. Выбери положительное число.");
        break;
      case "sign":
        formula = "y = " + fmt(p) + " □ " + size;
        question = "Произведение равно " + fmt(p) + ". Какой знак стоит перед " + size + " в условии?";
        controls = button(b < 0 ? "operation" : "wrong-sign","−") + button(b > 0 ? "operation" : "wrong-sign","+");
        if (s.subMiss) help = "Посмотри на конец формулы " + term + tail + ". Перенеси знак вместе с числом.";
        break;
      case "line": {
        const offset = Number.isInteger(s.subOffset) && Math.abs(s.subOffset) <= size ? s.subOffset : 0;
        formula = "y = " + last;
        question = offset === b ? "Нужная точка найдена. Запиши её координату в поле y." :
          "Старт в точке " + fmt(p) + ". " + phrase + ". В какую сторону идти?";
        controls = model(offset) + button("left","← Влево на 1",offset === -size) + button("right","Вправо на 1 →",offset === size) + button("reset","На старт");
        if (offset * b < 0) help = "Ты в точке " + fmt(p+offset) + ". " + phrase + ", поэтому от старта нужно идти " + direction + ". Вернись на старт.";
        else if (offset && offset !== b) help = "Направление верное. Осталось пройти " + Math.abs(b-offset) + " ед.";
        break;
      }
      case "finish":
        formula = "y = " + product;
        question = "Других слагаемых нет. Вычисли произведение и запиши его в поле y.";
        controls = "";
        break;
      default:
        formula = "y = " + term + tail;
        question = "Дано x = " + fmt(x) + ". Ищем y. Подставь число вместо x в " + term + ", сохранив действие.";
        controls = pair(button("insert", product), button("add", fmt(k) + " + " + factor));
        if (s.subMiss) help = term + " можно записать как " + fmt(k) + " · x. Поставь " + factor + " вместо x.";
    }
    return '<section class="sub-steps hint" data-current-hint tabindex="-1" aria-label="Подстановка по шагам">' +
      (formula ? '<strong>' + formula + '</strong>' : '') + '<p>' + question + '</p>' +
      '<div class="sub-controls">' + controls + '</div>' +
      (help ? '<p role="status">' + help + '</p>' : '') +
      (stage !== "method" && stage !== "last" ? button("back","На шаг назад") : "") + '</section>';
  }

  function coordinates(s) {
    const point = "(" + fmt(x) + "; " + fmt(y) + ")";
    const ask = x !== y && s.subPoint !== "point";
    return '<div class="sub-coordinates after-options" tabindex="-1">' +
      (ask ? '<p>Какая точка получилась при <span class="sub-x">x = ' + fmt(x) + '</span>?</p><div class="sub-controls">' +
        pair(button("point",point),button("swap","(" + fmt(y) + "; " + fmt(x) + ")")) + '</div>' +
        (s.subPoint === "swap" ? '<p role="status">Сначала пишем x из условия, затем найденный y. Где x равен ' + fmt(x) + '?</p>' : "") :
        '<p role="status">Точка ' + point + '. Первая координата — x, вторая — y.</p>') +
      '</div>';
  }
  const prompt = '<strong class="sub-formula">y = ' + term + tail + '</strong> Найди y при x = ' + fmt(x) + '.';
  return {begin, move, steps, coordinates, prompt, check};
};
