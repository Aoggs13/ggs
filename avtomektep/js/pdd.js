/* ПДД тесті: ҚР жол жүру ережелерінің негізгі талаптарына сүйенген жаттығу сұрақтары */
'use strict';
G.pdd = (() => {
  const EXAM_COUNT = 20, PASS = 16, MINUTES = 20;

  /* ---------- белгілер ---------- */
  const svg = (inner) => '<svg viewBox="0 0 120 120" role="img" aria-label="Жол белгісі">' + inner + '</svg>';
  const round = (fill, stroke, inner) => svg('<circle cx="60" cy="60" r="52" fill="' + fill + '" stroke="' + stroke + '" stroke-width="11"/>' + inner);
  const txt = (t, y, size, fill) => '<text x="60" y="' + y + '" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-weight="700" font-size="' + size + '" fill="' + fill + '">' + t + '</text>';
  const SIGNS = {
    limit40: () => round('#fff', '#d5232b', txt('40', 78, 50, '#111')),
    stop: () => svg('<polygon points="40,6 80,6 114,40 114,80 80,114 40,114 6,80 6,40" fill="#d5232b" stroke="#fff" stroke-width="4"/>' + txt('STOP', 72, 34, '#fff')),
    yield: () => svg('<polygon points="6,14 114,14 60,108" fill="#fff" stroke="#d5232b" stroke-width="11" stroke-linejoin="round"/>'),
    main: () => svg('<rect x="24" y="24" width="72" height="72" transform="rotate(45 60 60)" fill="#fff" stroke="#222" stroke-width="2"/><rect x="36" y="36" width="48" height="48" transform="rotate(45 60 60)" fill="#ffc400"/>'),
    noentry: () => svg('<circle cx="60" cy="60" r="56" fill="#d5232b"/><rect x="22" y="49" width="76" height="22" fill="#fff"/>'),
    nostop: () => round('#1762c4', '#d5232b', '<path d="M24 24L96 96M96 24L24 96" stroke="#d5232b" stroke-width="10"/>'),
    nopark: () => round('#1762c4', '#d5232b', '<path d="M24 24L96 96" stroke="#d5232b" stroke-width="10"/>'),
    cross: () => svg('<rect x="6" y="6" width="108" height="108" rx="6" fill="#1762c4"/><polygon points="60,18 104,100 16,100" fill="#fff"/><circle cx="62" cy="44" r="7" fill="#111"/><path d="M60 54l-4 20-10 18M56 74l16 18M58 58l-14 12M61 58l14 12" stroke="#111" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M30 96h60" stroke="#111" stroke-width="4" stroke-dasharray="9 6"/>'),
    oneway: () => svg('<rect x="6" y="6" width="108" height="108" rx="6" fill="#1762c4"/><path d="M60 18l30 36H73v46H47V54H30z" fill="#fff"/>'),
    straight: () => svg('<circle cx="60" cy="60" r="56" fill="#1762c4"/><path d="M60 18l24 30H69v52H51V48H36z" fill="#fff"/>'),
    warn: () => svg('<polygon points="60,10 114,106 6,106" fill="#fff" stroke="#d5232b" stroke-width="10" stroke-linejoin="round"/>' + txt('!', 94, 56, '#111')),
    round: () => svg('<circle cx="60" cy="60" r="56" fill="#1762c4"/><g fill="none" stroke="#fff" stroke-width="9"><path d="M36 74a27 27 0 0 1 8-36"/><path d="M62 33a27 27 0 0 1 25 27"/><path d="M82 77a27 27 0 0 1-36 8"/></g><g fill="#fff"><polygon points="42,26 62,32 46,48"/><polygon points="97,56 86,76 76,56"/><polygon points="45,98 34,78 56,76"/></g>')
  };

  /* ---------- қиылыс суреттері ---------- */
  const PATHS = {
    s: { straight: 'M115 150V42', left: 'M115 150V118Q115 85 82 85H46', right: 'M115 150V140Q115 118 150 115H162' },
    n: { straight: 'M85 50V158', left: 'M85 50V82Q85 115 118 115H154', right: 'M85 50V60Q85 82 50 85H38' },
    e: { straight: 'M150 85H42', left: 'M150 85H118Q85 85 85 118V154', right: 'M150 85H140Q118 85 115 50V38' },
    w: { straight: 'M50 115H158', left: 'M50 115H82Q115 115 115 82V46', right: 'M50 115H60Q82 115 85 150V162' }
  };
  const POS = { s: [115, 165, 0], n: [85, 35, 180], e: [165, 85, -90], w: [35, 115, 90] };
  function junction(cars, signs) {
    let s = '<svg viewBox="0 0 200 200" role="img" aria-label="Қиылыс суреті"><rect width="200" height="200" fill="#41693a"/><path d="M70 0h60v200H70zM0 70h200v60H0z" fill="#565b63"/>' +
      '<g stroke="#fff" stroke-width="2" stroke-dasharray="10 8"><path d="M100 0v62M100 138v62M0 100h62M138 100h62"/></g>';
    for (const c of cars) {
      const [x, y, rot] = POS[c.from];
      s += '<path d="' + PATHS[c.from][c.go] + '" fill="none" stroke="' + c.color + '" stroke-width="4" stroke-dasharray="7 5" marker-end="url(#a' + c.color.slice(1) + ')"/>';
      s += '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><rect x="-11" y="-20" width="22" height="40" rx="6" fill="' + c.color + '" stroke="#111"/><rect x="-8" y="-9" width="16" height="9" rx="2" fill="#0d1622"/><rect x="-8" y="9" width="16" height="6" rx="2" fill="#0d1622"/></g>';
      s += '<defs><marker id="a' + c.color.slice(1) + '" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="' + c.color + '"/></marker></defs>';
    }
    for (const sg of signs || []) {
      const inner = SIGNS[sg.type]().replace('<svg ', '<svg x="' + sg.x + '" y="' + sg.y + '" width="32" height="32" ');
      s += inner;
    }
    return s + '</svg>';
  }
  const BLUE = '#27a9ff', RED = '#ff4d4d';
  const light = (on) => '<svg viewBox="0 0 120 120" role="img" aria-label="Бағдаршам"><rect x="38" y="6" width="44" height="108" rx="12" fill="#1c2027" stroke="#888"/>' +
    [['r', 28, '#ff3030'], ['y', 60, '#ffc400'], ['g', 92, '#2be26a']].map(([k, y, c]) => '<circle cx="60" cy="' + y + '" r="14" fill="' + (k === on ? c : '#3a3f47') + '"/>').join('') + '</svg>';

  /* [сұрақ, [жауаптар, біріншісі дұрыс], түсіндірме, сурет] */
  const BANK = [
    ['Елді мекенде жеңіл көліктің ең жоғары рұқсат етілген жылдамдығы қандай?', ['60 км/сағ', '80 км/сағ', '90 км/сағ', '40 км/сағ'], 'Басқа белгі болмаса, елді мекенде 60 км/сағ-тан аспау керек.'],
    ['Тұрғын аймақ пен аула ішіндегі жылдамдық шегі қандай?', ['20 км/сағ', '40 км/сағ', '60 км/сағ', '30 км/сағ'], 'Тұрғын аймақта жаяу жүргіншінің артықшылығы бар, шек 20 км/сағ.'],
    ['Бұл белгі нені білдіреді?', ['40 км/сағ-тан асыруға тыйым салынады', 'Ең төменгі жылдамдық 40 км/сағ', 'Ұсынылатын жылдамдық 40 км/сағ', '40 метрден кейін тоқтау керек'], 'Қызыл жиекті дөңгелек белгі — тыйым салу белгісі.', SIGNS.limit40()],
    ['«STOP» белгісі алдында жүргізуші не істеуі керек?', ['Міндетті түрде толық тоқтап, жол беруі керек', 'Көлік көрінбесе, тоқтамай өте алады', 'Жылдамдықты ғана азайтады', 'Дыбыс сигналын беріп өтеді'], 'Жол бос болса да толық тоқтау міндетті.', SIGNS.stop()],
    ['Бұл белгі нені талап етеді?', ['Қиылысатын жолдағы көліктерге жол беруді', 'Басты жолмен жүріп келе жатқаныңызды', 'Кіруге тыйым салуды', 'Алда жөндеу жұмысы барын'], 'Төңкерілген үшбұрыш — «Жол беріңіз».', SIGNS.yield()],
    ['Бұл қандай белгі?', ['Басты жол', 'Басты жолдың аяқталуы', 'Тұрақ орны', 'Айналма жол'], 'Сары ромб сізге қиылыста артықшылық береді.', SIGNS.main()],
    ['Бұл белгі нені білдіреді?', ['Кіруге тыйым салынады', 'Тоқтауға тыйым салынады', 'Жол жабық, тек жаяу жүруге болады', 'Бір жақты қозғалыс'], '«Кірпіш» белгісі осы бағытта кіруге тыйым салады.', SIGNS.noentry()],
    ['Бұл белгі тұрған жерде не істеуге болмайды?', ['Тоқтауға да, тұраққа қоюға да', 'Тек ұзақ тұраққа қоюға', 'Басып озуға', 'Бұрылуға'], 'Екі қызыл сызық — тоқтауға тыйым.', SIGNS.nostop()],
    ['Бұл белгі нені білдіреді?', ['Тұраққа қоюға тыйым салынады', 'Тоқтауға мүлдем тыйым салынады', 'Кіруге тыйым салынады', 'Ақылы тұрақ'], 'Бір сызық — тұраққа тыйым, бірақ жолаушы түсіру үшін қысқа тоқтауға болады.', SIGNS.nopark()],
    ['Бұл белгі нені көрсетеді?', ['Жаяу жүргіншілер өткелі', 'Балалар алаңы', 'Жаяу жүргіншіге тыйым', 'Спорт алаңы'], 'Өткел алдында жаяу жүргіншіге жол беру керек.', SIGNS.cross()],
    ['Бұл белгі тұрғанда қай бағытқа жүруге болады?', ['Тек тура', 'Тура және оңға', 'Тек солға', 'Кез келген бағытқа'], 'Көк дөңгелек белгі міндетті бағытты көрсетеді.', SIGNS.straight()],
    ['Үшбұрыш ішіндегі леп белгісі нені білдіреді?', ['Басқа қауіптер, абай болу керек', 'Міндетті тоқтау', 'Жылдамдықты арттыру', 'Басып озуға рұқсат'], 'Бұл ескерту белгісі.', SIGNS.warn()],
    ['Бағдаршамның осы белгісінде жүргізуші не істейді?', ['Стоп-сызық алдында тоқтайды', 'Жол бос болса өтеді', 'Дыбыс беріп өтеді', 'Жылдамдатып өтіп кетеді'], 'Қызыл түс қозғалысқа тыйым салады.', light('r')],
    ['Сары шам жанғанда не дұрыс?', ['Қозғалысқа тыйым; шұғыл тежеусіз тоқтай алмасаңыз ғана өтуге болады', 'Әрқашан жылдамдатып өту керек', 'Қозғалысқа толық рұқсат', 'Тек артқа жүруге болады'], 'Сары түс сигналдың ауысатынын ескертеді.', light('y')],
    ['Реттеуші мен бағдаршам сигналдары қайшы келсе, қайсысына бағынасыз?', ['Реттеушіге', 'Бағдаршамға', 'Жол белгісіне', 'Өзіңізге ыңғайлысына'], 'Реттеушінің сигналы бағдаршамнан да, белгіден де жоғары.'],
    ['Тең дәрежелі реттелмейтін қиылыс. Бірінші кім өтеді?', ['Қызыл көлік', 'Көк көлік', 'Екеуі бірге', 'Кім жылдам болса, сол'], 'Көк көлік үшін қызыл көлік оң жақта — «оң жақтағы кедергі» ережесі.', junction([{ from: 's', go: 'straight', color: BLUE }, { from: 'e', go: 'straight', color: RED }])],
    ['Екеуіне де жасыл жанды. Көк көлік солға бұрылады. Бірінші кім өтеді?', ['Қызыл көлік (қарсы бағытта тура келеді)', 'Көк көлік', 'Екеуі бірге', 'Дыбыс берген көлік'], 'Солға бұрылғанда қарсы келе жатқан тура және оңға жүретін көлікке жол беріледі.', junction([{ from: 's', go: 'left', color: BLUE }, { from: 'n', go: 'straight', color: RED }])],
    ['Қиылыста бірінші кім өтеді?', ['Көк көлік (басты жолда)', 'Қызыл көлік (оң жақтан келеді)', 'Екеуі бірге', 'Үлкенірек көлік'], 'Басты жолдағы көліктің артықшылығы «оң жақ» ережесінен жоғары.', junction([{ from: 's', go: 'straight', color: BLUE }, { from: 'e', go: 'straight', color: RED }], [{ type: 'main', x: 134, y: 134 }, { type: 'yield', x: 134, y: 34 }])],
    ['Көк көлік оңға бұрылады, қызыл көлік қарсыдан солға бұрылады. Кімнің артықшылығы бар (тең жағдай, жасыл шам)?', ['Көк көлік', 'Қызыл көлік', 'Ешқайсысы', 'Екеуі де тоқтауы керек'], 'Солға бұрылатын көлік қарсыдан оңға бұрылатынға жол береді.', junction([{ from: 's', go: 'right', color: BLUE }, { from: 'n', go: 'left', color: RED }])],
    ['Жаяу жүргіншілер өткелінде басып озуға бола ма?', ['Жоқ, тыйым салынады', 'Иә, жаяу жүргінші болмаса', 'Иә, дыбыс берсе', 'Тек түнде болады'], 'Өткелде басып озуға тыйым салынған.'],
    ['Қауіпсіздік белдігін кім тағуы керек?', ['Жүргізуші де, жолаушылар да', 'Тек жүргізуші', 'Тек алдыңғы жолаушы', 'Тек трассада ғана жүргізуші'], 'Белдікпен жабдықталған орындықта отырғандардың бәрі тағуы тиіс.'],
    ['Көлік жүргізіп бара жатып телефонды қалай пайдалануға болады?', ['Тек қолды босататын құрылғы арқылы', 'Бір қолмен ұстап', 'Қысқа хабарлама жазуға болады', 'Кез келген түрде'], 'Телефонды қолда ұстап сөйлесуге тыйым салынған.'],
    ['Бұрылыс сигналы қашан қосылады?', ['Маневрді бастар алдында, алдын ала', 'Бұрылып болғаннан кейін', 'Бұрылыс ортасында', 'Артта көлік болса ғана'], 'Сигнал басқаларды ниетіңіз туралы алдын ала ескертеді.'],
    ['Қай жерде кері бұрылуға (разворот) тыйым салынады?', ['Жаяу жүргіншілер өткелінде', 'Кең қиылыста', 'Арнайы разворот белгісі бар жерде', 'Бос алаңда'], 'Өткелдерде, көпірде, тоннельде, теміржол өткелінде разворот жасауға болмайды.'],
    ['Шлагбаумсыз және бағдаршамсыз теміржол өткелінде ең жақын рельстен қанша қашықтықта тоқтау керек?', ['Кемінде 10 метр', 'Кемінде 1 метр', 'Кемінде 3 метр', 'Кемінде 50 метр'], 'Стоп-сызық немесе белгі болмаса — шлагбаумнан 5 м, ал ол жоқ болса рельстен 10 м.'],
    ['Жаяу жүргіншілер өткелінің алдында қанша метрден жақын тоқтауға болмайды?', ['5 метр', '1 метр', '15 метр', '50 метр'], 'Жақын тұрған көлік жаяу жүргіншіні көруге кедергі жасайды.'],
    ['Аялдама белгісінен қанша метрден жақын тоқтауға тыйым салынады?', ['15 метр', '2 метр', '50 метр', '100 метр'], 'Қоғамдық көлік аялдамасының маңы бос болуы керек.'],
    ['Елді мекенде апаттық тоқтау белгісі (үшбұрыш) көліктен кемінде қанша жерге қойылады?', ['15 метр', '5 метр', '50 метр', '1 метр'], 'Елді мекенде — кемінде 15 м, елді мекеннен тыс — кемінде 30 м.'],
    ['Көк жыпылықтауышы мен сиренасы қосулы арнайы көлік жақындаса не істейсіз?', ['Жол беремін', 'Жылдамдықты арттырамын', 'Өз жолыммен жүре беремін', 'Жол ортасында тоқтаймын'], 'Жедел қызмет көліктеріне кедергісіз өтуге мүмкіндік беру керек.'],
    ['Айналма қиылыс алдында «Жол беріңіз» және «Айналма қозғалыс» белгілері тұр. Кім артықшылыққа ие?', ['Шеңбер бойымен жүріп келе жатқандар', 'Шеңберге кіріп келе жатқандар', 'Оң жақтан келгендер ғана', 'Жүк көліктері'], 'Кірер алдында шеңбердегі көліктерге жол бересіз.', SIGNS.round()],
    ['Мас күйінде көлік жүргізуге бола ма?', ['Мүлдем болмайды', 'Жақын жерге болады', 'Түнде болады', 'Жолаушысыз болса болады'], 'Алкогольдік не есірткілік масаю кезінде жүргізуге тыйым салынады.'],
    ['Қазақстандағы бірыңғай шұғыл көмек нөмірі қандай?', ['112', '100', '911', '555'], '112 — құтқару қызметтерінің бірыңғай нөмірі.']
  ];

  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  let timer = null, state = null, root = null, hooks = null;

  function stop() { clearInterval(timer); timer = null; }

  function start(container, h) {
    root = container; hooks = h; stop();
    state = { list: shuffle(BANK.slice()).slice(0, EXAM_COUNT), i: 0, right: 0, wrong: [], left: MINUTES * 60, answered: false };
    timer = setInterval(() => {
      state.left--;
      const t = root.querySelector('.q-time');
      if (t) { t.textContent = clock(); t.classList.toggle('low', state.left < 60); }
      if (state.left <= 0) finish();
    }, 1000);
    render();
  }
  const clock = () => Math.floor(state.left / 60) + ':' + String(state.left % 60).padStart(2, '0');

  function render() {
    const q = state.list[state.i];
    state.answered = false;
    root.textContent = '';
    const head = el('div', 'q-head');
    const back = el('button', 'icon-btn', '✕'); back.type = 'button'; back.setAttribute('aria-label', 'Тесттен шығу');
    back.onclick = () => { stop(); hooks.exit(); };
    head.append(back, el('div', 'q-num', 'Сұрақ ' + (state.i + 1) + ' / ' + state.list.length), el('div', 'q-time', clock()));
    const bar = el('div', 'q-bar'); const fill = el('i'); fill.style.width = (state.i / state.list.length) * 100 + '%'; bar.append(fill);
    const body = el('div', 'q-body');
    if (q[3]) { const pic = el('div', 'q-pic'); pic.innerHTML = q[3]; body.append(pic); }
    body.append(el('h2', 'q-text', q[0]));
    const answers = el('div', 'q-answers');
    const order = shuffle(q[1].map((t, i) => ({ t, ok: i === 0 })));
    const explain = el('div', 'q-explain'); explain.hidden = true;
    const next = el('button', 'btn primary wide', state.i === state.list.length - 1 ? 'Нәтижені көру' : 'Келесі сұрақ');
    next.type = 'button'; next.hidden = true;
    next.onclick = () => { state.i++; if (state.i >= state.list.length) finish(); else render(); };
    order.forEach((o) => {
      const btn = el('button', 'q-answer', o.t); btn.type = 'button';
      btn.onclick = () => {
        if (state.answered) return;
        state.answered = true;
        G.audio.init();
        if (o.ok) { state.right++; G.audio.good(); } else { state.wrong.push(q); G.audio.bad(); }
        Array.from(answers.children).forEach((c, k) => { c.disabled = true; if (order[k].ok) c.classList.add('right'); });
        if (!o.ok) btn.classList.add('wrong');
        explain.textContent = (o.ok ? 'Дұрыс! ' : 'Қате. ') + q[2];
        explain.className = 'q-explain ' + (o.ok ? 'ok' : 'no');
        explain.hidden = false; next.hidden = false;
        next.scrollIntoView({ block: 'nearest' });
      };
      answers.append(btn);
    });
    body.append(answers, explain, next);
    root.append(head, bar, body);
    root.scrollTop = 0;
  }

  function finish() {
    stop();
    const pass = state.right >= PASS;
    G.save.pddBest = Math.max(G.save.pddBest, state.right);
    if (pass) G.save.pddPassed = true;
    G.persist();
    if (pass) G.audio.good(); else G.audio.bad();
    root.textContent = '';
    const box = el('div', 'result-card');
    box.append(
      el('div', 'result-mark ' + (pass ? 'ok' : 'no'), state.right + ' / ' + state.list.length),
      el('h2', null, pass ? 'Теориядан өттіңіз!' : 'Әзірге өтпедіңіз'),
      el('p', null, pass ? 'Автодромдағы 120 балдық практикалық емтихан ашылды.' : 'Өту үшін кемінде ' + PASS + ' дұрыс жауап керек. Қателерді қарап, қайта тапсырыңыз.')
    );
    const go = el('button', 'btn primary wide', pass ? 'Автодромға өту' : 'Қайта тапсыру');
    go.type = 'button'; go.onclick = () => (pass ? hooks.practice() : start(root, hooks));
    const home = el('button', 'btn wide', 'Басты мәзір'); home.type = 'button'; home.onclick = () => hooks.exit();
    box.append(go, home);
    if (state.wrong.length) {
      box.append(el('h3', null, 'Қате жауаптар'));
      for (const q of state.wrong) {
        const w = el('div', 'q-review');
        w.append(el('b', null, q[0]), el('span', null, q[1][0]));
        box.append(w);
      }
    }
    root.append(box);
    root.scrollTop = 0;
  }

  return { start, stop, PASS, EXAM_COUNT, MINUTES };
})();
