export function day(date=new Date()){
 return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
}
export function shift(n,from=day()){
 const d=new Date(from+'T12:00');d.setDate(d.getDate()+n);return day(d)
}
export const amount=n=>Number(n).toLocaleString('id-ID')
export const rp=n=>(n<0?'−':'')+'Rp'+amount(Math.abs(n))
export const fmt=(date)=>new Date(date+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
export const uid=()=>crypto.randomUUID().slice(0,12)
export function empty(name){
 return {version:1,example:false,name,products:[],people:[],orders:[],events:[],tasks:{},appointments:[],entries:[],bank:[],accounts:['Kas','BCA'],next:1049}
}
export function log(d,title,info,extra={}){
 d.events.unshift({id:uid(),date:day(),time:new Date().toTimeString().slice(0,5),title,info,...extra})
}
export function post(d,account,value,title,type,order='',date=day()){
 if(!d.accounts.includes(account)||!Number.isSafeInteger(value)||!value)throw Error('Periksa akun dan nominal')
 d.entries.unshift({id:uid(),date,account,value,title,type,order,time:new Date().toTimeString().slice(0,5)})
}
export function order(d,buy,party,lines,due){
 if(!d.people.some(p=>p.id===party&&p.buy===buy)||!lines.length||!due)throw Error('Lengkapi data pesanan')
 const items=lines.map(l=>{
 const p=d.products.find(x=>x.id===l.product)
 if(!p||![l.qty,l.price].every(v=>Number.isSafeInteger(v)&&v>0))throw Error('Jumlah dan harga harus bilangan bulat positif')
 return {...l,name:p.name,cost:p.cost}
 })
 const total=items.reduce((sum,l)=>sum+l.qty*l.price,0)
 if(!Number.isSafeInteger(total))throw Error('Total terlalu besar')
 const id=(buy?'PO-':'INV-')+d.next++
 d.orders.unshift({id,buy,party,items,due,date:day(),total,paid:0,done:false})
 log(d,buy?'Pesanan pembelian dibuat':'Faktur dibuat',id,{order:id,value:total})
 return id
}
export function fulfill(d,id){
 const o=d.orders.find(x=>x.id===id)
 if(!o||o.done)throw Error('Pesanan sudah selesai')
 const totals={}
 for(const l of o.items)totals[l.product]=(totals[l.product]||0)+l.qty
 for(const [key,q] of Object.entries(totals)){
 const p=d.products.find(x=>x.id===key)
 if(!o.buy&&p.stock<q)throw Error('Stok '+p.name+' tidak cukup')
 }
 for(const [key,q] of Object.entries(totals)){
 const p=d.products.find(x=>x.id===key),before=p.stock
 p.stock+=o.buy?q:-q
 log(d,'Mutasi stok',p.name,{before,after:p.stock,product:key,order:id})
 }
 o.done=true;o.closed=day()
 log(d,o.buy?'Barang diterima':'Pesanan dikirim',id,{order:id})
}
export function pay(d,id,sum,account){
 const o=d.orders.find(x=>x.id===id)
 if(!o||!Number.isSafeInteger(sum)||sum<=0||sum>o.total-o.paid)throw Error('Nominal melebihi sisa tagihan atau tidak valid')
 post(d,account,o.buy?-sum:sum,id,o.buy?'Pembelian':'Penjualan',id)
 o.paid+=sum
 log(d,o.total===o.paid?'Lunas':'Pembayaran sebagian',account,{order:id,value:sum})
}
export function reconcile(d,bankId,entryId){
 const b=d.bank.find(x=>x.id===bankId),e=d.entries.find(x=>x.id===entryId)
 if(!b||!e||b.match||d.bank.some(x=>x.match===e.id)||e.value!==b.value||e.account!==b.account)throw Error('Pasangan tidak cocok')
 b.match=e.id;log(d,'Rekonsiliasi',b.title+' · '+e.title)
}
export function demo(){
 const d=empty('Toko Sinar Jaya');d.example=true
 d.people=['Toko Melati','Kedai Nusa','Toko Sejahtera','Kopi Pagi','CV Maju Jaya','Ruang Seduh','PT Bumi Kopi','PT Kopi Sejahtera','CV Agro Lestari','PT Nusantara Teh'].map((name,i)=>({id:'c'+i,name,buy:i>=6,city:['Pekanbaru','Dumai','Siak'][i%3],contact:'',lead:2+i%3}))
 d.products=['Kopi Arabika 250 g','Kopi Robusta 1 kg','Kopi Liberika','Kopi House Blend','Teh Hitam','Teh Hijau','Teh Oolong','Teh Melati','Gula Aren'].map((name,i)=>({id:'p'+i,name,stock:[12,84,51,32,40,8,58,39,62][i],min:15,cost:30000+i*5000,price:50000+i*7000,vendor:'c'+(i<4?6+i%3:9)}))
 post(d,'BCA',21500000,'Saldo awal','Modal','',shift(-40))
 post(d,'Kas',4800000,'Saldo awal','Modal','',shift(-40))
 for(let i=35;i>0;i--){
 const income=i%3!==0
 post(d,i%4?'BCA':'Kas',(income?1:-1)*(310000+i*67900%920000),income?'Penjualan langsung':'Biaya operasional',income?'Penjualan':'Beban','',shift(-i))
 }
 d.next=1041
 for(let i=0;i<8;i++){
 const buy=i===3||i===4
 const id=order(d,buy,buy?'c'+(6+i%3):'c'+(7-i)%6,[{product:'p'+(7-i),qty:i===7?69:i+2,price:i===7?50000:45000+i*10000}],shift(i===7?-3:i-1))
 const o=d.orders[0];o.stage=i===6?1:0;o.date=shift(-17+i);o.done=i<4||i===7
 d.events[0].date=o.date
 if(i<4||i===7){
 pay(d,id,i===7?1050000:o.total,'BCA')
 d.events[0].date=d.entries[0].date=shift(i===7?-1:-10+i)
 }
 }
 d.bank=d.entries.filter(e=>e.account==='BCA').slice(0,6).map((e,i)=>({...e,id:uid(),title:'Mutasi '+e.title,match:i>1?e.id:''}))
 d.appointments=[{id:uid(),date:day(),time:'10:30',title:'Cek stok gudang'},{id:uid(),date:shift(2),time:'14:00',title:'Temu pemasok'}]
 for(const [i,stage] of [[0,2],[2,0],[3,1],[6,2],[7,0]]){
 const id=order(d,false,'c'+i%6,[{product:'p'+i,qty:i+1,price:d.products[i].price}],shift(i+1))
 d.orders[0].stage=stage
}
order(d,true,'c6',[{product:'p0',qty:60,price:30000}],shift(2))
d.orders.sort((a,b)=>Number(b.id==='INV-1048')-Number(a.id==='INV-1048'))
d.events.sort((a,b)=>b.date.localeCompare(a.date))
 return d
}
