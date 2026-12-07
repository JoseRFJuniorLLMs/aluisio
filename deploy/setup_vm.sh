#!/usr/bin/env bash
# Instala o sistema Aluisio na VM, sem tocar nos projetos existentes.
# Uso (na VM, a partir da pasta copiada do projeto):  sudo bash deploy/setup_vm.sh
# Cria: usuário de sistema "aluisio", /opt/aluisio, banco PostgreSQL "aluisio" com
# usuário próprio, serviços aluisio-api (porta 8110) e aluisio-web (porta 8111),
# e um server block nginx novo (aluisio.<ip>.nip.io). Não altera outros sites.
set -euo pipefail

DOMINIO="${DOMINIO:-aluisio.35.247.217.66.nip.io}"
ORIGEM="$(cd "$(dirname "$0")/.." && pwd)"
DESTINO=/opt/aluisio

porta_ocupada() { ss -ltn | awk '{print $4}' | grep -q ":$1\$"; }

if ! systemctl is-active --quiet aluisio-api; then
  for porta in 8110 8111; do
    if porta_ocupada "$porta"; then
      echo "Porta $porta já está em uso por outro serviço. Ajuste as portas antes de continuar." >&2
      exit 1
    fi
  done
fi
# Se a porta 5432 estiver ocupada por algo que não é o PostgreSQL do sistema (ex.: Docker
# de outro projeto), não instalamos outro servidor por cima: pare e decida manualmente.
if porta_ocupada 5432 && ! systemctl list-units --type=service --no-legend | grep -q '^ *postgresql'; then
  echo "A porta 5432 está ocupada por um PostgreSQL que não é do sistema (Docker?). Abortando." >&2
  exit 1
fi

apt-get update -qq
apt-get install -y -qq python3-venv python3-pip postgresql nginx

id aluisio >/dev/null 2>&1 || useradd --system --home "$DESTINO" --shell /usr/sbin/nologin aluisio
mkdir -p "$DESTINO/uploads"
cp -r "$ORIGEM/backend" "$ORIGEM/frontend" "$DESTINO/"

# Banco separado
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='aluisio'" | grep -q 1; then
  SENHA_DB="$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))')"
  sudo -u postgres psql -c "CREATE ROLE aluisio LOGIN PASSWORD '$SENHA_DB'"
  sudo -u postgres psql -c "CREATE DATABASE aluisio OWNER aluisio"
  sudo -u postgres psql -c "REVOKE CONNECT ON DATABASE aluisio FROM PUBLIC"
  API_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')"
  cat > "$DESTINO/backend/.env" <<EOF
DATABASE_URL=postgresql+psycopg://aluisio:$SENHA_DB@127.0.0.1:5432/aluisio
API_KEY=$API_KEY
UPLOAD_DIR=$DESTINO/uploads
MAX_FOTO_MB=5
EOF
  SENHA_LOGIN="$(python3 -c 'import secrets; print(secrets.token_urlsafe(9))')"
  cat > "$DESTINO/frontend/.env" <<EOF
API_URL=http://127.0.0.1:8110
API_KEY=$API_KEY
SECRET_KEY=$(python3 -c 'import secrets; print(secrets.token_hex(32))')
LOGIN_USUARIO=gabinete
LOGIN_SENHA_HASH=__HASH__
COOKIE_SECURE=1
EOF
  echo "$SENHA_LOGIN" > "$DESTINO/senha-inicial.txt"
  chmod 600 "$DESTINO/senha-inicial.txt"
fi

python3 -m venv "$DESTINO/venv"
"$DESTINO/venv/bin/pip" install -q -r "$DESTINO/backend/requirements.txt" -r "$DESTINO/frontend/requirements.txt"

if grep -q "__HASH__" "$DESTINO/frontend/.env"; then
  HASH="$("$DESTINO/venv/bin/python" -c "import sys; from werkzeug.security import generate_password_hash as g; print(g(sys.argv[1]))" "$(cat "$DESTINO/senha-inicial.txt")")"
  python3 - "$DESTINO/frontend/.env" "$HASH" <<'PY'
import sys
p, h = sys.argv[1], sys.argv[2]
s = open(p).read().replace("__HASH__", h)
open(p, "w").write(s)
PY
fi

chown -R aluisio:aluisio "$DESTINO"
chmod 600 "$DESTINO/backend/.env" "$DESTINO/frontend/.env"

cp "$ORIGEM/deploy/aluisio-api.service" "$ORIGEM/deploy/aluisio-web.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now aluisio-api aluisio-web

# Não sobrescreve a config se ela já existe (o certbot acrescenta o HTTPS nela).
[ -f /etc/nginx/sites-available/aluisio ] || \
  sed "s/aluisio.35.247.217.66.nip.io/$DOMINIO/g" "$ORIGEM/deploy/nginx-aluisio.conf" > /etc/nginx/sites-available/aluisio
ln -sf /etc/nginx/sites-available/aluisio /etc/nginx/sites-enabled/aluisio
nginx -t && systemctl reload nginx

for i in $(seq 1 20); do
  curl -fsS http://127.0.0.1:8110/api/health >/dev/null 2>&1 && { echo "API ok"; break; }
  sleep 1
done
echo "Pronto. Rode agora: sudo certbot --nginx -d $DOMINIO"
echo "Usuário: gabinete   Senha inicial em: $DESTINO/senha-inicial.txt (apague depois de anotar)"
