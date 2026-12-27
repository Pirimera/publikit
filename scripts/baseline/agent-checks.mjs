import assert from 'node:assert/strict';

// This entry is built in memory for a dedicated test document only.
export const boundaryEntry = `
  import React, {useState} from 'react';
  import {createRoot} from 'react-dom/client';
  import {TimelineChart,TimelineChartTrack,TimelineChartSpan} from '@publikit/timeline';
  import {DataTable,Input,SortableTree,SortableTreeRow,SortableList,SortableListItem,SortableLists,SortableListsGroup,SortableListsItem} from '@publikit/ui';
  import {ListView} from '@publikit/views';
  import {createPublikitAgent,selectionActions,moveAction} from '@publikit/ui/agent';
  const root=()=>document.querySelector('#scope');
  const host=createPublikitAgent({root,locale:'tr',timeoutMs:450});
  const rows=[{id:'a',label:'İşler'},{id:'b',label:'المَهام'}];
  const field=id=>document.getElementById(id);
  const state={};
  for(const id of ['table','list']) host.register({
    id,label:id,kind:id,element:()=>field(id),sdk:id==='table'?'data-table':'view-selection',
    read:()=>({items:rows,value:state[id]}),actions:selectionActions(),
  });
  for(const id of ['first','second','hidden','private','password','outside','unreadable']){
    host.register({id,label:id==='first'||id==='second'?'Title':'forbidden-label',kind:'textbox',
      element:()=>field(id),sdk:'input',
      read:()=>id==='unreadable'?null:{value:field(id).value},
      actions:{setValue:{prepare:(_,args)=>typeof args[0]==='string' ? {expected:{value:args[0]}}:null}}});
  }
  let saved=false, attempts=0;
  host.register({id:'save',label:'Review',kind:'form',element:()=>field('save'),read:()=>({value:saved}),actions:{
    rejected:{authority:'server',prepare:()=>({expected:{value:true},run:()=>{saved=true;attempts++},confirm:async()=>false})},
    timeout:{prepare:()=>({expected:{value:false},run:()=>{attempts++}})},
    slow:{prepare:()=>({expected:{value:false},run:async signal=>new Promise(done=>signal.addEventListener('abort',()=>done()))})},
    error:{prepare:()=>{throw Error('forbidden-value')}},
  }});
  window.checks={client:host.client,dispose:host.dispose,attempts:()=>attempts};
  const columns=[{id:'title',header:'Title',cell:row=>row.label}];
  function Moves({kind, destination, index}) {
    const [moved,setMoved]=useState(false);
    React.useLayoutEffect(()=>host.register({
      id:kind,kind,label:kind,element:()=>field(kind),
      read:()=>{
        const el=field(kind).querySelector('[data-place]');
        return el ? {items:[{id:'x',label:'Card',group:el.dataset.place,position:Number(el.dataset.position)}],
          targets:[{id:destination,label:'Destination'}]}:null;
      },
      actions:{move:moveAction(({target,item,position},before)=>{
        if(position!==index)return null;
        return {expected:{...before,items:[{...item,group:target.id,position}]},run:()=>setMoved(true)};
      })},
    }),[kind,destination,index]);
    const marker=(group,position)=><span data-place={group} data-position={position}>Card</span>;
    const group=moved?destination:'start';
    const order=moved?['y','x']:['x','y'];
    const tree=[{key:'parent',depth:0},{key:'x',depth:moved?1:0}];
    const span={id:'x',track:group,start:moved?index:0,end:moved?index+2:2};
    return <section id={kind}>
      {kind==='sortable' && <SortableList value={order}>
        {({order:keys})=>keys.map((key,i)=><SortableListItem key={key} value={key}>
          {key==='x'?marker('single',i):key}
        </SortableListItem>)}
      </SortableList>}
      {kind==='groups' && <SortableLists value={{start:moved?[]:['x'],end:moved?['x']:[]}}>
        {({lists})=>['start','end'].map(key=><SortableListsGroup value={key} key={key}>
          {lists[key].map((id,i)=><SortableListsItem value={id} key={id}>{marker(key,i)}</SortableListsItem>)}
        </SortableListsGroup>)}
      </SortableLists>}
      {kind==='tree' && <SortableTree value={tree}>
        {({rows})=>rows.map(row=><SortableTreeRow key={row.key} value={row.key}>
          {row.key==='x'?marker(row.depth?'parent':'root',row.depth?0:1):row.key}
        </SortableTreeRow>)}
      </SortableTree>}
      {kind==='timeline' && <TimelineChart days={14} value={[span]} canMove canMoveRows>
        {({spans})=>spans.map(bar=><TimelineChartTrack key={bar.track} value={bar.track}>
          <TimelineChartSpan value={bar.id}>{marker(bar.track,bar.start)}</TimelineChartSpan>
        </TimelineChartTrack>)}
      </TimelineChart>}
    </section>
  }
  function Page(){
    const [table,setTable]=useState([]);
    const [list,setList]=useState([]);
    React.useLayoutEffect(()=>{state.table=table;state.list=list},[table,list]);
    return <>
      <Input id="outside" aria-label="Title" defaultValue="forbidden-value"/>
      <main id="scope">
        <Input id="first" aria-label="Title"/>
        <Input id="second" aria-label="Title"/>
        <Input id="unreadable" aria-label="forbidden-label" defaultValue="forbidden-value"/>
        <Input id="private" data-agent-secret="" aria-label="forbidden-label" defaultValue="forbidden-value"/>
        <Input id="password" type="password" aria-label="forbidden-label" defaultValue="forbidden-value"/>
        <div data-agent-hidden=""><Input id="hidden" aria-label="forbidden-label" defaultValue="forbidden-value"/></div>
        <div id="table" style={{height:210}}><DataTable rows={rows} columns={columns} selectedIds={table} onSelectionChange={setTable}/></div>
        <div id="list" style={{height:190}}><ListView items={rows} selection={{selectedIds:list,onSelectionChange:setList}} renderItem={row=><span>{row.label}</span>}/></div>
        <Moves kind="sortable" destination="single" index={1}/>
        <Moves kind="groups" destination="end" index={0}/>
        <Moves kind="tree" destination="parent" index={0}/>
        <Moves kind="timeline" destination="track" index={5}/>
        <div id="save">Review</div>
      </main>
    </>;
  }
  createRoot(document.querySelector('#root')).render(<Page/>);
`;

export async function checkBoundary(page) {
  await page.locator('#scope').waitFor();
  const result = await page.evaluate(async () => {
    const { client, dispose, attempts } = window.checks;
    const act = (id, action, ...args) => client.act({ id, action, args });
    const snapshot = client.snapshot();
    const search = ['işler', 'المهام'].map((text) => client.query({ text }).length);
    const duplicate = await client.act({ label: 'Title', action: 'setValue', args: ['ambiguous'] });
    const edit = await act('second', 'setValue', 'Accepted');
    const values = ['first', 'second'].map((id) => document.getElementById(id).value);
    const hidden = [];
    for (const id of ['hidden', 'private', 'password', 'outside', 'unreadable'])
      hidden.push(await act(id, 'setValue', 'changed'));
    const selected = [];
    for (const id of ['table', 'list']) {
      selected.push(
        (await act(id, 'toggle', 'İşler')).status,
        (await act(id, 'toggleAll')).status,
        (await act(id, 'toggle', 'missing')).status,
      );
    }
    const moves = [];
    for (const [kind, index] of [
      ['sortable', 1],
      ['groups', 0],
      ['tree', 0],
      ['timeline', 5],
    ]) {
      const invalid = await act(kind, 'move', 'Card', 'Missing', index);
      const move = await act(kind, 'move', 'Card', 'Destination', index);
      moves.push([kind, invalid.status, move.status, move.after?.items[0]?.group, move.after?.items[0]?.position]);
    }
    const blocked = await act('table', 'moveColumn', 'title', 0);
    const error = await act('save', 'error');
    const rejected = await act('save', 'rejected');
    const timeout = await act('save', 'timeout');
    const abort = new AbortController();
    const stopped = client.act({ id: 'save', action: 'slow' }, abort.signal);
    abort.abort();
    const cancelled = await stopped;
    const pending = act('save', 'slow');
    dispose();
    return {
      moves,
      snapshot,
      search,
      duplicate,
      edit,
      values,
      hidden,
      selected,
      blocked,
      error,
      rejected,
      timeout,
      attempts: attempts(),
      cancelled,
      interrupted: await pending,
      expired: await act('first', 'setValue', 'late'),
      remaining: client.snapshot(),
    };
  });
  assert(!JSON.stringify(result).includes('forbidden'), 'Agent disclosed a protected field');
  assert.deepEqual(result.snapshot.map((item) => item.id).sort(), [
    'first',
    'groups',
    'list',
    'save',
    'second',
    'sortable',
    'table',
    'timeline',
    'tree',
  ]);
  assert.deepEqual(result.moves, [
    ['sortable', 'denied', 'applied', 'single', 1],
    ['groups', 'denied', 'applied', 'end', 0],
    ['tree', 'denied', 'applied', 'parent', 0],
    ['timeline', 'denied', 'applied', 'track', 5],
  ]);
  assert.deepEqual(result.search, [2, 2]);
  assert.equal(result.duplicate.status, 'denied');
  assert.equal(result.edit.status, 'applied');
  assert.deepEqual(result.values, ['', 'Accepted']);
  assert(result.hidden.every((step) => step.status === 'denied'));
  assert.deepEqual(result.selected, ['applied', 'denied', 'denied', 'applied', 'denied', 'denied']);
  assert.equal(result.blocked.status, 'denied');
  for (const key of ['error', 'rejected', 'timeout']) assert.deepEqual(result[key], { status: 'failed' });
  assert.equal(result.attempts, 2);
  for (const key of ['cancelled', 'interrupted', 'expired']) assert.deepEqual(result[key], { status: 'stale' });
  assert.deepEqual(result.remaining, []);
}
