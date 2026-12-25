// ═══════════════════════════════════════════════════════════════════════════
//  NAIJA 5S — GAME CONFIGURATION
//  Single source of truth for every tunable value in the game.
//  Edit here to change physics feel, balance AI difficulty, add new skills,
//  tweak formations, or adjust power curves. Nothing else needs to change.
// ═══════════════════════════════════════════════════════════════════════════

// ── CANVAS & RENDER ──────────────────────────────────────────────────────────
export const CANVAS = {
  logicalWidth:  800,
  logicalHeight: 480,
  // Close camera zoom. Rounded so one art pixel is always a whole number of screen pixels.
  retroZoom:     1.5,
  // Camera views the player can pick (× normal size; 0 = the whole pitch). The camera button steps through them.
  views: [['CLOSE', 1.4], ['NORMAL', 1], ['FAR', 0.72], ['PITCH', 0]],
  farPhone: 1.3,          // phones: FAR is this much closer than the whole pitch
  sceneHeight:   200,     // cutscene height in art pixels (smaller = chunkier)

  // The camera leads the play, catches up faster the further behind it is, and moves in and out.
  camera: {
    follow: 0.055, catchUp: 0.11,   // share of the gap closed per frame: when close, extra when far behind
    lead: 34,                       // frames of the ball carrier's running to look ahead
    side: 26,                       // px shown extra in the attacking direction
    ease: 0.035,                    // how quickly it zooms
    zoom: { flight: 0.84, keeper: 0.90, sprint: 0.92, box: 1.10, shot: 1.18, goal: 1.32, kickoff: 1.06, skill: 1 },   // × normal size
  },
  // The pitch leans inwards like a TV camera high in the main stand: far rows narrower, near rows wider.
  // Only the picture leans; play itself is on a flat pitch.
  lean: 0.00065,
  // How far the desktop camera goes: this many px of run-off past the goal line, so the goal sits about a fifth in from the edge
  bounds: { past: 140, y0: -100, y1: 666 },
  // Phones: play is kept in the part of the screen between the thumbs (fractions of the screen).
  touchView: { left: 0.29, right: 0.78, bottom: 0.80, focusX: 0.53, focusY: 0.45 },
};

// ── PITCH GEOMETRY ────────────────────────────────────────────────────────────
export const PITCH = {
  x: 28, y: 44,        // leave a full arcade stand around the grass
  w: 1040, h: 520,     // clear touchlines, corner stands and coach area

  goalHeight:  100,    // mouth height (each goal)
  goalDepth:    43,    // how deep the net extends behind the line

  penaltyBoxW: 140,
  penaltyBoxH: 216,
  centreCircleR: 60,

  // Derived — computed once at startup in game.js
  get midX() { return this.x + this.w / 2; },
  get midY() { return this.y + this.h / 2; },
};

// ── GOAL FRAME & NET ─────────────────────────────────────────────────────────
export const NET = {
  bar: 48,             // crossbar height, about 1.4 players
  roofDepth: 36, roofBack: 45,   // the roof runs back this far, then the net slopes down to the pegs
  mesh: 4,             // px between knots
  pull: 0.30,          // how hard knots tug their neighbours: higher = faster ripples
  hold: 0.010,         // how hard the net returns to its shape
  drag: 0.955,         // ripple left after each frame
  stiff: 0.16,         // push on the ball per px of bulge: lower = deeper bulges
  rebound: 0.06,       // share of that push when the ball comes back out
  grip: 0.86,          // sideways speed kept per frame while the ball is in the string
  pocket: 8,           // px of net around the ball that moves with it
  maxBulge: 17,
  ball: 2.5,
  slow: { frames: 34, factor: 0.38 },   // slow motion as the ball hits the net
};
// Where shots are aimed: height at the goal line in px (the bar is at 48)
export const SHOT_HEIGHT = {
  charge: [3, 38],                                // player: quick tap to full power
  ai: [[0.50, 2, 7], [0.36, 9, 24], [0.14, 27, 42]],   // [chance, from, to]
  error: 0.55,                                    // up/down miss, as a share of the sideways miss
  woodwork: 3.2,                                  // px either side of a post or the bar that hits it
  bounce: 0.62,
};

// ── PHYSICS ───────────────────────────────────────────────────────────────────
export const PHYSICS = {
  ball: {
    // Rolling friction — multiply velocity by this each frame.
    // 1.0 = no friction, 0.97 = heavy friction. Default: responsive but realistic.
    friction: 0.988,

    // z-axis gravity (downward pull when ball is airborne).
    // Higher = shorter arcs, lower = floatier/bouncier shots.
    gravity: 0.10,

    // Fraction of z-velocity kept after bouncing off the ground.
    // 0 = dead stop, 1 = infinite bouncing. 0.48 gives 2–3 bounces.
    groundBounceCoeff: 0.48,

    // Min z-velocity to register as a "live" bounce; below this the ball
    // settles flat on the ground.
    minBounceSpeed: 0.80,

    // Speed fraction kept when hitting a pitch boundary wall.
    wallBounceCoeff: 0.72,

    // Speed fraction kept hitting the back/sides of the goal (slower = net feel).
    goalpostBounceCoeff: 0.45,

    // Ball spin — how much vx contributes to the spin angle each frame.
    spinRate: 0.04,

    // Spin speed when ball is being dribbled by a player.
    ownedSpinRate: 0.06,

    // Maximum ball height (z) at which a player can pick the ball up.
    maxPickupZ: 10,

    // Extra contact radius beyond PRAD+BRAD for proximity pickup.
    pickupRadius: 5,

    // Additional friction multiplier applied per frame when ball is rolling on ground (z < 0.5).
    groundFriction: 0.988,
  },

  player: {
    // Circle radius used for collision detection and pickup checks.
    radius: 7,  // PRAD

    // Push-apart kicks in when two players are closer than this × radius.
    // 1.0 = perfectly flush, 2.0 = twice their radius apart.
    separationFactor: 1.75,
  },

  ballRadius: 2,  // BRAD — visual and collision radius of the ball
};

// ── MATCH RULES ───────────────────────────────────────────────────────────────
export const RULES = {
  // Length of a match in seconds.
  matchDuration: 180,

  // Milliseconds to pause after a goal before resetting to kickoff.
  goalResetDelay: 3000,

  // The team that concedes kicks off (standard 5-aside rule).
  // Set false to always have the same team kick off.
  concedingTeamKicksOff: true,

  // Pixels past the goal line for the ball to count as a goal.
  // Small buffer prevents false positives on grazing shots.
  goalLineTolerance: 2,

  // Offside is disabled — standard futsal / 5-aside rule.
  offside: false,

  // Ball out of touch = wall bounce (futsal boards, no throw-ins for MVP).
  outOfBoundsMode: 'bounce',  // 'bounce' | 'throw-in'
};

// ── PLAYER MOVEMENT ───────────────────────────────────────────────────────────
export const MOVEMENT = {
  // ── Human-controlled player ───────────────────────────────────────────────
  walk:   1.20,   // px per frame at dt=1 (normal movement)
  sprint: 2.10,   // px per frame while sprint button held

  // Seconds of continuous sprinting with ball before "POWER! ⚡" callout fires.
  sprintCalloutDelay: 1.4,

  // Vibrate every N sprint-tick integers to feel the feet pounding.
  sprintRumblePeriod: 4,

  // Direction-change combo window (frames). Reset if no change within this time.
  dribbleWindow: 90,

  // Number of rapid direction reversals to trigger "NICE DRIBBLE!" callout.
  dribbleChangesNeeded: 3,

  // ── Animation frame rates (ms per sprite frame) ───────────────────────────
  walkFrameRate:   115,
  sprintFrameRate:  78,

  // ── AI movement ───────────────────────────────────────────────────────────
  aiWalk:   1.55,

  // ── Momentum (every outfield player) ──────────────────────────────────────
  feel: {
    accel:   0.085,  // speed gained per frame from standing; fades towards top speed
    fade:    0.70,   // how much of that is gone at full sprint
    slow:    0.13,   // speed lost per frame when easing off
    turn:    0.50,   // radians per frame when nearly still
    grip:    0.85,   // how much speed widens a turn
    scrub:   0.12,   // speed lost through a turn
    plantSpeed: 1.25,// above this, reversing means digging a heel in first
    plantAngle: 1.9, // radians
    brake:   0.17,   // speed lost per frame while the heel is dug in
    perCm:   0.012,  // shorter players turn and start quicker
    perPace: 0.030,  // so do players with more SPEED
  },
  aiPace:   1.07,   // × walk speed for AI players of average pace

  // Speed multiplier when the AI target is far away (chasing ball across pitch).
  aiFarMult: 1.10,

  // Distance threshold (px) to activate the far-target speed boost.
  aiFarDist:   65,

  // AI considered "at target" when within this many px.
  aiArrivalDist: 4,

  // AI presses opponent ball-carrier when within this many px.
  aiPressRadius: { gk: 0, cb: 62, lm: 58, rm: 58, st: 72, lb: 50, rb: 50, lcm: 68, cm: 78, rcm: 68, lw: 60, rw: 60 },

  // How far ahead (px) a supporting striker runs toward the goal.
  aiStrikerRunOffset: 55,

  // GK collects loose balls within this px radius.
  aiGKCollectRange: 20,

  // ── AI animation ──────────────────────────────────────────────────────────
  aiFrameRate:        118,
  aiSpeedBoostFrame:   72,  // faster animation tick when speedBoost active
};

// ── POWER & KICKING ───────────────────────────────────────────────────────────
export const POWER = {
  // ── Charge shot (human player) ────────────────────────────────────────────
  // Green strip on the power bar: narrow, but it sends the ball straight and hard, and works from distance
  drive: {
    at: 0.80, pace: 1.00, farPace: 0.24, spread: 0.55, corner: 0.26,
    height: [9, 24],       // px at the goal line: close range, long range
    beats: [0.30, 0.42],   // chance of beating an equally rated keeper: close range, long range
  },
  charge: {
    // Frames to go from 0 → 1 charge. Lower = quicker full charge.
    chargeTime: 34,

    // Ball velocity at min/max charge.
    minVelocity: 5.6,
    maxVelocity: 9.5,

    // Ball starting height (z) at min/max charge.
    minZ:   2.0,
    maxZ:   5.5,

    // Ball upward velocity (vz) at min/max charge.
    minLift: 0.6,
    maxLift: 2.0,

    // Goal-aim scatter (px) at min/max charge.
    // High scatter at low charge = inaccurate chip; low scatter = laser at full.
    minScatter: 28,
    maxScatter:  7,

    // Charge thresholds for callout labels.
    boomThreshold: 0.65,         // ≥ this → "BOOM! 🔥"
    niceThreshold: 0.30,         // ≥ this → "NICE SHOT!"
    powerShotThreshold: 0.75,    // ≥ this + player has powerShot skill → auto powerShot

    // Cooldown frames before the same player can kick again.
    kickCooldown: 18,
  },

  // ── Tap kick (loose ball, no charge) ─────────────────────────────────────
  tap: {
    velocity:    5.5,
    z:           2.0,
    vz:          0.7,
    kickCooldown: 14,
    range:        28,   // px to ball to allow tap
  },

  // ── Slide tackle ─────────────────────────────────────────────────────────
  tackle: {
    forwardVelocity: 2.5,   // ball vx after a successful tackle
    lateralRandom:   0.8,   // ±random ball vy
    cooldown:         32,
    rangeMultiplier:   4,   // multiply by PRAD for max tackle reach
  },

  // ── AI kicking ────────────────────────────────────────────────────────────
  ai: {
    // Regular (non-skill) shot
    normalVelocity: 7.5,
    normalVariance: 1.0,    // ±random added to velocity
    normalScatter:   24,    // goal-aim scatter (px)

    // GK clearing punt
    gkClearVelocity: 3.8,

    // AI passing
    passVelocity: 4.2,

    kickCooldown:    22,
    tackleCooldown:  28,

    // Distance from goal to consider shooting (outer limit).
    shootRange:     165,

    // Probability per frame of shooting when in range (no skill).
    normalShootChance: 0.055,

    // Probability per frame of passing when pressured.
    passChance: 0.035,

    // px to nearest opponent before AI considers passing.
    passPressureRange: 55,
  },

  // ── Rumble feedback ───────────────────────────────────────────────────────
  // Each entry: [strongMotor (0-1), weakMotor (0-1), durationMs]
  rumble: {
    boom:        [1.00, 0.50, 130],  // full-power shot
    niceShot:    [0.60, 0.25,  80],  // medium shot
    tap:         [0.35, 0.12,  55],  // weak tap kick
    tackle:      [0.70, 0.40,  90],  // successful player tackle
    wall:        [0.30, 0.50,  38],  // ball hits pitch boundary
    bounce:      [0.25, 0.50,  30],  // ball bounces on ground
    sprintBuzz:  [0.00, 0.07,  25],  // periodic buzz while sprinting with ball
    goal:        [1.00, 0.50, 300],  // GOAL — long celebration rumble
    cpuSkill:    [0.20, 0.10,  40],  // CPU activates a skill near player
  },
};

// ── PLAYER SKILLS ─────────────────────────────────────────────────────────────
//  Each skill has:
//    label         — callout text shown above the activating player
//    color         — ring/glow color when active
//    cooldown      — frames before skill can be used again
//    duration      — frames the skill stays active (0 = instant / one-shot)
//    sparkColor    — particle palette key
//    ...activation conditions (per-skill)
export const SKILLS = {
  speedBoost: {
    label:    'SPEED BOOST! ⚡',
    color:    '#22c55e',
    cooldown: 320,
    duration: 130,

    // Movement speed while active.
    // Applied as a flat speed override (overrides walk/sprint split).
    speedMultiplier: 1.50,  // relative to MOVEMENT.walk

    // Animation ticks faster to feel snappier.
    frameRateOverride: 72,  // ms per frame (same as aiSpeedBoostFrame)

    sparkColor: 'green',

    // AI activation: random chance per frame when dribbling forward.
    dribbleActivateChance: 0.007,

    // AI activation: random chance per frame when pressing an opponent.
    defendActivateChance: 0.012,

    // Min distance to ball for defend-mode activation.
    defendActivateRange: 65,
  },

  steal: {
    label:    'STEAL!',
    color:    '#f97316',
    cooldown: 200,
    duration:  35,

    // Activation: trigger when within this many px of the ball carrier.
    tackleRange: 50,

    sparkColor: 'orange',

    // Steal is range-triggered; no probability — fires as soon as in range.
    // See AI logic: canSkill() check + tackleRange condition.
  },

  powerShot: {
    label:    'POWER SHOT! 🔥',
    color:    '#ef4444',
    cooldown: 350,
    duration:   0,   // instant — fires immediately on activation

    // Shot velocity override (higher than normal AI shot).
    velocity:  9.2,

    // Only activates when the AI is within this many px of the goal.
    goalRange: 140,

    // Probability per frame of activating when in range.
    activateChance: 0.045,

    sparkColor: 'kick',
  },

  longShot: {
    label:    'LONG SHOT! 🎯',
    color:    '#a855f7',
    cooldown: 450,
    duration:   0,

    velocity:  8.2,

    // Activates only in this distance band from goal (avoids short-range spam).
    minRange: 165,
    maxRange: 280,

    activateChance: 0.014,

    sparkColor: 'purple',
  },
};

// ── TEAM ROSTER (7 clubs — all in "attacks-right" orientation) ────────────────
//  buildTeamsFromDef() mirrors rx when a team is assigned as away.
export const ALL_TEAMS = [
  // 0 — NAIJA ─────────────────────────────────────────────────────────────────
  { id:0, name:'NAIJA',
    colors:{ shirt:'#16a34a',shorts:'#ffffff',skin:'#a06b3f',hair:'#1a0e08',gkShirt:'#f59e0b',gloves:'#ffffff'},
    formation:[
      {role:'gk', rx:-0.92,ry: 0.00,skills:[],                             gkRating:2,name:'Amara'  },
      {role:'lb', rx:-0.70,ry:-0.42,skills:[['speedBoost',1],['steal',1]],            name:'Emeka'  },
      {role:'cb', rx:-0.65,ry: 0.00,skills:[['steal',3],['speedBoost',1]],             name:'Chukwu' },
      {role:'rb', rx:-0.70,ry: 0.42,skills:[['steal',1]],                             name:'Uche'   },
      {role:'lcm',rx:-0.24,ry:-0.26,skills:[['longShot',1]],                          name:'Iffy'   },
      {role:'cm', rx:-0.16,ry: 0.00,skills:[['steal',1]],                             name:'Willy'  },
      {role:'rcm',rx:-0.24,ry: 0.26,skills:[['speedBoost',1]],                        name:'Kele'   },
      {role:'lw', rx: 0.32,ry:-0.44,skills:[['speedBoost',3]],                        name:'Moses'  },
      {role:'st', rx: 0.42,ry: 0.00,skills:[['powerShot',3],['speedBoost',3]],        name:'Victor' },
      {role:'rw', rx: 0.32,ry: 0.44,skills:[['longShot',1]],                          name:'Sammy'  },
    ]},
  // 1 — WARRI FC ─── Counter-attack ────────────────────────────────────
  { id:1, name:'WARRI FC',
    colors:{ shirt:'#dc2626',shorts:'#111111',skin:'#c8956c',hair:'#2a1408',gkShirt:'#7c3aed',gloves:'#fbbf24'},
    formation:[
      {role:'gk', rx:-0.92,ry: 0.00,skills:[],                             gkRating:3,name:'Chisom' },
      {role:'lb', rx:-0.66,ry:-0.44,skills:[['speedBoost',1],['steal',1]],            name:'Oghe'   },
      {role:'cb', rx:-0.60,ry: 0.00,skills:[['steal',3],['speedBoost',1]],            name:'Obi'    },
      {role:'rb', rx:-0.66,ry: 0.44,skills:[['steal',1]],                             name:'Chidi'  },
      {role:'lcm',rx:-0.42,ry:-0.22,skills:[['longShot',1]],                          name:'Augie'  },
      {role:'rcm',rx:-0.42,ry: 0.22,skills:[['longShot',1]],                          name:'Odion'  },
      {role:'cm', rx:-0.04,ry: 0.00,skills:[['powerShot',3],['steal',1]],             name:'Alex'   },
      {role:'lw', rx: 0.08,ry:-0.40,skills:[['speedBoost',1]],                        name:'Simy'   },
      {role:'rw', rx: 0.08,ry: 0.40,skills:[['longShot',3]],                          name:'Juju'   },
      {role:'st', rx: 0.50,ry: 0.00,skills:[['powerShot',3],['speedBoost',3]],        name:'Taiwo'  },
    ]},
  // 2 — LAGOS KINGS ─── Wing-backs ────────────────────────────────────
  { id:2, name:'LAGOS KINGS',
    colors:{ shirt:'#1d4ed8',shorts:'#854d0e',skin:'#a06b3f',hair:'#1a0e08',gkShirt:'#f59e0b',gloves:'#ffffff'},
    formation:[
      {role:'gk', rx:-0.92,ry: 0.00,skills:[],                             gkRating:3,name:'Emmanuel'},
      {role:'lb', rx:-0.44,ry:-0.46,skills:[['steal',1],['speedBoost',1]],            name:'Badmus'  },
      {role:'cb', rx:-0.66,ry: 0.00,skills:[['steal',3],['speedBoost',1]],            name:'Razak'   },
      {role:'rb', rx:-0.44,ry: 0.46,skills:[['steal',1],['speedBoost',1]],            name:'Dauda'   },
      {role:'lcm',rx:-0.22,ry:-0.38,skills:[['longShot',1]],                          name:'Kareem'  },
      {role:'cm', rx:-0.18,ry: 0.00,skills:[['steal',1]],                             name:'Azeez'   },
      {role:'rcm',rx:-0.22,ry: 0.38,skills:[['speedBoost',1]],                        name:'Sikiru'  },
      {role:'lw', rx: 0.34,ry:-0.44,skills:[['speedBoost',1]],                        name:'Funmi'   },
      {role:'st', rx: 0.46,ry: 0.00,skills:[['powerShot',3],['speedBoost',3]],        name:'Kayode'  },
      {role:'rw', rx: 0.34,ry: 0.44,skills:[['longShot',1]],                          name:'Adeyemi' },
    ]},
  // 3 — ABUJA EAGLES ─── Ultra-defensive ──────────────────────────────
  { id:3, name:'ABUJA EAGLES',
    colors:{ shirt:'#1e3a5f',shorts:'#ffffff',skin:'#b5703a',hair:'#1a0e08',gkShirt:'#dc2626',gloves:'#ffffff'},
    formation:[
      {role:'gk', rx:-0.92,ry: 0.00,skills:[],                             gkRating:1,name:'Tanko'  },
      {role:'lb', rx:-0.74,ry:-0.46,skills:[['steal',1]],                             name:'Yakubu' },
      {role:'cb', rx:-0.70,ry: 0.00,skills:[['steal',3],['speedBoost',1]],            name:'Hassan' },
      {role:'rb', rx:-0.74,ry: 0.46,skills:[['steal',1]],                             name:'Salihu' },
      {role:'lcm',rx:-0.36,ry:-0.38,skills:[['steal',1]],                             name:'Garba'  },
      {role:'cm', rx:-0.32,ry: 0.00,skills:[['longShot',3]],                          name:'Ibrahim'},
      {role:'rcm',rx:-0.36,ry: 0.38,skills:[['longShot',1]],                          name:'Umar'   },
      {role:'lw', rx: 0.14,ry:-0.42,skills:[['speedBoost',1]],                        name:'Nuhu'   },
      {role:'st', rx: 0.50,ry: 0.00,skills:[['powerShot',3],['speedBoost',3]],        name:'Musa'   },
      {role:'rw', rx: 0.14,ry: 0.42,skills:[['longShot',1]],                          name:'Adamu'  },
    ]},
  // 4 — KANO STARS ─── Pivot ─────────────────────────────────────────
  { id:4, name:'KANO STARS',
    colors:{ shirt:'#ca8a04',shorts:'#1c1917',skin:'#c8956c',hair:'#1a0e08',gkShirt:'#7c3aed',gloves:'#ffffff'},
    formation:[
      {role:'gk', rx:-0.92,ry: 0.00,skills:[],                             gkRating:3,name:'Aliyu'  },
      {role:'lb', rx:-0.68,ry:-0.44,skills:[['steal',1]],                             name:'Haruna' },
      {role:'cb', rx:-0.62,ry: 0.00,skills:[['steal',3],['speedBoost',1]],            name:'Lawal'  },
      {role:'rb', rx:-0.68,ry: 0.44,skills:[['steal',1]],                             name:'Kabiru' },
      {role:'cm', rx:-0.42,ry: 0.00,skills:[['steal',1]],                             name:'Danjuma'},
      {role:'lcm',rx:-0.18,ry:-0.36,skills:[['steal',1]],                             name:'Maikano'},
      {role:'rcm',rx:-0.18,ry: 0.36,skills:[['speedBoost',1]],                        name:'Bala'   },
      {role:'lw', rx: 0.06,ry:-0.44,skills:[['speedBoost',1]],                        name:'Gambo'  },
      {role:'rw', rx: 0.06,ry: 0.44,skills:[['longShot',3],['speedBoost',1]],         name:'Bello'  },
      {role:'st', rx: 0.50,ry: 0.00,skills:[['powerShot',3],['speedBoost',3]],        name:'Yusuf'  },
    ]},
  // 5 — RIVERS ROVERS ─── High Press ──────────────────────────────────
  { id:5, name:'RIVERS ROVERS',
    colors:{ shirt:'#c2410c',shorts:'#1c1917',skin:'#a06b3f',hair:'#1a0e08',gkShirt:'#16a34a',gloves:'#ffffff'},
    formation:[
      {role:'gk', rx:-0.92,ry: 0.00,skills:[],                             gkRating:1,name:'Ngozi'    },
      {role:'lb', rx:-0.52,ry:-0.44,skills:[['steal',1],['speedBoost',1]],            name:'Tamuno'   },
      {role:'cb', rx:-0.48,ry: 0.00,skills:[['steal',3],['speedBoost',1]],            name:'Chukwuka' },
      {role:'rb', rx:-0.52,ry: 0.44,skills:[['steal',1],['speedBoost',1]],            name:'Opuene'   },
      {role:'lcm',rx:-0.22,ry:-0.30,skills:[['longShot',1]],                          name:'Briggs'   },
      {role:'cm', rx:-0.10,ry: 0.00,skills:[['steal',1]],                             name:'Pepple'   },
      {role:'rcm',rx:-0.22,ry: 0.30,skills:[['speedBoost',1]],                        name:'Owunari'  },
      {role:'lw', rx: 0.36,ry:-0.44,skills:[['speedBoost',3],['steal',1]],            name:'Tonye'    },
      {role:'st', rx: 0.44,ry: 0.00,skills:[['powerShot',3],['speedBoost',3]],        name:'Fubara'   },
      {role:'rw', rx: 0.36,ry: 0.44,skills:[['longShot',1]],                          name:'Peterside'},
    ]},
  // 6 — ENUGU FC ─── Diamond ────────────────────────────────────────────
  { id:6, name:'ENUGU FC',
    colors:{ shirt:'#7c3aed',shorts:'#ffffff',skin:'#a06b3f',hair:'#1a0e08',gkShirt:'#f59e0b',gloves:'#ffffff'},
    formation:[
      {role:'gk', rx:-0.92,ry: 0.00,skills:[],                             gkRating:1,name:'Eze'      },
      {role:'lb', rx:-0.68,ry:-0.44,skills:[['steal',1]],                             name:'Ugwu'     },
      {role:'cb', rx:-0.62,ry: 0.00,skills:[['steal',3],['speedBoost',1]],            name:'Okafor'   },
      {role:'rb', rx:-0.68,ry: 0.44,skills:[['steal',1]],                             name:'Nwachukwu'},
      {role:'cm', rx:-0.40,ry: 0.00,skills:[['steal',3],['powerShot',1]],             name:'Tunde'    },
      {role:'lcm',rx:-0.22,ry:-0.32,skills:[['longShot',1]],                          name:'Ugochukwu'},
      {role:'rcm',rx:-0.22,ry: 0.32,skills:[['steal',1]],                             name:'Chidi'    },
      {role:'lw', rx: 0.02,ry: 0.00,skills:[['speedBoost',1]],                        name:'Ani'      },
      {role:'st', rx: 0.48,ry:-0.18,skills:[['powerShot',3],['speedBoost',3]],        name:'Obinna'   },
      {role:'rw', rx: 0.48,ry: 0.18,skills:[['longShot',1]],                          name:'Obi'      },
    ]},
];

// backward compat — existing code that references TEAMS.home / TEAMS.away still works
export const TEAMS = { home: ALL_TEAMS[0], away: ALL_TEAMS[1] };

// ── UI THEME (gold / green / cream) ──────────────────────────────────────────
export const UI = {
  bg:       '#050A05',
  surface:  '#0d1a0d',
  card:     '#0a140a',
  border:   '#00A651',
  accent:   '#00A651',
  accentHi: '#00c960',
  gold:     '#FFB800',
  goldDim:  '#8a6400',
  cream:    '#F0EDE0',
  text:     '#F0EDE0',
  textDim:  'rgba(240,237,224,0.55)',
  textMute: 'rgba(240,237,224,0.22)',
  red:      '#CC2936',
};

// ── GAME BALANCE ──────────────────────────────────────────────────────────────
//  High-level dials. Raise cpuAggression to make the AI harder;
//  raise skillCooldownScale to make skill usage rarer.
// ── FIRST TOUCH ──────────────────────────────────────────────────────────────
// How a player takes a ball that comes to him, always on into the way he wants to go (planTake in index.html, poses in art/blender/touches.py).
// hit: frames until he meets it. frames: all of it. kick: px a frame it leaves him at. z: height band he can meet it in, at: where it then sits
// [px in front, px down the screen, px up]. up/fall: how it leaves him in the air. foot: the drawn foot at contact, [px in front, px up], per view.
export const TAKES = {
  take:      { hit: 9,  frames: 26, kick: 3.0, foot: { side: [5, 1], front: [3, 0], back: [-1, 3], dfront: [4, 0], dback: [2.5, 2] } },      // inside of the foot
  takeout:   { hit: 9,  frames: 26, kick: 3.1, foot: { side: [1, 0], front: [-9, 0], back: [11, 4], dfront: [-5, 0], dback: [11, 1.5] } },     // outside, going across
  takesole:  { hit: 9,  frames: 29, kick: 2.5, foot: { side: [6, 1.5], front: [0, .5], back: [3, 5], dfront: [3, 1], dback: [7, 4] } },        // sole on top, then rolled out
  takespin:  { hit: 9,  frames: 31, kick: 2.7, foot: { side: [2, 1], front: [3, 1], back: [-3, 2], dfront: [3, 1], dback: [-1, 2] } },         // dragged round and away behind him
  heelflick: { hit: 9,  frames: 41, kick: 1.4, drag: 0.012, up: 5.2, fall: 0.34, pose: 22, foot: { side: [-10, 5], front: [-3, 5], back: [-2, 4], dfront: [-7, 5], dback: [-9, 4] } },   // over the defender's head
  chest:     { hit: 10, frames: 34, kick: 2.1, z: [20, 31], at: [6, 2, 25], up: 0.5, fall: 0.22 },
  thigh:     { hit: 10, frames: 32, kick: 2.2, z: [11, 21], at: [9, 3, 17], up: 1.0, fall: 0.22 },
  pluck:     { hit: 11, frames: 31, kick: 2.4, z: [11, 22], at: [16, 3, 17], up: -1.0, fall: 0.15 },     // killed on the instep with his leg right up
};
export const TOUCH = {
  drag: 0.06,                 // how quickly the grass slows the ball after the touch
  reach: 1.75,                // px a frame he can move to be in the right spot for it
  flair: [5.0, 0.6, 0.25, 0.15],   // [rating to be called good on the ball, weight of passing, speed, shooting]. Stars are always a step above
  tight: 15,                  // an opponent this close to where it arrives: no time for any of this, just win it
  over: [13, 58],             // px to a man standing in the way for the heel flick over him
  pull: 0.88,                 // how much a pass on its way to you runs you on to it (the rest is your stick)
  still: 0.4,                 // share of the usual push when you are not going anywhere
  names: { heelflick: 'OVER HIS HEAD!', takespin: 'SPINS AWAY!', pluck: 'VELCRO TOUCH!' },
};
// ── MOVES ON THE BALL ────────────────────────────────────────────────────────
// Read off the left stick: how fast you go, how sharply it turns and who is near.
//   path: [time 0-1, px in front of the player, px towards the kicking foot] — the
//   ball follows it, in step with the feet drawn in art/blender/footballer.py.
// ── KICKS, THROWS AND CATCHES ────────────────────────────────────────────────
// frames: length of the movement. hit: the frame the ball leaves (in step with art/blender/footballer.py).
// slow: running speed while winding up. walk: a keeper's steps into a kick or throw [from, to (time 0-1), px]. The ball follows his drawn gloves (keeper-hands.js).
export const ACTS = {
  pass:       { frames: 20, hit: 10, slow: 0.75 },
  longpass:   { frames: 28, hit: 14, slow: 0.50 },
  bouncepass: { frames: 20, hit: 10, slow: 0.65 },
  // Picked for you when you pass (see passStyle). turn: which way the body faces, in radians off the pass. reach: px the ball sits in front of him.
  dragpass:   { frames: 26, hit: 14, slow: 0.35, reach: [[0, 12], [0.30, 7], [0.42, 1], [0.54, 8]] },
  outpass:    { frames: 16, hit: 7,  slow: 0.90 },
  backheel:   { frames: 18, hit: 8,  slow: 0.60, turn: Math.PI, reach: [[0, 9], [0.26, 4], [0.46, -4]] },
  dummy:      { frames: 22, hit: 11, slow: 0.60 },
  // Ball in the air: z is the height band the foot or head can meet it in. after: running speed once it is struck.
  header:     { frames: 26, hit: 11, slow: 0.80, after: 0.5, z: [15, 36] },
  volley:     { frames: 24, hit: 10, slow: 0.70, after: 0.5, z: [3, 17] },
  scissors:   { frames: 38, hit: 16, slow: 0.60, after: 0, z: [11, 36], turn: Math.PI },
  strike:     { frames: 16, hit: 7,  slow: 0.80 },
  dink:       { frames: 22, hit: 9,  slow: 0.70, after: 0.5 },
  gkcatch:    { frames: 22 },
  gkscoop:    { frames: 30 },
  gkroll:     { frames: 34, hit: 19 },
  gkthrow:    { frames: 40, hit: 26, walk: [0.20, 0.50, 7] },
  gkpunt:     { frames: 44, hit: 26, walk: [0.06, 0.46, 14] },
  getup:      { frames: 28 },
  gkrise:     { frames: 32 },   // the same with the ball hugged to his chest
  shoot:      { frames: 30, hit: 12, slow: 0.85, after: 0.6 },   // every charged shot. Its real times come from SHOTS
};
// A shot is a way in (wind), then the swing, then the follow-through. technique() in index.html picks the strike, windFor() the way in.
// frames: how long the way in takes. into: where in the strike's own pictures it hands over (leg right back). contact: where boot meets ball.
export const SHOTS = {
  wind: {
    own:    { frames: 6, into: 0.20 },
    stride: { frames: 7, into: 0.22 },   // running on to it: a long last step
    loop:   { frames: 7, into: 0.22 },   // curlers: round the side of the ball
    skip:   { frames: 8, into: 0.22 },   // from a standstill: up on his toes, then in
    snap:   { frames: 4, into: 0.29 },   // a man on him, or straight out of a chop: hardly any backlift
  },
  watch: 30,             // frames he stays facing his shot afterwards, unless he is sent the other way
  swing: 4, contact: 0.42, placedContact: 0.52,
  follow: { kick: 26, placed: 21, poke: 21, curl: 28, trivela: 27, blast: 30, knuckle: 23, dip: 29, skim: 27 },
  carry: { from: 0.79, pace: 0.8 },   // his kicking foot has landed in front of him: how fast his weight rolls over it
  // px in front of him: as he starts, and where his boot meets it in each strike (measured: footballer.py --track curl,R)
  ballAt: { start: 11, kick: 4, placed: 2, poke: 9, curl: 3, trivela: 6, blast: 4, knuckle: 6, dip: 4, skim: 2 },
  ballAtFar: { kick: 7, placed: 0, poke: 9, curl: 8, trivela: 4, blast: 6, knuckle: 7, dip: 7, skim: 4 },   // the same off the foot further from us
  nearPost: { angle: 0.42, wide: 45 },   // from this tight an angle (radians), aimed at the near post: no bend, square up and drive it
  // How the ball flies. dip: extra pull down from topspin. wobble: px either side of its line, and how often. land: where a
  // skidding shot hits the turf on its way to goal, and how high it is by the line.
  dip: { pull: 0.085, height: [14, 34] },
  knuckle: { wobble: 7, period: 19 },
  skim: { land: 0.55, height: [9, 24] },
  curl: 1.3,             // how much more an inside-foot shot bends than a plain one
  habit: { dip: [90, 330], blast: [60, 400], curl: [70, 330], knuckle: [130, 400], skim: [50, 300], trivela: [60, 260], placed: [0, 190] },   // how far out (px, from and to) a star goes for his own shot
  beats: { knuckle: 0.06, skim: 0.10 },   // extra chance of beating the keeper
};
// Your PASS button: tap = along the ground, tap twice = long ball, hold = bounce pass.
// First-time finishes. power and pace set the speed, height is where it crosses the line, wild and clean are how far it
// strays with bad and perfect timing, beats is the chance it beats an equally rated keeper when timed perfectly.
export const FINISH = {   // corner: how close to the post a pushed stick aims, as a share of the mouth
  header:   { power: 0.30, pace: 0.92, height: [4, 26],  corner: 0.31, wild: 2.6, clean: 0.9, beats: 0.16, call: 'HEADER!' },
  volley:   { power: 0.52, pace: 0.98, height: [6, 28],  corner: 0.32, wild: 4.2, clean: 0.9, beats: 0.26, call: 'VOLLEY!' },
  scissors: { power: 0.48, pace: 0.98, height: [8, 32],  corner: 0.31, wild: 4.6, clean: 1.1, beats: 0.30, call: 'OVERHEAD KICK!' },
  strike:   { power: 0.44, pace: 0.98, height: [3, 18],  corner: 0.32, wild: 3.4, clean: 0.9, beats: 0.14, call: 'FIRST TIME!' },
};
export const SHOT_INPUT = {
  tap: 0.25,         // let go before the bar is this full and it is a tap: tap again for a dink
  double: 11,        // frames to wait for the second tap
  sweet: [8, 28],    // press this many frames before meeting the ball for a clean strike
  late: 34,          // and this much earlier than that it is a scuff
  placed: 0.42,      // soft shots inside placedRange are side-footed into the corner
  placedRange: 130,
};
export const PASS_INPUT = {
  hold: 14,          // frames held before a pass becomes a bounce pass
  late: 20,          // a second tap still counts this many frames after the first
};

// ── FRIEND MATCHES (online.js, friend.js, server/) ────────────────────────────
export const ONLINE = {
  server:   'wss://naija-5s-server.onrender.com',   // the go-between (server/) on Render. Empty: the page is off. While developing, the one on this computer is used
  stun:     ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'],   // only used to find out how to reach each other directly
  wake:     90,      // seconds to keep knocking: a free server needs up to a minute to wake up
  rate:     30,      // pictures of the match sent per second
  delay:    [55, 300],   // ms the friend's screen runs behind, least and most. It settles on what the connection needs
  lost:     1600,    // ms of silence before both sides stop and wait
  giveUp:   12,      // seconds of waiting before the ways out are offered
  ready:    110,     // frames of GET READY after a pause or a drop
};

// Goal replays (frames of match time, 60 a second)
export const REPLAY = {
  keep: 340, before: 120, after: 50,       // how much is taped, and how much is shown before the strike and after the goal
  slow: 0.4, trick: 0.6, near: 140, far: 215,   // speed round the strike and during a skill; art pixels of height in view: on the player, then on the goal
  skillWithin: 200, skills: /^(chop|stepover|feint|roll|dragback)/,   // a skill by the scorer this soon before the strike is shown too
  wipe: 14,
};

export const MOVES = {
  stepover: { frames: 26, path: [[0, 8, 0], [0.62, 8, 0], [0.82, 9, -2], [1, 13, -3]] },        // jog at a defender, then ease off the stick
  feint:    { frames: 20, path: [[0, 7, 0], [0.4, 7, -1], [0.7, 8, -4], [1, 12, -3]] },         // turn sharply with a defender close
  roll:     { frames: 18, path: [[0, 7, 6], [0.5, 8, 1], [0.8, 7, -5], [1, 7, -5]] },           // turn sharply when nearly still
  dragback: { frames: 24, path: [[0, 11, 1], [0.26, 7, 1], [0.46, 1, 3], [0.68, -4, 3], [1, -11, 0]] },   // pull the stick right back
  knock:    { frames: 20, path: [[0, 7, 0], [0.35, 17, 0], [0.65, 19, 0], [1, 8, 0]] },         // start a sprint into open grass
  // SQUARE + X, Q or A on phones: towards the stick, or a cut across a defender. He shapes to shoot, then the foot meets the ball at `cut`.
  // kick: how hard it is cut (px a frame), drag: how fast the grass slows it. His body comes round during `turn`.
  // least, most, side: smallest and largest turn, and the turn when the stick is straight on (radians).
  // foot: where the drawn foot is at `cut`, px right of and above the ground point (footballer.py --track chop,R and chopL,L, picture 9)
  chop:     { frames: 34, cut: 0.44, kick: 3.1, drag: 0.1, turn: [0.54, 0.9], least: 1, most: 1.5, side: 1.3, path: [[0, 9, 1], [1, 9, 3]],
    foot: { R: { side: [7.2, -0.6], front: [-1.4, -1.6], back: [5.5, 4.9], dfront: [2.9, -1.5], dback: [10, 2.8] },
            L: { side: [10.3, 1.5], front: [5.5, -1.1], back: [-1.4, 5.4], dfront: [8.6, -0.1], dback: [6.1, 4.8] } } },
  names: { stepover: 'STEP-OVER!', feint: 'BODY FEINT!', roll: 'BALL ROLL!', dragback: 'DRAG BACK!', chop: 'CHOP!', knock: '' },
  show: { slow: 0.62, closeUp: 1.4 }, // SQUARE + X: the match runs this slowly while the skill plays, seen from closeUp x the normal size
  cooldown: 38, stamina: 4,
  skillBonus: 0.18, sweet: [16, 42],   // SQUARE + X with a defender this near: better odds of losing him
  spam: 0.5,                           // odds are cut by this when the last move was only just done
  foeRange: 56,        // px: how close a defender must be to be worth beating
  beatBase: 0.45,      // chance a move leaves that defender wrong-footed when ratings are level
  beatPerPoint: 0.04,  // per point of SPEED over their TACKLING
  beatFrames: 28,
  surge: 20,           // frames of extra push-off after a move
  ankles: 0.28,        // of the defenders beaten by the SKILL button, how many end up sitting down
  // Computer players size a defender up once, as he comes within `near` px, and either take him on or not.
  // chance: how often, at level confidence. ego: extra per point of it. shot: extra within `range` px of goal. again: frames before the same man is sized up again.
  bots: { near: 46, chance: 0.36, ego: 0.14, shot: 0.22, range: 230, again: 100, deep: 0.3, follow: 46, shoot: 7 },   // deep: share of that for defenders. follow, shoot: for this many frames after a chop he is this much keener to hit it
};

export const BALANCE = {
  // Kick-off line-up, px from the halfway line: forwards at `front`, defenders at `back`, the pass back goes `passBack` behind the ball
  kickoff: { front: 96, back: 330, spread: 1.12, circle: 84, passBack: 104, passSide: 16, pace: 4.6 },
  // ── What a player's 1-10 ratings do ───────────────────────────────────────
  // effect: [rating, value at 1, value at 10]. Straight line in between.
  ratings: {
    pace:       ['spd', 0.88, 1.14],  // × running speed, human and AI
    shotPower:  ['sho', 0.90, 1.14],  // × ball speed on a shot
    spread:     ['sho', 1.90, 0.45],  // × how far a shot can stray
    driveWidth: ['sho', 0.11, 0.22],  // width of the green long-shot strip (1 = the whole normal bar)
    barSpeed:   ['sho', 1.25, 0.75],  // × power bar speed (slower = easier to time)
    aiShot:     ['sho', 0.60, 1.06],  // × AI finishing power
    passError:  ['pas', 0.17, 0.015], // radians a pass can stray
    passPace:   ['pas', 0.92, 1.08],  // × ball speed on a pass
    passLead:   ['pas', 0, 1],        // how well a pass is played into a runner's path
    reach:      ['tac', 0.84, 1.20],  // × tackle range
    recovery:   ['tac', 1.25, 0.70],  // × time lost after a missed tackle
    stamina:    ['sta', -0.15, 0.30], // slower drain, faster recovery
    react:      ['gk', 27, 10],        // frames before a keeper moves for a shot (about 0.35 s to 0.15 s)
    diveSpeed:  ['gk', 2.5, 3.9],     // px per frame through the air
    diveReach:  ['gk', 32, 53],       // px from where he stands to his fingertips
    readError:  ['gk', 40, 7],        // px a keeper can misjudge a shot by
    strongHand: ['gk', 0.42, 0.97],   // chance a diving hand keeps the ball out instead of it going in off him
    hands:      ['gk', -0.18, 0.22],  // added to the chance of holding on to a shot
  },
  fireballRating: 8,                  // SHOOTING needed for the fireball

  // ── CPU difficulty multipliers ────────────────────────────────────────────
  // Multiply all AI shoot/pass/activate probabilities by this.
  // 1.0 = default. 1.5 = noticeably harder. 0.6 = easier.
  cpuAggressionScale:   1.2,

  // Multiply all skill cooldowns by this to space out skill use.
  // 1.0 = default. 2.0 = skills only every ~10s each.
  skillCooldownScale:   1.0,

  // ── Visual effects ────────────────────────────────────────────────────────
  trajectory: {
    steps:        36,    // number of arc preview simulation steps
    drawInterval:  2,    // draw a dot every N steps
    baseAlpha:    0.55,
    alphaDecay:   0.015,
    stepSize:     0.55,  // px advance per simulation tick
    gravity:      0.055, // vz decay per simulation tick
  },

  // ── PowerShot slow-motion ────────────────────────────────────────────────
  slowMo: {
    duration: 28,    // frames the effect lasts
    factor:   0.22,  // dt multiplier at peak slowness
  },

  // ── Callout animation ─────────────────────────────────────────────────────
  callout: {
    defaultDuration: 40,   // frames
    floatSpeed:      0.16, // px per frame upward drift
    scaleInFrames:    8,   // spring-in duration (frames)
    scaleOutStart:    0.7, // fraction of total duration to begin fade-out
    peakScale:        1.12,
  },

  // ── Particles ─────────────────────────────────────────────────────────────
  dust: {
    n: 4,          // particles per spawn
    maxLife: 28,   // frames before removal
    speed: { min: 0.4, max: 1.5 },
  },
  spark: {
    n: 8,
    maxLife: 28,
    speed: { min: 1.5, max: 4.5 },
    liftBias: -1.0,  // initial vy offset (sparks fly upward)
  },
  bounce: {
    maxLife: 17,
    speedScale: 0.4,
  },

  // ── Sprint trails ─────────────────────────────────────────────────────────
  trail: {
    spawnChance: 0.28,
    initialAlpha: 0.35,
    decayRate: 0.04,    // alpha removed per frame
  },

  // ── GK behaviour ─────────────────────────────────────────────────────────
  gk: {
    holdFrames:      42,    // a keeper looks up this long before giving the ball
    holdMax:        110,
    clear:     [40, 16],    // opponents this close (px) cannot touch the ball for this many frames after he releases it
    fireballBeats:  0.75,   // chance a fireball beats an equally rated keeper
    curveBeats:     0.32,   // same for a curve shot
    duelPerPoint:   0.05,   // per point of shooting above the keeper's reflexes
    shotSpeed:      2.2,    // a ball coming at goal faster than this is a shot
    shuffle:        1.25,   // side-step speed along the line, px per frame
    rush:           2.0,    // coming off the line for a loose ball
    arm:              22,   // px from the body to the fingertips at full stretch
    hand:             18,   // px of that the drawn hands cover; his body travels the rest
    lunge:            10,   // px past standing reach he covers with a long low step instead of a dive
    // Pictures of each dive: how far through them he is when he lands, frames to settle, frames to pull the ball in (or his arms)
    dives: { dive: [0.77, 9, 13], palm: [0.77, 9, 13], divelow: [0.62, 8, 13], smother: [0.66, 12, 0], lunge: [0.52, 18, 0] },
    standReach:       12,   // px either side he covers without diving
    cover:            22,   // px outside the posts he still goes for
    flinch:            2,   // frames before he can move at all
    lateShort:      0.55,   // reach lost when he had no time to react
    lateHands:      0.35,   // and the chance of holding it
    wrongWay:       0.30,   // a curl that beats him sends him the wrong way this often
    beatenDown:       16,   // extra frames on the floor after being beaten
    longBeats:      0.16,   // chance a computer long shot beats an equally rated keeper
    down: [30, 14],         // frames on the ground after a dive (weakest, best)
    holdStand:      1.20,   // chance of a clean catch standing up, before the shot's pace is taken off
    holdDive:       0.82,   // same when diving
    perPace:       0.072,   // taken off per px/frame of pace
    stretch:        0.45,   // taken off at full stretch
    out: [8, 26, 48],       // px off his line: ball close, ball far away, one against one
    palm:           0.65,   // of the high dives at full stretch, how many are one-handed
    charge:         0.55,   // chance an average keeper comes right out in a one against one
    smother:          22,   // px: how close an attacker must be for a dive at his feet
  },

  // Start of the second half, px and frames
  dropBall: { height: 30, wait: 46, wall: 74, mates: 40, fromGoal: 190, fromSide: 40 },

  // ── Feint / opponent reaction ─────────────────────────────────────────────
  feint: {
    radius:        44,   // px — opponents within this get feinted
    duration:      38,   // frames the debuff lasts
    speedMult:     0.48, // speed fraction while feinted
    shimmerAmp:     2,   // px side-wobble amplitude on feinted sprite
  },

  // ── Weather ───────────────────────────────────────────────────────────────
  weather: {
    cycleDuration: 1800,   // frames before switching rain ↔ snow (~30s at 60fps)
    rain: {
      streakCount:  55,
      speedY:       7.5,
      speedX:      -1.8,
      frictionMod: +0.007,
      bounceMod:   -0.08,
    },
    snow: {
      flakeCount:    80,
      speedYMin:     0.7,
      speedYMax:     1.8,
      driftAmp:      0.5,
      frictionMod:  +0.018,   // much more friction on snow
      bounceMod:    -0.14,    // very flat bounce on snow
      pileSpawnRate: 0.006,   // probability per frame a new pile seed appears
      pileMaxCount:   55,
      pileGrowRate:   0.012,  // radius growth per frame while snowing
    },
  },

  // ── Fair duels (same rules for human and CPU) ─────────────────────────────
  // Tackles are a roll, not a guarantee. Chance = base + rating difference
  // (tackler TACKLING vs carrier STAMINA) ± tiredness.
  duel: {
    baseChance:          0.45,
    fall:                0.6,   // of the players robbed, how many go down
    inMove:              0.15,  // harder to rob a player who is mid-move
    perCm:               0.004, // per cm of height over the other player
    airPerCm:            0.3,   // px of extra reach on a high ball per cm above 180
    perPoint:            0.05,  // per point of TACKLING above the carrier's STAMINA
    stealSkillBonus:     0.22,  // added when the steal skill is used
    tiredCarrierBonus:   0.20,  // carrier below stamina.fatigueBelow is easier to rob
    tiredTacklerPenalty: 0.20,  // exhausted tacklers miss more
    min: 0.15, max: 0.85,
    missCooldown:        60,    // frames before a tackler who missed can try again
    missSlowFrames:      30,    // frames a tackler stumbles after missing
    missSlowMult:        0.55,  // speed fraction while stumbling
    possessionGrace:     36,    // frames a player who just won the ball can't be tackled
  },

  // ── Passing (human and AI) ────────────────────────────────────────────────
  pass: {
    arrivalSpeed:      3.0,   // ball speed (px/frame) when it reaches the receiver
    minSpeed:          4.5,
    maxSpeed:          9.5,
    interceptSpeed:   1.1,   // px/frame an opponent is assumed to close in while the ball travels
    receiveBonus:        5,   // extra pickup radius for the intended receiver
    maxReceiveFrames:  200,   // receiver stops chasing after this long
    shieldEndSpeed:    2.2,   // charged shots can be picked up by outfield players below this speed
  },

  // ── CPU behaviour (applies to every AI player, both teams) ───────────────
  cpu: {
    // How far up the pitch each line may go, from halfway (minus = own half; 372 = the goal line).
    // Defenders leave midfield to the midfielders; forwards stay up the pitch.
    zones: { cb: [-372, -70], lb: [-372, -5], rb: [-372, -5], cm: [-225, 150], lcm: [-215, 210], rcm: [-215, 210], lw: [-95, 372], rw: [-95, 372], st: [-25, 372] },
    settle: [52, 64],         // frames a player keeps the ball before looking for a pass (midfielders, others)
    contain:           27,    // px a defender stands off the ball carrier before going in
    biteEvery: [38, 85],      // frames of standing off between challenges
    biteFrames:        26,
    dangerRange:      300,    // px from their own goal: defenders go in sooner
    markRange:        145,    // px: only pick up runners this close
    reactionDelay:     26,    // frames before AI presses a player who just got the ball
    teamChallengeGap:  50,    // frames between tackle attempts by the same AI team
    teamShotGap:      120,    // frames between shots by the same AI team (~2s)
    boxShootChance:  0.09,    // per-frame chance to shoot once in shooting position
    laneCheckDist:     70,    // px — defender in front within this distance = blocked lane
    blockedLaneMult: 0.25,    // shot chance multiplier when the lane is blocked
    sprintFrom:      1.15,    // only bursts at least this quick use up stamina
    maxChaseSpeed:   1.95,    // AI never outruns a sprinting human (MOVEMENT.sprint)
    starStrikerPowerShotChance: 0.06,  // per-frame, 3★ strikers in a hot zone
    fireballChance:   0.5,    // chance a 3★ power shot becomes a keeper-beating fireball
    // Everyone without the ball has a station in the formation. It moves with play, and he goes back to it when his job is done.
    // px along the pitch from halfway (minus = own half); `up` is how far up the pitch the ball is
    shape: {
      on: true,
      follow: 0.1, turn: 0.08,           // how quickly the stations follow the ball, and change between attack and defence
      att: { behind: 190, back: [-320, 40], ahead: 205, length: 370 },          // back line this far behind the ball, forwards this far ahead, never closer together than `length`
      def: { at: -140, slide: 0.42, back: [-370, -50], mid: 145, front: 345 }, // back line at `at` plus a share of the ball's place; midfield and forwards this far in front of it
      own: 0.35,                         // how much of the club's own formation shows in the stations
      cover: 0.35,                       // a neighbour out of place: the men beside him close this share of the gap
      leash: 95, mark: 110,              // px a marker follows a man from his station; how near his station a man must come to be picked up
      stray: 60, pull: 0.45,             // px a man may leave his station for free to offer a short pass, and what each px more costs
    },
    // How your own team moves when you have the ball.
    mates: {
      on: true,
      look: [8, 18], rest: 70,           // frames between looking for a run; rest after one (less for big egos)
      ahead: [60, 100, 140, 180, 220], across: [-90, -45, 0, 45, 90],   // px: gaps a runner considers
      minRun: 80, longest: 130,          // how good a gap must be to go; longest run in frames
      reach: 350, fromGoal: 42, thirdFrom: 90, midFrom: 40,   // px: furthest from the ball; stops short of the goal line; how far past halfway the ball must be for a third runner, and for a midfielder to go
      backsShow: true, tire: 0.35,       // full-backs offer a short pass too; what their sprints cost next to a defender pressing
      recover: 150,                      // frames after losing the ball in which they sprint back
      burst: 1.35,                       // never quicker than maxChaseSpeed
      forward: 0.6, behind: 60, shoulder: 300, roam: [[80, 0], [50, 60], [50, -60], [0, 75], [0, -75]],   // how much they prefer to be ahead of you; bonus for going past the last defender; how far ahead the striker waits; how far (px) the others look for a pocket
      giveAndGo: [6, 90],                // frames after a pass in which the passer runs on
      short: [78, 112],                  // px: how close the two nearest men offer themselves
    },
    // How the computer team you play against carries itself. No extra speed or skill, only braver choices.
    attitude: {
      bold: 1,                          // 0 switches the pride off
      takeOn: 1.7, moves: 1.5,          // confident players hold on to run at a lone defender, and try more skills
      closeIn: 100, patience: 0.25,     // with a clear run they wait until this near the goal line to shoot
      shoot: 0, range: 0, bite: 0.2,                   // more shots, from further (both tested: only wasted chances), and quicker into tackles
      perGoal: 0.4, late: 0.5, lateLevel: 0.45, lateFrom: 0.5,   // push: per goal behind, plus the clock over the last half
      shootPush: 0.4, rangePush: 0, bitePush: 0.45, linesUp: 120,   // at full push; linesUp = px each line steps up
    },
    comebackBoost:  false,    // true = AI gets stronger when losing by 3+ (rubber-banding)
  },

  // ── Stamina ───────────────────────────────────────────────────────────────
  // Sprinting/chasing and tackling drain it; easing off recovers it.
  stamina: {
    max:                100,
    regenPerFrame:      0.13,   // per dt=1 frame while not sprinting (~8/s)
    sprintDrain:        0.25,   // per frame while sprinting (~18/s → ~5s of full sprint)
    jogDrain:           0.055,   // per frame while an AI player jogs a long way (less with good stamina)
    chaseDrain:         0.18,   // per frame while an AI player runs above walking pace
    goalRest:            25,    // stamina everyone gets back after a goal
    tackleCost:          10,    // each tackle attempt
    minToActivate:       20,    // skill blocked below this threshold
    costs: {
      powerShot:  42,
      speedBoost: 20,   // initial cost on activation
      steal:      18,
      longShot:   34,
    },
    speedBoostDrainRate: 0.18,  // stamina lost per frame while speedBoost is active
    fatigueBelow:        28,    // below this stamina, player slows down
    fatigueMult:         0.82,  // speed fraction when fatigued
  },

  // ── Visual effects ("juice") ─────────────────────────────────────────────
  fx: {
    goalHitStop:      6,     // frames the action freezes when a goal goes in
    goalShake:        4.5,   // px camera shake on a goal
    fireballHitStop:  4,     // freeze frames when a fireball is struck
    fireballShake:    2.5,
    tackleShake:      1.2,
    postShake:        1.5,   // ball hitting the frame / boards hard
    confetti:         110,   // confetti pieces on a goal
    wearAlpha:        0.05,  // pitch wear per footstep (builds up over a match)
    puddleMax:        16,    // rain puddles on the pitch
    lightningChance:  0.0012,// per frame while raining
    weatherFadeFrames:150,   // rain/snow fade in after a weather change
  },

  // ── Goal proximity ────────────────────────────────────────────────────────
  goalProximity: {
    glowRange:     110,  // ball within this px of goal line triggers glow
    nearMissRange:  14,  // ball misses post within this many px → callout
  },
};
