"""Gera relatório JSON agregado a partir de arquivos públicos CSV do TSE.

Uso:
  python backend/scripts/relatorio_tse.py --ano 2022 caminho/resultado.csv --saida tse-2022.json
  python backend/scripts/relatorio_tse.py --ano 2024 caminho/resultado.csv --saida tse-2024.json

O arquivo pode ser CSV ou ZIP contendo exatamente um CSV. O script não lê dados
de pessoas atendidas e não faz cruzamento com cadastros individuais.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.tse_publico import ArquivoTSEInvalido, agregar_resultados  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Agrega resultados públicos do TSE por território.")
    parser.add_argument("--ano", type=int, choices=(2022, 2024), required=True)
    parser.add_argument("arquivo", type=Path)
    parser.add_argument("--saida", type=Path, required=True)
    args = parser.parse_args()

    if not args.arquivo.is_file():
        parser.error(f"Arquivo não encontrado: {args.arquivo}")
    try:
        dados = agregar_resultados(args.arquivo.read_bytes(), ano_esperado=args.ano)
    except (ArquivoTSEInvalido, OSError) as exc:
        parser.error(str(exc))
    args.saida.parent.mkdir(parents=True, exist_ok=True)
    args.saida.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Relatório gerado: {args.saida}")
    print(f"Linhas: {dados['linhas_processadas']} | Votos somados: {dados['total_votos_registrados']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
