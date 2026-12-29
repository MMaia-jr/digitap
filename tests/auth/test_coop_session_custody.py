import sys
sys.dont_write_bytecode = True
import importlib.util
import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

module = Path(__file__).parents[2] / 'operations/private-community/coop-daily-http-client.py'
spec = importlib.util.spec_from_file_location('daily', module)
daily = importlib.util.module_from_spec(spec)
spec.loader.exec_module(daily)

class CustodyTest(unittest.TestCase):
    def test_live_writer_excluded_dead_writer_released_without_state_mutation(self):
        with tempfile.TemporaryDirectory() as d:
            config = {'state': d + '/state', 'cookies': d + '/cookies'}
            Path(config['state']).write_text('REQUEST_UNCERTAIN')
            Path(config['cookies']).write_text('synthetic custody')
            script = f"""import importlib.util,sys,time
sys.dont_write_bytecode=True
s=importlib.util.spec_from_file_location('daily',{str(module)!r});m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
with m.session_custody({config!r}):
 print('LOCKED',flush=True)
 time.sleep(30)
"""
            child = subprocess.Popen([sys.executable, '-c', script], stdout=subprocess.PIPE, text=True)
            try:
                self.assertEqual(child.stdout.readline().strip(), 'LOCKED')
                with self.assertRaisesRegex(ValueError, 'SESSION_BUSY'):
                    with daily.session_custody(config): self.fail('must not enter')
                child.kill(); child.wait(timeout=5)
                with daily.session_custody(config): pass
                self.assertEqual(Path(config['state']).read_text(), 'REQUEST_UNCERTAIN')
                self.assertEqual(Path(config['cookies']).read_text(), 'synthetic custody')
            finally:
                if child.poll() is None: child.kill(); child.wait(timeout=5)
                child.stdout.close()

    def test_run_takes_lock_before_transport_and_preserves_uncertainty(self):
        with tempfile.TemporaryDirectory() as d:
            config = {'state': d + '/state', 'cookies': d + '/cookies'}
            path = Path(d) / 'config';path.write_text(json.dumps(config));path.chmod(0o600)
            with daily.session_custody(config), patch.object(daily, 'run_locked') as operation:
                with self.assertRaisesRegex(ValueError, 'SESSION_BUSY'): daily.run(path)
                operation.assert_not_called()
            for reason in ('REQUEST_UNCERTAIN', 'CLAIM_UNCONFIRMED'):
                self.assertEqual(daily.blocked_output(daily.Blocked(reason))['reason'], reason)

    def test_symlink_lock_is_refused(self):
        with tempfile.TemporaryDirectory() as d:
            config = {'state': d + '/state', 'cookies': d + '/cookies'}
            target = Path(d) / 'target';target.write_text('preserve')
            Path(config['cookies'] + '.session.lock').symlink_to(target)
            with self.assertRaises(OSError):
                with daily.session_custody(config): self.fail('must not enter')
            self.assertEqual(target.read_text(), 'preserve')

if __name__ == '__main__': unittest.main()
