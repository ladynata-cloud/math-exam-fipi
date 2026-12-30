// The text and direct pupil URL are also usable with scripts or clipboard access disabled.
(() => {
  const diary = document.getElementById('grid-diary');
  const button = diary.querySelector('button');
  const text = diary.querySelector('textarea');
  const status = diary.querySelector('[role="status"]');
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.value);
      status.textContent = 'Текст со ссылкой скопирован.';
    } catch {
      text.focus();
      text.select();
      status.textContent = 'Скопируйте выделенный текст через меню устройства.';
    }
  });
})();
