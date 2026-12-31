# Inteligência territorial — resultados públicos do TSE (2022 e 2024)

## Escopo desta entrega

O importador processa arquivos públicos de resultados do TSE e produz totais descritivos por município, zona, seção, cargo e candidato/partido (campo votável). Os dados eleitorais permanecem separados dos cadastros individuais do Aluisio.

Esta etapa não implementa classificação de pessoas, pontuação de probabilidade de voto, inferência de opinião política ou seleção individual para mobilização.

## Arquivos esperados

Baixe no Portal de Dados Abertos do TSE os arquivos de **votação por seção eleitoral** para:
- Eleições Gerais de 2022;
- Eleições Municipais de 2024.

Portal oficial: https://dadosabertos.tse.jus.br/

O importador espera os campos usuais dos arquivos de votação por seção:
- `ANO_ELEICAO`
- `SG_UF`
- `CD_MUNICIPIO`
- `NM_MUNICIPIO`
- `NR_ZONA`
- `NR_SECAO`
- `DS_CARGO`
- `NR_VOTAVEL`
- `NM_VOTAVEL`
- `QT_VOTOS` (ou `QT_VOTOS_NOMINAIS`)

O leitor aceita CSV delimitado por ponto e vírgula, vírgula ou tabulação, UTF-8/UTF-8 BOM ou Latin-1. Também aceita ZIP contendo exatamente um CSV.

## Execução

Na raiz do repositório:

```bash
python backend/scripts/relatorio_tse.py --ano 2022 dados/votacao_secao_2022.csv --saida dados_processados/tse-2022.json
python backend/scripts/relatorio_tse.py --ano 2024 dados/votacao_secao_2024.csv --saida dados_processados/tse-2024.json
```

Os arquivos JSON gerados incluem:
- totais de votos registrados por município;
- totais por zona;
- totais por seção;
- resultados agregados por cargo e votável;
- quantidade de linhas processadas e ignoradas.

## Limitações

- O script não baixa arquivos automaticamente: os arquivos devem ser obtidos no portal oficial.
- O resultado é uma agregação descritiva dos registros contidos no arquivo enviado; não substitui a totalização oficial do TSE.
- Arquivos de diferentes turnos devem ser tratados separadamente para evitar somas indevidas. Antes de comparar eleições, filtre e confira o turno e o cargo.
- Não há integração com CPF, título eleitoral, endereço, histórico de atendimento ou grafo de pessoas.
- O relatório JSON deve ser conferido antes de ser publicado ou utilizado em painéis.

## Próxima etapa técnica

Após validar os arquivos específicos de 2022 e 2024 utilizados pelo projeto, pode-se adicionar uma tela de importação e visualização territorial com filtros de ano, município, zona, seção e cargo. A visualização deve continuar restrita a estatísticas agregadas.
