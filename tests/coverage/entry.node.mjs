import test from 'node:test';
import assert from 'node:assert/strict';
import {tracks,createRun} from '../../src/domain.ts';

test('a real track can start, accept rating input, pause on hide, resume and record its result',async()=>{
 const n=new Map(), win=new Map(), doc=new Map(), saves=new Map([['lumen-relay-v1',JSON.stringify({bests:[0,42,0,0]})]]), tones=[];let focused=true, denyAudio=false, delayResume=false, releaseResume;
 const grad={addColorStop(){}};
 const ctx=new Proxy({createLinearGradient(){return grad;},createRadialGradient(){return grad;}},{get(o,k){return o[k]??(()=>{});}});
 class Item {
  style={};dataset={};tagName='DIV';classList={toggle(){},add(){},remove(){}};
  getContext(){return ctx;} getBoundingClientRect(){return {width:480,height:480};}
  setAttribute(){} closest(){return this.dataset.lane!==undefined?this:null;} click(){if(!this.disabled)this.onclick?.({detail:0});}
  showModal(){this.open=true;}close(){this.open=false;}
 }
 const $=k=>{if(!n.has(k))n.set(k,new Item());return n.get(k);};
 const pads=Array.from({length:4},(_,i)=>Object.assign(new Item(),{dataset:{lane:String(i)}}));
 const trackButtons=tracks.map((_,i)=>Object.assign(new Item(),{dataset:{track:String(i)}}));
 globalThis.document={querySelector:$,querySelectorAll:k=>k==='[data-lane]'?pads:trackButtons,addEventListener:(k,v)=>doc.set(k,v),hidden:false,hasFocus:()=>focused};
 globalThis.window={addEventListener:(k,v)=>win.set(k,v)};
 globalThis.localStorage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)};
 let audio;
 globalThis.AudioContext=class {
  currentTime=4;state='suspended';destination={};
  constructor(){audio=this;}
  async resume(){if(delayResume)await new Promise(resolve=>{releaseResume=resolve});this.state=denyAudio?'suspended':'running';}
  async suspend(){this.state='suspended';}
  createGain(){return {connect(){},disconnect(){},gain:{setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}};}
  createOscillator(){return {frequency:{setValueAtTime(){}},connect(){},disconnect(){},start(t){tones.push(t);},stop(){}};}
 };
 globalThis.devicePixelRatio=1;
 let frame;globalThis.requestAnimationFrame=fn=>{frame=fn;};
 await import('../../src/main.ts');
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 assert.match($('#app').innerHTML,/BEST 42/);
 const silent=$('#feedback').textContent;
 pads[0].click();
 assert.equal($('#feedback').textContent,silent,'menu input does not score');
 trackButtons[0].click();$('#start').click();await flush();
 assert.equal($('#status').textContent,'SIGNAL LIVE');
 assert.ok(tones.length>0);
 frame();assert.match($('#remaining').textContent,/COUNT IN/);
 const first=createRun(0).orbs[0];audio.currentTime=4.3+first.time;
 const firstPadKey={code:'Space',target:pads[first.lane],preventDefault(){}};
 win.get('keydown')(firstPadKey);
 const firstScore=$('#score').textContent;
 win.get('keydown')(firstPadKey);
 assert.equal($('#score').textContent,firstScore,'held Space does not score twice');
 win.get('keyup')(firstPadKey);frame();
 assert.ok(Number($('#score').textContent)>0);
 document.hidden=true;doc.get('visibilitychange')();await flush();
 assert.equal($('#status').textContent,'PAUSED');assert.equal(audio.state,'suspended');
 document.hidden=false;$('#start').click();await flush();
 assert.equal($('#status').textContent,'SIGNAL LIVE');
 audio.currentTime=4.3+tracks[0].beats*60/tracks[0].bpm+1;
 frame();
 assert.notEqual($('#status').textContent,'SIGNAL LIVE');
 assert.ok(saves.has('lumen-relay-v1'));
 assert.match($('#cover-copy').innerHTML,/NEW PERSONAL BEST/);
 assert.match($('#cover-copy').innerHTML,/Miss/);
 const read=()=>JSON.parse(saves.get('lumen-relay-v1'));
 const best=read().bests[0];
 $('#calibrate').click();await flush();
 assert.equal($('#status').textContent,'CALIBRATING');
 let start=audio.currentTime+1;
 const say=(code)=>{const e={code,target:new Item(),preventDefault(){}};win.get('keydown')(e);win.get('keyup')(e);};
 for(let i=0;i<8;i++){audio.currentTime=start+i*.6+.045;say('Space');}
 assert.equal($('#cover-title').textContent,'Connection tuned.');
 assert.equal(read().offset,45);
 $('#calibrate').click();await flush();
 start=audio.currentTime+1;
 audio.currentTime=start+.045;$('#start').click();$('#start').click();
 assert.match($('#start').textContent,/1 of 8/);
 audio.currentTime=start+5;frame();
 assert.equal($('#cover-title').textContent,'Try calibration again.');
 assert.equal(read().offset,45,'failed calibration keeps last valid offset');
 $('#calibrate').click();await flush();
 win.get('blur')();await flush();
 assert.equal($('#cover-title').textContent,'Calibration interrupted');
 assert.equal(audio.state,'suspended');

 $('#help').click();assert.equal($('#tutorial').open,true);
 $('#tutorial-start').click();await flush();assert.equal($('#tutorial').open,false);
 start=audio.currentTime+.3+.045;
 const fresh=createRun(0);
 for(const [i,o] of fresh.orbs.entries()){
   audio.currentTime=start+o.time+(i===0?-.07:i===1?.07:0);
   const key=['KeyD','KeyF','KeyJ','KeyK'][o.lane];
   say(key);frame();
 }
 audio.currentTime=start+tracks[0].beats*60/tracks[0].bpm+1;frame();
 assert.equal($('#cover-title').textContent,'Beautiful connection.');
 assert.ok(read().bests[0]>best);
 const updated=read().bests[0];
 $('#restart').click();await flush();
 assert.equal($('#status').textContent,'SIGNAL LIVE');
 assert.equal(Number($('#score').textContent),0);
 $('#pause').click();await flush();assert.equal($('#status').textContent,'PAUSED');
 $('#pause').click();await flush();assert.equal($('#status').textContent,'SIGNAL LIVE');
 $('#help').click();await flush();assert.equal($('#status').textContent,'PAUSED');
 $('#close-help').click();assert.equal($('#tutorial').open,false);
 assert.equal(read().bests[0],updated);
 focused=false;$('#start').click();await flush();assert.equal($('#status').textContent,'PAUSED');
 focused=true;denyAudio=true;$('#start').click();await flush();
 assert.match($('#cover-copy').textContent,/Audio did not resume/);
 denyAudio=false;$('#start').click();await flush();assert.equal($('#status').textContent,'SIGNAL LIVE');
 audio.currentTime+=200;frame();
 assert.equal($('#status').textContent,'TRACK COMPLETE');
 assert.doesNotMatch($('#cover-copy').innerHTML,/NEW PERSONAL BEST/);
 assert.equal(read().bests[0],updated);

 focused=false;$('#calibrate').click();await flush();
 assert.equal($('#status').textContent,'READY TO CONNECT');
 assert.equal(audio.state,'suspended');
 focused=true;denyAudio=true;$('#calibrate').click();await flush();
 assert.match($('#cover-copy').textContent,/Audio unavailable/);
 denyAudio=false;
 $('#offset').value='55';$('#offset').oninput();
 $('#volume').value='40';$('#volume').oninput();
 assert.equal(read().offset,55);assert.equal(read().volume,.4);
 const started=audio.currentTime;
 $('#start').click();await flush();
 assert.equal($('#status').textContent,'SIGNAL LIVE');
 const offsetStart=started+.355;
 audio.currentTime=offsetStart+.15;
 const pad=pads[0];pad.onpointerdown({preventDefault(){}});
 assert.match($('#feedback').textContent,/EMPTY/);
 const song=createRun(0);
 for(const [i,o] of song.orbs.entries()){
   if(i%4===0)continue; // A real 75% performance, not a new best.
   audio.currentTime=offsetStart+o.time;
   const key={code:'Enter',target:pads[o.lane],preventDefault(){}};
   win.get('keydown')(key);win.get('keydown')({...key,repeat:true});win.get('keyup')(key);frame();
 }
 audio.currentTime=offsetStart+tracks[0].beats*60/tracks[0].bpm+1;frame();
 assert.equal($('#cover-title').textContent,'You found the pulse.');
 assert.equal(read().bests[0],updated);
 // Space should operate the settings control, not the playfield.
 const slider=$('#volume');slider.tagName='INPUT';
 let prevented=false;
 win.get('keydown')({code:'Space',target:slider,preventDefault(){prevented=true;}});
 assert.equal(prevented,false);

 localStorage.setItem=()=>{throw Error('Quota exceeded');};
 slider.value='42';slider.oninput();
 assert.equal(slider.value,'42');
 assert.equal($('#volume-value').textContent,'42%');
 trackButtons[2].click();
 assert.equal($('#track-label').textContent,tracks[2].name.toUpperCase());
 $('#start').click();await flush();
 assert.equal($('#status').textContent,'SIGNAL LIVE');
 const pressEscape=()=>say('Escape');
 pressEscape();await flush();
 assert.equal($('#status').textContent,'PAUSED');
 pressEscape();await flush();
 assert.equal($('#status').textContent,'SIGNAL LIVE');

 // A dropped focus must not leave the game taking input behind Help.
 $('#help').click();await flush();
 assert.equal($('#tutorial').open,true);
 let score=$('#score').textContent;
 const blocked=()=>assert.equal($('#score').textContent,score);
 pads[0].click();blocked();
 pads[0].onpointerdown({preventDefault(){}});blocked();
 say('KeyD');blocked();
 $('#close-help').click();
 $('#pause').click();await flush();
 assert.equal($('#status').textContent,'SIGNAL LIVE');
 audio.currentTime+=300;frame();
 assert.equal($('#status').textContent,'TRACK COMPLETE');
 assert.match($('#cover-copy').innerHTML,/Storage unavailable/);

 // Start must not take focus back if the audio promise resolves in a hidden tab.
 const startTitle=$('#status').textContent;
 delayResume=true;$('#start').click();$('#start').click();$('#restart').click();
 assert.equal($('#status').textContent,startTitle);
 document.hidden=true;releaseResume();await flush();document.hidden=false;
 assert.equal($('#status').textContent,'READY TO CONNECT');
 assert.equal(audio.state,'suspended');
 denyAudio=true;delayResume=false;$('#start').click();await flush();
 assert.match($('#cover-copy').textContent,/Audio unavailable/);
 denyAudio=false;$('#start').click();await flush();
 const emptyFeedback=$('#feedback').textContent;
 pads[0].click();assert.equal($('#feedback').textContent,emptyFeedback,'count-in is not a scoring window');
 audio.state='interrupted';frame();await flush();
 assert.equal($('#status').textContent,'PAUSED');
 assert.match($('#cover-copy').textContent,/Audio was interrupted/);
 delayResume=true;$('#start').click();$('#start').click();focused=false;releaseResume();await flush();focused=true;
 assert.equal($('#status').textContent,'PAUSED');
 delayResume=false;

 $('#calibrate').click();await flush();
 assert.equal($('#status').textContent,'CALIBRATING');
 audio.currentTime+=1.045;pads[1].onpointerdown({preventDefault(){}});
 assert.match($('#start').textContent,/1 of 8/);
 $('#restart').click();assert.equal($('#status').textContent,'READY TO CONNECT');
 $('#calibrate').click();await flush();
 audio.state='interrupted';frame();await flush();
 assert.equal($('#cover-title').textContent,'Calibration interrupted');

 delayResume=true;$('#calibrate').click();$('#calibrate').click();focused=false;releaseResume();await flush();focused=true;
 assert.notEqual($('#status').textContent,'CALIBRATING');
 // Selecting a new track invalidates any pending start, resume or calibration.
 for(const action of ['#start','#calibrate']){
   $(action).click();trackButtons[1].click();releaseResume();await flush();
   assert.equal($('#status').textContent,'READY TO CONNECT');
 }
 delayResume=false;$('#start').click();await flush();
 pressEscape();await flush();assert.equal($('#status').textContent,'PAUSED');
 delayResume=true;$('#start').click();trackButtons[1].click();releaseResume();await flush();
 assert.equal($('#status').textContent,'READY TO CONNECT');
});
