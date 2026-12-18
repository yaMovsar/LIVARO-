const {JSDOM}=require('jsdom'), assert=require('node:assert/strict'), fs=require('fs');
const dir=require('path').resolve(__dirname,'../..')+'/';
const html=fs.readFileSync(dir+'LIVARO.html','utf8').replace(/<script src="([^"]+)"><\/script>/g,(_,s)=>'<script>'+fs.readFileSync(dir+s.split('?')[0],'utf8')+'</script>');
const group={t:'Шкаф',items:[{n:'Корпус',p:100,q:1},{n:'Дверь',p:10,q:6},{n:'Ручки',p:0,q:6}]};
const db={cat:[],clients:[],payments:[],templates:[],trash:[],stockMoves:[],cart:{groups:[group],cur:0},orders:[],installments:[],settings:{},lastBackup:Date.now()};
const {window:w}=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/#/order',beforeParse(w){
  w.scrollTo=()=>{};
  w.localStorage.setItem('livaro_db_v1',JSON.stringify(db));
}});
const find=s=>w.document.querySelector(s);
find('[data-act=multiply]').click();
find('#copies').value='10';
find('[data-act=repeat-group]').click();
const groups=()=>JSON.parse(w.localStorage.livaro_db_v1).cart.groups;
assert.equal(groups().length,10);
assert.equal(w.eval('orderTotal(DB.cart.groups)'),1600);
assert.deepEqual([0,1,2].map(i=>groups().reduce((s,g)=>s+g.items[i].q,0)),[10,60,60]);
w.eval("DB.orders=[{status:'ordered',groups:DB.cart.groups}]");
assert.equal(w.stockMap()['Дверь'].res,60);
assert.equal(w.buildPlaces({groups:groups()}).places.filter(p=>p.n===1).length,10);
for(const raw of ['60','-5','0','1.5','']){
  const input=find('[data-ch=quantity][data-i="1"]');
  input.value=raw;
  input.dispatchEvent(new w.Event('change',{bubbles:true}));
  assert.equal(groups()[0].items[1].q,60);
  assert.equal(groups()[1].items[1].q,6);
}
w.eval("DB.orders=[{status:'shipped',shipDate:'2024-02-01',total:100},{status:'ordered',shipDate:'2024-02-02',total:500},{status:'shipped',shipDate:'2024-02-28',total:900},{status:'shipped',shipDate:'2024-01-31',total:200}]; DB.installments=[{date:'2024-02-10',total:100}]");
const result=w.turnoverForecast('2024-02-10');
assert.ok(result.includes('580 ₽') && result.includes('+190,0%'));
setTimeout(()=>w.close(),0);
console.log('OK');
