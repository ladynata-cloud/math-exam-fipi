// The message stays on the page until the visitor chooses where to paste it.
(() => {
  const questions = '.sample-message[id^="contact-"] > span:first-of-type, .general-question > span, .message-template > blockquote';
  for (const phrase of document.querySelectorAll(questions)) {
    const draft = phrase.parentElement;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'button button-light draft-copy';
    copy.textContent = draft.matches('.message-template') ? 'Скопировать шаблон' : 'Скопировать вопрос';
    const feedback = document.createElement('output');
    feedback.setAttribute('role', 'status');
    const email = draft.querySelector('.draft-email');
    if (email) email.before(copy);
    else draft.append(copy);
    draft.append(feedback);

    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(phrase.textContent.trim());
        feedback.textContent = 'Скопировано. Вставьте текст в чат.';
      } catch {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(phrase);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        feedback.textContent = 'Скопируйте текст вручную.';
      }
    });
  }
})();
