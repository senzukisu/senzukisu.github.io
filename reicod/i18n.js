/* English lives in the HTML. Russian is here, keyed by data-i18n / data-i18n-attr. */
(() => {
  "use strict";
  const RU = {
    skip: "Перейти к содержимому",
    n_feat: "Возможности", n_tour: "Обзор", n_road: "План", n_inst: "Установка", n_dl: "Скачать",
    h_1: "Код", h_2: "и заметки о нём —", h_3: "в одном быстром окне.",
    h_lead: "Нативный редактор кода на Rust с отрисовкой на видеокарте. Он вырастает в заметки в духе Obsidian, которые понимают ваш код.",
    h_dl: "Скачать для Windows", h_src: "Исходный код",
    f_eye: "Что уже работает", f_h: "Сначала — редактор",
    f_p: "Заметки уже в пути. А пока ReiCod — быстрый и тихий редактор на каждый день.",
    f1_h: "Быстрый с порога",
    f1_p: "Rust и GPUI — интерфейс на видеокарте, как в Zed. Открывается мгновенно и не тормозит на больших файлах: rope-буфер, инкрементальный разбор, рисуются только видимые строки.",
    f2_h: "29 языков",
    f2_p: "Подсветка tree-sitter для Rust, Python, TypeScript, Go, C/C++, C#, Java, Kotlin, SQL и других. Нужен ещё один — положите папку с настройками и файлом подсветки в <code>languages/</code>.",
    f3_h: "Не мешает работать",
    f3_p: "Вкладки, сплиты, палитра команд, нечёткий поиск файлов, поиск и замена с regex. Пресеты клавиш VS Code, JetBrains или Sublime Text.",
    f4_h: "Встроенный терминал",
    f4_p: "<kbd>Ctrl</kbd>+<kbd>`</kbd> открывает PowerShell, cmd, Git Bash или WSL прямо в проекте. Цвета, вкладки и полноэкранные программы вроде vim и htop работают.",
    f5_h: "Git в заголовке",
    f5_p: "Переключайте и создавайте ветки, применяйте stash, переходите между worktree. Войдите через GitHub, и наверху появится ваш аватар.",
    f6_h: "Русский и английский",
    f6_p: "И интерфейс, и документация. По умолчанию как в системе, сменить можно в Настройки → Внешний вид.",
    t_eye: "Коротко в картинках", t_h: "Настоящие скриншоты, а не макеты", t_clip: "Смотреть ролик",
    s_editor: "Редактор", s_palette: "Палитра", s_terminal: "Терминал", s_branches: "Ветки", s_keys: "Клавиши", s_update: "Обновления",
    v_eye: "Куда всё идёт", v_h: "Заметки, которые понимают код",
    v_p: "Код живёт в редакторе, а мысли о нём — в Notion, Obsidian или в notes.txt, который никто не открывает. ReiCod держит и то и другое в одном окне и связывает их.",
    v_1: "Ссылки из заметок на функции не ломаются при рефакторинге", v_2: "У каждой ветки своя заметка", v_3: "TODO из кода становятся задачами", v_4: "Один поиск по заметкам и коду",
    r_eye: "План", r_h: "Шаг за шагом",
    r_01: "Окно, дерево файлов, редактор, IME",
    r_02: "Подсветка, вкладки, сплиты, палитра, поиск и замена, терминал, настройки",
    r_022: "Установщик, автообновления, английский интерфейс, вход через GitHub, переключатель веток, пресеты клавиш",
    r_now: "вы здесь", r_next: "дальше",
    r_03: "Заметки: хранилище, живой предпросмотр, [[вики-ссылки]], обратные ссылки, теги",
    r_04: "Ссылки из заметок в код, которые переживают рефакторинг, общий поиск",
    r_05: "TODO как задачи, заметка на ветку, ежедневные заметки, синхронизация через git",
    r_06: "Шаблоны, / команды, быстрая заметка, свои темы",
    r_07: "LSP, панель ИИ-агента, запуск блоков кода из заметок",
    r_08: "Граф заметок, миникарта, расширения на WASM",
    k_eye: "Первые шаги", k_h: "Шесть клавиш для начала", k_p: "Пришли из другого редактора? Настройки → Сочетания клавиш → Базовая раскладка.",
    k_1: "Открыть папку", k_2: "Открыть файл по имени", k_3: "Все команды", k_4: "Терминал", k_5: "Сплит вправо", k_6: "Настройки",
    i_eye: "Установка", i_h: "Два способа", i_rec: "советуем",
    i1_h: "Установщик",
    i1_p: "Выберите папку (по умолчанию <code>%LOCALAPPDATA%\\Programs\\ReiCod</code>), и всё будет лежать в ней. Обновления приходят сами: нажмите «Обновить до …» в заголовке.",
    i_data: "← настройки, языки, темы",
    i2_h: "Портативная версия", i2_p: "Распакуйте куда угодно, хоть на флешку. Настройки лягут в папку data рядом с программой.",
    i3_h: "Собрать из исходников", i3_p: "Нужен Rust 1.100+ и инструменты MSVC.",
    i_tip: "Windows SmartScreen может предупредить о новом неподписанном приложении. Нажмите «Подробнее → Выполнить в любом случае». Пока только Windows 10 и 11; macOS и Linux появятся после заметок.",
    c_h: "Откройте папку и начните писать", c_p: "Бесплатно, с открытым кодом, и запускается быстрее, чем вы моргнёте.",
    ft_rel: "Релизы", ft_log: "Список изменений", ft_bug: "Сообщить об ошибке", ft_me: "Другие проекты Senzuki",

    p_gate_h: "Ваш профиль ReiCod", p_gate_p: "Войдите через GitHub, чтобы его увидеть. Позже здесь будут синхронизироваться настройки и заметки.",
    p_gate_btn: "Войти через GitHub",
    p_fact1: "Читается только публичный профиль: имя, аватар, описание",
    p_fact2: "Нет доступа к репозиториям, коду и почте",
    p_fact3: "На сервере ничего не хранится. Вышли, и всё стёрто",
    p_gh: "Профиль GitHub", p_out: "Выйти",
    p_soon_h: "Скоро в профиле", p_soon: "скоро", p_soon_03: "с 0.5",
    p_s1_h: "Синхронизация настроек", p_s1_p: "Тема, клавиши и языки переезжают с вами на любой компьютер.",
    p_s2_h: "Заметки везде", p_s2_p: "Ваше хранилище на любой машине, через git или облако. Как удобнее.",
    p_s3_h: "Ваши устройства", p_s3_p: "Видно, где выполнен вход, и выйти можно отовсюду одной кнопкой.",
    ft_home: "Главная ReiCod",
    ft_small: "Лицензия MIT · JetBrains Mono по SIL Open Font License · сделано с 🦀",
  };
  const ATTR_RU = {
    a_top: "ReiCod, наверх", a_sections: "Разделы", a_lang: "Сменить язык", a_gh: "ReiCod на GitHub", a_menu: "Меню",
    a_langs: "29 языков с подсветкой tree-sitter", a_close: "Закрыть", a_home: "ReiCod, на главную",
  };
  const META = {
    en: { title: document.title, desc: document.querySelector('meta[name="description"]').content },
    ru: { title: document.querySelector('meta[name="title-ru"]')?.content || "ReiCod — код и заметки о нём в одном быстром окне", desc: document.querySelector('meta[name="description-ru"]')?.content || "ReiCod — нативный редактор кода для Windows на Rust с отрисовкой на видеокарте. 29 языков, встроенный терминал, git в заголовке, русский и английский. Дальше — заметки, которые понимают код." },
  };

  const orig = new Map(), origAttr = new Map();
  let lang = "en";
  function apply(l) {
    lang = l === "ru" ? "ru" : "en";
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      if (!orig.has(el)) orig.set(el, el.innerHTML);
      const v = lang === "ru" ? RU[el.dataset.i18n] : null;
      el.innerHTML = v ?? orig.get(el);
    });
    document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
      el.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":");
        const id = attr + "|" + key;
        if (!origAttr.has(el)) origAttr.set(el, {});
        const o = origAttr.get(el);
        if (!(id in o)) o[id] = el.getAttribute(attr) || "";
        el.setAttribute(attr, lang === "ru" && ATTR_RU[key] ? ATTR_RU[key] : o[id]);
      });
    });
    document.title = META[lang].title;
    document.querySelector('meta[name="description"]').content = META[lang].desc;
    try { localStorage.setItem("reicod-lang", lang); } catch { /* private mode */ }
    document.dispatchEvent(new CustomEvent("rc:lang", { detail: lang }));
  }
  let saved = null;
  try { saved = localStorage.getItem("reicod-lang"); } catch { /* private mode */ }
  const auto = (navigator.languages || [navigator.language]).some((l) => /^(ru|uk|be|kk)\b/i.test(l)) ? "ru" : "en";
  window.rcLang = { get: () => lang, t: (en, ru) => (lang === "ru" ? ru : en), set: apply };
  apply(saved || auto);
})();
