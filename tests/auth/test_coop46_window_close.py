"""Offline checks for the bounded Beta closer; all hosted operations are mocked."""
import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch


MODULE = Path(__file__).resolve().parents[2] / 'operations/private-community/coop46-window-close.py'
spec = importlib.util.spec_from_file_location('coop46_window_close', MODULE)
closer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(closer)


class ClosureTest(unittest.TestCase):
    def test_revoke_negative_then_gate_off(self):
        events = []
        with patch.object(closer, 'bootout', side_effect=lambda _: events.append('bootout') or True), \
             patch.object(closer, 'revoke', side_effect=lambda _: events.append('revoke') or True), \
             patch.object(closer, 'alias_deployment', return_value=closer.OPEN), \
             patch.object(closer, 'negative', side_effect=lambda _: events.append('negative') or True), \
             patch.object(closer, 'gate_off', side_effect=lambda: events.append('gate_off') or True):
            result = closer.close_once({'jobLabel': 'br.digitap.astra-test'})
        self.assertEqual(events, ['bootout', 'revoke', 'negative', 'gate_off'])
        self.assertTrue(all(result[key] for key in ('vigiaRemoved', 'mandateRevoked', 'negative', 'gateOff')))
        self.assertFalse(result['errors'])

    def test_gate_off_even_when_revocation_fails(self):
        events = []
        with patch.object(closer, 'bootout', return_value=True), \
             patch.object(closer, 'revoke', side_effect=RuntimeError('REVOKE_FAILED')), \
             patch.object(closer, 'gate_off', side_effect=lambda: events.append('gate_off') or True):
            result = closer.close_once({'jobLabel': 'br.digitap.astra-test'})
        self.assertEqual(events, ['gate_off'])
        self.assertTrue(result['gateOff'])
        self.assertFalse(result['mandateRevoked'])
        self.assertEqual(result['errors'], ['MANDATE_OR_NEGATIVE'])


if __name__ == '__main__':
    unittest.main()
