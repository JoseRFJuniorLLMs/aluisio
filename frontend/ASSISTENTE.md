# Assistente Aluisio

O painel flutuante oferece conversa por texto e voz com o Gemini Live. Pode buscar no `GUIA-ASSISTENTE.md`, consultar os totais gerais, abrir telas disponíveis ao usuário e preparar um novo cadastro para revisão manual. O assistente não salva alterações.

## Ativação

1. Instale as dependências de `frontend/requirements.txt` no ambiente Python do frontend.
2. Configure `GEMINI_API_KEY` no ambiente do serviço web ou no arquivo `.env` do frontend. O modelo padrão é `gemini-live-1`. Para usar outro modelo compatível com Live, configure `GEMINI_LIVE_MODEL`.
3. Reinicie o serviço web. Para o microfone no navegador, use HTTPS ou localhost.

O uso da API pode gerar cobranças. A conversa e os dados ditados são enviados ao Google. Os totais consultados são limitados aos indicadores gerais. O painel fica disponível aos usuários que já entraram no sistema.

Ao abrir outra página, a conexão de voz termina e pode ser iniciada novamente. A navegação não preserva o histórico da conversa.

## Atualizar o SDK do navegador

O arquivo `static/vendor-genai.js` já está incluído. Para reconstruí-lo, execute `npm install` e `npm run build` em `frontend/assistente-build` com uma versão atual do Node compatível com Vite 8. A licença do SDK está em `assistente-build/LICENSE-google-genai`.

## Verificação

Execute `python -m unittest discover -s tests` dentro de `frontend` depois de instalar as dependências. Os testes usam um cliente Gemini simulado. A conversa real exige uma chave válida e acesso ao serviço do Google.
