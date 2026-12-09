# ALATUS v0.8.11: diagnostico de desconexao 500

O Baileys 7.0.0-rc14 nao confirmava algumas notificacoes de status, produzindo `Stream Errored (ack)` e desconexoes apos aproximadamente 50 minutos. A correção upstream foi incorporada a 7.0.1, e a v0.8.11 utiliza a versao 7.0.2, que inclui correcoes de seguranca adicionais.

- Referencia: https://github.com/WhiskeySockets/Baileys/issues/2858
- Release: https://github.com/WhiskeySockets/Baileys/releases/tag/v7.0.2

Os eventos em `logs/events.ndjson` agora incluem `detail` (somente classes sanitizadas: `stream_ack`, `erro_500_indeterminado`, `versao_web_rejeitada`, `sessao_removida` ou `outro`) e `connectionDurationMs`. Eles nao armazenam chaves ou conteudo dos eventos recebidos.

O GitHub Actions instala a dependencia e bloqueia a compilacao se a versao nao for 7.0.2 ou o handler `CB:status` estiver ausente.

Nao limpe a sessao. Apos atualizar, valide no Windows com publicacoes automaticas desligadas por mais de 70 minutos. Nunca repita automaticamente mensagens cujo resultado seja incerto. A biblioteca nao oficial continua sujeita as regras da Meta. Tags anteriores continuam disponiveis para rollback.
