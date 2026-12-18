import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import project

EXAMPLE = Path(__file__).parent/"example_pack/task.json"
TEST_IMAGE = "sha256:" + "0"*64
CANDIDATE = {
    "index.html": '<input id="answer"><button id="check">Проверить</button><p id="result"></p>'
                  '<details><summary>Подсказка</summary>Определите k</details><script src="app.js"></script>',
    "app.js": "document.querySelector('#check').onclick=()=>{document.querySelector('#result').textContent="
              "document.querySelector('#answer').value==='-4 -2 0 2 4'?'Верно':'Попробуйте ещё'};",
    "data.json": '{"roots":[-4,-2,0,2,4]}',
}
QA = {"cases":["wrong endpoints", "complete solution"]}


class Projects(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)

    def test_scope_and_handoff(self):
        identity = project.install(self.home, EXAMPLE, TEST_IMAGE)
        pack = project.Project(self.home,identity)
        self.assertNotIn(TEST_IMAGE,pack.brief())
        with patch.object(project,"run_gate") as run:
            self.assertEqual(pack.checked_files({"files":CANDIDATE},QA),CANDIDATE)
            self.assertEqual([call.args[-1] for call in run.call_args_list],["math","program","browser"])
            with self.assertRaises(ValueError):
                pack.checked_files({"files":dict(CANDIDATE,secret="x")},QA)
        (self.home/"packs"/(identity+".json")).write_text("{}")
        with self.assertRaises(ValueError):
            project.Project(self.home,identity)

    def test_private_or_unsafe_manifest(self):
        spec = json.loads(EXAMPLE.read_text())
        for fields in ({"brief":"Письмо name@example.com"}, {"public_synthetic":False},
                       {"files":["../../outside"]}, {"files":["a","a/b"]}):
            f = self.home/"task.json"
            f.write_text(json.dumps(dict(spec,**fields)))
            with self.assertRaises(ValueError):
                project.install(self.home,f,TEST_IMAGE)

    @unittest.skipUnless(os.environ.get("FABLE_TEST_IMAGE"),"optional locally built verifier image")
    def test_real_docker_gates(self):
        identity = project.install(self.home, EXAMPLE, os.environ["FABLE_TEST_IMAGE"])
        pack = project.Project(self.home,identity)
        self.assertEqual(pack.checked_files({"files":CANDIDATE},QA),CANDIDATE)
        for changes, gate in (({"data.json":"{}"},"math"),({"app.js":"("},"program"),
                              ({"app.js":"void 0;"},"browser")):
            with self.assertRaisesRegex(ValueError,gate):
                pack.checked_files({"files":dict(CANDIDATE,**changes)},QA)
