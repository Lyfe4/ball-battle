// Why each pair in src/sim/counter-map-pirate.ts leans as it does (ADR 0098, 0105): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const PIRATE_REASONS: Readonly<Record<string, string>> = {
  'pirate|vampire':
    'A 30 Pirate cannonball takes most of the Vampire’s 37, and it heals only off bumps.',
  'pirate|balloon': 'Shots hit the Balloon harder: each Pirate cannonball lands for 42, not 30.',
  'pirate|spider':
    'The Spider’s webs nip the Pirate for 3; a cannonball takes 30 of the Spider’s 71.',
  'pirate|tortoise':
    'The Tortoise’s shell takes just 3 off a 30 Pirate cannonball, which still lands 27.',
  'pirate|inferno':
    'The Inferno’s fire burns slowly and its bump is 7; a Pirate cannonball takes 30 at once.',
  'pirate|spartan':
    'The Spartan has 45 health; its shield halves some Pirate cannonballs, but most land whole.',
  'pirate|brawler':
    'The Brawler only bumps, if harder; the Pirate adds a 30 cannonball to its bumps.',
  'pirate|thorns': 'Thorns’ spikes answer only bumps; a 30 Pirate cannonball sets off none.',
  'pirate|boomerang':
    'The Boomerang’s bump is light and its health 52; two Pirate cannonballs sink it.',
  'pirate|jouster':
    'The Jouster’s lance comes head-on, where the Pirate never fires; alongside, it is shot.',
  'pirate|archer': 'Arrows chip the Pirate often; one cannonball takes 30 of the Archer’s 47.',
  'pirate|poseidon':
    'Poseidon’s waves dash the Pirate into walls; each cannonball costs Poseidon 30 of 61.',
  'pirate|venom':
    'The Venom’s poison ticks on the tough Pirate; its cannonballs hit back for 30 each.',
  'pirate|frost':
    'The Frost’s bumps slow the Pirate and hit for 22; its 83 health soaks the cannonballs.',
  'pirate|hunter':
    'The Hunter’s bump lands a bit harder on the slow Pirate; cannonballs answer for 30.',
  'pirate|berserker':
    'A Pirate cannonball stores the Berserker just one rage, and its 88 health takes several.',
  'pirate|battery':
    'The Battery never stores a shot, so Pirate cannonballs land whole; its bump hits back.',
  'pirate|magnet':
    'The Magnet’s pulls bring the Pirate into its 25 bump; a cannonball answers for 30.',
  'pirate|sniper':
    'The Sniper’s 22 shots reach the Pirate anywhere; up close, cannonballs answer for 30.',
  'pirate|titan':
    'The grown Titan is a big target for the Pirate’s cannonballs, but its bump grows with it.',
  'pirate|hex': 'The Hex’s curse bursts for 18 of the Pirate’s 68; a cannonball hits back for 30.',
  'pirate|kraken':
    'The Kraken’s grip crushes the Pirate for 12; a cannonball takes 30 of the Kraken’s 62.',
  'pirate|banshee':
    'The Banshee’s 33 wail lands whole on the Pirate; a cannonball takes 30 of its 56.',
  'pirate|quake':
    'Quake shockwaves chip the Pirate near walls; a cannonball takes 30 of the Quake’s 70.',
  'pirate|bloom':
    'The Bloom regrows during the Pirate’s 7 s reload, but a cannonball takes 30 of its 52.',
  'pirate|bomber':
    'The Bomber’s bombs blast the Pirate for 28; its cannonballs hit the Bomber for 30.',
  'pirate|speedster':
    'Wall bounces add up to 10 to the Speedster’s bump; the Pirate’s cannonballs hit 30.',
  'pirate|hydra':
    'Each Pirate cannonball costs the Hydra 30 but grows it a head: 5 more on its bump.',
  'pirate|storm':
    'The Storm’s lightning hits the Pirate for 42; its cannonballs hit back for 30 each.',
  'pirate|ra': 'Ra’s 5.5 s charge fits inside the Pirate’s 7 s reload; a cannonball resets it.',
  'pirate|mole':
    'Cannonballs pass over the tunnelling Mole, and it bursts up beside the Pirate for 12.',
  'pirate|golem':
    'The Golem’s stone breaks a 30 cannonball to about 23; the Pirate’s 14 bump lands whole.',
  'pirate|ghost':
    'Pirate cannonballs pass through the phased Ghost; solid, it takes 30 like any ball.',
  'pirate|necromancer':
    'The Necromancer’s skull bites the Pirate for 11 and draws its broadsides when nearer.',
  'pirate|trickster': 'A full-ring Trickster turns a cannonball back: the Pirate takes its own 30.',
  'pirate|slime':
    'The Slime bumps for 24 to the Pirate’s 14; a cannonball splits it, then finds one half.',
  'pirate|chrono':
    'The Chrono rewinds most cannonballs, and its 22 bump outweighs the Pirate’s 14.',
  'pirate|mirage':
    'Broadsides go for the Mirage’s copy, and its 23.5 bump outweighs the Pirate’s 14.',
};
