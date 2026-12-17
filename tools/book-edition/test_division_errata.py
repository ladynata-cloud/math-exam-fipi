"""Test the four distinct byte pins without mutating the checkout."""
import json
from pathlib import Path
import shutil
import tempfile
import unittest

import division_errata as errata


class ErrataTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.reference = errata.checked(errata.ROOT)
        for name in self.reference:
            manifest = name.split('/trainers/')[0] + '/manifest.json'
            for file in (name, manifest):
                (self.root / file).parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(errata.ROOT / file, self.root / file)
        shutil.copytree(errata.ROOT / errata.STORE, self.root / errata.STORE)

    def test_pins_and_deployment(self):
        self.assertEqual(errata.checked(self.root), self.reference)
        files = {name: {} for name in self.reference}
        errata.deployed_rows(self.root, files)
        self.assertEqual([row['sha256'] for row in files.values()], [p[1] for p in errata.PAIRS.values()])
        with self.assertRaises(ValueError):
            errata.restore_copy(self.root, self.root)
        self.assertEqual(errata.checked(self.root), self.reference)

    def test_no_substitution_in_either_direction(self):
        for public, (old, new) in self.reference.items():
            v = public.split('/')[3]
            backup = f'{errata.STORE}/{v}/{errata.NAME}.txt'
            for name, good, bad in ((public, new, old), (backup, old, new)):
                path = self.root / name
                for rejected in (bad, good[:-1] + bytes([good[-1] ^ 1])):
                    path.write_bytes(rejected)
                    with self.assertRaises(ValueError):
                        errata.checked(self.root)
                path.write_bytes(good)
                path.unlink()
                with self.assertRaises(ValueError):
                    errata.checked(self.root)
                path.write_bytes(good)
            receipt = self.root / public.split('/trainers/')[0] / 'manifest.json'
            before = receipt.read_bytes()
            data = json.loads(before)
            row = next(r for r in data['files'] if r['path'] == public)
            row.update(sha256=errata.PAIRS[v][1], bytes=len(new))
            receipt.write_text(json.dumps(data))
            with self.assertRaises(ValueError):
                errata.checked(self.root)
            receipt.write_bytes(before)


if __name__ == '__main__':
    unittest.main()
