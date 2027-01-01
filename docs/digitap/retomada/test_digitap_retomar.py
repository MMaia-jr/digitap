"""Synthetic boundary tests. No access to Beta or real credentials."""
import datetime as dt
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import uuid

spec = importlib.util.spec_from_file_location('retomar', Path(__file__).with_name('digitap-retomar.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class Test(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.store = Path(self.tmp.name) / 'store'
        self.store.mkdir(mode=0o700)
        self.root = self.store / 'private'
        self.root.mkdir(mode=0o700)
        self.grant = dict(agent='GPT', purpose='solicitar', activityId=str(uuid.uuid4()),
                          groupId=str(uuid.uuid4()), projectId=str(uuid.uuid4()), mandateId=str(uuid.uuid4()),
                          expiresAt='2099-01-01T00:00:00Z', participant={'id': str(uuid.uuid4())}, tasks=[{'id':'synthetic'}])
        self.put(self.store / 'cuidar.json', dict(root=str(self.root), mandate=self.grant['mandateId'], activityId=self.grant['activityId']))
        self.put(self.root / 'list.json', self.grant)
        secret = 'a' * 64
        self.put(self.root / 'state.json', dict(stage='claimed', mandate_id=self.grant['mandateId'],
                    remembered_cookie_sha256=hashlib.sha256(secret.encode()).hexdigest()))
        f = self.root / 'cookies.txt'
        f.write_text('# Netscape HTTP Cookie File\n' + '\t'.join(['beta-homolog.digitap.com.br','FALSE','/','TRUE','4070908800','__Host-digitap-coop-remember',secret])+'\n')
        f.chmod(0o600)
    def put(self, path, obj):
        path.write_text(json.dumps(obj))
        path.chmod(0o600)
    def simulate(self, status, data=None, diagnostic=True):
        with patch.object(m, 'request', return_value=(status,json.dumps({'result':data}).encode(),None)) as req:
            result=m.run(self.store,diagnostic)
            return result,req
    def test_success(self):
        result,req=self.simulate(200,self.grant)
        self.assertEqual(result['authority'],'CONFIRMED')
        self.assertNotIn('tasks',result)
        self.assertEqual(req.call_count,1)
        self.assertEqual(req.call_args.args[1].data,b'{"action":"list"}')
    def test_503(self):
        result,req=self.simulate(503)
        self.assertEqual(result['authority'],'NOT_CONFIRMED')
        self.assertEqual(result['list_http'],503)
        self.assertEqual(req.call_count,1)
    def test_scope_mismatch(self):
        result,_=self.simulate(200,dict(self.grant, purpose='other'))
        self.assertEqual(result['status'],'AUTHORITY_MISMATCH')
    def test_missing_public_only(self):
        (self.store/'cuidar.json').unlink()
        result,req=self.simulate(200)
        self.assertEqual(result['status'],'CUSTODY_NOT_AVAILABLE')
        self.assertEqual(result['ingress_http'],200)
        self.assertEqual(req.call_args.args[1],m.ORIGIN+'/api/beta/coop-ingress')
        self.assertEqual(result['authority'],'NOT_CONFIRMED')
    def test_expired(self):
        self.put(self.root/'list.json',dict(self.grant, expiresAt='2000-01-01T00:00:00Z'))
        result,req=self.simulate(200,diagnostic=False)
        self.assertEqual(result['status'],'MANDATE_EXPIRED')
        req.assert_not_called()
    def test_bad_permissions(self):
        (self.root/'cookies.txt').chmod(0o644)
        result,req=self.simulate(200,diagnostic=False)
        self.assertEqual(result['status'],'CUSTODY_PERMISSIONS_INVALID')
        req.assert_not_called()
    def test_wrong_cookie_digest(self):
        p=self.root/'state.json'
        state=json.loads(p.read_text())
        state['remembered_cookie_sha256']='0'*64
        self.put(p,state)
        result,req=self.simulate(200,diagnostic=False)
        self.assertEqual(result['status'],'ORIGINATING_SESSION_CHANGED')
        req.assert_not_called()

if __name__=='__main__':
    unittest.main()
