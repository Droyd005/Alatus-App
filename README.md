# ALATUS | Publicador de Fretes

Aplicativo Windows de publicacao de fretes em grupos autorizados do WhatsApp, com imagens, legendas, OCR, fila salva e agendamento.

## v0.8.9 | WPPConnect unico provedor (2026-12-01)

- **WPPConnect 2.4.7** substitui o Baileys. Nao ha seletor de provedor.
- **Primeira conexao:** Chrome ou Edge deve estar instalado; clique em Conectar e leia o QR em Dispositivos conectados do WhatsApp.
- As credenciais anteriores do Baileys permanecem armazenadas localmente, sem uso por esta versao, para permitir rollback pela versao anterior.
- A migracao pausa o agendamento uma vez; apos conectar, atualize grupos e revise a lista antes de reativar.
- Envio de imagem com legenda opcional, historico, integracao OCR e fila multicargas permanecem.
- Botao **Apagar TODO o historico** corrigido, com duas confirmacoes compatíveis com Electron. A fila, imagens e sessao ficam preservadas.

## Publicacao e rollback

- Versoes anteriores disponiveis em https://github.com/Droyd005/Alatus-App/releases
- Veja `docs/ROLLBACK.md` e `RECUPERAR_VERSAO.ps1`.
- Testes: `npm --prefix app run check && npm --prefix app test`, `npm --prefix desktop run check && npm --prefix desktop test`.
- Windows: pipeline `.github/workflows/windows-preview.yml` gera instalador e Release apos a tag.

## Avisos importantes

WPPConnect e uma biblioteca **nao oficial**. Mesmo com browser real, o WhatsApp pode recusar conexoes, limitar envios e suspender contas por violacoes das regras. Nao existe garantia de operacao ininterrupta nem de maior velocidade. Publique somente em grupos que autorizaram as mensagens.

A plataforma registra `submetido` quando ha identificador de envio, nao como prova de entrega a todos. Nao repetir automaticamente resultados incertos para evitar duplicacoes.

Todos os dados, historico, QR, credenciais, imagens, perfil de navegador e backups sao locais e **nunca** devem ser enviados ao GitHub. O backend escuta apenas em `127.0.0.1`.
