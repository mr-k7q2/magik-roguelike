'use strict';
// Approved original MUSA masters; only a requested game route fetches audio (no boot preload).
(() => {
 const COURSES=['forest','cave','desert','glacier','volcano','ruins','space','mirror','overworld'];
 // Exact approved D masters; source frame metadata and content-hash URL revisions.
 const CATALOG={
  "battle_ruins@1": {
  "src": "audio/musa/underwater-l1-v2.wav",
  "name": "Sea Ruins – underwater-l1-v2",
  "bpm": 84,
  "gain": 0.55,
  "sourceRate": 44100,
  "loopStartFrame": 0,
  "loopEndFrame": 3780000,
  "duration": 85.71428571428571,
  "channels": 2,
  "revision": "b277d75ee88b",
  "seamMs": 8
},
  "battle_ruins@2": {
  "src": "audio/musa/underwater-l2-v3.wav",
  "name": "Sea Ruins – underwater-l2-v3",
  "bpm": 128,
  "gain": 0.4,
  "sourceRate": 44100,
  "loopStartFrame": 0,
  "loopEndFrame": 3307500,
  "duration": 75.0,
  "channels": 2,
  "revision": "7518b9f1a0ad",
  "seamMs": 8
},
  "battle_ruins@3": {
  "src": "audio/musa/underwater-l3-v2.wav",
  "name": "Sea Ruins – underwater-l3-v2",
  "bpm": 145,
  "gain": 0.4,
  "sourceRate": 44100,
  "loopStartFrame": 0,
  "loopEndFrame": 4014621,
  "duration": 91.03448979591836,
  "channels": 2,
  "revision": "d6213dab2101",
  "seamMs": 8
},
  "elite_ruins": {
  "src": "audio/musa/underwater-elite-v2.wav",
  "name": "Sea Ruins – underwater-elite-v2",
  "bpm": 154,
  "gain": 0.38,
  "sourceRate": 44100,
  "loopStartFrame": 0,
  "loopEndFrame": 3127091,
  "duration": 70.90909297052154,
  "channels": 2,
  "revision": "804ca614b6b2",
  "seamMs": 8
},
  "boss_ruins": {
  "src": "audio/musa/underwater-boss-v2.wav",
  "name": "Sea Ruins – underwater-boss-v2",
  "bpm": 138,
  "gain": 0.52,
  "sourceRate": 44100,
  "loopStartFrame": 0,
  "loopEndFrame": 3796435,
  "duration": 86.08696145124716,
  "channels": 2,
  "revision": "e2174869c8b0",
  "seamMs": 8
},

  "battle_forest@1": {
    "src": "audio/musa/forest-1-v4-wood-world-mix.mp3",
    "name": "Moss Lanterns — recorded woodland chamber — V4 recorded and original sound design — natural recorded strings — wooden woodland ensemble — wood forward",
    "bpm": 144,
    "gain": 0.548909,
    "sourceRate": 48000,
    "loopStartFrame": 480000,
    "loopEndFrame": 2400000,
    "duration": 50,
    "channels": 2,
    "revision": "a28e12b699da",
    "seamMs": 12
  },
  "battle_forest@2": {
    "src": "audio/musa/forest-2-v5-bass-conga.mp3",
    "name": "Little Hexes forest-2-v5-bass-conga",
    "bpm": 116,
    "gain": 0.41115,
    "sourceRate": 48000,
    "loopStartFrame": 397241,
    "loopEndFrame": 2383449,
    "duration": 49.6551875,
    "channels": 2,
    "revision": "1e3366640daf",
    "seamMs": 12
  },
  "battle_forest@3": {
    "src": "audio/musa/forest-3-v6-upright-body-extended.mp3",
    "name": "Little Hexes forest-3-v5-climax-extended / acoustic performance front",
    "bpm": 140,
    "gain": 0.447713,
    "sourceRate": 48000,
    "loopStartFrame": 576000,
    "loopEndFrame": 4896000,
    "duration": 102,
    "channels": 2,
    "revision": "33b9cd5d20a5",
    "seamMs": 12
  },
  "elite_forest": {
    "src": "audio/musa/forest-elite-v2-sevenwood.mp3",
    "name": "Forest Elite - Seven Roots Closing",
    "bpm": 142,
    "gain": 0.472607,
    "sourceRate": 48000,
    "loopStartFrame": 567887,
    "loopEndFrame": 2555493,
    "duration": 53.2394375,
    "channels": 2,
    "revision": "3e8161aca34b",
    "seamMs": 12
  },
  "battle_cave@1": {
    "src": "audio/musa/cave-1-v4-no-gm-vpo-cello-uncanny-signature-snaremix.mp3",
    "name": "Cave 1 - dry percussion balance",
    "bpm": 96,
    "gain": 0.533335,
    "sourceRate": 48000,
    "loopStartFrame": 480000,
    "loopEndFrame": 2400000,
    "duration": 50,
    "channels": 2,
    "revision": "86989601f0d4",
    "seamMs": 12
  },
  "battle_cave@2": {
    "src": "audio/musa/cave-2-v7-bass-conga-D.mp3",
    "name": "Little Hexes cave-2-v6-bass-conga / acoustic performance front",
    "bpm": 112,
    "gain": 0.500611,
    "sourceRate": 48000,
    "loopStartFrame": 411429,
    "loopEndFrame": 2468572,
    "duration": 51.428583333333336,
    "channels": 2,
    "revision": "5bc19e40924e",
    "seamMs": 12
  },
  "battle_cave@3": {
    "src": "audio/musa/cave-3-v6-bass-hand-extended.mp3",
    "name": "Little Hexes cave-3-v5-climax-extended / acoustic performance front",
    "bpm": 140,
    "gain": 0.501765,
    "sourceRate": 48000,
    "loopStartFrame": 329143,
    "loopEndFrame": 5101715,
    "duration": 106.28572916666667,
    "channels": 2,
    "revision": "066e1840e308",
    "seamMs": 12
  },
  "elite_cave": {
    "src": "audio/musa/cave-elite-v3-fivebelow.mp3",
    "name": "Cave Elite - Five Steps Below",
    "bpm": 104,
    "gain": 0.473696,
    "sourceRate": 48000,
    "loopStartFrame": 0,
    "loopEndFrame": 2492308,
    "duration": 51.92308333333333,
    "channels": 2,
    "revision": "f31208543c7f",
    "seamMs": 0
  },
  "battle_desert@1": {
    "src": "audio/musa/desert-1-v9c-bass-hand.mp3",
    "name": "Little Hexes desert-1-v8-responsive-chords-mix / acoustic performance front",
    "bpm": 98,
    "gain": 0.530274,
    "sourceRate": 48000,
    "loopStartFrame": 470204,
    "loopEndFrame": 2821225,
    "duration": 58.77552083333333,
    "channels": 2,
    "revision": "32587ef30728",
    "seamMs": 12
  },
  "battle_desert@2": {
    "src": "audio/musa/desert-2-v8-bass-hand.mp3",
    "name": "desert 2 v7 chords mix / acoustic performance front",
    "bpm": 114,
    "gain": 0.500035,
    "sourceRate": 48000,
    "loopStartFrame": 0,
    "loopEndFrame": 2425264,
    "duration": 50.52633333333333,
    "channels": 2,
    "revision": "e9d4a7cdd4a8",
    "seamMs": 0
  },
  "battle_desert@3": {
    "src": "audio/musa/desert-3-v10-acoustic-body-extended.mp3",
    "name": "Little Hexes desert-3-v9-acoustic-bass-extended / acoustic performance front",
    "bpm": 132,
    "gain": 0.482503,
    "sourceRate": 48000,
    "loopStartFrame": 0,
    "loopEndFrame": 5061819,
    "duration": 105.4545625,
    "channels": 2,
    "revision": "9572092a8e62",
    "seamMs": 0
  },
  "elite_desert": {
    "src": "audio/musa/desert-elite-v4-five-eight.mp3",
    "name": "Desert Elite - Serpent Fivefold",
    "bpm": 116,
    "gain": 0.469894,
    "sourceRate": 48000,
    "loopStartFrame": 496552,
    "loopEndFrame": 2482759,
    "duration": 51.72414583333333,
    "channels": 2,
    "revision": "dc4978d7c07a",
    "seamMs": 12
  },
  "battle_glacier@1": {
    "src": "audio/musa/glacier-1-v10-choir-downbeat.mp3",
    "name": "Glacier 1 - downbeat voice with natural sustain",
    "bpm": 112,
    "gain": 0.55,
    "sourceRate": 48000,
    "loopStartFrame": 411429,
    "loopEndFrame": 2468572,
    "duration": 51.428583333333336,
    "channels": 2,
    "revision": "aafcad36e381",
    "seamMs": 12
  },
  "battle_glacier@2": {
    "src": "audio/musa/glacier-2-v10-choir-downbeat.mp3",
    "name": "Glacier 2 - downbeat voice with natural sustain",
    "bpm": 132,
    "gain": 0.472607,
    "sourceRate": 48000,
    "loopStartFrame": 349091,
    "loopEndFrame": 2443636,
    "duration": 54.545458333333336,
    "channels": 2,
    "revision": "224c90d8f12e",
    "seamMs": 12
  },
  "battle_glacier@3": {
    "src": "audio/musa/glacier-3-v10-choir-groove-extended.mp3",
    "name": "Glacier III - frost choir groove extended",
    "bpm": 136,
    "gain": 0.466659,
    "sourceRate": 48000,
    "loopStartFrame": 0,
    "loopEndFrame": 5082353,
    "duration": 105.88235416666667,
    "channels": 2,
    "revision": "277745186c96",
    "seamMs": 0
  },
  "elite_glacier": {
    "src": "audio/musa/glacier-elite-v5-frost-fracture-groove.mp3",
    "name": "Glacier Elite - Fractured Floor",
    "bpm": 138,
    "gain": 0.474242,
    "sourceRate": 48000,
    "loopStartFrame": 667826,
    "loopEndFrame": 2587827,
    "duration": 53.9130625,
    "channels": 2,
    "revision": "90201b3ac1e3",
    "seamMs": 12
  },
  "battle_volcano@1": {
    "src": "audio/musa/volcano-1-v9-main-bass.mp3",
    "name": "formidable bass intro / acoustic performance front",
    "bpm": 112,
    "gain": 0.491473,
    "sourceRate": 48000,
    "loopStartFrame": 308571,
    "loopEndFrame": 2777143,
    "duration": 57.857145833333334,
    "channels": 2,
    "revision": "3da7d5040c03",
    "seamMs": 12
  },
  "battle_volcano@2": {
    "src": "audio/musa/volcano-2-v6-bass-body.mp3",
    "name": "natural amp / acoustic performance front",
    "bpm": 126,
    "gain": 0.498884,
    "sourceRate": 48000,
    "loopStartFrame": 365714,
    "loopEndFrame": 2742857,
    "duration": 60.952395833333334,
    "channels": 2,
    "revision": "f41bc3b27b1f",
    "seamMs": 12
  },
  "battle_volcano@3": {
    "src": "audio/musa/volcano-3-v10-bass-body-extended.mp3",
    "name": "Little Hexes volcano-3-v9-solo-phrase-lock-extended / body and acoustic mix",
    "bpm": 142,
    "gain": 0.55,
    "sourceRate": 48000,
    "loopStartFrame": 0,
    "loopEndFrame": 4989296,
    "duration": 103.94366666666667,
    "channels": 2,
    "revision": "51eff775c70d",
    "seamMs": 0
  },
  "elite_volcano": {
    "src": "audio/musa/volcano-elite-v3-prog-forge.mp3",
    "name": "Volcano Elite - Irregular Forge",
    "bpm": 136,
    "gain": 0.473151,
    "sourceRate": 48000,
    "loopStartFrame": 592941,
    "loopEndFrame": 2710589,
    "duration": 56.47060416666667,
    "channels": 2,
    "revision": "bda63a26ca4a",
    "seamMs": 12
  },
  "battle_space@1": {
    "src": "audio/musa/space-1-v4-no-gm-world-mix-signature.mp3",
    "name": "宇宙 I — 遠い光の残響 V3 — V4 recorded and original sound design — world atmosphere — handheld mono mix — course signature color",
    "bpm": 84,
    "gain": 0.55,
    "sourceRate": 48000,
    "loopStartFrame": 548571,
    "loopEndFrame": 2880000,
    "duration": 60,
    "channels": 2,
    "revision": "b30f02a95d8a",
    "seamMs": 12
  },
  "battle_space@2": {
    "src": "audio/musa/space-2-v5-piano-body.mp3",
    "name": "Little Hexes space-2-v4-no-gm-world-signature / acoustic performance front",
    "bpm": 116,
    "gain": 0.476431,
    "sourceRate": 48000,
    "loopStartFrame": 397241,
    "loopEndFrame": 3376552,
    "duration": 70.34497916666666,
    "channels": 2,
    "revision": "3dafe07f174c",
    "seamMs": 12
  },
  "battle_space@3": {
    "src": "audio/musa/space-3-v7-distinct-signal-extended.mp3",
    "name": "Space III - angular signal acceleration",
    "bpm": 164,
    "gain": 0.473151,
    "sourceRate": 48000,
    "loopStartFrame": 280976,
    "loopEndFrame": 4776585,
    "duration": 105.36585416666667,
    "channels": 2,
    "revision": "ad8902e3339e",
    "seamMs": 12
  },
  "elite_space": {
    "src": "audio/musa/space-elite-v2-nineorbit.mp3",
    "name": "Space Elite - Broken Orbit Nine",
    "bpm": 144,
    "gain": 0.473151,
    "sourceRate": 48000,
    "loopStartFrame": 360000,
    "loopEndFrame": 2580000,
    "duration": 53.75,
    "channels": 2,
    "revision": "d69847ec0ce1",
    "seamMs": 12
  },
  "battle_mirror@1": {
    "src": "audio/musa/mirror-1-v5-sustain.mp3",
    "name": "Mirror 1 - sustained reflection",
    "bpm": 96,
    "gain": 0.534564,
    "sourceRate": 48000,
    "loopStartFrame": 720000,
    "loopEndFrame": 2340000,
    "duration": 52.5,
    "channels": 2,
    "revision": "478f11df98a8",
    "seamMs": 12
  },
  "battle_mirror@2": {
    "src": "audio/musa/mirror-2-v8-acoustic-front.mp3",
    "name": "Little Hexes mirror-2-v7-reflected-motif / body and acoustic mix",
    "bpm": 126,
    "gain": 0.488652,
    "sourceRate": 48000,
    "loopStartFrame": 320000,
    "loopEndFrame": 2560000,
    "duration": 53.333333333333336,
    "channels": 2,
    "revision": "575286d4481c",
    "seamMs": 12
  },
  "battle_mirror@3": {
    "src": "audio/musa/mirror-3-v9-acoustic-body-extended.mp3",
    "name": "Little Hexes mirror-3-v8-dynamic-snare-extended / acoustic performance front",
    "bpm": 116,
    "gain": 0.470435,
    "sourceRate": 48000,
    "loopStartFrame": 794483,
    "loopEndFrame": 4766897,
    "duration": 103.44829166666666,
    "channels": 2,
    "revision": "655af4eae9e6",
    "seamMs": 12
  },
  "elite_mirror": {
    "src": "audio/musa/mirror-elite-v4-fivefold.mp3",
    "name": "Mirror Elite - Fivefold Reflections",
    "bpm": 132,
    "gain": 0.473696,
    "sourceRate": 48000,
    "loopStartFrame": 436364,
    "loopEndFrame": 2792728,
    "duration": 58.18183333333333,
    "channels": 2,
    "revision": "4b67b0cbaae4",
    "seamMs": 12
  },
  "battle_overworld@1": {
    "src": "audio/musa/overworld-1-v7-acoustic-answers.mp3",
    "name": "Little Hexes overworld-1-v6-loop-drone / acoustic performance front",
    "bpm": 116,
    "gain": 0.527837,
    "sourceRate": 48000,
    "loopStartFrame": 198621,
    "loopEndFrame": 2383449,
    "duration": 49.6551875,
    "channels": 2,
    "revision": "6161e04f37f2",
    "seamMs": 12
  },
  "battle_overworld@2": {
    "src": "audio/musa/overworld-2-v6-acoustic-front.mp3",
    "name": "Little Hexes overworld-2-v5-contemporary / body and acoustic mix",
    "bpm": 132,
    "gain": 0.506991,
    "sourceRate": 48000,
    "loopStartFrame": 152727,
    "loopEndFrame": 2312727,
    "duration": 51.36364583333334,
    "channels": 2,
    "revision": "034701230845",
    "seamMs": 12
  },
  "battle_overworld@3": {
    "src": "audio/musa/overworld-3-v10-running-collage-extended.mp3",
    "name": "Overworld III - Relentless Stride / extended",
    "bpm": 150,
    "gain": 0.501187,
    "sourceRate": 48000,
    "loopStartFrame": 0,
    "loopEndFrame": 4742400,
    "duration": 98.8,
    "channels": 2,
    "revision": "60f1082eee8b",
    "seamMs": 0
  },
  "battle_overworld@4": {
    "src": "audio/musa/overworld-4-v6-acoustic-finale.mp3",
    "name": "Little Hexes overworld-4-v5-contemporary / acoustic performance front",
    "bpm": 112,
    "gain": 0.54325,
    "sourceRate": 48000,
    "loopStartFrame": 0,
    "loopEndFrame": 2571429,
    "duration": 58.39297916666667,
    "channels": 2,
    "revision": "66b2fe83f2a5",
    "seamMs": 12
  },
  "elite_overworld": {
    "src": "audio/musa/overworld-elite-v2-colliding-meter.mp3",
    "name": "Overworld Elite - Colliding Meters",
    "bpm": 144,
    "gain": 0.472607,
    "sourceRate": 48000,
    "loopStartFrame": 480000,
    "loopEndFrame": 2840000,
    "duration": 59.166666666666664,
    "channels": 2,
    "revision": "914295e6a979",
    "seamMs": 12
  },
  "clear": {
    "src": "audio/musa/victory-course-v7.mp3",
    "name": "コース完走 V7",
    "bpm": 138.8889,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 685844,
    "duration": 15.552018140589569,
    "channels": 2,
    "revision": "f1e03a5f609e",
    "seamMs": 0,
    "oneShot": true
  },
  "event": {
    "src": "audio/musa/event-v3.mp3",
    "name": "イベント V3",
    "bpm": 116,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 1459863,
    "duration": 33.103469387755105,
    "channels": 2,
    "revision": "a3c9fdc52d1b",
    "seamMs": 12
  },
  "event_amb": {
    "src": "audio/musa/event-ambient-v2.mp3",
    "name": "環境イベント V2",
    "bpm": 61,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2082099,
    "duration": 47.21312925170068,
    "channels": 2,
    "revision": "83a52b6a680f",
    "seamMs": 0
  },
  "shop": {
    "src": "audio/musa/shop-v3-acoustic-mix.mp3",
    "name": "ショップ V3",
    "bpm": 108,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2352000,
    "duration": 53.333333333333336,
    "channels": 2,
    "revision": "f0ddaeeecbfd",
    "seamMs": 12
  },
  "boss_cave": {
    "src": "audio/musa/cave-boss-v2-mix.mp3",
    "name": "洞窟の通常ボス V2",
    "bpm": 132,
    "gain": 0.462,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2806364,
    "duration": 63.636371882086166,
    "channels": 2,
    "revision": "a8dd5591911d",
    "seamMs": 12
  },
  "boss_desert": {
    "src": "audio/musa/desert-boss-v2-mix.mp3",
    "name": "砂漠の通常ボス V2",
    "bpm": 118,
    "gain": 0.412,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2690848,
    "duration": 61.01696145124716,
    "channels": 2,
    "revision": "80e396a0e9ec",
    "seamMs": 12
  },
  "boss_glacier": {
    "src": "audio/musa/glacier-boss-v2-mix.mp3",
    "name": "氷河の通常ボス V2",
    "bpm": 128,
    "gain": 0.427,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2646000,
    "duration": 60.0,
    "channels": 2,
    "revision": "6ce90e11fd36",
    "seamMs": 12
  },
  "title": {
    "src": "audio/musa/title-v8-relative-mix.mp3",
    "name": "タイトル V8",
    "bpm": 78,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 542769,
    "loopEndFrame": 3256616,
    "duration": 73.84616780045351,
    "channels": 2,
    "revision": "61b9a734718f",
    "seamMs": 12
  },
  "rest": {
    "src": "audio/musa/rest-v5-natural-mix.mp3",
    "name": "休憩 V5",
    "bpm": 58,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2189794,
    "duration": 49.655192743764175,
    "channels": 2,
    "revision": "401f7c7bba7a",
    "seamMs": 12
  },
  "over": {
    "src": "audio/musa/defeat-v7-relative-mix.mp3",
    "name": "敗北 V7",
    "bpm": 72,
    "gain": 0.501187,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 441000,
    "duration": 10.0,
    "channels": 2,
    "revision": "88b5c86d4072",
    "seamMs": 0,
    "oneShot": true
  },
  "victory_a": {
    "src": "audio/musa/victory-a-v8.mp3",
    "name": "通常勝利 A V8",
    "bpm": 150,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 141120,
    "duration": 3.2,
    "channels": 2,
    "revision": "b6fbe640e51b",
    "seamMs": 0,
    "oneShot": true
  },
  "victory_b": {
    "src": "audio/musa/victory-b-v8.mp3",
    "name": "通常勝利 B V8",
    "bpm": 150,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 141120,
    "duration": 3.2,
    "channels": 2,
    "revision": "d50456728b79",
    "seamMs": 0,
    "oneShot": true
  },
  "victory_elite": {
    "src": "audio/musa/victory-elite-v8.mp3",
    "name": "エリート勝利 V8",
    "bpm": 150,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 211680,
    "duration": 4.8,
    "channels": 2,
    "revision": "c7a4a68601af",
    "seamMs": 0,
    "oneShot": true
  },
  "boss_volcano": {
    "src": "audio/musa/volcano-boss-v2-mix.mp3",
    "name": "火山の通常ボス V2",
    "bpm": 156,
    "gain": 0.338844,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2713847,
    "duration": 61.538480725623586,
    "channels": 2,
    "revision": "8282987f7423",
    "seamMs": 12
  },
  "boss_space": {
    "src": "audio/musa/space-boss-v2-mix.mp3",
    "name": "宇宙の通常ボス V2",
    "bpm": 148,
    "gain": 0.402717,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2860541,
    "duration": 64.86487528344671,
    "channels": 2,
    "revision": "91f1b9fd5964",
    "seamMs": 12
  },
  "boss_mirror": {
    "src": "audio/musa/mirror-boss-v2-mix.mp3",
    "name": "鏡の通常ボス V2",
    "bpm": 144,
    "gain": 0.412098,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2940000,
    "duration": 66.66666666666667,
    "channels": 2,
    "revision": "517b2dc5ddce",
    "seamMs": 12
  },
  "boss_overworld": {
    "src": "audio/musa/overworld-boss-v2-mix.mp3",
    "name": "オーバーワールドの通常ボス V2",
    "bpm": 114,
    "gain": 0.467735,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2874367,
    "duration": 65.17839002267574,
    "channels": 2,
    "revision": "7b85e103bc7e",
    "seamMs": 12
  },
  "boss_forest@1": {
    "src": "audio/musa/forest-boss-1-v2.mp3",
    "name": "森の通常ボス 1 V2",
    "bpm": 96,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 2646000,
    "duration": 60.0,
    "channels": 2,
    "revision": "048fdbb5d77f",
    "seamMs": 12
  },
  "boss_forest@2": {
    "src": "audio/musa/forest-boss-2-v2.mp3",
    "name": "森の通常ボス 2 V2",
    "bpm": 126,
    "gain": 0.524807,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 3024000,
    "duration": 68.57142857142857,
    "channels": 2,
    "revision": "086671eed4a4",
    "seamMs": 12
  },
  "boss_forest@3": {
    "src": "audio/musa/forest-boss-3-v2.mp3",
    "name": "森の通常ボス 3 V2",
    "bpm": 144,
    "gain": 0.462381,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 4704000,
    "duration": 106.66666666666667,
    "channels": 2,
    "revision": "f8aef51784e1",
    "seamMs": 12
  }
};
 // Rhythm-only native replacements; previous source masters stay in CATALOG.
 const RHYTHM_CORRECTIONS={
  "battle_overworld@1": {
    "src": "audio/musa/overworld-1-v7-acoustic-answers-straight-synth.mp3",
    "name": "Little Hexes overworld-1-v6-loop-drone / acoustic performance front",
    "bpm": 116,
    "gain": 0.527837,
    "sourceRate": 48000,
    "loopStartFrame": 198621,
    "loopEndFrame": 2383449,
    "duration": 49.6551875,
    "channels": 2,
    "revision": "9863f3c9db55",
    "seamMs": 12
  },
  "battle_overworld@2": {
    "src": "audio/musa/overworld-2-v6-acoustic-front-straight-synth.mp3",
    "name": "Little Hexes overworld-2-v5-contemporary / body and acoustic mix",
    "bpm": 132,
    "gain": 0.506991,
    "sourceRate": 48000,
    "loopStartFrame": 152727,
    "loopEndFrame": 2312727,
    "duration": 51.36364583333334,
    "channels": 2,
    "revision": "a1c1d774c973",
    "seamMs": 12
  },
  "battle_ruins@1": {
    "src": "audio/musa/underwater-l1-v3-straight-synth.wav",
    "name": "Sea Ruins – underwater-l1-v2",
    "bpm": 84,
    "gain": 0.55,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 3780000,
    "duration": 85.71428571428571,
    "channels": 2,
    "revision": "a9a31d14bf55",
    "seamMs": 8
  },
  "battle_ruins@2": {
    "src": "audio/musa/underwater-l2-v4-straight-synth.wav",
    "name": "Sea Ruins – underwater-l2-v3",
    "bpm": 128,
    "gain": 0.4,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 3307500,
    "duration": 75.0,
    "channels": 2,
    "revision": "c13f5f7821b8",
    "seamMs": 8
  },
  "elite_ruins": {
    "src": "audio/musa/underwater-elite-v3-straight-synth.wav",
    "name": "Sea Ruins – underwater-elite-v2",
    "bpm": 154,
    "gain": 0.38,
    "sourceRate": 44100,
    "loopStartFrame": 0,
    "loopEndFrame": 3127091,
    "duration": 70.90909297052154,
    "channels": 2,
    "revision": "f012e081bd5e",
    "seamMs": 8
  }
};
 const entries=new Map(), sceneKeys=new Set(['clear','event','event_amb','shop','title','rest','over','victory_a','victory_b','victory_elite']), validKey=k=>sceneKeys.has(k)||COURSES.some(c=>k==='elite_'+c||k==='boss_'+c&&c!=='forest'||Array.from({length:c==='overworld'?4:3},(_,i)=>'battle_'+c+'@'+(i+1)).includes(k))||/^boss_forest@[1-3]$/.test(k);
 const MB=1024*1024,LOW=typeof navigator!=='undefined'&&navigator.deviceMemory>0&&navigator.deviceMemory<=2;
 // A 106s stereo master at 48kHz needs ~39 MiB. Keep two-track admission bounded;
 // on low-memory devices allow one such track, disposing the old fade before decoding.
 const LIMITS=Object.freeze({pcmTrack:(LOW?44:60)*MB,pcmTotal:(LOW?64:96)*MB,encoded:20*MB,decodeMs:10000,streamMs:3500,outputGain:.55});
 const validTime=x=>Number.isFinite(x)&&x>=0;
 function normalize(k,v){
  if(!validKey(k)||!v||typeof v.name!=='string'||!v.name.trim()||!/^audio\/musa\/[\w.-]+\.(mp3|ogg|m4a|wav)$/.test(v.src)||!Number.isFinite(v.bpm)||v.bpm<=0||v.bpm>400||!Number.isFinite(v.gain)||v.gain<=0||v.gain>1)return null;
  if(Object.hasOwn(v,'revision')&&!/^[0-9a-f]{12}$/.test(v.revision))return null;
  const frames=['loopStartFrame','loopEndFrame','sourceRate'].some(q=>Object.hasOwn(v,q));
  let start=v.loopStart??0,end=v.loopEnd??null;
  if(frames){
   if(!Number.isInteger(v.loopStartFrame??0)||!Number.isInteger(v.loopEndFrame)||!Number.isInteger(v.sourceRate)||v.sourceRate<8000||v.sourceRate>192000||Object.hasOwn(v,'loopStart')||Object.hasOwn(v,'loopEnd'))return null;
   start=(v.loopStartFrame??0)/v.sourceRate;end=v.loopEndFrame/v.sourceRate;
  }
  const duration=v.duration??end,channels=v.channels??2,seamMs=v.seamMs??0,oneShot=v.oneShot===true;
  if(!Number.isFinite(seamMs)||seamMs<0||seamMs>24)return null;
  if(!validTime(start)||(end!==null&&(!validTime(end)||end<=start))||(duration!==null&&(!validTime(duration)||duration<=0||end!==null&&duration+1e-6<end))||![1,2].includes(channels))return null;
  // Streaming is only a full-file best effort, never emulate an internal region with JS seeks.
  const fullFile=start===0&&(end===null||duration!==null&&Math.abs(end-duration)<=1/192000);
  if(oneShot&&(!fullFile||seamMs!==0))return null;
  return Object.freeze({oneShot,scene:sceneKeys.has(k),src:v.src+(v.revision?'?v='+v.revision:''),name:v.name,bpm:v.bpm,gain:v.gain,start,end,duration,channels,fullFile,seamMs});
 }
 let enabled=false,active=null,pending=null,fading=null,generation=0,volume=.6,decodeTail=Promise.resolve(),decodeInFlight=false,hidden=typeof document!=='undefined'&&!!document.hidden;
 const clamp=v=>Math.max(0,Math.min(1,+v||0)), target=s=>volume*Math.min(s.entry.gain,LIMITS.outputGain);
 const live=s=>!!s&&!s.closed&&s.token===generation;
 function disconnectSource(s){if(!s?.src)return;const n=s.src;s.src=null;try{n.onended=null;if(s.mode==='buffer')n.stop();n.disconnect();}catch(_){}}
 function dispose(s){if(!s||s.closed)return;s.closed=true;clearTimeout(s.timeout);clearTimeout(s.fadeTimer);s.abort?.abort();s.abort=null;
  if(s.el){s.el.onerror=s.el.onplaying=s.el.onwaiting=s.el.onstalled=s.el.onended=null;try{s.el.pause();s.el.removeAttribute('src');s.el.load();}catch(_){}s.el=null;}
  disconnectSource(s);try{s.g?.disconnect();}catch(_){}s.g=null;s.buffer=null;
 }
 function fade(s,sec=.25){if(!s||s.closed)return;if(fading&&fading!==s)dispose(fading);fading=s;
  const now=s.a.currentTime;try{s.g.gain.cancelScheduledValues(now);s.g.gain.setValueAtTime(s.g.gain.value,now);s.g.gain.linearRampToValueAtTime(0,now+sec);}catch(_){}
  s.fadeTimer=setTimeout(()=>{dispose(s);if(fading===s)fading=null;},sec*1000+30);
 }
 function stop(immediate=false){generation++;dispose(pending);pending=null;if(immediate){dispose(active);dispose(fading);active=fading=null;}else{fade(active);active=null;}}
 function configure(catalog){stop(true);entries.clear();for(const [k,v] of Object.entries(catalog||{})){const n=normalize(k,v);if(n)entries.set(k,n);}return entries.size;}
 function route(course,layer,node){
   const l=Math.max(1,Math.min(course==='overworld'?4:3,Math.floor(+layer||1)));
   const legacy=node==='elite'&&course==='ruins'?'battle_ruins':node==='elite'&&course!=='overworld'?'elite':(node==='boss'?'boss_':'battle_')+course;
   if(!enabled)return {id:legacy,floor:Math.min(3,l),fallback:legacy,recorded:false};
   const key=node==='elite'?'elite_'+course:(node==='boss'&&course==='ruins'?(entries.has('boss_ruins')?'boss_ruins':'battle_ruins@'+l):node==='boss'&&!(course==='overworld'&&l===4)?'boss_'+course+(course==='forest'?'@'+l:''):'battle_'+course+'@'+l);
   const allowed=node==='battle'||node==='elite'||node==='boss'||node==='fight';
   if(key&&allowed&&entries.has(key))return {id:key.split('@')[0],floor:l,fallback:legacy,recorded:true};
   return {id:legacy,floor:Math.min(3,l),fallback:legacy,recorded:false};
 }
 const keyFor=(id,floor)=>id?.startsWith('battle_')||id==='boss_forest'?id+'@'+floor:id;
 const resolve=(id,floor)=>enabled?entries.get(keyFor(id,floor)):null;
 const pcmBytes=b=>b?b.length*b.numberOfChannels*4:0;
 const memory=()=>pcmBytes(active?.buffer)+pcmBytes(fading?.buffer)+pcmBytes(pending?.buffer);
 function finish(s){if(!live(s))return;if(pending===s)pending=null;if(active===s)active=null;dispose(s);s.onEnd?.();}
 function fail(s){if(!live(s))return;generation++;if(pending===s)pending=null;if(active===s)active=null;dispose(s);s.onFail?.();}
 function timer(s,ms,fn){clearTimeout(s.timeout);if(hidden||s.paused)return;s.timeout=setTimeout(()=>{if(live(s)&&!hidden&&!s.paused)fn(s);},ms);}
 function audioRunning(s){return s.a.state==='running'&&!hidden;}
 function gainNode(s){if(!s.g){s.g=s.a.createGain();s.g.gain.value=0;s.g.connect(window.SFX?.mixDestination?.(s.a)||s.a.destination);}return s.g;}
 function ramp(s,seconds=.25){const t=s.a.currentTime,g=gainNode(s).gain;g.cancelScheduledValues(t);g.setValueAtTime(0,t);g.linearRampToValueAtTime(target(s),t+seconds);}
 function markReady(s){if(!live(s)||!audioRunning(s)||s.paused)return;clearTimeout(s.timeout);if(s.started)return;s.started=true;pending=null;active=s;ramp(s,s.entry.start===0?(s.mode==='buffer'?.015:.035):.18);s.onReady?.();}
 function offsetAt(s){
  if(s.mode==='media')return s.el?.currentTime||0;
  if(s.paused||!Number.isFinite(s.startedAt))return s.offset??0;
  const elapsed=Math.max(0,s.a.currentTime-s.startedAt),p=(s.offset??0)+elapsed,d=s.loopEnd-s.loopStart;
  // The first pass includes the intro. Only wrap after passing the exact end.
  return s.entry.oneShot?Math.min(p,s.loopEnd):p<s.loopEnd?p:s.loopStart+(p-s.loopEnd)%d;
 }
 // Exact loop points are rounded once on the *decoded* sample grid, including native resampling.
 function bounds(s,b){
  const sr=b.sampleRate;
  if(!Number.isFinite(sr)||sr<=0||!Number.isInteger(b.length)||b.length<2||!Number.isInteger(b.numberOfChannels)||b.numberOfChannels<1||b.numberOfChannels>2||pcmBytes(b)>LIMITS.pcmTrack)throw Error('decoded audio budget');
  if(s.entry.duration!==null&&Math.abs(b.duration-s.entry.duration)>.12)throw Error('decoder duration differs from master');
  const first=Math.round(s.entry.start*sr),last=s.entry.end===null?b.length:Math.round(s.entry.end*sr);
  if(first<0||last> b.length+1||last<=first||first>=b.length)throw Error('loop points outside decoded PCM');
  const end=Math.min(last,b.length);return {loopStart:first/sr,loopEnd:end/sr,firstFrame:first,lastFrame:end};
 }
 // Micro-splice the tail to the real samples immediately preceding the loop entrance.
 // No fade-down, added silence, timing shift or changed encoded master: the last
 // sample now joins the exact next sample in the original performance.
 function smoothBoundary(s,b,points){const n=Math.min(Math.round(s.entry.seamMs*b.sampleRate/1000),points.firstFrame||Infinity,Math.floor((points.lastFrame-points.firstFrame)/8));if(n<2)return;
  for(let ch=0;ch<b.numberOfChannels;ch++){const d=b.getChannelData(ch);if(d.length<points.lastFrame)continue;for(let i=0;i<n;i++){const w=.5-.5*Math.cos(Math.PI*i/(n-1)),prev=points.firstFrame?d[points.firstFrame-n+i]:d[0];const at=points.lastFrame-n+i;d[at]=d[at]*(1-w)+prev*w;}}
 }
 function bufferStart(s,offset=s.offset??0){
  if(!live(s)||!s.buffer||!audioRunning(s)||s.paused)return false;
  const n=s.a.createBufferSource();n.buffer=s.buffer;n.loop=!s.entry.oneShot;n.loopStart=s.loopStart;n.loopEnd=s.loopEnd;n.connect(gainNode(s));
  s.mode='buffer';s.src=n;s.offset=offset;s.paused=false;s.startedAt=s.a.currentTime+.015;n.onended=()=>{if(live(s)&&s.src===n&&!s.paused){if(s.entry.oneShot)finish(s);else fail(s);}};
  try{n.start(s.startedAt,offset);}catch(e){disconnectSource(s);throw e;}
  // A source loop is scheduled by WebAudio on the sample clock, never a JS end event.
  if(s.started){ramp(s,.045);}else markReady(s);return true;
 }
 async function readCapped(response,s){
  if(!response.ok)throw Error('audio HTTP '+response.status);
  const size=Number(response.headers?.get?.('Content-Length')||0);if(size>LIMITS.encoded)throw Error('encoded audio budget');
  if(!response.body?.getReader){const b=await response.arrayBuffer();if(b.byteLength>LIMITS.encoded)throw Error('encoded audio budget');return b;}
  const rd=response.body.getReader(),parts=[];let total=0;
  try{for(;;){const {done,value}=await rd.read();if(done)break;if(!live(s)||s.mode!=='decode')throw Error('stale audio');total+=value.byteLength;if(total>LIMITS.encoded)throw Error('encoded audio budget');parts.push(value);}
    const a=new Uint8Array(total);let at=0;for(const p of parts){a.set(p,at);at+=p.byteLength;}return a.buffer;
  }finally{try{await rd.cancel();}catch(_){}}
 }
 function startDecode(s){
  s.mode='decode';timer(s,LIMITS.decodeMs,toStream);
  // Decode is not abortable in WebAudio. Serialize it to keep one in-flight decode
  // even during rapid area changes; stale completion never becomes a third retained buffer.
  const job=async()=>{
   if(!live(s)||s.mode!=='decode')return;
   const expected=Math.ceil(s.entry.duration*s.a.sampleRate*s.entry.channels*4);
   if(expected>LIMITS.pcmTrack){toStream(s);return;}
   if(fading&&memory()+expected>LIMITS.pcmTotal){dispose(fading);fading=null;}
   if(memory()+expected>LIMITS.pcmTotal){toStream(s);return;}
   try{
    s.abort=typeof AbortController==='function'?new AbortController():null;
    const r=await fetch(s.entry.src,{...(s.abort?{signal:s.abort.signal}:{}),credentials:'same-origin'}),bytes=await readCapped(r,s);
    if(!live(s)||s.mode!=='decode')return;
    decodeInFlight=true;let b;try{b=await s.a.decodeAudioData(bytes);}finally{decodeInFlight=false;}
    if(!live(s)||s.mode!=='decode')return;
    const points=bounds(s,b);if(memory()+pcmBytes(b)>LIMITS.pcmTotal){if(fading){dispose(fading);fading=null;}if(memory()+pcmBytes(b)>LIMITS.pcmTotal)throw Error('total PCM budget');}
    smoothBoundary(s,b,points);s.buffer=b;Object.assign(s,points);s.abort=null;s.mode='buffer';s.offset=0;
    if(s.paused)return;if(audioRunning(s))bufferStart(s);else{timer(s,LIMITS.streamMs,fail);wake(s);}
   }catch(_){if(live(s)&&s.mode==='decode')toStream(s);else if(live(s)&&s.mode==='buffer')fail(s);}
  };
  // Both rejection paths settle; the queue cannot deadlock on decode refusal.
  decodeTail=decodeTail.then(job,job).catch(()=>{if(live(s))fail(s);});
 }
 function streamPlay(s){
  if(!live(s)||hidden||s.paused)return;
  try{Promise.resolve(s.el.play()).catch(()=>{if(live(s)&&!hidden&&!s.paused)fail(s);});}catch(_){fail(s);}
 }
 function toStream(s){
  if(!live(s))return;clearTimeout(s.timeout);s.abort?.abort();s.abort=null;s.buffer=null;
  if(!s.entry.fullFile||typeof s.a.createMediaElementSource!=='function'||typeof document==='undefined'){fail(s);return;}
  try{
   s.mode='media';const el=document.createElement('audio');s.el=el;el.preload='auto';el.loop=!s.entry.oneShot;el.playsInline=true;el.src=s.entry.src;
   s.src=s.a.createMediaElementSource(el);s.src.connect(gainNode(s));
   timer(s,LIMITS.streamMs,fail);
   el.onerror=()=>fail(s);el.onended=()=>{if(s.entry.oneShot)finish(s);};
   el.onplaying=()=>{if(!live(s)){dispose(s);return;}if(s.paused||hidden)return;if(audioRunning(s)){clearTimeout(s.timeout);if(s.started)ramp(s,.045);else markReady(s);}else wake(s);};
   el.onwaiting=el.onstalled=()=>{if(s.started&&!s.paused&&!hidden)timer(s,LIMITS.streamMs,fail);};
   if(!s.paused){streamPlay(s);wake(s);}
  }catch(_){fail(s);}
 }
 function wake(s){
  if(!live(s)||hidden)return;
  const go=()=>{if(!live(s)||!audioRunning(s)||s.paused)return;try{if(s.mode==='awaitGesture')startDecode(s);else if(s.mode==='buffer'&&!s.src)bufferStart(s,s.offset);else if(s.mode==='media'&&s.el&&!s.el.paused&&s.el.readyState>=2){clearTimeout(s.timeout);if(!s.started)markReady(s);}}catch(_){fail(s);}};
  if(audioRunning(s)){go();return;}
  try{Promise.resolve(s.a.resume?.()).then(go).catch(()=>{});}catch(_){}
 }
 function play(id,floor,{onReady,onFail,onEnd}={}){
   const key=keyFor(id,floor),entry=resolve(id,floor);if(!entry)return false;
   if(active?.key===key||pending?.key===key)return true;
   if(fading){dispose(fading);fading=null;}if(pending){dispose(pending);pending=null;}if(active){fade(active);active=null;}
   const a=window.SFX?.ctx?.();if(!a||typeof a.createGain!=='function')return false;
   const s={key,id,floor,entry,a,token:++generation,onReady,onFail,onEnd,closed:false,started:false,paused:false};pending=s;
   // Explicit master duration is required to budget a full decoded file safely.
   if(entry.duration!==null&&typeof fetch==='function'&&typeof a.decodeAudioData==='function'&&typeof a.createBufferSource==='function'&&Number.isFinite(a.sampleRate)){if(id==='title'&&!audioRunning(s))s.mode='awaitGesture';else startDecode(s);}
   else toStream(s);
   return true;
 }
 function pause(){const s=active||pending;if(!s||s.paused)return;s.paused=true;clearTimeout(s.timeout);
  if(s.mode==='buffer'&&s.src){s.paused=false;s.offset=offsetAt(s);s.paused=true;disconnectSource(s);}
  else if(s.mode==='media')try{s.el.pause();}catch(_){}
 }
 function resume(){const s=active||pending;if(!s||hidden)return;
  if(!s.paused){wake(s);return;}s.paused=false;
  if(s.mode==='buffer'&&s.buffer){if(!s.started)timer(s,LIMITS.streamMs,fail);wake(s);}
  else if(s.mode==='media'){if(s.g)s.g.gain.value=0;timer(s,LIMITS.streamMs,fail);streamPlay(s);wake(s);}
  else if(s.mode==='decode')timer(s,LIMITS.decodeMs,toStream);else if(s.mode==='awaitGesture')wake(s);
 }
 function setVol(v){volume=clamp(v);if(active&&!active.paused){const {a,g}=active;g.gain.cancelScheduledValues(a.currentTime);g.gain.setTargetAtTime(target(active),a.currentTime,.05);}}
 function clock(){if(!active||!audioRunning(active)||active.paused||active.mode==='media'&&(active.el.paused||active.el.readyState<2))return null;const step=60/active.entry.bpm/4;return {pos:offsetAt(active)/step,step};}
 // The shared SFX context freezes the sample clock while hidden. Media elements do
 // not, so explicitly pause them. Don't clear user-initiated pause on visibility.

 if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',()=>{
  hidden=!!document.hidden;const s=active||pending;
  if(hidden){if(s?.mode==='media'&&!s.paused){s.visibilityPaused=true;pause();}if(pending)clearTimeout(pending.timeout);if(fading){dispose(fading);fading=null;}}
  else if(s){if(s.visibilityPaused){s.visibilityPaused=false;resume();}else if(!s.paused){if(s===pending){if(s.mode==='decode')timer(s,LIMITS.decodeMs,toStream);else if(s.mode!=='awaitGesture')timer(s,LIMITS.streamMs,fail);}if(s.mode==='media'&&s.el?.paused)streamPlay(s);wake(s);}}
 });
 if(typeof addEventListener==='function')for(const k of ['pointerdown','pointerup','touchend','click','keydown'])addEventListener(k,()=>{const s=active||pending;if(s&&!s.paused)wake(s);},true);
 // Short title entrance, original V8 stored unchanged in CATALOG.
 const TITLE_INTRO_CORRECTION={"src":"audio/musa/title-v9-short-intro.mp3","name":"タイトル V9","bpm":78,"gain":0.55,"sourceRate":44100,"loopStartFrame":101769,"loopEndFrame":2815616,"duration":63.846167800453514,"channels":2,"revision":"9214683a62f4","seamMs":12};
 configure({...CATALOG,...RHYTHM_CORRECTIONS,title:TITLE_INTRO_CORRECTION});
 window.RECORDEDBGM={configure,route,resolve,play,stop,pause,resume,setVol,clock,keyFor,keys:()=>[...entries.keys()],entry:key=>entries.get(key),limits:LIMITS,get memory(){return memory();},get decoding(){return decodeInFlight;},get mode(){return active?.mode||pending?.mode||null;},get enabled(){return enabled;},set enabled(v){enabled=!!v;if(!enabled)stop(true);},get active(){return active?.key||null;},get pending(){return pending?.key||null;}};
})();
