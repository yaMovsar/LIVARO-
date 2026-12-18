const { JSDOM } = require('jsdom');
const fs = require('fs'), dir = require('path').resolve(__dirname,'../..')+'/';
const html = fs.readFileSync(dir + 'LIVARO.html', 'utf8').replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(dir + s.split('?')[0], 'utf8') + '<\/script>');
const errors = [];
const ord = (id, no, date, status) => ({ id, no, date, shipDate: status === 'ordered' ? null : date, shippedAt: no, status: status || 'shipped', clientId: 'c1', groups: [{ t: 'Ш', items: [{ n: 'Ш', q: 1, p: 1000 }] }], total: 1000, createdAt: no });
const db0 = { v: 1, templates: [], trash: [], clients: [{ id: 'c1', name: 'Тест', opening: 0 }], payments: [], cat: [],
  orders: [ord('a', 1, '2026-01-15'), ord('b', 2, '2026-09-28'), ord('c', 3, '2026-10-05'), ord('d', 4, '2026-10-23'), ord('e', 5, '2026-08-01', 'ordered')],
  cart: { groups: [{ t: 'Шкаф 1', items: [] }], cur: 0 }, nextNo: 6, lastBackup: Date.now(), notice: '' };

const assert = require('assert');
db0.clients[0].name='Мир мебели';
db0.payments=['pending','received'].map((status,i)=>({id:'p'+i,clientId:'c1',method:'driver',date:'2026-09-10',receivedDate:'2026-10-12',amount:500,status}));
const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/#/client/c1',beforeParse(w){
 w.scrollTo=()=>{};w.localStorage.setItem('livaro_db_v1',JSON.stringify(db0));
}});
const w=dom.window,d=w.document,q=s=>d.querySelector(s),click=a=>q('[data-act="'+a+'"]').click();
click('statement');w.render();click('range-open');
q('#r-from').value='2026-10-05';q('#r-to').value='2026-10-23';click('rp-apply');
assert.equal(d.querySelectorAll('.st-summary').length,4);
assert.match(q('.st-stats').textContent,/долг 2 000/);
assert.match(q('.st-total').textContent,/долг 3 500/);
let printed=false;w.print=()=>printed=true;click('print');assert(printed);
w.eval("DB.orders[2].groups[0].items=Array.from({length:80},()=>({n:'Шкаф Белый',q:1,p:1000}));DB.orders[2].total=80000;render()");
assert.equal(d.querySelectorAll('.st-item').length,0);
assert.equal(d.querySelectorAll('.st-model').length,2);
assert.match(q('.st-model').textContent,/80 000/);
assert.equal(d.querySelectorAll('.st-receipt').length,1);
const toggle=()=>q('[data-ch="statement-items"]').click();
toggle();
assert.equal(d.querySelectorAll('.st-item').length,81);
assert.equal(d.querySelectorAll('.st-page').length,4);
assert.match(q('.st-total').textContent,/82 500/);
w.eval("UI.statementRange=rangeOf('Всё время');render()");
assert.equal(d.querySelectorAll('.st-summary').length,6);
w.eval("UI.statementRange={from:'2027-01-01'};render()");
assert.equal(d.querySelectorAll('.st-page').length,1);
assert.match(q('.st-total').textContent,/82 500/);
toggle();
w.eval("UI.statementRange=rangeOf('Всё время');DB.orders[2].groups=Array.from({length:80},()=>({t:'Шкаф <Белый>',items:[{n:'Корпус',p:1000,q:1}]}));render()");
assert.equal(d.querySelectorAll('.st-model').length,83);
assert.ok(d.querySelectorAll('.st-invoice').length>4);
assert.match(d.querySelectorAll('.st-total')[0].textContent,/82 500/);
console.log('statement OK');
