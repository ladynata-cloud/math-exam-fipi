"""Run the school's independent lesson, tutor and HTTP tests against one checkout."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys

TEST_PAGES = {
    'test_profile13.py':'profile13.html',
    'test_preimages.py':'../docs/exam-lab/profile18-preimages.html',
    'test_critical_levels_tab.py':'../docs/exam-lab/profile18-critical-levels.html',
    'test_first_move.py':'first-move.html',
    'test_profile14.py':'profile14.html',
    'test_profile17.py':'profile17.html',
    'test_oge25_reflection.py':'oge25.html',
    'test_base21_reverse.py':'base21.html',
    'test_transfer_pairs.py':'transfer-pairs.html',
    'test_rescue.py':'rescue.html',
    'test_rescue_tabs.py':'rescue.html',
    'test_strategies.py':'strategies.html',
    'test_tutor.py':'tutor.html',
    'test_help.py':'help.html',
    'test_ideas_models.py':'methods/ideas-models.html',
    'test_ideas_patterns.py':'methods/ideas-patterns.html',
    'test_ideas_proof.py':'methods/ideas-proof.html',
    'test_construction.py': 'methods/construction.html',
    'test_similarity_route.py': 'methods/similarity.html',
    'test_area_symmetry_route.py': 'methods/area-symmetry.html',
    'test_coordinates_vectors.py': 'methods/coordinates-vectors.html',
    'test_substitution.py': 'methods/substitution.html',
    'test_square_bounds.py': 'methods/square-bounds.html',
    'test_parameters_course.py': 'methods/parameters.html',
    'test_sign_changes.py': 'methods/sign-changes.html',
    'test_examples.py': 'methods/examples.html',
    'test_remainders.py': 'methods/remainders.html',
    'test_backward_model.py': 'methods/backward-model.html',
    'test_recurrence.py': 'methods/recurrence.html',
    'test_profile_diagnosis.py': 'methods/profile-diagnosis.html',
}


def run():
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path, default=Path(__file__).resolve().parents[3],
                        help='Checkout root (auto-detected when installed in school-checks)')
    parser.add_argument('--chromium', default=os.environ.get('CHROMIUM_BIN') or shutil.which('chromium') or shutil.which('google-chrome'))
    args=parser.parse_args()
    root=args.root.resolve()
    checks=root/'docs/exam-lab/school-checks'
    if not args.chromium:
        parser.error('Set CHROMIUM_BIN to a Chromium executable')
    if not (root/'exam-lab/index.html').is_file():
        parser.error('Pass --root pointing to the site checkout')
    env=dict(os.environ, CHROMIUM_BIN=args.chromium, CHROMIUM_PATH=args.chromium, CHROMIUM=args.chromium, CHROME_BIN=args.chromium, PYTHONDONTWRITEBYTECODE="1")
    suites=list(TEST_PAGES.items())
    failures=[]
    for script,filename in suites:
        command=[sys.executable,str(checks/script),str(root/'exam-lab'/filename)]
        if script in ('test_examples.py', 'test_remainders.py'):
            command = [sys.executable, str(checks/script), '--url', (root/'exam-lab'/filename).as_uri()]
        if script=='test_help.py':
            command=[sys.executable,str(checks/script),str(root/'exam-lab'),str(checks/'assistant-cases')]
        if script=='test_rescue_tabs.py':
            command.append(str(root/'downloads/exam-lab/MathExam_School_Labs.zip'))
        if script=='test_tutor.py':
            command.append('--integrated')
        print(script,flush=True)
        if subprocess.run(command,env=env).returncode:
            failures.append(script)
    integration=Path(__file__).with_name('test_school_http.py')
    if subprocess.run([sys.executable,str(integration),'--root',str(root)],env=env).returncode:
        failures.append(integration.name)
    bundle_test=checks/'test_school_bundle.py'
    archive=root/'downloads/exam-lab/MathExam_School_Labs.zip'
    if subprocess.run([sys.executable,str(bundle_test),str(archive),'--repo',str(root)],env=env).returncode:
        failures.append(bundle_test.name)
    methods=checks/'test_methods_map.py'
    methods_archive=root/'downloads/exam-lab/MathExam_10_Strategies.zip'
    if subprocess.run([sys.executable,str(methods),'--site',str(root),
                       '--archive',str(methods_archive)],env=env).returncode:
        failures.append(methods.name)
    if failures:
        print('Failed suites: '+', '.join(failures),file=sys.stderr)
        return 1
    print(f'All {len(suites)+3} suites passed.')
    return 0


if __name__=='__main__':
    raise SystemExit(run())
