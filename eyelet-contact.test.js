import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeIron} from './dist/iron.js';
import {fittingContacts} from './tools/check-eyelets.mjs';

for(const id of ['iron','black','copper','briar']){
  test(id+' eyelets and hook bases meet the folded leather on both sides',()=>{
    const bytes=readFileSync(new URL('./dist/assets/'+id+'.bin',import.meta.url));
    const rows=fittingContacts(decodeIron(Uint8Array.from(bytes).buffer,false,id));
    assert.equal(rows.length,14);
    for(const side of [-1,1]){
      const flank=rows.filter(row=>row.side===side);
      assert.equal(flank.filter(row=>row.kind==='eyelet').length,4);
      assert.equal(flank.filter(row=>row.kind==='hook').length,3);
      for(const row of flank){
        // The hidden edge must stay below the leather even after quarter
        // unit packing. Sinking the whole fitting would hide the crown.
        const label=id+' '+row.kind+' on side '+side;
        assert.ok(row.samples>=72,label);
        assert.equal(row.open,0,label);
        assert.ok(row.high<-.2&&row.low>-1.6,label+' seating');
        assert.ok(row.minCrown>1&&row.maxCrown<4.1,label+' crown');
        assert.ok(row.maxInset<-.25,label+' leather impression');
      }
    }
  });
}
