"""Focal control checks for the existing launchd alias closure path."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[2] / 'operations/private-community/coop-dd01-window-close.py'
SPEC = importlib.util.spec_from_file_location('dd01_window_close', SCRIPT)
WATCHDOG = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(WATCHDOG)


class WindowCloseTest(unittest.TestCase):
    def test_focal_hour_uses_effective_opening_and_exact_preapproved_requests(self):
        self.data['windowSeconds'] = 3600
        self.data['watcherLabel'] = 'br.digitap.astra-dd01-focal'
        self.data['requestIds'] = [
            'c93c2e43-3b31-4666-b359-76a4abceee79',
            '41e12409-ad31-4ea1-a95e-8c2b25653b1c']
        self.marker(1000)
        self.assertEqual(WATCHDOG.deadline(self.directory, self.data, 1000), 4600)
        statements = []
        with patch.object(WATCHDOG, 'management_query', side_effect=lambda sql: statements.append(sql)):
            WATCHDOG.revoke_window(self.data, 4600)
        sql = statements[0]
        for request_id in self.data['requestIds']:
            self.assertIn(request_id, sql)
        self.assertIn('or r.decided_at >= to_timestamp(990)', sql)
        self.assertIn('other_m.vinculo_cliente=v.id and other_m.revogado_em is null', sql)
        self.assertIn("set status='revoked'", sql)

    def test_focal_hour_preflight_requires_current_alias_and_private_configuration(self):
        self.data['windowSeconds'] = 3600
        self.data['watcherLabel'] = 'br.digitap.astra-dd01-focal'
        self.data['requestIds'] = [
            'c93c2e43-3b31-4666-b359-76a4abceee79',
            '41e12409-ad31-4ea1-a95e-8c2b25653b1c']
        window = self.directory / 'window.json'
        window.write_text(json.dumps(self.data))
        window.chmod(0o600)
        with patch.object(WATCHDOG.sys, 'argv', ['watchdog', '--preflight', str(self.directory)]), \
             patch.object(WATCHDOG, 'alias_deployment', return_value=self.data['openDeployment']), \
             patch.object(WATCHDOG.time, 'time', return_value=1000):
            WATCHDOG.main()
        self.data['requestIds'][0] = 'not-a-uuid'
        window.write_text(json.dumps(self.data))
        with self.assertRaisesRegex(RuntimeError, 'WINDOW_SCOPE'):
            WATCHDOG.config(self.directory)

    def test_focal_due_closes_grants_and_stops_tick_job(self):
        self.data.update(windowSeconds=3600, watcherLabel='br.digitap.astra-dd01-focal',
                         requestIds=['c93c2e43-3b31-4666-b359-76a4abceee79',
                                     '41e12409-ad31-4ea1-a95e-8c2b25653b1c'])
        window = self.directory / 'window.json'
        window.write_text(json.dumps(self.data))
        window.chmod(0o600)
        self.marker(1000)
        with patch.object(WATCHDOG.sys, 'argv', ['watchdog', '--watch', str(self.directory)]), \
             patch.object(WATCHDOG.time, 'time', return_value=4600), \
             patch.object(WATCHDOG, 'restore_alias') as restore, \
             patch.object(WATCHDOG, 'verify_closed') as verify, \
             patch.object(WATCHDOG, 'revoke_window') as revoke, \
             patch.object(WATCHDOG, 'stop_watcher') as stop:
            WATCHDOG.main()
        restore.assert_called_once_with(self.data['openDeployment'])
        verify.assert_called_once()
        revoke.assert_called_once_with(self.data, 4600)
        stop.assert_called_once_with(self.data)
        self.assertEqual(json.loads((self.directory / 'close-receipt.json').read_text())['outcome'],
                         'GATE_CLOSED_VERIFIED')

    def test_current_beta_closed_deployment_is_accepted(self):
        with tempfile.TemporaryDirectory() as root:
            directory = Path(root)
            directory.chmod(0o700)
            data = {'alias': WATCHDOG.ALIAS,
                    'closedDeployment': 'dpl_DzAWjeqvnk8bq5yKPAZSMCowMVoT',
                    'openDeployment': 'dpl_123456789012',
                    'armedAt': 990, 'openBy': 1050,
                    'projectId': WATCHDOG.PROJECT, 'groupId': WATCHDOG.GROUP,
                    'activityId': WATCHDOG.ACTIVITY}
            window = directory / 'window.json'
            window.write_text(json.dumps(data))
            window.chmod(0o600)
            self.assertEqual(WATCHDOG.config(directory), (directory, data))

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.directory = Path(self.temp.name)
        self.directory.chmod(0o700)
        self.data = {'alias': WATCHDOG.ALIAS, 'closedDeployment': WATCHDOG.CLOSED,
                     'openDeployment': 'dpl_123456789012', 'armedAt': 990, 'openBy': 1050,
                     'projectId': WATCHDOG.PROJECT, 'groupId': WATCHDOG.GROUP,
                     'activityId': WATCHDOG.ACTIVITY}

    def marker(self, opened):
        path = self.directory / 'opened.json'
        path.write_text(json.dumps({'openedAt': opened}))
        path.chmod(0o600)

    def test_deadline_is_24_hours_from_effective_opening(self):
        self.marker(1000)
        self.assertEqual(WATCHDOG.deadline(self.directory, self.data, 1000), 87400)

    def test_due_window_closes_and_verifies(self):
        self.marker(1000)
        with patch.object(WATCHDOG.time, 'time', return_value=87400), \
             patch.object(WATCHDOG, 'restore_alias') as restore, \
             patch.object(WATCHDOG, 'verify_closed') as verify, \
             patch.object(WATCHDOG, 'revoke_window') as revoke:
            self.assertEqual(WATCHDOG.watch(self.directory, self.data), 'GATE_CLOSED_VERIFIED')
        restore.assert_called_once_with(self.data['openDeployment'])
        verify.assert_called_once()
        revoke.assert_called_once_with(self.data, 87400)

    def test_unmarked_opening_closes_at_arm_deadline(self):
        with patch.object(WATCHDOG.time, 'time', return_value=1050), \
             patch.object(WATCHDOG, 'restore_alias') as restore, \
             patch.object(WATCHDOG, 'verify_closed') as verify, \
             patch.object(WATCHDOG, 'revoke_window') as revoke:
            self.assertEqual(WATCHDOG.watch(self.directory, self.data), 'OPEN_NOT_MARKED_CLOSED')
        restore.assert_called_once_with(self.data['openDeployment'])
        verify.assert_called_once()
        revoke.assert_called_once_with(self.data, 87450)

    def test_invalid_marker_fails_closed(self):
        self.marker(1051)
        with patch.object(WATCHDOG.time, 'time', return_value=1051), \
             patch.object(WATCHDOG, 'restore_alias') as restore, \
             patch.object(WATCHDOG, 'verify_closed') as verify, \
             patch.object(WATCHDOG, 'revoke_window') as revoke:
            with self.assertRaisesRegex(RuntimeError, 'OPEN_MARKER_INVALID'):
                WATCHDOG.watch(self.directory, self.data)
        restore.assert_called_once_with(self.data['openDeployment'])
        verify.assert_called_once()
        revoke.assert_called_once_with(self.data, 87450)

    def test_completed_restart_only_rechecks_closed_gate(self):
        window = self.directory / 'window.json'
        window.write_text(json.dumps(self.data))
        window.chmod(0o600)
        receipt = self.directory / 'close-receipt.json'
        receipt.write_text(json.dumps({'closedDeployment': WATCHDOG.CLOSED}))
        receipt.chmod(0o600)
        with patch.object(WATCHDOG.sys, 'argv', ['watchdog', '--watch', str(self.directory)]), \
             patch.object(WATCHDOG, 'verify_closed') as verify, \
             patch.object(WATCHDOG, 'watch') as watch:
            WATCHDOG.main()
        verify.assert_called_once()
        watch.assert_not_called()

    def test_unreadable_marker_or_early_close_always_closes(self):
        self.marker(1000)
        for failure in (OSError('marker unreadable'), ValueError('malformed json'),
                        AttributeError('json is not an object')):
            with self.subTest(failure=type(failure).__name__), \
                 patch.object(WATCHDOG.time, 'time', return_value=1001), \
                 patch.object(WATCHDOG, 'private_json', side_effect=failure), \
                 patch.object(WATCHDOG, 'restore_alias') as restore, \
                 patch.object(WATCHDOG, 'verify_closed') as verify, \
                 patch.object(WATCHDOG, 'revoke_window') as revoke:
                with self.assertRaisesRegex(RuntimeError, 'OPEN_MARKER_INVALID'):
                    WATCHDOG.watch(self.directory, self.data)
                restore.assert_called_once()
                verify.assert_called_once()
                revoke.assert_called_once()
        (self.directory / 'opened.json').unlink()
        (self.directory / 'close-now').touch()
        with patch.object(WATCHDOG.time, 'time', return_value=1001), \
             patch.object(WATCHDOG, 'restore_alias') as restore, \
             patch.object(WATCHDOG, 'verify_closed') as verify, \
             patch.object(WATCHDOG, 'revoke_window') as revoke:
            self.assertEqual(WATCHDOG.watch(self.directory, self.data), 'GATE_CLOSED_VERIFIED')
        restore.assert_called_once()
        verify.assert_called_once()
        revoke.assert_called_once()

    def test_late_approval_is_in_same_locked_revocation_readback(self):
        statements = []
        with patch.object(WATCHDOG, 'management_query', side_effect=lambda sql: statements.append(sql)):
            WATCHDOG.revoke_window(self.data, 87400)
        self.assertEqual(len(statements), 1)
        sql = statements[0].lower()
        self.assertIn('lock table digitap_beta.coop_browser_requests', sql)
        self.assertIn('cutoff := clock_timestamp()', sql)
        self.assertIn('r.decided_at <= cutoff', sql)
        self.assertNotIn('to_timestamp(87400)', sql)
        self.assertIn('revocation_incomplete', sql)


if __name__ == '__main__':
    unittest.main()
