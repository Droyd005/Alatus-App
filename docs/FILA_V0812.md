# Fila v0.8.12

Foi removido o lote seletivo de recuperacao. Falhas confirmadas continuam no historico, mas nao iniciam outro lote. O agendamento normal conserva o intervalo configurado e nao acumula horarios vencidos. A rodada seguinte fica agendada a partir do termino da rodada automatica.

A fila, os arquivos, as legendas e os grupos cadastrados sao preservados. Nao ha liberacao automatica de resultados incertos, nem reenvio a grupos sem permissao. Nenhuma tentativa ambigua deve ser considerada comprovadamente nao enviada. A alteracao nao muda a integracao ou contorna restricoes da plataforma.

Os testes de regressao verificam a ausencia do caminho de recuperacao e de disparo acumulado. Validar a instalacao em Windows e usar simulacao para verificar a fila.