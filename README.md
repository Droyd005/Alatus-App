# ALATUS v0.8.10 | Recuperação de estabilidade

O motor de publicação da **v0.8.8** foi restaurado porque funcionava melhor na operação real. A v0.8.9 trocou Baileys por WPPConnect e apresentou timeout; não faz parte desta versão.

- O sistema preserva imagens, legendas, agendamentos, seleção de grupos e fila do disco.
- O Baileys continua sendo uma integração não oficial do WhatsApp. Publique somente em grupos que autorizaram anúncios.
- Erro **405**: o aplicativo faz apenas uma recuperação consultando a versão atual do WhatsApp Web, preservando credenciais. Se falhar, mostra erro em vez de tentar indefinidamente.
- O botão **Apagar TODO o histórico** usa agora duas confirmações nativas.
- Uma mensagem incerta nunca é reenviada automaticamente para o mesmo grupo.
- Dados da sessão WPPConnect são preservados, mas não funcionam com a sessão Baileys; pode ser necessário vincular novamente via QR.

## Publicação
Extraia o ZIP em `Z:\Alatus\Att` e execute `PUBLICAR_V0810.ps1`. O script utiliza o commit verificado da v0.8.9 e restaura exatamente os arquivos da tag `v0.8.8` antes de aplicar as correções pontuais e publicar a tag `v0.8.10`. Não altera os dados instalados no PC. A Release será montada pelo GitHub Actions.

## Testes
`npm --prefix app run check && npm --prefix app test` e `npm --prefix desktop run check && npm --prefix desktop test`. A validação real de conexão e envio em Windows é indispensável.

## Rollback
Veja `docs/ROLLBACK.md` e o script `RECUPERAR_VERSAO.ps1` incluídos no pacote. Tags já existentes não serão apagadas ou reescritas.
