# Recuperação ALATUS v0.8.10

A versão v0.8.9 substituiu Baileys por WPPConnect e o operador relatou timeouts no envio real. Para reduzir a chance de regressões, v0.8.10 restaura as funcionalidades de v0.8.8 (tag `v0.8.8`) e incorpora somente as correções de conexão 405 e limpeza total do histórico.

## Verificar em Windows
1. Feche a fila e faça backup local de `data/`, `images/` e `logs/` do diretório de dados utilizado; não envie backups de sessão para ninguém.
2. Atualize para a nova release depois de o GitHub Actions concluir a compilação.
3. Clique em Conectar WhatsApp. Caso seja solicitado, escaneie um QR novo com a mesma conta. Não apague os diretórios antigos de sessão; um backup pode existir em `data/session-backup-*`.
4. Faça um envio manual somente para um grupo autorizado e confira no celular se a mensagem chegou.
5. Ative a agenda somente depois do teste real. Evite grupos onde somente administradores enviam.
6. Caso o erro 405 persista, recolha apenas mensagens técnicas sem dados pessoais dos logs, ou peça rollback da tag v0.8.8.

O código 405 pode ocorrer por protocolo obsoleto, mas não comprova bloqueio da conta. A recuperação usa um único retry com uma revisão atualizada e deixa a sessão intacta.

## Diagnóstico
- 405 logo na abertura: revisão de protocolo Web rejeitada. A versão atual é consultada só depois da primeira rejeição.
- 401: autenticação inválida. Não recuperável alterando a revisão.
- Timeout de envio: conferir se houve entrega no WhatsApp antes de repetir manualmente, para evitar duplicar.
- Limpeza total: exige duas caixas de confirmação e só atua sobre `jobs.json`; não remove a fila nem a sessão.
