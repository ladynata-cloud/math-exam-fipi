/* Coarse events for the 12 public examples. Never read or save an answer. */
(function () {
  'use strict';
  var gallery = document.getElementById('workbench');
  var carousel = document.getElementById('mx-discover');
  if (!gallery && !carousel) return;
  var scenes = new Set(['fractions', 'decimal', 'percent', 'balance', 'pythagoras', 'section3d', 'probability']);
  var localTopics = new Set(['division', 'proportion', 'trig', 'oge25', 'profile18']);
  var engaged = new Set();

  function observed(event) {
    if (!event.isTrusted || event.defaultPrevented || !event.target.closest) return;
    if (event.type === 'auxclick' && event.button !== 1) return;
    var target = event.target;
    var key, control, link;
    if (gallery) {
      key = location.hash.slice(1);
      if (gallery.hidden || !localTopics.has(key) || !gallery.contains(target)) return;
      control = target.closest('#experiment button, #experiment input[type=range]');
      link = target.closest('#lesson[href]');
    } else {
      var scene = target.closest('.scene');
      if (!scene || scene.hidden || !carousel.contains(scene) || !scenes.has(scene.id)) return;
      key = scene.id;
      control = target.closest('.controls button:not(.reset), .controls input[type=range]');
      link = target.closest('a.mx-practice');
    }
    var reporter = window.MathExamStudyEvents;
    if (!reporter) return;
    if (link && (event.type === 'click' || event.type === 'auxclick')) {
      reporter.record('demo_practice_open');
    } else if (control && !control.disabled && !engaged.has(key) &&
        ((event.type === 'click' && control.tagName === 'BUTTON') ||
         (event.type === 'input' && control.type === 'range'))) {
      engaged.add(key);
      reporter.record('demo_interaction');
    }
  }

  // Read the native target before a correct answer replaces its buttons.
  ['click', 'auxclick', 'input'].forEach(function (name) {
    document.addEventListener(name, observed, true);
  });
})();
