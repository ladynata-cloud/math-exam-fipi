/* Keep the public tools in the page flow, clear of the answer pad. The
   standalone challenge and classroom views show only the exercise. */
(() => {
  const params = new URLSearchParams(location.search);
  const compact = params.get('challenge') === '1' || params.get('mode') === 'class' || params.get('clean') === '1';
  const assistant = document.getElementById('maxexam-public-assistant');
  if (compact) {
    // The global return bar loads asynchronously after the navigator.
    const removeNavigation = () => {
      for (const id of ['maxexam-public-assistant','mathexam-home-navigation','mx-site-return']) {
        document.getElementById(id)?.remove();
      }
    };
    removeNavigation();
    document.querySelector('script[data-mx-site-return]')?.addEventListener('load', removeNavigation, {once:true});
    window.addEventListener('load', removeNavigation, {once:true});
    return;
  }
  if (!assistant?.shadowRoot) return;
  const local = document.createElement('style');
  local.textContent = '.launcher{position:static;margin:10px auto}.panel{bottom:12px;max-height:calc(100dvh - 24px)}';
  assistant.shadowRoot.append(local);
})();
