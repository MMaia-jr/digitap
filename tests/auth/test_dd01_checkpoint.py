import sys
sys.dont_write_bytecode = True
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('watcher', Path(__file__).parents[2] / 'operations/private-community/dd01_watcher.py')
w = importlib.util.module_from_spec(spec)
spec.loader.exec_module(w)

class CheckpointTest(unittest.TestCase):
    def test_notification_is_not_resume_authority(self):
        _, body, _, _ = w.prepare_receipt({'branch': 'e' * 40}, [], {})
        self.assertIn('not an operational checkpoint', body)
        self.assertNotIn('functional f72', body)

    def test_tick_requires_clean_matching_pinned_revision(self):
        with tempfile.TemporaryDirectory() as d:
            config = Path(d) / 'tick.json'
            for value, head, dirty, expected in [(None, 'a'*40, '', 2), ('b'*40, 'a'*40, '', 2), ('a'*40, 'a'*40, ' M file', 2), ('a'*40, 'a'*40, '', 0)]:
                config.write_text(json.dumps({'checkpointCommit': value}))
                calls = []
                def run(args, **kwargs):
                    calls.append(args)
                    return SimpleNamespace(returncode=0, stdout=head if 'rev-parse' in args else dirty if 'status' in args else '', stderr='')
                with patch.object(w.subprocess, 'run', side_effect=run), patch.object(w, 'log'):
                    self.assertEqual(w.run_tick(str(config), {}), expected)
                self.assertEqual(sum(c[0] == 'node' for c in calls), 1 if expected == 0 else 0)

if __name__ == '__main__': unittest.main()
