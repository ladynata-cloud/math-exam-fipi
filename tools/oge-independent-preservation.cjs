'use strict';
const {restoreSeoDescription} = require('./oge-seo-preservation.cjs');
const {createHash} = require('node:crypto');
// The recovery fix has its own exact pre-change page and inline script pins.
const rules = {
  ...require('./fixtures/oge-independent-lessons.json'),
  ...require('./fixtures/oge25-exam-recovery.json')
};

const sha = source => createHash('sha256').update(source).digest('hex');

// Reverse only the reviewed edits. A partial, duplicated or changed fragment
// leaves the input unprojected so that the existing baseline comparison fails.
function reverse(source, changes) {
  for (const {before, after} of changes) {
    if (!after || source.split(after).length !== 2) return null;
    source = source.replace(after, () => before);
  }
  return source;
}
function reverseScript(source, rule) {
  if (sha(source) !== rule.afterSha256) return null;
  const result = reverse(source, rule.fragments);
  return result !== null && sha(result) === rule.beforeSha256 ? result : null;
}

function restoreIndependentLesson(file, source) {
  if (!Object.hasOwn(rules, file)) return source;
  source = restoreSeoDescription(file, source);
  const page = rules[file];
  // The route audit passes each inline engine separately. Native-byte tests
  // may first remove separately verified download / video markup.
  const fingerprint = sha(source);
  const engine = page.scripts.find(s => s.afterSha256 === fingerprint);
  if (engine) return reverseScript(source, engine) ?? source;

  const scripts = [...source.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (scripts.length !== page.scripts.length) return source;
  let result = source;
  for (const [index, match] of scripts.entries()) {
    const script = reverseScript(match[1], page.scripts[index]);
    if (script === null) return source;
    result = result.replace(match[0], () => '<script>' + script + '</script>');
  }
  result = reverse(result, page.html);
  if (result === null) return source;
  if (fingerprint === page.afterSha256 && sha(result) !== page.beforeSha256) return source;
  return result;
}

module.exports = {restoreIndependentLesson};
