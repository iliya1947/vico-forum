# User AI — квалификация FC-I01: rollover после dispatch CAS

04.12.2026, Business-Лёва. Запрос Business-Миры: [#400 comment 7406953182](https://github.com/iliya1947/vico-forum/pull/400#issuecomment-7406953182). [Coordinator review 7](FINAL-COORDINATOR-REVIEW-7.md).

**Проверяемый exact #403: `71880f6bf693e6c99519ad8512e63b79570cf267`, tree `a4321af34515cd8e09fa721f5ca901c485e261e3`. Implementation не менялась.** Current main `973f808146b25559d1f1f04fb8b51bf538dbebe8`: после coordinator baseline `6804f7c...` добавлена только одна строка общего logic journal; product/runtime/contracts не менялись.

## Verdict

**Дефект текущей User AI v1 задачи (A): остаток той же семьи FC-I01.** Это не пятая новая independent finding family и не Stage-6 readiness.

Correction в `71880f6` закрывает `reserve до midnight → startDispatch после midnight`. Он не закрывает `startDispatch до midnight → final fence → physical binding.run после midnight`. Действующий контракт не закрепляет право приписывать такой физический вызов старым суткам только потому, что внутренний CAS прошёл раньше.

Нужен один bounded residual correction package. Новое implementation назначение ещё не выдано; этот результат — qualification, не correction и не SOURCE-CLEAN.

## Почему logical-CAS semantics здесь недостаточна

1. [PLAN §5](PLAN.md#5-провайдер-лимиты-данные-и-эксплуатация) задаёт общий hard account budget перед внешними calls, дневные cost/call ceilings и приоритет translation reserve. Его календарь — UTC с reset в 00:00; учёт основан на безопасных верхних оценках, а не на обещании фактического дешёвого inference.
2. [Минимальный closure Марка](FINAL-INDEPENDENT-REVIEW.md#1-разрешение-на-вызов-после-полуночи-utc-проходит-мимо-нового-дневного-счётчика): каждый разрешённый вызов должен укладываться в действующие дневные лимиты; предыдущий reserve покрывает отправку в нужном окне либо отправка отклоняется.
3. `startDispatch` — durable ownership/exclusion CAS. Он делает attempt armed, чтобы unknown physical outcome не был ошибочно освобождён. Это ещё не событие `binding.run()` и не документированное исключение из daily caps.
4. Между ними есть обязательный async source/authority proof. В воспроизведении proof остаётся разрешающим; нет revoked actor, скрытого источника, чужого owner, retry или просроченного parent. Два разных допустимых явных запроса/документа физически начинаются в новом UTC окне, но первый upper-bound charge/call теряется для его admission.
5. Account-wide Free cutoff и disabled Stage 6 не заменяют локальный admission contract и не защищают выделенную долю переводов от такого under-accounting. Реальное списание Cloudflare этим тестом не измеряется и для данного verdict не требуется.

Следовательно, объявить CAS логическим днём расхода независимо от последующего egress означало бы добавить новое исключение к текущему контракту. Из существующего PLAN и closure Марка оно не следует.

## Production seam

- [`startDispatch`, lines 225–239](https://github.com/iliya1947/vico-forum/blob/71880f6bf693e6c99519ad8512e63b79570cf267/db/workers-ai-admission.ts#L225-L239) проверяет day только внутри account transaction и возвращает boolean.
- [`WorkersAiProvider.call`, lines 241–255](https://github.com/iliya1947/vico-forum/blob/71880f6bf693e6c99519ad8512e63b79570cf267/app/consultant/workers-ai.server.ts#L241-L255) после успешного CAS ждёт `egressFence` для interactive либо `current/revalidate` для document, затем ставит physical call в microtask.
- [`call`, lines 258–276](https://github.com/iliya1947/vico-forum/blob/71880f6bf693e6c99519ad8512e63b79570cf267/app/consultant/workers-ai.server.ts#L258-L276) регистрирует settlement continuation и только потом разрешает microtask. Регистрация `hold` синхронная; отдельного await в ней нет. В последнем guard нет window validity/accounting.
- [`requestUserAiEgressFence`](https://github.com/iliya1947/vico-forum/blob/71880f6bf693e6c99519ad8512e63b79570cf267/app/consultant/dependencies.server.ts#L69-L81) сохраняет обязательный current native source/authority proof после admission. Этот F01-R1 механизм нельзя удалять ради budget fix.

## Детерминированное доказательство

Использованы неизменённые **реальные `WorkersAiProvider` и `WorkersAiAdmissionStore`, Drizzle, PostgreSQL 17.6, migration 0080**. Admission wrapper только записывает вход/выход и делегирует каждый business operation настоящему store. SQL rows и quota decisions не подменяются. Изолированная schema-local `clock_timestamp()` читает fixture table; original store SQL, locks и transactions остаются настоящими.

Синтетические healthy fence/source proof и inference binding заменяют только внешние зависимости. Physical counter растёт **внутри фактически вызванного `binding.run`**, а не при reserve/CAS. Реальный provider рассчитывает upper-bound cost, строит identity, проходит reserve/CAS, вызывает proof, разбирает embedding, подтверждает owned settlement и закрывает turn. Query использует разные явные bound turns; document — разные canonical occurrence/attempt identities.

Управляемый переход **23:59:59.950Z → 00:00:00.050Z** занимает 100 ms модельного времени, поэтому не требует превышать существующий 1500 ms SLA. Sleeps и ожидание реальной полуночи не используются.

| Counterexample | Cost одного attempt, µN | Daily cap, µN | Physical calls нового дня | Сумма их admitted upper bounds, µN | Current-day ledger после двух вызовов |
| --- | ---: | ---: | ---: | ---: | --- |
| query: rollover внутри final egress fence после CAS | 10 164 | 12 164 | 2 | **20 328 > 12 164** | reserved 10 164, calls 1, ai_calls 1 |
| document: rollover внутри final source proof после CAS | 10 318 | 12 318 | 2 | **20 636 > 12 318** | reserved 10 318, calls 1, ai_calls 1 |

В обоих случаях первый CAS подтверждён в `23:59:59.950Z`, первый `binding.run` уже в `00:00:00.050Z`. После известного settlement первого вызова account reset даёт current-day `reserved=0 / calls=0`. Второй обычный reserve/CAS/physical call проходит в том же новом дне. Суммы — верхние cost allocations допуска, **не measured Cloudflare charges**.

По две purpose-проверки каждого control:

| Control | Наблюдение |
| --- | --- |
| same-day | Первый call проходит; второй reserve отвергается purpose cap. Один physical call, прежний charge не возвращается. |
| rollover до CAS | Первый CAS отвергается исправлением `71880f6`; fresh new-day operation проходит. Только один new-day physical call. |
| rollover после CAS, final fence=false | Первый physical call не вызывается; fresh new-day operation проходит. Только один new-day physical call. |

Итог: **2 воспроизведённых counterexamples / 6 controls; все 8 диагностических сценариев подтвердили ожидаемые outcomes**. Это proof данного timing seam, не whole-endpoint native-auth race acceptance. FC-I02/I03/I04 не изменены и не переоткрываются этим verdict.

Raw evidence: `/tmp/user-ai-post-cas-midnight-qualification.jsonl`, SHA-256 **`99b0a88bfea85fdb9566b270aefbd595d060f625255b0e77738b773945a51c17`**. Frozen diagnostic source — в приложении ниже, SHA-256 **`b815c5f46458fe3a6a7b4084960db826872b8262a35c0a427fd286f445d7d488`**. Первый запуск остановился на неверном harness assertion об `Error.name` у custom Error; заменён на `instanceof` двух штатных denial classes, затем весь набор повторён. Это не product finding. Окончательный stderr пуст.

## Минимальная closure без lock через provider I/O

Нужно сохранить старый before-CAS guard и обеспечить current-window покрытие **уже armed, ещё не доказанно settled** старых attempts, которые всё ещё могут физически начаться после rollover.

Консервативный bounded вариант на существующем ledger:

1. Под прежним account lock при UTC reset не обнулять относящуюся к ним потенциальную нагрузку. Carry forward old armed/unsettled exposures в current-day reserved/interactive/backfill/call counters и соответствующие subject/call guards. Текущие колонки уже различают armed и known settled; новый transcript/provider call/table для этого не требуется.
2. Считать всё через те же current account/purpose/call/user caps и translation reserve. В приведённой цепочке первый `complete` или следующий new-day admission первым берёт account lock; pending old charge уже должен занять headroom. Второй call затем не может повторно расходовать полный новый бюджет.
3. Сохранить charge старого окна, no-refund, owner/dedupe, concurrency и exclusion. Carry — консервативное покрытие неопределённого дня старта; оно не является settlement proof и не разрешает retry. Известный callback settlement по-прежнему единственный путь закрыть armed unknown. Допустима избыточная reservation при uncertainty; это не измерение стоимости внешнего провайдера.
4. Такой вариант не добавляет SQL/external wait после final source snapshot и не переносит CAS после него. Final source/authority fence и короткий синхронный хвост до binding остаются на месте. Точный SQL и accounting controls относятся к следующему назначенному correction package, а не к этой qualification.

Можно закрыть seam эквивалентным доказанным window-bound physical-dispatch protocol. Но одного worker-clock сравнения без проверки runtime semantics недостаточно: официальные [Cloudflare performance/timers](https://developers.cloudflare.com/workers/runtime-apis/performance/) и [web standards](https://developers.cloudflare.com/workers/runtime-apis/web-standards/) указывают, что deployed `Date.now`/`performance.now` отражают последний I/O и не продвигаются внутри CPU execution; локальная работа таймеров отличается. Предлагаемый carry-вариант не зависит от такого clock assumption и не требует новой Stage-6 billing policy.

Closure regression обязана пройти через **реальный adapter до `binding.run`**, включая post-CAS fence/microtask interval, для query/document; сохранить same-day, before-CAS reject, no-provider fence denial, translation reserve, owner/replay и unknown exclusion. Проверять не только значение boolean CAS, но и current-day coverage фактически начатых calls.

## Передача

**Следующая — Business-Мира:** принять current-defect verdict по тому же FC-I01 и сформировать один bounded residual correction package/назначение. Затем author correction/self-check → новый stable head → полный affected source/contract/blast-radius review → SOURCE-CLEAN → coordinator runtime → repeat independent Марк.

#403 остаётся frozen `71880f6...`; CI/acceptance не запускались и не анализировались, implementation/schema/dependencies/production config не менялись, Stage 6 inactive. Owner merge закрыт.

## Frozen local diagnostic source

Приложение воспроизводит текущий факт, а не исправляет его. Оно требует текущий synthetic PG17 loopback *_test и dependencies product checkout; абсолютные пути соответствуют execution workspace. Удаляет только свою fixture schema. SHA выше относится к содержимому code block с завершающим newline.

<details>
<summary>WorkersAiProvider + real PG diagnostic (117 lines)</summary>

```typescript
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { WorkersAiAdmissionStore } from '/workspace/vico-user-ai-final/db/workers-ai-admission.ts';
import { WorkersAiProvider } from '/workspace/vico-user-ai-final/app/consultant/workers-ai.server.ts';
import { RetrievalFixtureRetryableError, RetrievalAdmissionDeferredError } from '/workspace/vico-user-ai-final/db/forum-retrieval-document.ts';
import type { UserAiAdmission, UserAiPolicy, ProviderReservation } from '/workspace/vico-user-ai-final/app/consultant/provider-policy.server.ts';

const connection='postgresql://postgres:postgres@127.0.0.1:5439/vico_user_ai_u6_auth_test';
const url=new URL(connection);assert.equal(url.hostname,'127.0.0.1');assert.ok(url.pathname.endsWith('_test'));
const schema='leva_post_cas_midnight_qualification';
const client=new Client({connectionString:connection,options:`-c search_path=${schema},pg_catalog`});
await client.connect();
// A 100ms crossing also fits inside the existing 1500ms lookup/provider SLA.
const before='2026-12-03T23:59:59.950Z', after='2026-12-04T00:00:00.050Z';
let instant=before;
const clock=async(value:string)=>{await client.query('UPDATE fixture_clock SET instant=$1',[value]);instant=value;};
const vector=Array.from({length:256},(_,i)=>i===0?1:0);
const secret='synthetic-post-cas-midnight-key-at-least-32-bytes';
const bytes=(text:string)=>new TextEncoder().encode(text).length;
type Mode='same-day'|'post-cas-midnight'|'fence-denied'|'rollover-before-CAS';
try {
  await client.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE; CREATE SCHEMA ${schema}`);
  await client.query('CREATE TABLE fixture_clock (instant timestamptz NOT NULL)');
  await client.query('INSERT INTO fixture_clock VALUES ($1)',[before]);
  await client.query(`CREATE FUNCTION ${schema}.clock_timestamp() RETURNS timestamptz LANGUAGE sql VOLATILE AS 'SELECT instant FROM ${schema}.fixture_clock'`);
  await client.query((await readFile('/workspace/vico-user-ai-final/drizzle/0080_workers_ai_admission.sql','utf8')).replaceAll('"public".',`"${schema}".`));
  for(const purpose of ['query','document'] as const) for(const mode of ['same-day','post-cas-midnight','fence-denied','rollover-before-CAS'] as Mode[]) {
    await clock(before);
    const cost=(bytes(purpose==='query'?'task: search result | query: OAuth':'title: Public clock source | text: ')+32)*154;
    assert.ok(cost>2000);
    const policy:UserAiPolicy={account:`post-cas-${purpose}-${mode}`,freePlanVerified:true,accountWideCutoffVerified:true,
      statelessDataPolicyVerified:true,tokenBoundVerified:true,dailyMicroNeurons:cost+2000,translationReserveMicroNeurons:1000,
      interactiveMicroNeurons:purpose==='query'?cost:1000,backfillMicroNeurons:purpose==='document'?cost:1000,
      dailyCalls:3,translationReserveCalls:1,perUserDailyCalls:2,concurrency:3,framingTokens:32};
    const real=new WorkersAiAdmissionStore(drizzle(client),policy);
    const reservations:{request:ProviderReservation;accepted:boolean;instant:string}[]=[];
    const grants:{occurrence:string;accepted:boolean;instant:string}[]=[];
    const physical:{instant:string;microNeurons:number}[]=[];
    const lifetimes:Promise<void>[]=[];
    let first=true;
    const admission:UserAiAdmission={
      observeTurn:(...args)=>real.observeTurn(...args),beginTurn:(...args)=>real.beginTurn(...args),
      endTurn:(...args)=>real.endTurn(...args),complete:(...args)=>real.complete(...args),
      reserve:async request=>{
        const accepted=await real.reserve(request);
        reservations.push({request,accepted,instant});return accepted;
      },
      startDispatch:async(...args)=>{
        if(first && mode==='rollover-before-CAS')await clock(after);
        const accepted=await real.startDispatch(...args);
        grants.push({occurrence:args[1],accepted,instant});return accepted;
      },
    };
    const proof=async()=>{
      assert.equal(grants.at(-1)?.accepted,true,'proof must be after a real committed dispatch grant');
      if(first && (mode==='post-cas-midnight'||mode==='fence-denied'))await clock(after);
      return !(first && mode==='fence-denied');
    };
    async function invoke() {
      const provider=new WorkersAiProvider({run:async()=>{
        const last=reservations.at(-1)!;
        assert.equal(last.accepted,true);assert.equal(last.request.microNeurons,cost);
        physical.push({instant,microNeurons:last.request.microNeurons});
        return {data:[{embedding:vector}]};
      }},policy,secret,admission,purpose==='query'?'fixture-actor':null,async()=>true,undefined,
      task=>lifetimes.push(task),async revalidate=>await proof() && await revalidate());
      if(purpose==='query')provider.bindTurn(randomUUID(),randomUUID());
      let result:readonly number[]=[];
      try {
        result=purpose==='query'?await provider.embedQuery('OAuth',new AbortController().signal)
          :await provider.embed([{kind:'title',locale:'en',text:'Public clock source'}],
            {occurrence:randomUUID(),attempt:randomUUID(),revalidate:proof});
      } catch(error) {
        // A denied document dispatch has the existing retryable local result.
        assert.ok(error instanceof RetrievalFixtureRetryableError || error instanceof RetrievalAdmissionDeferredError);
      }
      assert.equal(await provider.endTurn(),true);
      await Promise.all(lifetimes);
      return result.length===256;
    }
    const firstResult=await invoke();
    const account=reservations[0].request.accountKey;
    const budget=async()=> (await client.query('SELECT reserved::text,calls,ai_calls,window_start::text FROM workers_ai_budget WHERE account_key=$1',[account])).rows[0];
    const firstBudget=await budget();
    const firstAttempt=(await client.query('SELECT dispatch_started_at,completed_at FROM workers_ai_attempts WHERE account_key=$1 AND occurrence_key=$2',
      [account,reservations[0].request.occurrenceKey])).rows[0];
    first=false;
    const secondResult=await invoke();
    const finalBudget=await budget();
    assert.equal(firstResult,mode==='same-day'||mode==='post-cas-midnight');
    assert.equal(secondResult,mode!=='same-day');
    assert.equal(reservations[1].accepted,mode!=='same-day');
    assert.equal(firstAttempt.completed_at instanceof Date,true,'known settlement remains owned and recorded');
    if(mode==='rollover-before-CAS')assert.equal(firstAttempt.dispatch_started_at,null);
    else assert.equal(firstAttempt.dispatch_started_at.toISOString(),before);
    const newDayPhysical=physical.filter(call=>call.instant===after);
    const newDayCost=newDayPhysical.reduce((sum,call)=>sum+call.microNeurons,0);
    if(mode==='post-cas-midnight') {
      assert.equal(grants[0].instant,before);assert.equal(grants[0].accepted,true);
      assert.equal(physical.length,2);assert.equal(newDayPhysical.length,2);
      assert.equal(firstBudget.reserved,'0');assert.equal(firstBudget.calls,0);
      assert.equal(finalBudget.reserved,String(cost));assert.equal(finalBudget.calls,1);
      assert.ok(newDayCost>policy.dailyMicroNeurons);
    } else {
      assert.equal(physical.length,1);assert.ok(newDayCost<=policy.dailyMicroNeurons);
    }
    console.log(JSON.stringify({purpose,mode,firstResult,secondResult,cost,dailyLimit:policy.dailyMicroNeurons,
      grants,physical,firstBudget,finalBudget,newDayPhysicalCalls:newDayPhysical.length,newDayPhysicalCost:newDayCost}));
  }
} finally {
  await client.query('SET search_path=public');
  await client.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  await client.end();
}
```

</details>
