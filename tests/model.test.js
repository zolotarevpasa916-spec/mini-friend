const assert=require("node:assert/strict");
const D=require("../app/src/main/assets/js/data.js");
const {fresh,finish,purchase}=
    require("../app/src/main/assets/js/model.js");

const s=fresh(D);

assert.deepEqual(s.unlocked,[0]);
assert.equal(s.coins,0);
assert.deepEqual(s.stats[0],[1,0,10]);

finish(D,s,0,8);
assert.equal(s.coins,26);
assert.ok(s.unlocked.includes(1));
assert.equal(s.stats[0][0],2);

finish(D,s,1,10);
assert.ok(!s.unlocked.includes(2));

finish(D,s,1,6);
assert.ok(s.unlocked.includes(2));

finish(D,s,0,7);
finish(D,s,1,4);

for(let i=0;i<3;i++) finish(D,s,2,8);

assert.ok(s.unlocked.includes(3));
assert.equal(s.stats[0][2],10);
assert.ok(!s.unlocked.includes(4));

s.coins=200;
assert.equal(purchase(s,200),true);
assert.equal(s.coins,0);
assert.equal(purchase(s,1),false);

console.log("Mini Friend economy tests passed.");
