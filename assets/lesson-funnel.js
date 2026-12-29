/* Public lesson funnel. Explicit hits omit query and hash; campaign entries validate the real tag context before loading it. */
(function () {
  'use strict';
  var w = window, d = document, counter = 113810914;
  var page = w.location.pathname.replace(/index\.html$/, '');
  var cubeTopic = '/topics/sechenie-kuba/';
  var pages = ['/', '/lessons/', '/courses/', '/foundations/', '/trainers/oge-course/',
    '/widgets/', '/topics/', '/topics/delenie-ugolkom/', '/topics/obyknovennye-drobi/',
    '/topics/procenty/', '/topics/lineynye-uravneniya/', '/topics/oge-geometriya/', cubeTopic];
  if (w.location.hostname !== 'mathexam.space' || pages.indexOf(page) === -1 ||
      w.self !== w.top || w.navigator.doNotTrack === '1' || w.doNotTrack === '1' ||
      w.navigator.globalPrivacyControl === true || w.__mathExamLessonFunnel) return;
  var placements = ['vk_parents', 'tg_parents', 'vk_services', 'avito', 'board_1', 'board_2', 'board_3'];
  var entryCodes = ['school56', 'gaps', 'oge', 'base', 'profile', 'hard', 'geometry', 'format'];
  var variants = [
    [cubeTopic, 'vk_parents', 'cube'],
    ['/lessons/', 'vk_parents', 'ege_roots'],
    ['/lessons/', 'vk_services', 'oge_graph'],
    ['/lessons/', 'vk_services', 'ege_profile_a'],
    ['/lessons/', 'vk_services', 'ege_profile_b']
  ];

  // The actual tag's initial configuration request uses the browser's entry
  // URL and referrer. The explicit hit below cannot sanitize that request.
  function campaignQueryIsPublic(url, path) {
    if (!url.search) return true;
    if (!/^\?[a-z_]+=[a-z0-9_]+(?:&[a-z_]+=[a-z0-9_]+)*$/.test(url.search)) return false;
    var params = url.searchParams, source = params.get('utm_source');
    if (placements.indexOf(source) < 0) return false;
    var keys = Array.from(params.keys());
    if (new Set(keys).size !== keys.length) return false;
    if (keys.length === 1) return true;
    var content = params.get('utm_content');
    if (keys.length === 2 && content) return variants.some(function (item) {
      return item[0] === path && item[1] === source && item[2] === content;
    }) || (path === '/lessons/' && (source === 'avito' || source === 'vk_services') && entryCodes.indexOf(content) >= 0);
    return keys.length === 4 && path === '/lessons/' && (source === 'avito' || source === 'vk_services') &&
      params.get('utm_medium') === 'listing' && params.get('utm_campaign') === 'dec7_math' && entryCodes.indexOf(content) >= 0;
  }
  function topicContact(hash) {
    return entryCodes.some(function (code) { return hash === '#contact-start-' + code; }) ||
      /^#contact-demo-(balance|pythagoras|division|proportion|oge25|profile18)$/.test(hash);
  }
  var publicScenes = /^(?:\?discovery=(?:fractions|decimal|percent|balance|pythagoras|section3d|probability))?$/;
  function publicReferrer(origin, allowCampaignTags) {
    if (!d.referrer) return true;
    var ref;
    try { ref = new URL(d.referrer); } catch (_) { return false; }
    if (!/^https?:$/.test(ref.protocol) || ref.username || ref.password || ref.hash) return false;
    if (ref.pathname === '/' && !ref.search) return true;
    if (ref.origin !== origin) return false;
    var from = ref.pathname.replace(/index\.html$/, '');
    if (allowCampaignTags && (from === '/lessons/' || from === cubeTopic)) return campaignQueryIsPublic(ref, from);
    if (from === '/lessons/diagnostika/') return /^(?:\?track=(?:school|oge|base|profile))?$/.test(ref.search);
    if (from === '/lessons/demos/') return !ref.search;
    if (from === '/') return publicScenes.test(ref.search);
    return pages.indexOf(from) >= 0 && !ref.search;
  }
  function publicCampaignContext() {
    var url = new URL(w.location.href);
    if (url.origin !== 'https://mathexam.space' || url.username || url.password || !campaignQueryIsPublic(url, page)) return false;
    if (url.hash && (!/^#[a-z][a-z0-9-]{0,80}$/.test(url.hash) || !d.getElementById(url.hash.slice(1)))) return false;
    return publicReferrer(url.origin, true);
  }
  if ((page === '/lessons/' || page === cubeTopic) && !publicCampaignContext()) return;
  w.__mathExamLessonFunnel = true;

  function send() {
    try { w.ym.apply(w, arguments); } catch (_) { /* Links must keep working. */ }
  }
  w.ym = w.ym || function () { (w.ym.a = w.ym.a || []).push(arguments); };
  w.ym.l = w.ym.l || +new Date();
  var tag = d.createElement('script');
  tag.async = true;
  tag.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + counter;
  // The study pages never load an external tag. A later public visit can relay
  // their fixed counters, provided neither the entry URL nor its referrer
  // carries free text. Leave them pending if the library fails to load.
  function safeStudyReturn() {
    var url = new URL(w.location.href);
    if (url.search && (page !== '/' || !publicScenes.test(url.search))) return false;
    var anchoredContact = page === '/lessons/' && topicContact(url.hash);
    if (!anchoredContact && ['', '#contact', '#examples', '#school-discovery', '#learning-journey'].indexOf(url.hash) < 0) return false;
    return publicReferrer(url.origin, false);
  }
  function forwardStudyEvents() {
    try {
      if (!w.sessionStorage.getItem('mathexam.study-events.v1') || !safeStudyReturn()) return;
    } catch (_) { return; }
    function flush() {
      if (w.MathExamStudyEvents) w.MathExamStudyEvents.flush(function (name, params) {
        send(counter, 'reachGoal', name, params);
      });
    }
    if (w.MathExamStudyEvents) { flush(); return; }
    var relay = d.createElement('script');
    relay.src = '/assets/study-events.js';
    relay.onload = flush;
    d.head.appendChild(relay);
  }
  tag.onload = forwardStudyEvents;
  // Keep the queue and click handlers available from the start. Only the
  // public homepage waits for window.load before fetching the remote tag.
  function attachTag() {
    if (!tag.parentNode) d.head.appendChild(tag);
  }
  if (page === '/' && d.readyState !== 'complete') {
    w.addEventListener('load', attachTag, {once: true});
  } else {
    attachTag();
  }
  send(counter, 'init', {defer: true, webvisor: false, clickmap: false,
    trackLinks: false, trackHash: false, ecommerce: false, disableYtm: true});
  var referrer = '';
  try { referrer = new URL(d.referrer).origin; } catch (_) {}
  send(counter, 'hit', 'https://mathexam.space' + page,
    {title: 'MathExam', referer: referrer});

  // Only these public placement codes enter visit parameters. Keep the hit URL clean.
  if (page === cubeTopic || page === '/lessons/') {
    var query = new URL(w.location.href).searchParams;
    var source = query.get('utm_source');
    if (placements.indexOf(source) !== -1) {
      var params = {placement_source: source};
      var content = query.getAll('utm_content');
      if (content.length === 1 && query.getAll('utm_source').length === 1) {
        var variant = variants.find(function (item) {
          return item[0] === page && item[1] === source && item[2] === content[0];
        });
        if (variant) params.placement_variant = variant[2];
        if (page === '/lessons/' && (source === 'avito' || source === 'vk_services') &&
            entryCodes.indexOf(content[0]) !== -1 && w.location.hash === '#start-' + content[0]) {
          params.placement_variant = content[0];
        }
      }
      send(counter, 'params', params);
    }
  }

  function goal(name, placement, destination) {
    send(counter, 'reachGoal', name, {page: page, placement: placement, destination: destination});
  }
  // Only on the two public topic pages. The four-problem practice is
  // inline. Opening the separate course is a link, not a confirmed attempt.
  if (page === '/topics/procenty/' || page === '/topics/delenie-ugolkom/') {
    var practice = d.querySelector('[data-short-lesson]');
    if (practice) {
      var practiceEvents = Object.create(null);
      var topic = page === '/topics/procenty/' ? 'percent' : 'division';
      function practiceGoal(name) {
        if (practiceEvents[name] || w.navigator.doNotTrack === '1' ||
            w.doNotTrack === '1' || w.navigator.globalPrivacyControl === true) return;
        practiceEvents[name] = true;
        goal(name, 'topic_practice', topic);
      }
      practice.addEventListener('click', function (event) {
        if (!event.isTrusted || !event.target.closest) return;
        if (event.target.closest('a[data-full-practice]')) practiceGoal('site_practice_link');
        if (!event.target.closest('a.tp-primary')) return;
        practiceGoal('trainer_click');
        if (!d.getElementById('tp-interactive').hidden &&
            d.getElementById('tp-prompt').textContent) practiceGoal('trainer_ready');
      });
      practice.addEventListener('submit', function (event) {
        if (event.isTrusted && event.target.id === 'tp-form' &&
            d.getElementById('tp-answer').value.trim()) practiceGoal('trainer_try');
      }, true);
    }
  }
  if (page === '/lessons/') goal('lesson_page_view', 'page', 'lessons');
  if (page === cubeTopic) {
    var firstStep = d.getElementById('cube-first-step');
    if (firstStep) firstStep.addEventListener('change', function recordAttempt(event) {
      if (!event.isTrusted || !event.target.matches('input[type="radio"][name="cube-face-pair"]:checked')) return;
      firstStep.removeEventListener('change', recordAttempt);
      goal('cube_first_step', 'content', 'cube_face_pair');
    });
  }

  var destinations = {
    'https://t.me/ladynata3000': ['lesson_contact_click', 'telegram'],
    'https://vk.ru/ladynata3000': ['lesson_contact_click', 'vk'],
    'https://t.me/mathexamspace': ['channel_click', 'telegram'],
    'https://max.ru/join/KKMgzGoEUezcYD_sJGMdvP1hcy90-3sTiZvkRk1_I3c': ['channel_click', 'max'],
    'https://vk.com/mathexamspace': ['channel_click', 'vk'],
    'https://dzen.ru/mathexamspace': ['channel_click', 'dzen']
  };
  function placement(a) {
    if (a.closest('header')) return 'header';
    if (a.closest('footer')) return 'footer';
    if (a.closest('.me-contacts')) return 'invitation';
    if (a.closest('.hero, .me-lesson-intro')) return 'hero';
    return 'content';
  }
  var widgetOpened = false;
  function click(event) {
    if (event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return;
    var a = event.target.closest && event.target.closest('a[href]');
    if (!a) return;
    var url;
    try { url = new URL(a.href, w.location.href); } catch (_) { return; }
    if (page === '/widgets/' && !widgetOpened && event.isTrusted &&
        url.origin === w.location.origin && url.pathname === '/widgets/play.html' &&
        ['formula','price','counter','proof'].indexOf(url.searchParams.get('kind')) !== -1) {
      widgetOpened = true;
      send(counter, 'reachGoal', 'widget_activity_open');
    }
    var contactAnchor = url.hash === '#contact' || topicContact(url.hash);
    var target = destinations[url.href];
    if (target) goal(target[0], placement(a), target[1]);
    else if (page === cubeTopic && url.origin === w.location.origin &&
        url.pathname === '/trainers/discovery-workshop.html' &&
        url.searchParams.get('topic') === 'section' && url.searchParams.get('start') !== 'practice') {
      goal('cube_model_open_click', placement(a), 'section_model');
    } else if (url.origin === w.location.origin &&
        url.pathname.replace(/index\.html$/, '') === '/lessons/' &&
        (page !== '/lessons/' || contactAnchor)) {
      goal('lesson_details_click', placement(a), contactAnchor ? 'contact_section' : 'lessons');
    }
  }
  d.addEventListener('click', click);
  d.addEventListener('auxclick', click);

  // Count a card once only after at least 25% is visible in an active tab.
  if (w.IntersectionObserver) {
    var seen = new Set(), visible = new Set();
    function views() {
      if (d.visibilityState !== 'visible') return;
      visible.forEach(function (card) {
        var kind = card.classList.contains('me-contact-channel') ? 'channel' : 'lesson';
        if (seen.has(kind)) return;
        seen.add(kind);
        goal(kind + '_invitation_view', 'invitation', kind);
      });
    }
    var observer = new w.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.25) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      views();
    }, {threshold: [0, 0.25]});
    d.querySelectorAll('.me-contact-card').forEach(function (card) { observer.observe(card); });
    d.addEventListener('visibilitychange', views);
  }
}());
