// A download is served from a different directory than the lesson that produced
// it. Resolve navigation at export time, before a reader or crawler runs JS.
// Only call this on single files, never on the contents of a folder ZIP.
export function standaloneLinks(html, sourceHtml) {
  const source = new URL(sourceHtml, 'https://mathexam.space');
  // Skip raw text (including markup inside lesson scripts) and quoted attributes.
  // Preserve the original document, whitespace, query encoding and hash.
  const tokens = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<[a-z][\w:-]*(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  return html.replace(tokens, tag => {
    if (!/^<a(?=\s)/i.test(tag)) return tag;
    return tag.replace(/(\s+href\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))|"[^"]*"|'[^']*'/gi,
      (attribute, prefix, double, single, bare) => {
        if (!prefix) return attribute;
        const ref = double ?? single ?? bare;
        if (!ref || /^(?:[/?#]|[a-z][\w+.\-]*:)/i.test(ref)) return attribute;
        // The OGE 13 button promises the trainer list. Its historical
        // ../index.html is the homepage, one level above the catalogue.
        const catalog = source.pathname === '/trainers/oge13-inequalities-series.html' && ref === '../index.html';
        const url = new URL(catalog ? '/trainers/' : ref, source);
        if (url.origin !== source.origin) throw Error('Unexpected relative navigation: ' + ref);
        const quote = single !== undefined ? "'" : '"';
        return prefix + quote + url.href + quote;
      });
  });
}

export function geometryCatalog(html, sourceHtml) {
  // The separately served HTML has no sibling lessons. The original catalogue
  // and all local paths are kept as-is in the full offline archive.
  return standaloneLinks(html, sourceHtml).replace(
    /Скачать (?:курс|весь комплект) \(ZIP\)/,
    'Скачать ZIP для работы без интернета · распакуйте и откройте index.html'
  );
}
