'use strict'
// The exposure sheets use percentages of an action. Each name is a complete
// painted figure. h/u are paired prop drawings, x is the second prop sheet,
// p is the character's own acting sheet, s seated scenes and o outdoor scenes.
const PetCels=(()=>{
  const motion=typeof module==='undefined'?PetMotion:require('./motion.js')
  const turns=typeof module==='undefined'?PetTurns:require('./turns.js')
  const {sin,cos,PI,min,max,round}=Math
  const {ease}=motion
  const shared={
    idle:'',walk:'',
    wave:'12 raise 21 hello 30 waveOut 39 hello 47 waveOut 55 hello 63 waveOut 73 hello 85 raise',
    work:'24 work 28 keyDown 32 work 36 keyDown 40 work 44 keyDown 49 work 54 work 58 keyDown 62 work 66 keyDown 70 work 73 keyDown 76 work',
    think:'13 lip 26 cheek 38 cheek 47 lip 57 cheek 64 lip 75 idea 84 idea 91 raise',
    ask:'12 raise 23 shrug 35 palms 44 cheeks 58 shrug 70 lip 78 idea 88 raise',
    done:'13 dip 23 leap 32 open 42 dip 54 leap 63 open 74 palms 82 clapped 90 folded',
    sleep:'16 dozing 30 sleep 82 sleep 89 dozing',
    tea:'12 q6 16 q7 20 q8 24 drink 31 sip 37 drink 43 sip 48 drink 56 sip 63 satisfied 70 tea 77 sip 82 q8 86 q7 90 q6',
    ramen:'11 q9 15 q10 19 q11 23 q12 26 eat 32 delicious 38 ramen 44 noodles 49 eat 55 delicious 61 ramen 67 noodles 73 eat 78 q12 82 q11 86 q10 90 q9',
    dance:'5.5 dip 10.65 idle 90 idle 95 open',
    stretch:'10 tired 19 yawn 26 fists 35 palms 47 stretch 56 stretch 65 open 75 palms 84 heart 90 folded',
    peek:'44 idle 48 shut 51 idle',
    bow:'12 folded 24 bow 40 deepBow 54 deepBow 68 bow 82 folded 90 folded',
    butterfly:'',fireflies:'81 idle 90 palms',breeze:'',petals:'',
    read:'12 s1 20 s1 27 s2 34 s3 43 s4 53 s3 65 s2 72 s1 80 s4 89 s1',
    bake:'12 s5 17 s6 22 s7 27 s5 32 s6 37 s7 42 s5 47 s6 53 s7 63 s8 69 s7 75 s5 80 s6 87 s7 91 s5',
    kitten:'11 s9 20 s10 26 s11 33 s10 39 s11 46 s10 54 s11 64 s12 73 s12 82 s11 90 s9',
    paint:'32 o2 36 o4 42 o3 48 o1 54 o1 60 o2 65 o3 68 o2',
    music:'10 heart 22 step 31 balanceR 39 open 47 heart 56 open 65 balanceL 74 step 84 clapped 92 folded',
    drowsy:'12 tired 22 yawn 31 tired 44 nap 52 tired 60 nap 72 nap 79 cheeks 87 tired',
    sneeze:'14 lip 28 tired 39 yawn 44 palms 49 sneeze 56 sneeze 67 tired 75 cheeks 85 folded',
    puddle:'11 o5 22 o6 32 o8 40 o5 51 o7 62 o8 72 o6 81 o8 90 o5',
    wish:'12 lip 22 idea 33 palms 42 prayer 54 heart 68 prayer 77 heart 86 folded',
    balloon:'13 o9 23 o10 36 o11 45 o10 55 o11 70 o12 81 o10 90 o9',
    balance:'10 step 23 balanceR 32 open 43 step 53 open 68 balanceL 79 open 90 step',
    snow:'46 idle 56 palms 66 cheeks 77 cross 84 fists 91 folded',
    swing:'14 swing 86 swing',plane:'37 idle 44 bow 51 deepBow 57 bow 63 idle',
    garden:'12 s13 23 s14 34 s13 42 s14 50 s15 59 s14 69 s15 78 s16 87 s16'
  }
  const personal={
    gpt:{
      kite:'13 raise 23 hello 35 waveOut 49 waveOut 59 hello 68 waveOut 73 waveOut 82 hello 91 raise',
      lantern:'12 folded 23 heart 34 prayer 44 palms 54 open 63 open 71 palms 81 heart 91 folded',
      rainbow:'10 raise 21 hello 30 idea 41 palms 51 open 64 open 73 palms 82 heart 91 folded',
      'catch-comet':'11 raise 21 dip 31 leap 38 open 43 palms 49 clapped 55 heart 61 palms 68 open 78 palms 87 heart 93 folded',
      'star-map':'10 lip 18 cheek 25 lip 34 idea 42 hello 50 waveOut 58 hello 67 idea 76 palms 84 heart 92 folded',
      'cloud-spin':'8 dip 15 idle 75 idle 83 open 91 heart',
      special:'10 play2 19 play3 26 play2 34 play3 41 play2 50 play3 57 play2 64 play3 73 play2 84 play4 90 play2',
      'come-look':'9 raise 15 hello 21 waveOut 30 hello 40 p1 51 palms 59 p1 68 palms 76 p1 84 hello 92 raise',
      bravo:'12 palms 18 clapped 25 palms 31 clapped 40 palms 48 clapped 53 palms 59 clapped 68 palms 74 clapped 83 heart 92 folded',
      'ready-go':'10 fists 18 dip 27 open 36 fists 46 leap 55 open 65 dip 75 fists 83 open 91 folded',
      giggle:'12 lip 24 cheeks 30 giggle 38 cheeks 48 giggle 56 cheeks 65 giggle 74 p4 82 giggle 91 lip',
      'shy-praise':'9 cheeks 16 p4 24 idle 65 idle 70 cheeks 77 p4 84 giggle 92 folded',
      'high-five':'10 raise 20 hello 30 raise 39 dip 49 p2 56 p2 65 stop 73 dip 82 fists 91 raise',
      notice:'46 idle 54 lip 65 cheek 75 p1 84 hello 92 raise',
      aha:'12 lip 22 cheek 32 lip 39 cheeks 49 idea 61 p9 69 idea 78 fists 89 folded',
      'double-take':'56 idle 64 cheeks 73 lip 80 shrug 89 palms',
      'ask-away':'12 raise 22 hello 30 idea 42 p2 50 p9 59 p2 68 idea 80 hello 91 raise',
      guess:'10 x11 20 x12 30 x11 41 x12 58 x11 71 x12 79 x12 89 x11',
      ponder:'10 folded 19 lip 30 cheek 45 lip 54 cheek 66 cheek 73 lip 82 idea 91 folded',
      'point-out':'12 p3 23 palms 34 open 42 p3 53 open 68 p11 75 p3 84 palms',
      'lost-thought':'10 lip 19 shrug 31 x15 41 x16 51 x15 62 x16 73 x15 88 lip',
      'count-in':'12 p12 22 idea 33 p12 41 palms 47 p12 57 idea 67 p12 77 p3 87 folded',
      'trace-square':'11 x9 20 x10 29 x9 42 x10 52 x9 66 x10 76 x9 84 x10 90 x9',
      'step-by-step':'12 x13 22 x14 33 x13 43 x14 53 x13 65 x14 80 x14 90 x13',
      'wing-check':'87 idle 93 heart',
      'wing-warm':'37 idle 45 p8 56 open 63 p8 70 palms 78 p8 88 open',
      'horn-touch':'11 stop 22 p5 31 stop 40 p5 51 p5 60 stop 68 p5 78 stop 87 cheeks',
      'rose-fix':'11 raise 23 hello 33 p6 47 hello 58 p6 67 p6 75 hello 84 raise 91 folded',
      'cool-cheek':'11 x1 19 x2 28 x1 39 x2 48 x1 56 x2 62 x1 72 x2 82 x1 91 x1',
      'sleeve-dust':'11 folded 20 p16 29 folded 37 p16 46 folded 56 p16 64 cross 72 p16 82 folded',
      'sleeve-hide':'9 lip 20 p4 33 giggle 41 p4 48 cheeks 57 p4 69 giggle 80 p4 90 folded',
      'blow-hair':'11 lip 20 palms 32 p7 43 cheeks 55 p7 65 palms 74 p7 87 folded',
      'shake-drops':'12 step 22 open 29 palms 36 open 42 palms 50 open 59 balanceL 70 open 78 balanceR 87 step',
      'look-sky':'12 x5 22 x6 35 x6 43 x5 55 x6 67 x6 74 x5 88 p8',
      'tiny-stage':'11 heart 22 p14 31 p15 43 p14 51 p15 61 p14 71 p15 82 p14 91 heart',
      compose:'10 x7 21 x8 32 x7 42 x8 51 x7 61 x8 72 x7 82 x8 90 x7',
      'air-piano':'11 p13 20 p12 26 p13 34 palms 40 p13 49 p12 56 p13 66 palms 73 p13 79 p15 85 p13 93 folded'
    },
    claude:{
      camellia:'11 folded 22 clapped 33 palms 43 idea 57 idea 67 palms 76 heart 85 folded 92 bow',
      pendulum:'12 raise 21 hello 30 waveOut 39 hello 49 hello 58 waveOut 64 waveOut 72 hello 80 raise 87 idea 93 lip',
      'paper-crane':'12 folded 22 heart 30 prayer 39 palms 49 open 58 step 66 balanceR 73 step 83 heart 91 folded',
      'leaf-waltz':'9 raise 15 idle 68 idle 76 folded 84 bow 92 folded',
      'moon-phase':'11 cross 22 lip 31 cheek 42 lip 54 idea 67 palms 76 prayer 85 heart 92 folded',
      moth:'10 raise 21 hello 32 waveOut 43 hello 53 waveOut 62 waveOut 72 hello 81 raise 87 idea 93 raise',
      special:'11 ready 21 play2 29 play3 39 play2 48 play3 58 play2 64 play3 71 play2 78 play3 87 play4',
      listen:'9 p13 16 idle 54 idle 65 p13 73 p10 82 p13 92 p5',
      counterexample:'12 cross 25 p1 36 cross 47 p3 54 p2 66 p1 78 cross 89 p5',
      proof:'10 x9 20 x10 34 x9 45 x10 54 x9 66 x10 75 x9 86 x10 92 x9',
      deduce:'10 x3 24 x4 35 x3 48 x4 54 x3 68 x4 79 x4 88 x3',
      'cross-check':'10 x7 25 x8 35 x7 47 x8 60 x7 70 x8 82 x7 90 x7',
      isolate:'12 x11 22 x12 33 x11 43 x12 51 x11 60 x12 69 x11 78 x12 88 x11',
      verdict:'12 p5 22 p16 35 p4 50 p1 59 p2 68 p4 77 p2 90 p5',
      'nod-along':'16 p5 28 cross 46 p5 54 bow 64 p5 79 cross 89 p5',
      'look-ahead':'11 p13 23 p4 31 p1 41 p4 52 p3 62 p4 72 p2 84 cross 91 p5',
      stalemate:'11 cross 22 lip 36 p16 46 heart 55 p16 65 p16 77 cross 89 p5',
      tempo:'12 x5 20 x6 28 x5 36 x6 49 x5 58 x6 65 x5 73 x6 81 x5 91 x5',
      'arms-crossed':'13 p5 25 cross 38 cross 50 p16 65 cross 76 cross 88 p5',
      'arch-brow':'10 p5 22 cross 31 p16 43 cross 50 p5 56 idle',
      hush:'11 p5 22 lip 31 hush 44 hush 53 stop 62 hush 72 lip 80 hush 90 p5',
      dismiss:'12 x1 24 x2 33 x1 44 x2 51 x2 63 x1 72 x2 88 p5',
      'wait-up':'12 cross 24 stop 33 p1 42 stop 56 cross 68 stop 79 p5 87 cross',
      invite:'43 idle 51 p8 62 p5 71 p8 79 p6 87 p5',
      curtsy:'12 p5 24 p6 39 p7 56 p7 66 p6 76 p5 85 folded 92 p5',
      'quiet-clap':'16 p5 27 palms 34 clapped 44 palms 52 clapped 61 palms 75 p5 85 folded',
      'read-air':'10 p14 23 p16 32 p14 43 p4 55 p14 66 p16 75 p14 86 p5',
      recall:'11 x13 24 x14 38 x13 46 x14 56 x13 70 x14 82 x13 89 x14',
      'ribbon-fix':'11 raise 22 p10 36 p9 49 p10 58 p9 70 p10 83 p12 92 p5',
      'smooth-skirt':'12 folded 23 p6 31 p5 41 p6 55 p5 62 folded 72 p6 82 p5 92 folded',
      'brush-hair':'12 p10 23 p9 34 p10 43 p11 50 p10 54 idle',
      collar:'12 p5 23 p12 31 p5 42 p12 54 p11 63 p12 74 p5 85 p12 91 p5',
      'slow-breath':'13 folded 26 heart 39 prayer 50 heart 67 prayer 79 heart 90 folded',
      'conduct-duet':'12 p15 21 p2 29 p15 35 p3 43 p15 52 p2 62 p15 73 p8 85 p15 92 p5',
      braid:'12 p10 21 p11 28 p10 34 p11 40 p10 47 p11 51 idle',
      savour:'12 x15 22 x16 31 x16 40 x15 54 x16 62 x16 71 x15 84 x16 90 x15',
      'violin-rest':'11 p5 21 p15 35 p8 45 p15 59 p2 70 bow 80 p5 90 folded',
      'doze-head':'10 p16 24 tired 38 nap 50 tired 63 nap 75 p16 87 p5'
    },
    deepseek:{
      juggle:'9 palms 16 open 25 balanceL 32 open 41 balanceR 48 open 57 balanceL 64 open 73 balanceR 80 open 87 palms 93 clapped 96 folded',
      filing:'10 folded 18 heart 26 palms 34 clapped 42 palms 51 heart 58 palms 66 clapped 73 palms 80 heart 89 folded',
      pace:'10 step 19 balanceL 28 step 39 clapped 47 step 58 balanceR 68 step 77 open 87 palms',
      special:'11 ready 24 play2 34 play3 42 ready 54 play2 63 play3 71 play2 79 play3 87 play4',
      'smell-rice':'8 p1 16 idle 46 idle 56 p1 65 p3 74 p1 83 p3 91 folded',
      'cheek-grain':'11 p2 22 x9 32 x10 42 x9 51 x10 62 x9 73 p2 83 cheeks 90 folded',
      'empty-bowl':'11 x1 24 x2 32 x1 46 x2 58 x1 67 x1 78 x2 88 x1',
      'full-belly':'9 x3 22 x4 34 x3 46 x4 59 x3 67 p4 79 p10 87 p4',
      'tap-code':'10 x5 18 x6 26 x5 32 x6 38 x5 46 x6 56 x5 62 x6 70 x5 76 x6 82 x5 90 x6',
      'air-dots':'11 p13 19 p15 24 p13 35 p15 46 p14 54 p13 63 p15 70 p13 78 p15 88 p13',
      polite:'10 folded 23 bow 35 deepBow 50 bow 59 deepBow 72 bow 83 folded 91 p4',
      'hid-smile':'10 p5 20 giggle 26 cheeks 29 idle 67 idle 74 giggle 81 cheeks 89 p4',
      scan:'9 p5 17 p6 20 idle 74 idle 76 p3 83 p14 91 p3',
      daze:'14 p5 31 p7 38 p5 48 tired 61 p7 74 p5 82 p6 90 p5',
      sleepy:'10 x11 25 x12 36 x11 43 x12 51 x11 59 x12 72 x12 81 x11 92 p7',
      yawn:'13 tired 26 yawn 37 stretch 48 yawn 58 tired 65 nap 74 yawn 84 tired 92 p5',
      wake:'11 p7 23 nap 34 p7 45 p8 53 cheeks 61 p8 72 stretch 82 p5 91 p6',
      'pat-cheeks':'12 palms 22 cheeks 29 palms 38 cheeks 45 palms 54 p11 63 palms 73 cheeks 83 p8 91 p5',
      'lost-spoon':'11 x7 21 x8 35 x7 47 x8 58 x7 70 x8 76 x7 84 x8 91 x7',
      'slow-clap':'13 p5 25 palms 38 clapped 48 palms 57 clapped 65 palms 76 clapped 86 p5',
      'tail-tap':'41 idle 46 step 55 balanceL 66 step 73 balanceL 82 step 90 p4',
      'tail-hide':'55 idle 61 p7 71 cross 79 p7 87 p5',
      'fin-check':'11 raise 22 p9 28 raise 35 idle 61 idle 71 p9 81 raise 90 p9',
      apron:'10 folded 19 p10 27 folded 35 p10 47 p4 58 p10 68 p4 79 p10 91 folded',
      splash:'11 o5 22 o7 33 o8 44 o6 57 o8 65 o7 76 o8 85 o5 92 o5',
      'bubbles-practice':'10 cheeks 22 p11 30 cheeks 42 p11 53 cheeks 64 p11 72 p5 84 p11 92 p5',
      shiver:'11 x15 23 x16 32 x15 42 x16 49 x15 58 x16 65 x15 74 x16 81 x15 91 x16',
      detective:'11 p6 17 p5 23 idle 61 idle 70 p15 80 p6 91 p5',
      rethink:'10 p6 22 p5 33 p16 43 p6 56 p16 65 p5 76 p6 87 lip',
      nope:'11 p16 21 p5 31 cheeks 43 p6 52 p8 61 cross 71 p6 84 p5 92 folded',
      'count-dots':'11 p16 19 p15 27 p16 36 idea 48 p16 57 p6 66 p16 78 p15 87 p5',
      eureka:'11 p5 22 p6 31 p15 43 dip 55 leap 63 open 72 idea 82 p14 90 folded',
      follow:'',choice:'11 x13 21 x14 32 x13 41 x14 52 x13 67 x14 77 x13 88 x14',
      reverse:'11 p14 20 p15 31 p16 42 p14 51 p6 62 p15 74 p14 83 p16 92 p5'
    }
  }
  // Each prop gets its own lift, contact, use and release. A repeated cel is
  // a deliberate hold. No sheet is mirrored, even for a left-handed action.
  const props={
    'gold-star':'10 u1 21 h16 33 h1 42 h16 53 h1 68 h1 77 h16 88 u1',
    options:'12 u3 25 h3 37 u3 48 h3 57 u3 69 h3 80 h3 89 u3',
    roadmap:'12 u4 24 o16 33 o15 45 o16 57 o15 70 o16 80 o15 90 u4',
    tape:'10 u5 19 h5 32 u5 43 h5 55 h5 67 u5 75 h5 87 u5',
    stamp:'10 u6 20 h6 31 u6 38 h6 49 u6 56 h6 72 u6 79 h6 90 u6',
    sketch:'10 h8 22 u8 30 h8 38 u8 46 h8 59 u8 70 h8 82 u8 90 h8',
    'fold-plane':'11 h9 25 h9 37 u9 50 h9 62 u9 75 u9 85 p1 92 raise',
    blocks:'12 h10 21 u10 36 h10 47 u10 62 h10 76 u10 86 u10',
    kaleido:'11 u11 23 h11 34 h11 48 u11 61 h11 76 h11 89 u11',
    drum:'10 h12 17 u12 22 h12 30 u12 36 h12 42 u12 47 h12 56 u12 63 h12 69 u12 75 h12 81 u12 89 h12',
    harp:'10 u13 23 h13 37 u13 45 h13 52 u13 62 h13 74 u13 82 h13 90 u13',
    maraca:'10 o13 17 h15 25 o13 34 h15 39 o13 45 h15 57 o13 62 h15 70 o13 79 h15 89 o13',
    puzzle:'11 h2 20 u2 33 h2 46 u2 55 h2 63 u2 77 h2 88 u2',
    'compass-board':'10 u3 22 h3 36 u3 45 h3 55 u3 67 h3 76 h3 88 u3',
    scales:'11 h4 20 u4 29 h4 40 u4 54 h4 65 u4 73 h4 87 h4',
    proofread:'12 o14 23 o13 30 o14 37 o13 48 o14 54 o13 66 o14 77 o13 89 o14',
    letter:'10 u6 18 h6 24 u6 33 h6 40 u6 47 h6 58 u6 66 h6 78 u6 89 h6',
    envelope:'11 u7 26 h7 40 u7 53 h7 64 h7 76 u7 88 h7',
    'sort-files':'10 u8 20 h8 31 u8 42 h8 54 u8 62 h8 73 u8 87 u8',
    spectacles:'14 h9 29 u9 40 h9 52 u9 67 u9 80 h9 88 h9',
    comb:'10 u10 19 h10 30 u10 39 h10 50 u10 61 h10 70 u10 80 h10 91 u10',
    bell:'11 u14 23 h14 28 u14 34 h14 41 u14 56 h14 64 u14 70 h14 76 u14 87 u14',
    cookie:'11 h15 25 u15 39 h15 49 u15 62 h15 75 u15 83 u15 91 folded',
    'more-rice':'10 o13 19 o14 30 o15 40 u2 50 h2 59 u2 68 h2 77 h2 88 u2',
    'hot-rice':'10 u2 21 h3 29 u3 36 h3 41 u3 46 h3 56 u3 64 h3 71 u3 80 h1 89 u2',
    'rice-ball':'10 h4 20 u4 31 h4 43 u4 53 h4 62 u4 78 h4 88 p4',
    'open-source':'12 u5 25 h5 39 u5 52 h5 65 h5 73 u5 83 h5 90 u5',
    merge:'11 h6 26 u6 37 h6 48 u6 61 h6 70 u6 83 u6 92 h6',
    'star-rain':'11 palms 21 u7 33 h7 44 u7 57 h7 68 u7 76 h7 89 palms',
    'bug-fix':'10 p15 21 u8 33 h8 47 u8 61 h8 72 u8 80 h8 90 palms',
    magnify:'10 u9 23 h9 35 u9 46 h9 56 u9 66 h9 81 h9 90 u9',
    coin:'12 u12 27 h12 41 u12 51 h12 63 h12 72 u12 80 h12 90 u12',
    hourglass:'10 h13 23 u13 34 h13 48 h13 56 u13 65 h13 82 u13 89 h13',
    windmill:'11 u15 24 h15 38 u15 47 h15 58 u15 67 h15 75 h15 87 u15'
  }
  // The first row lists the lift sheet and the second the carry sheet.
  const pickups={
    gpt:['gold-star checklist options roadmap tape stamp camera sketch fold-plane blocks kaleido drum harp ukulele maraca work',
      'cool-cheek cheer-up look-sky compose trace-square guess step-by-step lost-thought'],
    claude:['chess puzzle compass-board scales proofread letter envelope sort-files spectacles comb mug mirror tea-timer bell cookie work',
      'dismiss deduce tempo cross-check proof isolate recall savour'],
    deepseek:['rice more-rice hot-rice rice-ball open-source merge star-rain bug-fix magnify abacus cube coin hourglass gamepad windmill work',
      'empty-bowl full-belly tap-code lost-spoon cheek-grain sleepy choice shiver']
  }
  const sharedItems='tea ramen read bake kitten garden balloon special'
  const handoffs={}
  for(const [id,[a,b]] of Object.entries(pickups)){
    handoffs[id]=Object.fromEntries((a+' '+b+' '+sharedItems).split(' ').map((name,i)=>
      [name,{hold:(i<16?'lift':'carry')+(i%16+1)}]))
  }
  // Individual phase accents. Keep the outlines of grips and tools solid
  // even on the shortest beat: these are drawings on twos and threes.
  const featured={
    camera:'13 f1 19 f2 25 f3 30 f4 37 f4 42 f3 48 f2 54 f1 60 f2 66 f3 72 f4 78 f4 81 f3 84 f2 88 f1',
    ukulele:'12 f5 19 f6 22 f7 25 f8 28 f6 31 f7 34 f8 37 f6 40 f7 45 f8 48 f6 51 f7 55 f8 59 f6 62 f7 66 f8 70 f6 73 f7 77 f8 81 f6 84 f7 89 f5',
    checklist:'12 f9 19 f10 23 f11 27 f10 31 f11 36 f10 41 f11 47 f12 53 f12 59 f11 65 f10 70 f11 76 f10 81 f11 88 f9',
    'cheer-up':'12 f13 17 f14 20 f15 24 f16 28 f15 32 f14 36 f13 41 f14 45 f15 49 f16 55 f15 59 f14 62 f13 67 f14 70 f15 74 f16 80 f15 84 f14 89 f13',
    mirror:'13 f1 19 f2 24 f3 29 f4 36 f4 41 f3 46 f2 52 f2 58 f3 65 f4 71 f4 77 f3 82 f2 88 f1',
    chess:'13 f5 19 f6 26 f7 33 f8 39 f6 46 f5 52 f6 61 f7 65 f7 70 f8 78 f6 86 f5',
    mug:'12 f9 18 f10 24 f11 30 f12 36 f11 41 f10 50 f10 57 f11 64 f12 70 f12 76 f11 81 f10 87 f9',
    'tea-timer':'12 f13 20 f14 28 f15 34 f16 42 f15 48 f14 55 f13 64 f14 70 f15 77 f16 82 f15 89 f13',
    rice:'12 f1 16 f2 20 f3 24 f4 30 f4 34 f3 39 f2 43 f1 47 f2 51 f3 55 f4 63 f4 67 f3 71 f2 74 f1 77 f2 80 f3 83 f4 86 f2 89 f1',
    cube:'12 f5 18 f6 22 f7 26 f6 32 f7 38 f8 45 f8 51 f7 56 f6 61 f5 66 f6 71 f7 77 f8 82 f7 86 f6 90 f5',
    abacus:'12 f9 16 f10 20 f11 23 f12 27 f11 31 f10 36 f9 41 f10 45 f11 49 f12 54 f11 59 f10 63 f9 67 f10 71 f11 75 f12 79 f11 84 f10 89 f9',
    gamepad:'12 f13 17 f14 22 f15 26 f14 30 f15 34 f16 40 f15 44 f14 49 f15 54 f16 60 f15 66 f14 70 f15 74 f16 79 f15 84 f14 89 f13'
  }
  // Each object appears between already raised hands. A large object
  // uses a wider catch. Only the seated scenes change the pet's height.
  const seated=new Set(['work','read','ramen','bake','kitten','garden'])
  const leading=new Set('mirror comb drum maraca bell cookie magnify coin windmill star-rain bug-fix cheek-grain lost-spoon gold-star stamp fold-plane spectacles dismiss tempo proofread balloon cool-cheek'.split(' '))
  const broad=new Set('ukulele chess compass-board scales sort-files options roadmap gamepad open-source merge tap-code special letter blocks puzzle'.split(' '))
  const low=new Set(['camera','checklist','cheer-up','mug','tea-timer','abacus'])
  const spoon=new Set(['rice','more-rice','hot-rice'])
  const settle={
    read:['z9','z10','z11','z12'],
    work:['z13','z14','z15','z16','q1','q2','q3','q4'],
    tea:['q5'],ramen:['carry10'],special:['q13','q14','q15','q16']
  }
  function handPose(name){
    if(seated.has(name))return [1,13,14,15,16]
    // The camera and tray meet both hands low. The spoon hand stays
    // raised while the other hand settles under the bowl.
    if(low.has(name))return [1,9,10,3,2]
    if(spoon.has(name))return [1,2,3,11,10]
    if(leading.has(name))return [1,9,10,11,12]
    if(broad.has(name))return [1,2,3,4,5,6,7,8]
    return [1,2,3,4,5]
  }
  const grip=key=>/^(?:lift|carry|[fhuxsq])\d+$/.test(key)||
    /^o(?:[1-4]|9|1\d)$/.test(key)||/^z(?:[5-9]|1\d)$/.test(key)||
    ['keyDown','work','ramen','noodles','eat','delicious','tea','sip','drink',
      'satisfied','ready','play2','play3','play4','swing'].includes(key)
  const reaching=key=>/^receive\d+$/.test(key)||/^z[1-4]$/.test(key)
  const endings={}
  // There is no pickup turn. The easel is the only prop that needs a
  // different facing. The brush appears after the artist is seated.
  function studio(list){
    const up=[[turns.profile,'right90'],[.202,'z1'],[.218,'z2'],[.234,'z3'],
      [.25,'z4'],[.266,'z5'],[.28,'z6'],[.293,'z7'],[.306,'z8']]
    return [list[0],...up,...list.slice(1,-1),...up.reverse().map(([t,k])=>[1-t,k]),list.at(-1)]
  }
  function dress(id,name,list){
    if(name==='paint')return studio(list)
    const item=handoffs[id][name]
    if(!item)return list
    const frames=round(motion.lengths[name]*30)
    const first=list.findIndex(([,k])=>grip(k)),last=list.findLastIndex(([,k])=>grip(k))
    const hands=handPose(name).map(i=>'receive'+i)
    const contact=settle[name]??(featured[name]?[]:[item.hold])
    const before=round(list[first-1][0]*frames),after=round(list[last+1][0]*frames)
    // Let the palms open before contact. A closed book or laptop opens
    // only after landing, independently of how many beats follow.
    const lead=5+hands.length*4
    const open=lead+contact.length*3
    const start=before+open,end=after-open
    const left=list[first][0],right=list[last][0]
    for(const beat of list.slice(first,last+1))
      beat[0]=(start+(beat[0]-left)*(end-start)/(right-left))/frames
    item.start=start/frames
    item.end=end/frames
    item.height=seated.has(name)?246:low.has(name)||spoon.has(name)?230:210
    const out=[list[0]]
    for(let i=1;i<list.length;i++){
      const a=list[i-1],b=list[i],put=grip(a[1])
      if(put!==grip(b[1])){
        const [held,empty]=put?[a,b]:[b,a]
        const anchor=round(empty[0]*frames),sign=put?-1:1
        const span=Math.abs(round(held[0]*frames)-anchor)
        const time=j=>(anchor+sign*round(j*span/open))/frames
        const path=hands.map((k,j)=>[time(5+4*j),k])
        for(const [j,k] of contact.entries())
          path.push([time(lead+(open-lead)*j/contact.length),k])
        // The prop changes visibility on the same beat as the hands close.
        item[put?'vanish':'appear']=(time(lead-3)+time(lead))/2
        if(put)(endings[id][name]??=[]).push([a[0],b[0]])
        out.push(...(put?path.reverse():path))
      }
      out.push(b)
    }
    return out
  }
  const stories={}
  for(const id of Object.keys(personal)){
    endings[id]={paint:[[.68,1]]}
    const result=stories[id]={}
    for(const name of motion.keysFor(id)){
      const spec=featured[name]??personal[id][name]??props[name]??shared[name]
      if(spec===undefined)throw Error('Missing action '+name)
      const words=('0 idle '+spec+' 100 idle').split(/ +/)
      const list=[]
      for(let i=0;i<words.length;i+=2)list.push([+words[i]/100,words[i+1]])
      result[name]=dress(id,name,list)
    }
  }
  // Return times in the *outgoing* animation. If interrupted during a
  // pickup, resume at that same drawing on the way down. Never reopen
  // a book or pull a hidden item back out to start a new transition.
  function release(id,name,elapsed){
    const length=motion.lengths[name],phase=elapsed/length
    const end=endings[id][name]?.find(([,to])=>phase<to)
    if(!end||!(phase>0))return null
    const [start,to]=end
    const {a,b,k}=sample(id,name,{phase})
    const key=k<.5?a:b
    if(name==='paint'){
      if(phase<turns.profile||phase>1-turns.profile)return null
    }else if(!grip(key)&&!reaching(key))return null
    // Include the final downward gesture (e.g. camera at the eye,
    // chest, then waist), without jumping back into an earlier repeat.
    const matching=stories[id][name].findLast(([t,pose])=>
      t<to&&t>=start-.8/length&&pose===key)
    const from=max(elapsed,(matching?.[0]??start)*length)
    const remaining=to*length-from
    // Short exits play at their authored tempo. Compress the long seated
    // exits gently enough that the laptop can close before the hands drop.
    const duration=max(remaining/1.2,min(remaining/motion.clockRate(id,name),.72+remaining*.32))
    return remaining>.04?{from,to:to*length,duration}:null
  }
  const pair=(a,b)=>a<b?[a,b]:[b,a]
  function pairs(id){
    const map=new Map()
    function add(a,b,count){
      if(a===b)return
      const [l,r]=pair(a,b),key=l+'~'+r
      map.set(key,[l,r,max(count,map.get(key)?.[2]||0)])
    }
    for(const [a,b,count] of turns.pairs(id))add(a,b,count)
    add('idle','shut',3)
    for(const [name,story] of Object.entries(stories[id])){
      for(let j=1;j<story.length;j++){
        const [t,b]=story[j],[u,a]=story[j-1]
        const length=(t-u)*motion.lengths[name]
        // Never invent a half-visible object. Within a reach or the same
        // grip, move the whole drawing (including fingers and prop) together.
        const contact=grip(a)!==grip(b)
        add(a,b,contact?0:min(4,max(1,round(length*14)-1)))
      }
    }
    return [...map.values()]
  }
  function sample(id,name,p){
    if(name==='idle')return {a:'idle',b:'shut',k:p.lid*motion.bell(p.phase,0,.08,.92,1)}
    if(name==='sleep'&&p.dream)return {a:'sleep',b:'sleep',k:0}
    const track=stories[id][name],n=p.phase
    // Reserve one neutral display frame even for a very short pickup.
    if(handoffs[id][name]&&min(n,1-n)*motion.lengths[name]<.04)return {a:'idle',b:'idle',k:0}
    let j=1
    while(j<track.length-1&&n>track[j][0])j++
    const [t,a]=track[j-1],[u,b]=track[j]
    if(a===b)return {a,b,k:0}
    // Avoid a full stop on every passing pose. Only long beats hold the
    // extremes. Short runs of adjacent drawings keep their momentum.
    const duration=(u-t)*motion.lengths[name]
    let f=(n-t)/(u-t)
    if(t===0)f=(f-.16)/.84
    else if(u===1)f/=.84
    else f=.5+(f-.5)*max(1,duration/.88)
    f=min(1,max(0,f))
    return {a,b,k:f+(ease(f)-f)*min(.7,duration)}
  }
  function layout(id,atlas){
    const list=pairs(id),key={},links={}
    let n=0
    for(const k of new Set(list.flatMap(([a,b])=>[a,b])))if(!atlas[k])key[k]=n++
    for(const [a,b,length] of list){
      links[a+'~'+b]=[n,length]
      n+=length
    }
    return {tile:320,columns:Math.ceil(Math.sqrt(n)),key,links,count:n}
  }
  return {sample,pairs,stories,layout,grip,handoffs,release}
})()
if(typeof module!=='undefined')module.exports=PetCels
