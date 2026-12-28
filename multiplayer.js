(()=>{
const $m=id=>document.getElementById(id);let client,room,user,busy=false;
for(const c of characters){const o=document.createElement("option");o.value=String(c.id);o.textContent=c.name;$m("mpCharacter").append(o)}
$m("mpCharacter").selectedIndex=-1;
const status=s=>$m('mpStatus').textContent=s;
async function run(fn){try{await fn()}catch(e){status(e.message||String(e))}}
async function connect(){if(client&&user)return; if(!window.supabase)throw Error('Connection library unavailable. Reload online.');client=window.supabase.createClient('https://pdrfmsilygwoaqxliurm.supabase.co','sb_publishable_1GO4syZ9xA0SWBldtyxU1g__cKgEAl_');let {data,error}=await client.auth.getSession();if(error)throw error;if(!data.session){let r=await client.auth.signInAnonymously();if(r.error)throw r.error;data=r.data;}user=data.session.user.id;}
async function rpc(name,args){let r=await client.rpc(name,args);if(r.error)throw r.error;return r.data;}
async function refresh(){if(!room||busy)return;busy=true;try{let r=await client.from('codex_rooms').select('*').eq('id',room).single();if(r.error)throw r.error;let x=r.data;status(x.finished?'Game complete':x.started?'Game active':x.guest?(x.host_ready&&x.guest_ready?'Both players ready':'Choose your secret characters'):'Waiting for friend');$m('mpPlayers').textContent=x.host_name+' vs '+(x.guest_name||'Waiting…');const mine=x.host===user?x.host_ready:x.guest_ready;const theirs=x.host===user?x.guest_ready:x.host_ready;$m('mpPick').hidden=false;$m('mpReadiness').textContent='You: '+(mine?'Ready':'Not ready')+' · Opponent: '+(theirs?'Ready':'Not ready');$m('mpCharacter').disabled=mine||x.started;$m('mpReady').disabled=mine||x.started;$m('mpUnready').disabled=!mine||x.started;if(mine||x.started){const own=await rpc('codex_my_character',{rid:room});if(own!==null)$m('mpCharacter').value=String(own);}$m('mpStart').disabled=x.host!==user||!x.guest||!x.host_ready||!x.guest_ready||x.started||x.finished;$m('mpFinish').disabled=x.host!==user||!x.started||x.finished;$m('mpSend').disabled=!x.started||x.finished;let m=await client.from('codex_messages').select('*').eq('room',room).order('id').limit(500);if(m.error)throw m.error;$m('mpLog').replaceChildren(...m.data.map(v=>{let p=document.createElement('p');p.textContent=(v.sender===x.host?x.host_name:x.guest_name)+': '+v.body;return p;}));}finally{busy=false}}
function name(){let n=$m('mpName').value.trim();if(!n||n.length>40)throw Error('Enter a player name (1–40 characters).');return n;}
function setRoom(id){room=id;$m('mpCode').value=id;let u=new URL(location.href);u.searchParams.set('room',id);$m('mpLink').value=u.href;}
$m('mpCreate').onclick=()=>run(async()=>{let n=name();await connect();setRoom(await rpc('codex_create',{n}));await refresh()});
$m('mpJoin').onclick=()=>run(async()=>{let n=name(),id=$m('mpCode').value.trim();await connect();await rpc('codex_join',{rid:id,n});setRoom(id);await refresh()});
$m('mpReady').onclick=()=>run(async()=>{let v=$m('mpCharacter').value;if(!v)throw Error('Select a character first.');await rpc('codex_ready',{rid:room,cid:Number(v)});await refresh()});
$m('mpUnready').onclick=()=>run(async()=>{await rpc('codex_unready',{rid:room});await refresh()});
$m('mpStart').onclick=()=>run(async()=>{await rpc('codex_start',{rid:room});await refresh()});
$m('mpFinish').onclick=()=>run(async()=>{await rpc('codex_finish',{rid:room});await refresh()});
$m('mpSend').onclick=()=>run(async()=>{let msg=$m('mpText').value.trim();if(!msg)return;await rpc('codex_send',{rid:room,msg});$m('mpText').value='';await refresh()});
$m('mpCopy').onclick=()=>run(async()=>{if(!$m('mpLink').value)throw Error('Create or join a room first.');await navigator.clipboard.writeText($m('mpLink').value);status('Invitation copied, sir.');});
let invite=new URLSearchParams(location.search).get('room');if(invite){$m('mpCode').value=invite;showTab('games',document.querySelector('[data-tab="games"]'));$m('mpName').focus();}setInterval(()=>{if(room&&!document.hidden)run(refresh)},2000);
})();
