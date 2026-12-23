// Small sounds and vibrations. Every sound is made here from soft sine notes, so there are no files to load.
{
  // Notes: [pitch in Hz, start in s, length in s, loudness]. buzz: vibration in ms, with pauses in between.
  const FEELS = {
    tick: { buzz: 10 },
    tock: { notes: [[520, 0, .06, .35]], buzz: 10 },
    add: { notes: [[587, 0, .09, .5], [784, .06, .14, .5]], buzz: 12 },
    done: { notes: [[659, 0, .12, .7], [988, .08, .32, .7]], buzz: 20 },
    undone: { notes: [[659, 0, .1, .45], [494, .07, .16, .45]], buzz: 12 },
    remove: { notes: [[330, 0, .1, .6], [247, .07, .18, .6]], buzz: [12, 50, 12] },
    start: { notes: [[392, 0, .3, .5], [587, .12, .5, .5]], buzz: 25 },
    all: { notes: [[659, 0, .2, .7], [784, .1, .2, .7], [988, .2, .25, .7], [1319, .3, .7, .6]], buzz: [20, 70, 20, 70, 40] },
    up: { notes: [[784, 0, .6, .8], [988, .3, .6, .8], [784, 1.2, .6, .8], [988, 1.5, 1, .8]], buzz: [180, 120, 180] }
  };
  const LOUD = .18;
  let ctx = null, rest;

  const sing = notes => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx = ctx || new Ctx();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    const now = ctx.currentTime + .01;
    let end = 0;
    for (const [pitch, at, len, loud] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = pitch;
      g.gain.setValueAtTime(0, now + at);
      g.gain.linearRampToValueAtTime(loud * LOUD, now + at + .008);
      g.gain.exponentialRampToValueAtTime(.0001, now + at + len);
      o.connect(g).connect(ctx.destination);
      o.start(now + at); o.stop(now + at + len + .02);
      end = Math.max(end, at + len);
    }
    clearTimeout(rest);
    rest = setTimeout(() => ctx.suspend().catch(() => {}), end * 1000 + 1500); // saves battery between sounds
  };

  window.Feel = {
    canBuzz: () => !!navigator.vibrate && matchMedia('(pointer:coarse)').matches,
    // A phone without sound or vibration must never stop the app.
    play: (kind, sound, buzz) => {
      const f = FEELS[kind];
      if (sound && f.notes) try { sing(f.notes); } catch (e) {}
      if (buzz && window.Feel.canBuzz()) try { navigator.vibrate(f.buzz); } catch (e) {}
    }
  };
}
