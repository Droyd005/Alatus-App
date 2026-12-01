# WPPConnect v0.8.9 | Integracao exclusiva

O Alatus usa WPPConnect 2.4.7 em Chrome/Edge. Nao existe menu de provedor. Baileys nao esta presente na build atual.

- Instale Chrome ou Edge no Windows. Personalize o caminho com `ALATUS_CHROME_PATH` se o navegador nao for detectado.
- As sessoes WPPConnect estao em `data/wppconnect/tokens` e `data/wppconnect/chrome-profile`, separadas dos arquivos antigos `data/session` e `data/session-backup-*`, que NAO sao excluidos.
- A primeira abertura apos migrar pausa o agendamento existente. Confira a lista de grupos e reative conscientemente.
- Clique em Conectar WhatsApp para receber o QR. Escaneie pelo menu Dispositivos conectados. Use Atualizar grupos apos conectado.
- Confira permissao de postagem dos grupos. Somente grupos com permissao comprovadamente bloqueada sao desativados.
- Teste enviar uma imagem e legenda a um grupo autorizado, conferindo no telefone.
- Envios com resultado incerto nao devem ser repetidos automaticamente, nem pela troca de versao.
- O browser pode consumir mais RAM e demorar para iniciar. Falha de QR: confira Chrome/Edge, disco de dados e `logs/server.log`.
- Se o WPPConnect falhar, solicite rollback para v0.8.8 ou siga o procedimento de `docs/ROLLBACK.md`. O rollback nao recupera historicos apagados e pode nao corrigir erro 405 do Baileys.
- O WPPConnect nao e oficial e pode estar sujeito a limites e suspensoes do WhatsApp.

Referencias: https://wppconnect.io/wppconnect/interfaces/CreateOptions.html e https://wppconnect.io/wppconnect/classes/Whatsapp.html
