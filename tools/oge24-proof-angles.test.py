"""Mirror the exact historical comparison used by the book verification code."""
import subprocess
import unittest
from oge_video_models_book_context import (
    ROOT, PROOF_ANGLES, UPDATES, restore_display_fragments,
    without_download_controls, restore_independent_lesson, sha,
)


class ProofAngles(unittest.TestCase):
    def test_exact_display_delta(self):
        name = 'trainers/oge-task24-proofs.html'
        source = UPDATES['pages'][name]['sourceCommit']
        self.assertEqual(source, PROOF_ANGLES['sourceBase'])
        self.assertEqual(name, PROOF_ANGLES['file'])
        self.assertEqual(len(PROOF_ANGLES['fragments']), 10)
        fixture = (ROOT / 'tools/fixtures/oge24-proof-angles-display.json').read_bytes()
        self.assertEqual(sha(fixture), 'a205d3e43d498e075bfacd3e2317f62db05f548505b05b29356349794ca34a08')
        original = subprocess.check_output(['git', 'show', source + ':' + name], cwd=ROOT)
        live = (ROOT / name).read_bytes()
        prior = restore_independent_lesson(name, live)
        self.assertNotEqual(prior, live)
        current = without_download_controls(name, prior)
        changed = live.replace(b'ST.placed=ST.order.length;', b'ST.placed=ST.order.length+1;', 1)
        self.assertNotEqual(changed, live)
        self.assertEqual(restore_independent_lesson(name, changed), changed)

        def restore(raw):
            return restore_display_fragments(name, raw, PROOF_ANGLES)

        self.assertEqual(restore(current), original)
        self.assertEqual(restore_display_fragments('wrong.html', current, PROOF_ANGLES), current)
        for fragment in PROOF_ANGLES['fragments']:
            after = fragment['after'].encode()
            self.assertEqual(current.count(after), 1)
            for altered in (fragment['before'].encode(), after + after, b'!' + after[1:]):
                broken = current.replace(after, altered, 1)
                self.assertNotEqual(broken, current)
                self.assertEqual(restore(broken), broken)
                self.assertNotEqual(sha(restore(broken)), sha(original))
        for subset in (PROOF_ANGLES['fragments'][:3], PROOF_ANGLES['fragments'][3:]):
            partial = current
            for fragment in subset:
                partial = partial.replace(fragment['after'].encode(), fragment['before'].encode(), 1)
            self.assertEqual(restore(partial), partial)
            self.assertNotEqual(sha(partial), sha(original))
        for match, edit in [('120° − 30° = 90°', '120° − 30° = 80°'), ('ST.placed++;', 'ST.placed+=2;'),
                            ('Какой признак использует сразу оба свойства', 'Какой признак использует только одно из свойств')]:
            broken = current.replace(match.encode(), edit.encode(), 1)
            self.assertNotEqual(broken, current)
            self.assertNotEqual(sha(restore(broken)), sha(original))


if __name__ == '__main__':
    unittest.main()
