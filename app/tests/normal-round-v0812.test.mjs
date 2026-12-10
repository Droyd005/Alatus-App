import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {REPEATABLE_STATUSES,activeGroupIds} from '../src/outbox.mjs';
const s=readFileSync(new URL('../server.mjs',import.meta.url),'utf8');
test('nao existe lote seletivo de recuperacao no servidor',()=>{
 assert.doesNotMatch(s,/previousAutomaticWasRecovery|pendingRecovery\(outbox\)|startOutboxBatch\(\{recovery:/);
 assert.match(s,/startOutboxBatch\(\{repeat:!pending,automated:true\}\)/);
 assert.match(s,/const targetGroupIds=activeGroupIds\(item\);/);
});
test('horario vencido nao gera disparo acumulado',()=>{
 assert.match(s,/horario vencido descartado/);
 assert.match(s,/autoSchedule\.nextRunAt=new Date\(Date\.now\(\)\+autoSchedule\.intervalMinutes\*60_000\)\.toISOString\(\)/);
});
test('resultados incertos e grupos isolados nao sao liberados',()=>{
 assert.equal(REPEATABLE_STATUSES.has('revisar_manualmente'),false);
 assert.deepEqual(activeGroupIds({groupIds:['a@g.us','b@g.us'],quarantinedGroupIds:['b@g.us'],retryGroupIds:['b@g.us']}),['a@g.us']);
});
