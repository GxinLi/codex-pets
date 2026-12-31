'use strict'
// Staging is independent of the hand score. Each cue is a percentage of
// the clip, head yaw and pitch in degrees, knee bend in pixels, and a face.
// Positive yaw looks right, positive pitch looks down. Repeated targets hold
// the gaze while the hand continues its task. Feet define the support axis.
const PetMovement=(()=>{
  const {sin,cos,PI,min,max}=Math
  const gestures=typeof module==='undefined'?PetGestures:require('./gestures.js')
  const paths={
    kite:[[12,14,8,6,'focus'],[24,23,-5,0,'curious'],[40,31,-11,-3,'bright'],[55,24,-8,1,'grin'],[65,15,7,9,'eyes'],[76,30,-9,-3,'laugh'],[90,8,6,4,'beam']],
    lantern:[[13,-6,8,9,'eyes'],[27,1,4,4,'blush'],[41,17,3,1,'bright'],[55,24,-6,-3,'call'],[68,27,-11,-2,'smile'],[83,2,4,3,'eyes']],
    rainbow:[[14,18,-2,0,'curious'],[27,28,-10,-2,'bright'],[39,3,-12,0,'call'],[53,-24,-7,2,'grin'],[65,-16,-4,1,'laugh'],[78,0,5,5,'eyes'],[89,5,2,2,'smile']],
    camellia:[[12,2,8,6,'focus'],[28,-10,10,8,'eyes'],[41,-21,5,0,'curious'],[56,-24,2,1,'smile'],[72,-32,-7,0,'arch'],[83,-4,7,3,'eyes']],
    pendulum:[[12,10,5,3,'focus'],[24,28,7,0,'arch'],[39,16,8,2,'stern'],[51,27,7,2,'focus'],[61,16,9,2,'arch'],[76,6,12,7,'eyes'],[87,0,-1,0,'smirk']],
    'paper-crane':[[14,4,10,7,'focus'],[27,-12,7,2,'eyes'],[41,-27,1,1,'curious'],[53,-30,-8,0,'smile'],[66,-9,-12,-2,'arch'],[77,24,-8,1,'smile'],[91,0,5,6,'eyes']],
    'catch-comet':[[14,-28,-9,0,'curious'],[24,-18,8,14,'eyes'],[32,-8,-8,0,'call'],[40,2,10,16,'shock'],[53,0,9,2,'blush'],[68,18,-9,0,'laugh'],[82,30,-6,0,'beam']],
    'star-map':[[14,-14,3,2,'focus'],[26,-28,-7,0,'bright'],[41,0,-11,-4,'grin'],[54,25,-8,1,'wink'],[68,17,-3,2,'bright'],[83,0,6,8,'beam']],
    'cloud-spin':[[12,-11,8,12,'eyes'],[26,-28,-5,0,'grin'],[52,4,-9,-3,'laugh'],[70,28,-5,0,'bright'],[82,6,10,11,'eyes'],[91,0,-2,0,'wink']],
    'leaf-waltz':[[15,23,-8,0,'arch'],[29,30,-4,1,'smile'],[48,0,4,6,'eyes'],[66,-27,2,1,'smirk'],[77,-18,11,10,'focus'],[88,0,3,1,'beam']],
    'moon-phase':[[14,-19,-8,1,'arch'],[29,-13,-10,0,'focus'],[43,4,4,4,'stern'],[59,27,-6,-2,'curious'],[72,12,-8,-1,'smile'],[85,0,8,6,'eyes']],
    moth:[[12,-8,3,2,'calm'],[24,-28,-8,0,'curious'],[39,-33,0,4,'focus'],[54,-27,5,1,'smile'],[66,-19,8,6,'eyes'],[81,19,-10,0,'arch']],
    juggle:[[13,2,8,6,'focus'],[25,-21,-9,0,'shock'],[36,23,-7,3,'grin'],[48,-23,-8,0,'bright'],[61,24,-6,4,'call'],[73,0,-10,0,'laugh'],[87,0,8,13,'beam']],
    filing:[[13,-17,7,3,'focus'],[27,21,9,7,'curious'],[39,0,6,2,'squint'],[51,-17,10,8,'pout'],[62,15,-4,0,'shock'],[76,1,9,13,'eyes'],[86,0,-2,0,'grin']],
    pace:[[12,-17,1,2,'daze'],[23,-32,-6,0,'arch'],[36,-17,8,7,'pout'],[48,12,2,2,'curious'],[61,34,-5,0,'shock'],[74,19,8,9,'focus'],[86,0,0,0,'smile']],
    // White dragon. Lead the invitation with the eyes, wait for an answer,
    // then play to the audience. The claps, punches and jumps land separately.
    'come-look':[[15,31,-3,2,'curious'],[31,32,-5,-3,'call'],[48,0,2,6,'wink'],[67,25,1,0,'grin'],[82,0,-4,0,'bright']],
    bravo:[[17,9,0,-2,'bright'],[29,3,4,12,'grin'],[38,0,-6,0,'beam'],[51,-6,2,10,'laugh'],[59,-6,-7,0,'laugh'],[76,3,4,3,'blush']],
    'ready-go':[[14,0,9,16,'eyes'],[24,0,-4,-2,'focus'],[41,6,5,13,'grin'],[48,8,-7,0,'call'],[64,-9,4,12,'grin'],[75,-11,-6,0,'laugh'],[85,0,6,10,'beam']],
    giggle:[[14,23,1,0,'bright'],[29,17,4,2,'blush'],[44,8,8,7,'laugh'],[63,8,6,7,'laugh'],[78,-12,1,0,'wink']],
    'shy-praise':[[12,0,-4,-3,'shock'],[24,-21,8,2,'blush'],[43,-24,6,7,'peek'],[57,-8,10,15,'bashful'],[73,17,1,4,'blush'],[85,0,3,0,'smile']],
    'high-five':[[14,16,5,3,'smile'],[27,-13,0,3,'wink'],[40,-19,7,17,'focus'],[50,9,-6,0,'call'],[58,4,4,9,'beam'],[71,0,-3,-3,'grin'],[84,2,3,4,'smile']],
    'cheer-up':[[14,0,7,12,'eyes'],[28,4,-3,0,'bright'],[38,17,-5,1,'call'],[50,-14,-7,0,'call'],[63,2,7,15,'grin'],[75,0,-6,0,'laugh'],[83,0,5,7,'beam']],
    'gold-star':[[13,0,11,7,'focus'],[23,13,6,3,'curious'],[37,22,-1,1,'shock'],[47,28,-9,-4,'bright'],[58,20,0,0,'grin'],[72,0,3,6,'wink'],[84,0,9,4,'smile']],
    notice:[[14,-9,0,0,'arch'],[28,-30,0,3,'curious'],[43,-34,7,16,'squint'],[62,-34,7,14,'focus'],[69,-17,-4,-3,'shock'],[82,0,1,1,'grin']],
    aha:[[12,12,6,3,'focus'],[29,-12,0,1,'pout'],[47,-21,-9,0,'squint'],[55,-18,6,15,'eyes'],[64,6,-9,0,'shock'],[73,7,2,8,'bright'],[84,0,0,0,'beam']],
    'double-take':[[15,-14,3,0,'calm'],[24,9,0,2,'eyes'],[32,-34,-4,-4,'shock'],[49,-34,-4,-3,'shock'],[58,-32,3,7,'squint'],[81,0,3,1,'blink']],
    'ask-away':[[13,-18,4,4,'calm'],[26,-5,0,1,'bright'],[37,-17,-10,-5,'call'],[48,-16,-6,3,'grin'],[64,-24,-7,-4,'wink'],[78,0,3,3,'smile']],
    guess:[[16,0,9,4,'focus'],[31,13,6,0,'peek'],[44,-21,2,2,'smile'],[55,20,2,2,'smile'],[66,0,-4,-4,'arch'],[77,0,5,5,'beam']],
    ponder:[[16,-7,7,6,'focus'],[31,-16,0,5,'pout'],[45,-22,-10,4,'curious'],[62,-22,-10,4,'eyes'],[71,14,-7,-4,'shock'],[84,0,1,1,'bright']],
    'point-out':[[17,0,8,3,'squint'],[28,0,5,3,'pout'],[41,-23,2,-2,'shock'],[54,22,-2,-2,'grin'],[68,0,6,4,'wink'],[82,0,3,1,'beam']],
    'lost-thought':[[16,-18,-6,0,'curious'],[31,10,-4,1,'arch'],[43,27,0,-2,'shock'],[54,4,10,13,'daze'],[69,0,0,5,'pout'],[81,-14,-4,0,'blush']],
    'count-in':[[14,-9,7,3,'focus'],[25,-16,9,4,'curious'],[46,-16,10,6,'focus'],[56,0,0,1,'call'],[68,15,6,2,'bright'],[81,0,3,1,'beam']],
    'trace-square':[[15,22,2,1,'curious'],[25,23,-7,-3,'focus'],[39,-18,-7,-3,'focus'],[52,-18,9,9,'squint'],[65,22,9,8,'focus'],[77,23,-7,-3,'bright'],[85,1,0,1,'wink']],
    'step-by-step':[[13,-21,9,12,'focus'],[25,-15,6,7,'smile'],[36,-11,1,4,'curious'],[49,1,1,1,'grin'],[62,18,-2,-2,'call'],[74,27,-9,-5,'bright'],[85,0,3,4,'beam']],
    checklist:[[13,-12,9,6,'focus'],[27,-8,10,4,'squint'],[45,-6,9,3,'focus'],[63,-8,11,7,'smile'],[72,0,-3,-2,'wink'],[83,0,5,3,'smile']],
    options:[[15,0,9,5,'focus'],[29,-15,3,1,'curious'],[43,14,2,1,'arch'],[56,0,-2,-4,'bright'],[70,0,2,6,'grin'],[82,-5,0,1,'beam']],
    roadmap:[[16,0,9,5,'focus'],[25,12,8,5,'curious'],[43,-12,8,3,'focus'],[58,13,10,4,'squint'],[69,3,0,0,'bright'],[81,0,4,2,'smile']],
    tape:[[18,-12,8,3,'focus'],[32,-28,4,1,'squint'],[48,26,3,0,'shock'],[59,26,3,1,'curious'],[69,-6,-6,-2,'eyes'],[80,0,7,4,'blush']],
    stamp:[[18,13,8,6,'focus'],[32,12,-4,-6,'arch'],[42,0,1,-3,'squint'],[48,0,10,20,'eyes'],[55,0,7,9,'smile'],[69,-11,8,2,'bright'],[81,0,0,1,'wink']],
    'wing-check':[[15,-19,1,1,'curious'],[28,-34,5,3,'focus'],[38,-34,4,2,'squint'],[51,0,2,0,'blink'],[65,33,6,4,'arch'],[78,31,3,0,'smile'],[87,0,0,1,'beam']],
    'wing-warm':[[14,0,9,7,'eyes'],[25,-22,2,2,'curious'],[39,0,8,15,'eyes'],[50,0,-6,0,'beam'],[62,15,5,10,'grin'],[75,0,-8,0,'laugh'],[85,0,5,9,'smile']],
    'horn-touch':[[14,-20,-8,0,'curious'],[27,-13,0,2,'focus'],[43,-6,5,4,'squint'],[57,-5,6,4,'eyes'],[70,-14,-6,0,'shock'],[82,0,2,1,'grin']],
    'rose-fix':[[15,21,-5,2,'arch'],[27,13,2,1,'focus'],[44,7,4,2,'squint'],[55,8,4,2,'eyes'],[69,26,-3,-1,'smile'],[83,2,0,0,'wink']],
    'cool-cheek':[[16,-15,2,0,'blush'],[28,5,-4,2,'blow'],[42,7,-5,4,'blush'],[58,7,-5,3,'bashful'],[72,0,2,6,'blow'],[83,0,1,0,'smile']],
    'sleeve-dust':[[14,-17,6,2,'curious'],[25,-25,10,5,'focus'],[44,-25,8,4,'squint'],[54,8,6,2,'blink'],[67,24,9,4,'focus'],[78,24,8,3,'eyes'],[86,0,0,0,'smile']],
    'sleeve-hide':[[14,-9,6,3,'blush'],[25,0,1,2,'smile'],[36,0,10,17,'bashful'],[47,7,5,10,'peek'],[58,-6,5,12,'wink'],[71,0,-5,-4,'laugh'],[83,0,5,6,'beam']],
    'blow-hair':[[15,4,-7,-1,'curious'],[26,7,-10,0,'pout'],[39,0,4,4,'puff'],[48,0,-9,-5,'blow'],[56,0,6,7,'eyes'],[68,0,-10,-3,'blow'],[81,-13,-3,0,'shock']],
    'shake-drops':[[12,-12,10,5,'curious'],[24,-25,4,2,'shock'],[36,-25,6,5,'squint'],[51,25,3,-2,'shock'],[62,25,6,3,'squint'],[76,0,4,9,'laugh'],[85,0,0,0,'bright']],
    'look-sky':[[16,1,-8,-2,'curious'],[30,-28,-11,-4,'squint'],[46,-19,-12,-4,'curious'],[63,8,-11,-2,'bright'],[76,31,-7,0,'grin'],[86,10,0,1,'smile']],
    camera:[[14,2,9,4,'focus'],[30,0,1,0,'curious'],[43,-5,0,4,'peek'],[56,0,0,2,'eyes'],[64,0,-4,-2,'shock'],[75,0,10,6,'bright'],[85,0,0,0,'grin']],
    sketch:[[13,0,6,3,'calm'],[22,4,-4,-2,'squint'],[36,-8,9,3,'focus'],[46,2,-3,0,'arch'],[56,-7,10,5,'focus'],[69,0,-3,-1,'wink'],[82,-6,8,2,'smile']],
    'fold-plane':[[15,-8,9,5,'focus'],[37,7,11,6,'squint'],[53,0,8,7,'focus'],[64,17,-1,1,'grin'],[73,31,-8,-3,'call'],[83,34,-10,1,'bright']],
    blocks:[[15,7,8,9,'focus'],[26,-8,4,3,'curious'],[39,0,8,10,'squint'],[53,5,6,5,'arch'],[65,0,0,0,'shock'],[79,-4,2,4,'grin']],
    kaleido:[[16,0,9,3,'curious'],[32,0,-3,0,'peek'],[45,8,-7,-3,'wink'],[60,-4,-8,-2,'peek'],[70,1,-3,1,'shock'],[81,0,5,2,'bright']],
    'tiny-stage':[[15,-18,3,4,'focus'],[29,-26,-6,-2,'smile'],[44,-11,4,3,'eyes'],[61,-14,4,4,'beam'],[76,-27,-7,-4,'grin'],[86,0,3,5,'smile']],
    compose:[[15,9,1,0,'curious'],[26,-11,-5,2,'smile'],[40,-3,3,0,'eyes'],[56,12,-4,-1,'beam'],[68,17,-9,-3,'bright'],[82,0,7,4,'smile']],
    'air-piano':[[14,-5,8,4,'focus'],[29,-23,8,3,'squint'],[43,-10,5,6,'smile'],[58,16,6,2,'eyes'],[71,20,4,1,'beam'],[81,0,-4,-3,'bright']],
    drum:[[15,0,9,4,'focus'],[26,7,0,-2,'grin'],[42,-5,7,7,'eyes'],[55,0,0,-3,'smile'],[68,4,8,10,'call'],[80,0,-4,0,'beam']],
    harp:[[14,0,7,1,'focus'],[28,0,0,0,'blow'],[44,-4,-3,-1,'eyes'],[60,3,2,3,'eyes'],[72,0,-3,-1,'blow'],[82,0,4,2,'smile']],
    ukulele:[[14,12,7,4,'curious'],[26,-9,6,3,'focus'],[39,13,1,2,'grin'],[53,16,-6,-2,'beam'],[67,-7,5,5,'smile'],[77,0,-3,0,'call'],[86,0,5,2,'smile']],
    maraca:[[13,-17,2,0,'smile'],[24,-26,-6,0,'grin'],[38,25,-3,-1,'call'],[52,4,4,8,'beam'],[64,-8,6,13,'eyes'],[74,0,-5,0,'laugh'],[83,0,6,8,'bright']],
    // Orange. Inspect, decide and let a pose settle. The raised eyebrow,
    // fingers at the temple or an extended palm can stay still for a beat.
    listen:[[14,17,0,1,'arch'],[29,31,1,1,'focus'],[49,31,1,1,'squint'],[62,25,4,3,'calm'],[72,7,9,6,'eyes'],[82,0,0,0,'calm']],
    counterexample:[[15,-12,6,2,'focus'],[30,8,4,3,'squint'],[44,23,-6,0,'arch'],[56,12,-3,-2,'stern'],[63,0,3,5,'speak'],[78,0,0,0,'calm']],
    proof:[[16,-24,3,2,'focus'],[30,-15,-8,0,'arch'],[43,19,-7,-1,'focus'],[57,0,8,4,'eyes'],[69,0,6,2,'stern'],[82,0,2,0,'smirk']],
    deduce:[[15,16,7,3,'focus'],[26,31,1,0,'squint'],[42,28,-9,-3,'arch'],[54,20,-5,-2,'focus'],[68,3,3,2,'eyes'],[82,0,0,0,'smirk']],
    'cross-check':[[14,-23,5,2,'focus'],[26,22,5,2,'focus'],[40,-19,8,3,'arch'],[50,17,8,3,'squint'],[64,0,6,3,'stern'],[75,0,6,4,'eyes'],[84,0,0,0,'calm']],
    isolate:[[15,0,6,4,'focus'],[26,-16,3,1,'arch'],[37,-27,-2,-1,'eyes'],[48,0,5,6,'focus'],[64,29,1,-2,'stern'],[78,1,3,1,'calm']],
    verdict:[[16,-7,0,0,'focus'],[35,-13,-6,-1,'arch'],[45,0,4,3,'eyes'],[54,0,-3,-3,'stern'],[62,6,9,10,'speak'],[74,6,6,4,'focus'],[85,0,0,0,'smirk']],
    'nod-along':[[16,-13,1,2,'focus'],[31,0,0,0,'calm'],[42,0,-4,-1,'calm'],[50,0,13,12,'eyes'],[56,0,13,12,'eyes'],[67,0,0,0,'smile'],[84,0,0,0,'calm']],
    'look-ahead':[[13,-21,8,4,'focus'],[24,-7,6,3,'calm'],[35,12,4,2,'squint'],[51,22,-7,-1,'arch'],[65,0,0,0,'eyes'],[79,-6,7,5,'smirk']],
    stalemate:[[14,14,7,5,'squint'],[26,0,10,9,'stern'],[39,0,4,5,'eyes'],[59,0,4,5,'eyes'],[71,-17,-6,0,'arch'],[83,-6,0,0,'smirk']],
    tempo:[[14,9,7,4,'calm'],[24,19,7,4,'focus'],[45,19,7,4,'focus'],[55,8,-3,0,'squint'],[73,-23,-4,-1,'arch'],[84,0,4,3,'eyes']],
    chess:[[14,0,8,4,'focus'],[25,11,7,3,'squint'],[37,-7,9,6,'focus'],[54,-7,10,6,'stern'],[59,-7,11,10,'eyes'],[69,0,-3,-1,'smirk'],[83,0,2,1,'calm']],
    puzzle:[[14,0,10,6,'focus'],[27,13,4,2,'arch'],[43,-7,8,3,'squint'],[55,-4,11,8,'eyes'],[68,0,2,1,'smile'],[82,1,6,3,'calm']],
    'compass-board':[[16,-6,7,4,'focus'],[26,1,10,4,'squint'],[39,9,8,3,'focus'],[55,-8,9,5,'focus'],[68,-3,10,6,'arch'],[81,0,1,0,'smirk']],
    scales:[[14,0,6,3,'calm'],[26,-12,3,1,'focus'],[41,-22,-2,-1,'squint'],[54,22,-4,-2,'arch'],[66,22,-4,-2,'focus'],[76,0,0,1,'eyes'],[85,0,6,3,'calm']],
    'arms-crossed':[[16,-12,0,1,'calm'],[27,6,3,3,'focus'],[41,26,-4,0,'stern'],[60,29,-6,-2,'arch'],[71,28,-5,-1,'eyes'],[82,10,3,2,'calm']],
    'arch-brow':[[16,0,3,2,'calm'],[24,28,-2,0,'stern'],[37,32,-4,-2,'arch'],[57,32,-4,-2,'arch'],[68,23,1,1,'squint'],[77,0,4,2,'eyes'],[86,0,0,0,'calm']],
    hush:[[15,-16,0,0,'focus'],[26,0,1,0,'arch'],[39,0,-3,-2,'blow'],[49,0,-4,-3,'blow'],[59,4,0,1,'stern'],[72,0,7,3,'eyes'],[83,0,0,0,'calm']],
    dismiss:[[16,17,3,2,'focus'],[29,-16,-3,0,'arch'],[41,-24,-5,-2,'eyes'],[57,-24,-4,-1,'stern'],[70,-15,0,1,'squint'],[84,0,2,1,'calm']],
    'wait-up':[[14,15,4,3,'focus'],[25,17,-3,-3,'shock'],[37,12,0,6,'stern'],[49,12,0,6,'stern'],[62,6,-4,1,'arch'],[76,0,5,3,'speak']],
    invite:[[13,-12,3,2,'calm'],[26,-26,1,0,'arch'],[40,-32,3,2,'smile'],[55,-32,5,4,'focus'],[67,-16,2,2,'smirk'],[78,-8,8,5,'eyes'],[86,0,0,0,'calm']],
    curtsy:[[14,0,0,0,'smile'],[27,-10,7,-2,'focus'],[39,-12,6,3,'calm'],[54,-5,12,42,'eyes'],[64,-5,12,42,'eyes'],[77,0,3,6,'smile'],[85,0,-2,-2,'calm']],
    'quiet-clap':[[15,-8,0,0,'calm'],[29,-13,4,2,'focus'],[43,-13,4,2,'calm'],[58,-12,3,1,'smile'],[71,0,6,4,'eyes'],[83,0,0,0,'calm']],
    'read-air':[[15,-9,6,3,'focus'],[27,-18,-5,-1,'speak'],[42,14,-6,0,'speak'],[52,4,1,2,'eyes'],[68,-6,-3,0,'speak'],[79,0,5,2,'smile']],
    recall:[[16,0,8,4,'squint'],[30,9,-5,0,'eyes'],[52,9,-5,0,'eyes'],[63,-24,-8,-2,'arch'],[73,-14,-4,0,'smirk'],[83,0,6,3,'calm']],
    proofread:[[14,0,8,4,'focus'],[26,-6,6,3,'calm'],[36,-7,9,8,'arch'],[51,-8,9,6,'stern'],[64,0,4,1,'squint'],[76,4,-3,0,'smirk'],[86,0,7,4,'calm']],
    letter:[[16,-8,8,3,'focus'],[29,6,8,3,'focus'],[41,-6,9,4,'blink'],[54,5,9,4,'focus'],[67,-5,10,5,'focus'],[79,0,6,3,'smile']],
    envelope:[[14,6,7,3,'focus'],[28,10,4,0,'squint'],[44,0,8,4,'focus'],[55,-6,11,10,'eyes'],[65,0,5,3,'calm'],[77,0,0,0,'smile']],
    'sort-files':[[13,-10,6,2,'focus'],[25,12,5,3,'arch'],[37,-11,8,6,'focus'],[50,7,5,1,'squint'],[64,-4,9,5,'focus'],[77,0,1,1,'calm']],
    spectacles:[[15,0,7,3,'focus'],[28,0,0,0,'eyes'],[42,0,-4,-1,'squint'],[52,0,-3,0,'arch'],[65,0,-6,-2,'stern'],[76,0,5,1,'eyes'],[86,0,8,4,'smirk']],
    'ribbon-fix':[[15,24,-2,0,'arch'],[28,17,2,1,'focus'],[43,8,5,2,'squint'],[57,7,2,1,'eyes'],[71,22,-4,-2,'smile'],[82,0,1,0,'calm']],
    'smooth-skirt':[[14,0,8,5,'focus'],[25,-22,11,9,'focus'],[38,-17,11,12,'eyes'],[52,0,8,5,'calm'],[66,22,11,10,'focus'],[77,18,8,4,'smile'],[86,0,0,0,'calm']],
    'brush-hair':[[15,-24,-3,0,'focus'],[27,-10,3,1,'eyes'],[39,-14,-3,-2,'smile'],[52,22,-1,0,'focus'],[64,8,2,3,'eyes'],[76,18,-2,0,'smile']],
    collar:[[15,0,9,4,'calm'],[27,-10,8,2,'focus'],[39,10,8,3,'squint'],[52,0,10,5,'eyes'],[67,0,-5,-3,'arch'],[80,0,2,0,'smile']],
    'slow-breath':[[13,0,8,9,'eyes'],[27,0,2,2,'eyes'],[42,0,-10,-6,'eyes'],[53,0,-10,-6,'eyes'],[67,0,-2,0,'blow'],[80,0,7,8,'eyes']],
    'conduct-duet':[[14,3,0,0,'focus'],[25,26,-6,-3,'arch'],[39,-26,-5,-1,'speak'],[50,-8,7,9,'eyes'],[65,19,-7,-2,'smile'],[76,0,-5,-4,'beam'],[86,0,6,5,'eyes']],
    braid:[[13,-24,2,0,'calm'],[26,-14,4,2,'focus'],[42,-15,7,2,'squint'],[58,-17,8,3,'focus'],[69,-20,10,5,'eyes'],[81,-8,5,1,'smile']],
    comb:[[16,16,3,1,'calm'],[26,20,-5,-2,'focus'],[39,18,7,3,'eyes'],[50,24,9,4,'smile'],[61,16,-5,-2,'focus'],[76,16,7,4,'eyes'],[85,0,1,0,'smile']],
    savour:[[13,-18,0,1,'curious'],[27,-27,-4,0,'focus'],[39,-27,-9,-2,'eyes'],[56,-22,-10,-3,'eyes'],[70,-11,-3,0,'beam'],[83,0,3,1,'smile']],
    mug:[[15,0,9,4,'focus'],[29,0,3,1,'blow'],[40,0,5,3,'blink'],[50,0,3,1,'blow'],[62,0,-4,-2,'eyes'],[76,6,4,2,'smile']],
    mirror:[[14,-11,10,3,'calm'],[25,-27,5,1,'focus'],[38,-31,0,0,'squint'],[50,-32,-4,-2,'arch'],[62,-27,-2,0,'smirk'],[75,-16,5,2,'eyes'],[85,0,3,1,'smile']],
    'tea-timer':[[14,12,9,3,'calm'],[26,22,7,2,'squint'],[43,22,7,2,'focus'],[56,22,7,2,'arch'],[63,0,0,-2,'stern'],[74,0,4,2,'eyes'],[84,8,9,4,'calm']],
    bell:[[14,16,7,3,'calm'],[27,24,1,0,'focus'],[39,22,-5,-3,'smile'],[55,5,0,1,'eyes'],[68,0,-3,-2,'arch'],[79,0,5,3,'smirk']],
    cookie:[[14,0,9,4,'calm'],[28,0,6,3,'squint'],[41,0,-3,-2,'shock'],[51,9,4,2,'focus'],[62,1,0,0,'eyes'],[72,0,4,2,'puff'],[82,0,0,0,'smile']],
    'violin-rest':[[15,12,1,0,'calm'],[29,24,-8,-3,'focus'],[41,-17,0,1,'stern'],[55,6,-4,-1,'squint'],[62,0,7,11,'eyes'],[76,0,5,5,'eyes'],[84,0,0,0,'smile']],
    'doze-head':[[15,-7,6,5,'sleepy'],[29,-12,5,8,'eyes'],[46,-12,5,11,'eyes'],[63,-12,9,14,'eyes'],[71,-14,-4,0,'shock'],[83,-4,4,3,'blush']],
    // Whale. Pause just long enough to miss a cue, then catch up.
    'smell-rice':[[13,-8,4,2,'sleepy'],[23,-21,-5,-1,'curious'],[35,-31,-7,-3,'shock'],[49,-25,-9,-4,'eyes'],[66,-13,1,3,'beam'],[79,0,-3,0,'bright']],
    rice:[[15,-5,11,5,'bright'],[26,0,11,7,'focus'],[39,0,1,1,'call'],[46,0,3,2,'puff'],[52,0,1,0,'beam'],[59,0,10,6,'focus'],[70,0,0,1,'call'],[75,0,2,1,'puff'],[84,-6,-2,-1,'laugh']],
    'more-rice':[[14,0,10,7,'daze'],[26,0,7,3,'pout'],[37,-9,-3,0,'bright'],[46,0,4,16,'eyes'],[54,0,-9,0,'call'],[62,0,4,10,'shock'],[73,0,-6,-2,'grin'],[84,0,6,3,'beam']],
    'hot-rice':[[16,0,10,5,'smile'],[23,0,-4,-4,'shock'],[35,-8,6,2,'blow'],[49,-6,7,4,'puff'],[63,-5,8,4,'blow'],[77,0,4,2,'beam']],
    'cheek-grain':[[14,8,0,0,'grin'],[26,14,2,2,'curious'],[37,-7,-6,-1,'arch'],[48,0,1,4,'peek'],[58,0,0,0,'puff'],[69,-8,4,3,'bashful'],[81,0,-3,0,'laugh']],
    'rice-ball':[[14,-8,9,5,'smile'],[29,8,7,4,'focus'],[40,0,10,10,'eyes'],[49,-7,1,1,'shock'],[62,14,3,2,'arch'],[75,0,1,0,'grin'],[84,0,6,3,'beam']],
    'empty-bowl':[[14,-6,7,4,'curious'],[25,0,0,0,'grin'],[36,-29,0,1,'curious'],[47,0,9,5,'pout'],[63,0,12,16,'daze'],[73,1,-6,-2,'shock'],[82,0,5,6,'sleepy']],
    'full-belly':[[15,0,5,3,'puff'],[25,0,6,6,'beam'],[40,9,-4,0,'grin'],[55,9,-5,-1,'laugh'],[67,-8,3,2,'beam'],[78,0,-8,-3,'grin'],[86,0,4,3,'eyes']],
    'tap-code':[[14,-6,9,4,'focus'],[26,-9,9,6,'squint'],[39,0,6,4,'eyes'],[64,0,5,5,'eyes'],[74,2,-4,-3,'shock'],[83,0,1,2,'smirk']],
    'air-dots':[[15,22,6,3,'focus'],[29,31,2,1,'arch'],[42,31,2,1,'squint'],[51,16,4,9,'eyes'],[61,29,-1,-2,'call'],[70,29,-2,0,'shock'],[82,0,2,2,'beam']],
    'open-source':[[14,0,8,4,'focus'],[26,11,4,2,'smile'],[38,0,0,-2,'bright'],[51,0,5,6,'eyes'],[63,0,-6,-3,'grin'],[75,0,2,5,'wink'],[85,0,0,0,'smile']],
    merge:[[15,-14,6,3,'focus'],[28,14,6,3,'curious'],[41,5,8,5,'squint'],[54,-7,8,6,'focus'],[64,0,0,-2,'shock'],[75,0,-4,-3,'laugh'],[85,0,6,4,'beam']],
    'star-rain':[[14,-21,-10,-3,'curious'],[26,21,-8,0,'shock'],[38,-9,6,14,'eyes'],[45,-4,-7,0,'bright'],[55,7,8,11,'grin'],[68,3,-9,0,'call'],[77,0,8,9,'beam'],[86,0,0,1,'smile']],
    'bug-fix':[[15,7,9,5,'curious'],[27,-11,5,4,'shock'],[39,10,7,7,'squint'],[49,8,11,15,'eyes'],[60,8,5,4,'peek'],[73,0,0,0,'grin'],[83,0,4,3,'smile']],
    polite:[[14,0,0,0,'smile'],[26,0,5,4,'calm'],[43,0,13,32,'eyes'],[55,0,13,32,'eyes'],[67,0,-4,-3,'grin'],[76,0,4,4,'beam'],[85,0,0,0,'smile']],
    'hid-smile':[[14,-13,3,2,'calm'],[27,-17,4,3,'smirk'],[40,-20,6,6,'bashful'],[49,0,1,0,'calm'],[59,22,0,-2,'arch'],[71,10,5,3,'laugh'],[82,0,4,1,'wink']],
    scan:[[12,-15,-6,0,'shock'],[23,-34,-6,-2,'curious'],[34,-34,2,6,'squint'],[45,0,4,3,'arch'],[57,31,-7,-4,'shock'],[71,34,0,3,'focus'],[82,9,-3,0,'bright']],
    daze:[[14,-16,2,1,'calm'],[26,-18,-7,0,'daze'],[46,-18,-7,0,'daze'],[58,1,9,9,'eyes'],[69,10,3,5,'sleepy'],[80,0,-2,1,'curious']],
    sleepy:[[14,2,6,5,'sleepy'],[26,4,9,13,'eyes'],[42,4,13,35,'eyes'],[48,0,-9,-4,'shock'],[55,0,0,3,'daze'],[69,-7,10,14,'sleepy'],[76,-7,12,29,'eyes'],[83,0,-4,0,'blink']],
    yawn:[[14,0,5,6,'sleepy'],[24,4,0,1,'puff'],[37,4,-12,-5,'yawn'],[49,4,-10,-4,'yawn'],[59,2,10,12,'eyes'],[72,-11,-7,-1,'yawn'],[84,0,5,3,'sleepy']],
    wake:[[16,-8,10,16,'eyes'],[32,-8,9,17,'sleepy'],[38,-5,11,19,'eyes'],[44,0,-8,0,'shock'],[53,0,7,11,'daze'],[61,4,4,3,'wink'],[72,-4,6,3,'peek'],[83,0,0,0,'bright']],
    'pat-cheeks':[[16,0,9,8,'sleepy'],[27,0,1,1,'focus'],[36,0,6,8,'eyes'],[47,0,0,-1,'shock'],[57,0,6,9,'eyes'],[69,0,-4,-2,'bright'],[82,0,1,1,'grin']],
    'lost-spoon':[[13,0,11,10,'squint'],[23,-30,5,6,'curious'],[34,30,3,3,'pout'],[45,0,-10,-2,'arch'],[54,0,-10,-2,'shock'],[67,5,4,3,'blush'],[78,0,3,6,'laugh']],
    'slow-clap':[[14,-16,1,3,'curious'],[34,-16,1,3,'daze'],[45,0,-4,-2,'shock'],[55,0,5,7,'grin'],[64,0,0,2,'smile'],[72,0,5,8,'laugh'],[81,0,3,3,'beam']],
    'tail-tap':[[14,-21,6,3,'focus'],[28,-32,10,5,'curious'],[44,-32,8,4,'grin'],[55,-32,7,5,'beam'],[68,-20,6,4,'wink'],[81,0,2,0,'smile']],
    'tail-hide':[[16,-20,0,1,'arch'],[29,-32,9,6,'shock'],[43,-23,10,13,'squint'],[55,16,0,6,'blush'],[66,0,9,10,'bashful'],[76,-18,5,5,'peek'],[86,0,1,0,'smile']],
    'fin-check':[[15,21,-4,0,'focus'],[28,13,4,3,'wink'],[39,12,1,0,'smile'],[53,-22,-3,-2,'curious'],[65,-13,3,2,'peek'],[77,-9,-4,0,'grin'],[85,0,5,2,'beam']],
    apron:[[14,0,10,6,'shock'],[25,0,9,5,'squint'],[38,1,12,12,'eyes'],[51,1,11,8,'focus'],[64,-12,7,3,'curious'],[73,13,6,2,'smile'],[84,0,1,0,'wink']],
    splash:[[16,-7,10,9,'focus'],[28,-19,3,2,'curious'],[41,-26,-4,-3,'grin'],[53,0,9,10,'eyes'],[66,24,-8,-3,'call'],[78,22,5,4,'beam']],
    'bubbles-practice':[[14,0,6,3,'curious'],[27,0,2,6,'puff'],[38,0,-4,-2,'blow'],[50,14,-9,-3,'shock'],[61,0,0,5,'puff'],[72,0,-8,-3,'blow'],[83,-7,-9,-1,'bright']],
    shiver:[[13,12,-4,-3,'shock'],[23,0,6,12,'pout'],[35,-7,8,14,'eyes'],[53,-7,7,14,'eyes'],[67,0,6,10,'blow'],[81,0,2,4,'blush']],
    detective:[[13,11,7,4,'curious'],[26,23,9,9,'squint'],[40,27,5,11,'squint'],[55,8,9,14,'focus'],[65,25,-3,-3,'shock'],[79,4,0,2,'grin']],
    rethink:[[16,8,6,2,'focus'],[29,-18,-6,0,'arch'],[42,-17,-4,1,'daze'],[53,-6,8,6,'pout'],[64,0,11,15,'eyes'],[77,0,-4,-2,'shock']],
    nope:[[14,3,8,3,'focus'],[28,-16,4,2,'shock'],[39,21,-2,0,'pout'],[48,-19,-2,1,'pout'],[56,14,-2,0,'eyes'],[66,0,11,14,'blush'],[79,0,2,3,'smile']],
    'count-dots':[[14,-12,8,3,'focus'],[33,-16,7,4,'squint'],[46,-9,9,5,'arch'],[58,-9,8,5,'daze'],[68,-16,7,7,'pout'],[79,0,-5,-2,'shock']],
    eureka:[[15,8,6,5,'focus'],[31,-4,9,12,'squint'],[45,-6,12,21,'eyes'],[51,-6,8,15,'shock'],[56,3,-8,0,'bright'],[65,3,4,10,'grin'],[75,0,-3,-2,'laugh'],[85,0,4,4,'beam']],
    magnify:[[16,2,8,6,'focus'],[27,-8,6,4,'arch'],[38,0,2,3,'peek'],[51,0,0,1,'squint'],[63,16,4,2,'shock'],[76,6,-3,-2,'bright']],
    abacus:[[14,6,7,3,'curious'],[26,9,9,5,'focus'],[40,5,8,5,'squint'],[55,-5,9,4,'focus'],[69,-12,11,8,'eyes'],[76,0,-5,-3,'bright'],[84,0,4,2,'grin']],
    cube:[[14,-8,8,4,'focus'],[25,11,6,3,'squint'],[35,11,6,3,'arch'],[49,-13,8,4,'focus'],[61,-7,5,2,'pout'],[69,2,-3,-2,'shock'],[80,0,0,1,'bright']],
    follow:[[13,-14,7,5,'curious'],[25,-32,2,3,'squint'],[38,-29,-9,-2,'shock'],[48,0,-12,-5,'bright'],[62,30,-7,-2,'grin'],[74,29,7,5,'smile'],[84,9,7,3,'beam']],
    choice:[[14,0,1,2,'arch'],[27,-25,-4,-2,'focus'],[39,26,-4,0,'curious'],[53,0,7,7,'eyes'],[67,-25,0,1,'grin'],[78,-22,5,3,'wink']],
    reverse:[[15,-28,2,1,'grin'],[29,-22,5,3,'arch'],[43,0,8,6,'shock'],[56,18,4,2,'pout'],[70,27,-2,-2,'smile'],[82,0,5,4,'bashful']],
    coin:[[14,13,7,4,'focus'],[26,17,8,12,'squint'],[37,20,-6,-3,'shock'],[48,20,-12,-5,'bright'],[61,22,-4,-2,'curious'],[69,15,9,13,'eyes'],[80,10,5,3,'wink']],
    hourglass:[[13,0,10,6,'curious'],[26,-7,6,2,'arch'],[37,0,-4,-2,'focus'],[47,6,4,3,'shock'],[58,4,8,5,'squint'],[72,0,9,10,'daze'],[84,0,0,1,'smile']],
    gamepad:[[15,0,9,4,'focus'],[24,-8,7,4,'squint'],[34,7,2,0,'shock'],[45,0,8,7,'stern'],[55,0,8,10,'squint'],[66,0,10,19,'eyes'],[75,0,-7,0,'laugh'],[84,0,5,9,'beam']],
    windmill:[[15,13,7,3,'curious'],[27,16,2,5,'puff'],[38,16,-1,0,'blow'],[50,24,-4,-2,'shock'],[59,12,3,5,'puff'],[70,15,-3,0,'blow'],[80,20,-6,-2,'grin']]
  }
  // These shared actions use the same skeleton. Seated and equipped
  // actions retain their own paintings and contact rigs in render.js.
  const shared={
    wave:[[21,19,-2,0,'grin'],[45,0,-4,-2,'wink'],[67,-8,1,1,'beam'],[82,0,3,3,'smile']],
    think:[[18,9,5,4,'focus'],[33,-17,-5,1,'squint'],[49,-20,-8,1,'eyes'],[62,13,-9,-2,'shock'],[78,11,-4,0,'bright']],
    ask:[[20,13,-4,-1,'curious'],[39,0,2,2,'arch'],[56,-15,-2,0,'shock'],[76,0,1,1,'curious']],
    done:[[11,0,8,14,'eyes'],[25,0,-6,0,'laugh'],[41,0,7,10,'beam'],[60,9,-6,0,'grin'],[74,0,4,8,'smile']],
    dance:[[14,18,-3,1,'grin'],[25,23,-3,-2,'beam'],[37,10,3,5,'smile'],[53,-19,-5,-2,'bright'],[68,-21,-4,1,'wink'],[82,0,3,4,'laugh']],
    stretch:[[15,1,9,9,'sleepy'],[35,0,-5,0,'eyes'],[49,-6,-12,-6,'yawn'],[66,7,-8,-3,'beam'],[81,0,5,5,'smile']],
    peek:[[18,-27,2,10,'peek'],[33,-32,0,5,'curious'],[45,0,9,23,'eyes'],[60,28,-3,0,'shock'],[76,32,2,5,'wink']],
    bow:[[15,0,1,0,'smile'],[39,0,13,31,'eyes'],[53,0,13,31,'eyes'],[72,0,-2,0,'smile']],
    butterfly:[[15,26,-6,1,'curious'],[28,32,-2,0,'bright'],[46,8,-9,-2,'shock'],[65,-29,-6,0,'grin'],[78,-30,-2,3,'wink']],
    fireflies:[[15,-19,7,4,'curious'],[34,-22,-7,-1,'bright'],[51,11,-4,1,'grin'],[65,5,7,5,'focus'],[81,0,-7,0,'beam']],
    breeze:[[15,17,-3,0,'curious'],[30,27,-4,-1,'smile'],[52,23,-7,1,'eyes'],[73,12,2,3,'wink']],
    music:[[14,-6,0,0,'smile'],[29,-15,4,4,'beam'],[42,-15,-3,0,'eyes'],[58,11,3,3,'beam'],[70,11,-4,0,'smile'],[81,0,3,4,'beam']],
    drowsy:[[16,7,5,3,'sleepy'],[32,8,10,11,'eyes'],[45,9,13,24,'eyes'],[55,-9,-7,-3,'shock'],[70,-6,4,6,'sleepy'],[81,-8,9,13,'eyes']],
    sneeze:[[18,0,-4,0,'pout'],[29,0,-9,-3,'puff'],[41,0,-11,-5,'yawn'],[53,0,12,27,'eyes'],[64,0,7,12,'eyes'],[77,0,-2,1,'blush']],
    wish:[[16,9,-7,1,'bright'],[31,0,0,2,'smile'],[46,0,7,6,'eyes'],[64,0,7,6,'eyes'],[77,0,-10,-2,'beam']],
    petals:[[14,-13,-9,-2,'bright'],[32,24,-4,0,'smile'],[49,21,5,6,'curious'],[65,0,4,4,'beam'],[78,-12,-4,0,'grin']],
    balance:[[14,-11,4,2,'focus'],[25,-15,0,-2,'wink'],[39,-9,5,4,'shock'],[51,0,6,6,'eyes'],[68,14,1,1,'focus'],[78,17,-1,0,'grin']],
    snow:[[16,-15,-8,-2,'curious'],[31,6,-9,-2,'bright'],[47,16,1,0,'smile'],[58,17,7,2,'shock'],[73,1,6,9,'eyes'],[82,0,0,0,'blush']],
    plane:[[15,-32,-2,1,'curious'],[28,-24,-7,0,'shock'],[43,-8,8,35,'eyes'],[56,2,9,36,'peek'],[72,31,-8,0,'arch'],[83,25,-3,3,'smile']]
  }
  const faces={
    calm:{},eyes:{lid:1},blink:{lid:.84},smile:{smile:.78},
    arch:{brow:1,squint:.28},stern:{brow:-.52,squint:.89,pout:.7},smirk:{brow:1,squint:.57,smile:.61},
    focus:{squint:.37},squint:{squint:1,brow:-.44},speak:{mouth:.55,brow:.38},
    daze:{lid:.22,mouth:.32,brow:-.27},sleepy:{lid:.41,squint:.52,mouth:.28},
    grin:{smile:1,mouth:.78,flush:.42},call:{smile:.54,mouth:1,spark:.61,startle:.5},
    curious:{brow:.58,mouth:.48,spark:.35},bright:{smile:1,mouth:.43,spark:1,flush:.41},
    peek:{winkR:1,brow:.75,mouth:.34},wink:{winkL:1,smile:1,arc:1,flush:.51},
    shock:{startle:1,mouth:1,spark:.9},blow:{mouth:.59,squint:.68},
    beam:{lid:1,arc:1,smile:1,flush:.62},laugh:{lid:1,arc:1,mouth:1,smile:1,flush:.8},
    yawn:{mouth:1,startle:1,lid:1,flush:.38},pout:{pout:1,brow:-.38},puff:{pout:1,flush:.76,squint:.3},
    blush:{smile:.56,flush:1,brow:-.71},bashful:{lid:1,smile:.67,flush:1,arc:.78}
  }
  const fields=[...new Set(Object.values(faces).flatMap(Object.keys))]
  for(const path of [...Object.values(paths),...Object.values(shared)]){
    path.unshift([0,0,0,0,'calm'])
    path.push([100,0,0,0,'calm'])
  }
  function interval(path,t,ease){
    let i=1
    while(i<path.length-1&&t>path[i][0])i++
    const a=path[i-1],b=path[i]
    return [a,b,ease((t-a[0])/(b[0]-a[0]))]
  }
  function aim(path,t,ease){
    const [a,b,k]=interval(path,t,ease)
    return a[1]+(b[1]-a[1])*k
  }
  // Start, end and apex of each jump. The feet and coat follow the same
  // flight, with a second, smaller response just after the heels land.
  const jumps={
    'catch-comet':[[.25,.391,27],[.62,.705,11]],
    bravo:[[.32,.405,13],[.544,.634,16]],'ready-go':[[.427,.52,22],[.70,.81,25]],
    'high-five':[[.452,.547,25]],'cheer-up':[[.695,.796,26]],aha:[[.58,.69,28]],
    'wing-warm':[[.435,.55,22],[.705,.82,27]],maraca:[[.686,.79,22]],
    'more-rice':[[.485,.583,22]],'star-rain':[[.402,.505,24],[.633,.727,17]],
    wake:[[.391,.491,27]],eureka:[[.511,.625,29]],gamepad:[[.706,.803,19]]
  }
  // A free foot steps out, stays planted for the reach and returns only
  // after the body has shifted its weight back.
  const steps={
    'leaf-waltz':[-1,.55,.75,11],moth:[-1,.21,.68,9],pace:[1,.40,.67,14],
    'come-look':[1,.14,.72,12], 'high-five':[1,.29,.79,10], 'ask-away':[-1,.19,.73,10],
    'fold-plane':[1,.60,.83,13], 'point-out':[1,.27,.64,10], 'shake-drops':[-1,.18,.57,11],
    'air-piano':[-1,.16,.47,8], 'tiny-stage':[1,.26,.71,10], ukulele:[1,.24,.72,10],
    dismiss:[-1,.36,.66,9], invite:[-1,.25,.63,12], curtsy:[-1,.22,.72,-9],
    'conduct-duet':[1,.16,.74,9], mirror:[-1,.18,.54,8], isolate:[1,.52,.75,8],
    scan:[1,.42,.73,14], 'lost-spoon':[-1,.16,.36,11], 'tail-hide':[1,.38,.63,13],
    splash:[-1,.18,.47,12], reverse:[1,.49,.76,10], magnify:[1,.18,.43,12],
    'fin-check':[-1,.19,.53,8],follow:[1,.48,.77,12], 'air-dots':[1,.27,.73,14]
  }
  function act(key,p,{id,n,r,bell,ease,blink,tool}){
    const path=paths[key]||shared[key]
    if(!path)return
    const t=100*n,rad=PI/180,active=bell(n,0,.13,.86,1)
    const [a,b,k]=interval(path,t,ease)
    const angle=(a[1]+(b[1]-a[1])*k)*rad
    const lead=aim(path,t+3.5,ease)*rad,follow=aim(path,t-4.5,ease)*rad
    p.yaw=angle
    p.pitch=(a[2]+(b[2]-a[2])*k)*rad
    p.crouch=a[3]+(b[3]-a[3])*k
    p.twist=follow*active*(tool?.49:.72)
    // A change in focus is quicker than the head turn. Ease the last part
    // so the expression reads clearly before the following cue.
    const f=ease((k-.14)/.83)
    for(const field of fields)p[field]=(faces[a[4]][field]||0)*(1-f)+(faces[b[4]][field]||0)*f
    p.lid=max(p.lid,blink)
    p.gaze=active*max(-3.5,min(3.5,.47*p.gaze+2.9*lead+4*(lead-angle)))
    p.look=active*max(-2.6,min(2.6,.45*p.look+p.pitch*7))
    p.turn=.27*p.yaw
    p.nod=12*p.pitch
    p.tilt=.82*p.tilt+.08*(angle-follow)
    // Feet are the fixed reference. Reaching rotates the shoulder, not
    // the whole actor. Only a change of support carries the hips across.
    p.leftLeg=p.rightLeg=p.leftLift=p.rightLift=p.leftToe=p.rightToe=0
    const step=steps[key]
    if(step){
      const [sign,a,b,d]=step,side=sign<0?'left':'right'
      const progress=bell(n,a,a+.105,b,b+.105)
      p[side+'Leg']=sign*d*progress
      const lift=progress===1?0:sin(PI*progress)
      p[side+'Lift']=13*lift
      p[side+'Toe']=sign*.28*lift
    }
    if(key==='done')p.jump=24*p.bounce
    for(const [a,b,h] of jumps[key]||[]){
      const u=min(1,max(0,(n-a)/(b-a))),air=4*u*(1-u)
      p.jump+=h*air
      p.leftLift+=air*3;p.rightLift+=air*8
      p.leftToe-=air*.22;p.rightToe+=air*.35
      p.fin+=.6*air
      p.tail-=.39*air
    }
    p.dx=.42*(p.leftLeg+p.rightLeg)
    p.dy=0
    p.lean=.028*sin(p.twist)+.24*p.lean
    p.skirt+=.15*(angle-follow)
    p.fin+=.26*(angle-follow)
    p.tail-=.39*(angle-follow)
    p.solo=1
    gestures.direct(key,p,{id,n,r,bell,ease,active,tool})
  }
  return {act,paths,shared}
})()
if(typeof module!=='undefined')module.exports=PetMovement
