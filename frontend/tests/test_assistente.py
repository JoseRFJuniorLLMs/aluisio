import datetime as dt
import os
import unittest
from functools import wraps
from unittest.mock import patch

from flask import Flask
from google.genai import types

import assistente


class AssistenteTest(unittest.TestCase):
    def setUp(self):
        self.app = Flask(__name__)
        self.app.secret_key = 'teste'

        def login(f):
            @wraps(f)
            def chamada(*args, **kwargs):
                from flask import session
                if not session.get('usuario'):
                    return 'login', 401
                return f(*args, **kwargs)
            return chamada

        class Resposta:
            def json(self):
                return {'pessoas': 12, 'ajudas': 3, 'valor_total': '50', 'com_localizacao': 8, 'nome': 'omitido'}

        assistente.registrar(self.app, lambda *a, **kw: Resposta(), login)
        self.client = self.app.test_client()
        with self.client.session_transaction() as s:
            s['usuario'] = {'id': 1, 'papel': 'assessor'}

    def test_resumo_agregado(self):
        r = self.client.get('/assistente/resumo')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json['pessoas'], 12)
        self.assertNotIn('nome', r.json)

    def test_busca_guia(self):
        r = self.client.get('/assistente/ajuda?q=mapa')
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json['fontes'])
        self.assertIn('Mapa', r.json['fontes'][0]['titulo'])
        self.assertEqual(self.client.get('/assistente/ajuda?q=xyzabc').json['fontes'], [])

    def test_sessao_sem_chave(self):
        with patch.dict(os.environ, {'GEMINI_API_KEY': ''}):
            self.assertEqual(self.client.post('/assistente/sessao').status_code, 503)

    def test_sessao_e_telas(self):
        from types import SimpleNamespace
        with patch.dict(os.environ, {'GEMINI_API_KEY': 'teste'}), patch('google.genai.Client') as cliente:
            cliente.return_value.auth_tokens.create.return_value = SimpleNamespace(name='token-teste')
            r = self.client.post('/assistente/sessao')
            self.assertEqual(r.status_code, 200)
            self.assertNotIn('painel', r.json['telas'])
            config = cliente.return_value.auth_tokens.create.call_args.kwargs['config']
            validada = types.CreateAuthTokenConfig.model_validate(config)
            self.assertEqual(validada.live_connect_constraints.model, r.json['modelo'])
            self.assertGreater(validada.expire_time, dt.datetime.now(dt.timezone.utc))

    def test_usuario_sem_sessao(self):
        with self.client.session_transaction() as s:
            s.clear()
        self.assertEqual(self.client.get('/assistente/resumo').status_code, 401)


if __name__ == '__main__':
    unittest.main()
