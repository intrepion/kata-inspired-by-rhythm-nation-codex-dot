import { test } from "node:test";
import assert from "node:assert/strict";
import { Sound } from "../../src/audio.ts";
import { tracks } from "../../src/domain.ts";

test("song scheduling uses the track tempo, alternating kicks and a four-beat intro", () => {
  class RecordingSound extends Sound {
             scheduled                                                     = [];
             tone(at        , frequency        , duration        , type                 = "sine", power = 0.6) {
      this.scheduled.push([at, frequency, duration, type, power]);
    }
  }
  for (const [index, track] of tracks.entries()) {
    const sound = new RecordingSound();
    const start = 12, beat = 60 / track.bpm;
    sound.schedule(index, start);
    const tones = sound.scheduled;
    assert.equal(tones.length, track.beats * 4 - 8);
    assert.deepEqual(tones[0], [start, 70, 0.12, "sine", 0.9]);
    assert.deepEqual(tones[1], [start + beat * .5, 1600, .025, "triangle", .13]);
    assert.deepEqual(tones[2], [start + beat, 110, .12, "sine", .9]);
    assert.deepEqual(tones[8], [start + beat * 4, 70, .12, "sine", .9]);
    assert.equal(tones[10][0], start + beat * 4);
    assert.equal(tones[10][3], "triangle");
    assert.equal(tones[11][0], start + beat * 4 + beat * .5);
  }
});

test("a finished oscillator disconnects both nodes and is not stopped again",async()=>{
 const sound=new Sound(), osc={frequency:{setValueAtTime(){}},connect(){},disconnect(){closed.push('osc');},start(){},stop(){stops++;}};
 const closed=[];let stops=0;
 const gain=()=>({connect(){},disconnect(){closed.push('gain');},gain:{setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}});
 globalThis.AudioContext=class{currentTime=1;state='running';destination={};createGain(){return gain();}createOscillator(){return osc;}async resume(){}};
 sound.setVolume(.5);sound.tone(1,230,.1);assert.equal(stops,0);
 await sound.activate(.5);sound.tone(1,230,.1);
 assert.equal(osc.type,'sine');assert.equal(stops,1);
 osc.onended();
 assert.deepEqual(closed,['osc','gain']);
 sound.stop();assert.equal(stops,1);
});
