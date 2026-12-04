// The message stays on the page until the visitor chooses where to paste it.
(() => {
  for (const phrase of document.querySelectorAll('.sample-message[id^="contact-"] > span:first-of-type')) {
    const draft = phrase.parentElement;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'button button-light draft-copy';
    copy.textContent = 'Скопировать вопрос';
    const feedback = document.createElement('output');
    feedback.setAttribute('role', 'status');
    const email = draft.querySelector('.draft-email');
    if (email) email.before(copy);
    else draft.append(copy);
    draft.append(feedback);

    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(phrase.textContent.trim());
        feedback.textContent = 'Скопировано. Теперь вопрос можно вставить в переписку.';
      } catch {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(phrase);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        feedback.textContent = 'Скопируйте текст вопроса вручную.';
      }
    });
  }
})();
