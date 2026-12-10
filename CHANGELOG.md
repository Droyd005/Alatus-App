# Histórico de alterações | ALATUS Publicador de Fretes

## [0.8.12] - 2026-12-10

- Removido o caminho de lote seletivo de recuperacao. Falhas continuam registradas, sem disparos adicionais.
- Horarios vencidos durante lote ativo sao descartados. O intervalo seguinte comeca apos o termino da rodada automatica.
- Preservados os cadastros, a sessao, as permissoes e a protecao contra reenvio de resultados incertos. Nenhuma carga em revisao e liberada automaticamente.
- Mantido Baileys 7.0.2.

## [0.8.11] - 2026-12-09

### Conexao e seguranca
- Baileys atualizado de 7.0.0-rc14 para **7.0.2**, incorporando o ACK para notificacoes `<status>` e reparos de seguranca (WhiskeySockets/Baileys#2858).
- Desconexao 500 registra classificacao sanitizada e tempo de conexao. Nenhuma credencial, conteudo de mensagens ou identificador de destinatario e gravado nesse diagnostico.
- GitHub Actions valida a versao da biblioteca e a presenca do handler `CB:status` antes de compilar o instalador.
- A fila, o agendamento, as permissoes e o tratamento de envios incertos permanecem sem modificacoes.
- Testes simulados nao substituem validacao com a conta no Windows por mais de 70 minutos. A atualizacao nao elimina o risco de restricao por ferramentas nao oficiais.

## [0.8.10] - 2026-12-01

### Recuperação de estabilidade
- Restaurado integralmente o motor de envio Baileys e fila da v0.8.8, que foi a versão mais estável nos testes reais relatados pelo operador.
- Removidos do código ativo WPPConnect, Chromium e testes exclusivos da v0.8.9. O código e as tags históricos permanecem no Git.
- Tratamento pontual do erro de conexão 405: tenta inicialmente o protocolo da v0.8.8 e, somente diante de rejeição, consulta a revisão atual do WhatsApp Web e faz uma única tentativa de recuperação.
- Preserva credenciais, sessão, fila e backups; não faz logout automático nem tenta reenviar destinos incertos.
- Corrigida a confirmação do botão Apagar TODO o histórico: duas confirmações `confirm()` compatíveis com Electron, sem `prompt()`.
- Inclusos testes de regressão de protocolo e confirmação; rollback pode ser feito por uma tag estável.

### Limitações
- Testes locais não substituem a validação real de conexão com o WhatsApp; provedores não oficiais podem falhar diante de mudanças da plataforma.
- A sessão WPPConnect da 0.8.9 não é importada para Baileys; o QR pode ser solicitado, enquanto os backups anteriores permanecem intactos.
- A revisão Web mais recente pode, em situações específicas, ser incompatível com a versão instalada do Baileys. Se houver nova recusa, o aplicativo para e fornece diagnóstico, sem loops intermináveis.

## [0.8.9] - 2026-12-01

### Adicionado
- Provedor opcional **WPPConnect 2.4.7** com Chrome/Edge, QR Code, grupos e imagens com legendas; Baileys mantido como escolha alternativa.
- Seletor de provedor no painel e persistencia por instalacao. Mudanca pausa o agendamento, limpa a lista de grupos da interface e exige nova conexao e validacao.
- Sessao Chromium e tokens WPPConnect separados dos arquivos do Baileys; QR e credenciais nunca sao publicados no Git.
- Testes de simulacao com mock de navegador, eventos de ACK, limites de permissao, envio de imagem, troca de provedor e persistencia.

### Corrigido
- Botao **Apagar TODO o historico** passa a usar duas confirmacoes nativas (`confirm()`), sem `prompt()` que nao funciona no Electron.
- Documentacao e guia de diagnostico para conexao WPPConnect, incluido requisito de Chrome/Edge.

### Atencao
- A integracao WPPConnect ainda requer teste de pareamento e envio REAL no Windows; 117 testes locais com mock/simulacao nao provam estabilidade na plataforma.
- Provedores nao oficiais podem sofrer restricoes do WhatsApp. Nunca alternar de provedor e reenviar automaticamente mensagens com resultado incerto.

## [0.8.8] - 2026-11-27

### Adicionado
- Identificação de grupos onde somente administradores podem publicar. Grupos comprovadamente restritos ficam indisponíveis para seleção e são ignorados na fila.
- Em rodadas automáticas, um grupo recusado não interrompe os outros destinatários autorizados; resultados incertos continuam isolados sem reenvio automático.
- **Apagar TODO o histórico**: limpa inclusive registros `revisar_manualmente` mediante confirmação dupla, sem apagar fila, perfil, imagens ou sessão WhatsApp.
- Registro dos IDs de tentativas antigas para manter proteção contra duplicidade mesmo após a limpeza total.
- Ferramenta `RECUPERAR_VERSAO.ps1` e `docs/ROLLBACK.md`: recuperação a partir de uma tag estável como um novo release, com versão superior e sem reescrever a história do Git.

### Mantido
- **Versão 0.8.8** publicada em 27/11/2026, preservada por tag e Release.
- A limpeza antiga continua disponível, preservando os registros sob revisão.
- O changelog do projeto é mantido e incrementado a cada release.
- A limpeza total não apaga auditoria técnica em `logs/events.ndjson` nem o controle de tentativas anteriores; os dados continuam locais.

## [0.8.7] - 2026-11-20
- Legendas manuais livres, sem perfil, texto fixo ou telefone obrigatório.
- Reenvio seletivo de cargas concluídas sem bloquear por outras em revisão.
- Preparação de grupos comprovadamente não tentados após envio incerto.

## [0.8.6] - 2026-11-20
- Agendamento contínuo da fila e recuperação seletiva de falhas confirmadas.
- Preservação de tentativas incertas para evitar duplicidade.

---

## Histórico anterior (mantido do repositório)

## 0.7.1
- Updater via GitHub Releases na abertura, com confirmação e proteção da fila de envios.
- Pipeline de tag valida dependências, gerador NSIS e latest.yml antes de publicar.
- Teste HTTP executado sem concorrência entre arquivos para reduzir condição de corrida.

## [0.7.0] - 2026-11-17

### Adicionado
- Fila persistente com imagens, origem, destino, veículo, legenda e grupos exclusivos por carga.
- Importação múltipla de PNG/JPG/WEBP com OCR individual.
- Ações de adicionar/remover carga, iniciar lote, interromper os próximos envios e limpar finalizados.
- Registro de progresso por grupo, rejeição de tentativas repetidas e bloqueio em resultado incerto.
- Recuperação segura após reinício, sem retomada automática de envio.
- Documentação `docs/FILA_MULTICARGAS.md` e testes integrados com 12 cargas distintas.

### Mantido
- Conexão WhatsApp e envio sequencial sem pausa fixa, sem paralelismo.
- Interface desktop, perfil da empresa e histórico de envios.
- Correção CI-D03 com inclusão explícita de dependências do backend no instalador.

# Histórico de versões

## v0.6.1-desktop-preview (2026-11-17)

- Removida completamente a pausa programada entre grupos (`ALATUS_SEND_INTERVAL_MS` e `delayMs` excluídos).
- A fila aguarda apenas a conclusão de cada tentativa antes da próxima, sem paralelismo nem reenvio automático.
- Textos do painel e documentação atualizados; incluído teste de regressão sem pausa artificial.
- A v0.6.1 ainda requer compilação e validação no Windows antes da distribuição estável.

## v0.6.0-desktop-preview (2026-11-17)

- Interface própria usando Electron, sem abrir navegador externo; instalador Windows NSIS com atalho na Área de Trabalho.
- Ao fechar, encerra o socket e o servidor, preservando credenciais e perfil para reconectar ao reabrir.
- Na primeira abertura, opção explícita de usar os dados existentes no SSD `Z:\ALATUS`.
- Fila sequencial sem pausa fixa entre grupos, cache de metadata de grupos e imagem pré-carregada uma vez.
- Novo diagnóstico `D00-D08`, testes de encerramento, cache e segurança local.
- GitHub Actions compila instalador; compilação e uso em Windows ainda pendentes de validação real.

# Histórico

## 0.5.0-preview — 2026-11-17

- Introduz `ALATUS.exe` portátil para Windows x64, compilado em Go sem dependências Go externas.
- Bootstrap inicial gratuito de Node.js 26.13.1 com verificação SHA256 oficial e instalação de dependências npm.
- Introduz perfil individual por instalação, obrigatório em instalações novas, com migração de valores legados da ALATUS quando houver histórico existente.
- Retira rotas e contatos operacionais reais dos testes públicos; adiciona testes de configuração.
- Repositório Git local, documentação Markdown por etapa, licença MIT e workflow GitHub Actions para empacotamento.
- **Ainda não validado** em instalação limpa no Windows; mantém o núcleo de envio validado na v0.4.

## 0.4 — 2026-11-17

- Reconexão ao QR, seleção em massa de grupos, fila sequencial com histórico e interrupção.
- Operador informou que o fluxo real funcionou no Windows.

- Perfil obrigatório após migração quando ausente, sem telefone padrão embutido no código público.
