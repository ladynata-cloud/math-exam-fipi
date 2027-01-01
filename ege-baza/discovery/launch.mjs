import {mount} from './lesson.mjs';

const host = document.querySelector('#lesson-4beat-root');
mount(host, Number(host.dataset.lesson));
