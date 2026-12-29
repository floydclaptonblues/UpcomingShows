import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('admin page uses only same-origin scripts and browser encryption',()=>{
 const html=read('admin/index.html'),code=read('admin/admin.js');
 assert.match(html,/script-src 'self'/);
 assert.match(html,/connect-src https:\/\/api\.github\.com/);
 assert.match(html,/admin\.js/);
 assert.match(code,/PBKDF2/);
 assert.match(code,/AES-GCM/);
 assert.match(code,/600000/);
 assert.match(code,/localStorage\.setItem\(vaultName,JSON\.stringify\(ciphertext\)\)/);
 assert.doesNotMatch(code,/localStorage\.setItem\(vaultName,\s*token\)/);
 assert.match(code,/sha:state\.sha/);
 assert.match(code,/confirm\(/);
});

test('existing BMC calendar retains valid dates, no duplicate times and explicit closures',()=>{
 const data=JSON.parse(read('shows.json'));
 assert.ok(Array.isArray(data.shows)&&data.shows.length>0);
 const found=new Set();
 const months=['january','february','march','april','may','june','july','august','september','october','november','december'];
 for(const day of data.shows){
   assert.ok(typeof day.date==='string');
   let iso=day.isoDate;
   if(!iso){
     const m=day.date.match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})/);
     assert.ok(m);
     const y=(data.month||'').match(/20\d{2}/);
     assert.ok(y);
     iso=y[0]+'-'+String(months.indexOf(m[1].toLowerCase())+1).padStart(2,'0')+'-'+m[2].padStart(2,'0');
   }
   assert.match(iso,/^\d{4}-\d{2}-\d{2}$/);
   assert.ok(!found.has(iso),'duplicate day '+iso);
   found.add(iso);
   assert.ok(Array.isArray(day.shows));
   if(day.closed) assert.equal(day.shows.length,0);
   const times=new Set();
   for(const event of day.shows){
     assert.ok(typeof event.artist==='string'&&event.artist.trim());
     assert.match(event.time,/^\d{1,2}:\d{2} (AM|PM) – \d{1,2}:\d{2} (AM|PM)$/);
     const start=event.time.split(' – ')[0];
     assert.ok(!times.has(start),'duplicate slot on '+iso+': '+start);
     times.add(start);
   }
 }
});

test('December 2026 calendar retains 39 shows, two closures and New Years Eve slots',()=>{
 const data=JSON.parse(read('shows.json')),days=data.shows.filter(d=>d.isoDate?.startsWith('2026-12-'));
 assert.equal(days.length,17);
 assert.equal(days.reduce((n,d)=>n+d.shows.length,0),39);
 assert.deepEqual(days.filter(d=>d.closed).map(d=>d.isoDate),['2026-12-24','2026-12-25']);
 const show=(d,t)=>days.find(x=>x.isoDate==='2026-12-'+d).shows.find(x=>x.time.startsWith(t));
 assert.equal(show('03','6:00 PM').artist,'DEEJ TFK MOTHER RUCKUS');
 assert.equal(show('05','9:00 PM').artist,'PAGGY PRINE & SOUTHERN SOUL');
 assert.equal(show('05','6:00 PM').artist,'FERAL HOUSECATS');
 assert.equal(show('12','6:00 PM').artist,'BEBE & THE NEW STANDARD');
 assert.equal(show('12','9:00 PM').artist,'FERAL HOUSECATS');
 assert.equal(show('31','4:00 PM').artist,'MOTHER RUCKUS');
 assert.equal(show('31','7:00 PM').artist,'PAGGY PRINE & SOUTHERN SOUL');
 assert.equal(show('31','10:00 PM').artist,'KEEP IT ROLLING BRASS BAND');
 assert.equal(show('31','10:00 PM').end_time_next_day,true);
 assert.deepEqual(days.find(d=>d.isoDate==='2026-12-31').shows.map(s=>s.time.split(' – ')[0]),['4:00 PM','7:00 PM','10:00 PM']);
 assert.ok(days.every(d=>d.shows.every(s=>s.end_time_confirmed===false)));
 assert.equal(data.shows.filter(d=>!d.isoDate?.startsWith('2027-01-')).reduce((n,d)=>n+d.shows.length,0),127);
});

test('January 2027 calendar has 48 shows and revised start times',()=>{
 const data=JSON.parse(read('shows.json')),days=data.shows.filter(d=>d.isoDate?.startsWith('2027-01-'));
 assert.equal(days.length,19);
 assert.equal(days.reduce((n,d)=>n+d.shows.length,0),48);
 assert.deepEqual(days.map(d=>Number(d.isoDate.slice(-2))),[1,2,3,7,8,9,10,14,15,16,17,21,22,23,24,28,29,30,31]);
 for(const d of days){
  const starts=d.shows.map(s=>s.time.split(' – ')[0]);
  assert.deepEqual(starts,/^(Saturday|Sunday)/.test(d.date)?['4:00 PM','7:00 PM','10:00 PM']:['7:00 PM','10:00 PM']);
  assert.ok(d.shows.every(s=>s.end_time_confirmed===false));
  assert.equal(d.shows.at(-1).end_time_next_day,true);
 }
 assert.equal(days[0].shows[0].artist,'KIM INDA WIND BAND');
 assert.equal(days.at(-1).shows.at(-1).artist,'MOJO WORKERS');
});
