// config.js — every fixed number and name the soccer game uses.
// One place for the pitch size, the teams, the match length and the tuning
// knobs, so the other files read values instead of inventing them.

export const PITCH = {
  width: 960,
  height: 600,
  margin: 46, // grass apron around the marked pitch, inside the stands
  goalMouth: 150, // height of the opening in each goal line
  goalDepth: 30, // how far the net sticks out behind the line
};

export const MATCH = {
  lengthSeconds: 120, // a full match lasts two real minutes
  playersPerTeam: 5, // goalkeeper + 2 defenders + 2 forwards
  kickoffCountdown: 1.2, // seconds the whistle waits after a kickoff reset
  goalCelebration: 3.0, // seconds the GOAL banner stays up
};

export const TEAMS = [
  {
    id: 0,
    name: 'Ember Coast Rovers',
    short: 'ROVERS',
    shirt: '#e0392f',
    shorts: '#ffffff',
    socks: '#e0392f',
    trim: '#ffd23e',
    attacksRight: true,
  },
  {
    id: 1,
    name: 'North Pier Athletic',
    short: 'PIER',
    shirt: '#1789a8',
    shorts: '#0d2b3d',
    socks: '#1789a8',
    trim: '#9be8ff',
    attacksRight: false,
  },
];

// Where each shirt lines up for a kickoff, in pitch coordinates.
// Home attacks to the right, away to the left; the formation is mirrored.
export const FORMATION = [
  { role: 'GK', x: 0.05, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.28 },
  { role: 'DF', x: 0.24, y: 0.72 },
  { role: 'FW', x: 0.44, y: 0.34 },
  { role: 'FW', x: 0.44, y: 0.66 },
];

export const TUNING = {
  walkSpeed: 168, // pixels per second, a fresh player jogging
  sprintMultiplier: 1.55,
  staminaDrain: 26, // per second while sprinting
  staminaRegen: 13, // per second while not sprinting
  exhaustedSpeed: 0.72, // multiplier while stamina is empty
  ballFriction: 0.42, // fraction of ball speed lost per second
  ballMaxSpeed: 780,
  dribblePush: 26, // nudge the ball gets each frame it touches a foot
  passSpeed: 430,
  shotSpeed: 660,
  shotLift: 260, // upward speed of a driven shot, for the chip arc
  tackleRange: 30,
  tackleCooldown: 0.9,
  keeperReach: 34,
  receiveRadius: 20, // a pass slows into a teammate inside this range
  aiThinkEvery: 0.12, // seconds between AI decisions
};

export const COLOURS = {
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: 'rgba(255,255,255,0.92)',
  stand: '#20262e',
  standRoof: '#2c343f',
  hud: '#101820',
  hudAccent: '#ffd23e',
  ball: '#f5f5f0',
};
