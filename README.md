# Aluisio: cadastro de pessoas atendidas pelo gabinete

Sistema web para registrar pessoas ajudadas e o histórico de cada ajuda.

- **Cadastro**: CPF (validado), nome, título de eleitor (zona e seção), data de nascimento,
  telefone, e-mail, foto, endereço completo (com preenchimento por CEP) e observações.
- **Localização**: marque no mapa onde a pessoa mora (clique, GPS do celular ou busca pelo endereço).
- **Mapa geral** com todas as pessoas, agrupadas por região, mostrando quantas ajudas e o valor total.
- **Histórico de ajudas** por pessoa: data, tipo, descrição e valor, com totais.
- **Lista paginada** com busca por CPF, título de eleitor ou nome, e indicadores no topo.
- Login do gabinete (usuário único) e API protegida por chave.

## Arquitetura

| Parte | Tecnologia | Porta (VM) |
|---|---|---|
| `backend/` | FastAPI + SQLAlchemy + PostgreSQL | 127.0.0.1:8110 |
| `frontend/` | Flask (páginas HTML) + Leaflet/OpenStreetMap | 127.0.0.1:8111 |
| nginx | server block próprio `aluisio.35.247.217.66.nip.io` | 80/443 |

Banco PostgreSQL **separado** (`aluisio`, usuário `aluisio`). Os serviços não compartilham nada
com o MemorIA.

## Rodar localmente

```bash
# backend (sem PostgreSQL usa SQLite em aluisio_dev.db)
cd backend
python -m venv .venv && .venv/Scripts/activate   # Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8110

# frontend (outro terminal)
cd frontend
pip install -r requirements.txt
set LOGIN_SENHA=teste      # Linux: export LOGIN_SENHA=teste
python app.py              # http://127.0.0.1:8111  (usuário: gabinete)
```

## Deploy na VM

Copiar a pasta para a VM e rodar `sudo bash deploy/setup_vm.sh`, depois
`sudo certbot --nginx -d aluisio.35.247.217.66.nip.io`. O script cria usuário de sistema,
banco, chaves e senha inicial (em `/opt/aluisio/senha-inicial.txt`).
