// Why each pair in src/sim/counter-map-golem.ts leans as it does (ADR 0098, 0105): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const GOLEM_REASONS: Readonly<Record<string, string>> = {
  'golem|brawler':
    'Stone cuts a head-on Brawler bump of 26 to 21, so it takes four to the Golem’s three.',
  'golem|magnet':
    'The Magnet’s pull brings on head-on bumps, and stone cuts its 25 to 21 on the Golem.',
  'golem|battery':
    'The Golem only bumps, which the Battery never stores, and stone cuts its bump to 20.',
  'golem|jouster':
    'Stone cuts a head-on Jouster lance from 33 to 24, under the Golem’s own bump of 25.',
  'golem|tortoise':
    'The Tortoise’s shell takes just 3 off a Golem bump of 25, and its own bump is only 21.',
  'golem|mirage':
    'The Golem has no shot for the Mirage’s copy to draw, and stone cuts a Mirage bump to 20.',
  'golem|balloon':
    'Stone cuts a Balloon bump to 20, but the Balloon’s 76 health takes four Golem bumps.',
  'golem|storm':
    'Stone cuts the Storm’s lightning from 42 to 28 on the Golem, but it strikes between bumps.',
  'golem|hydra': 'Golem bumps grow the Hydra heads, but stone breaks each bigger bite it grows.',
  'golem|titan': 'Stone cuts the grown Titan’s bumps, but its 78 health takes four Golem bumps.',
  'golem|vampire':
    'Two Golem bumps take the Vampire’s 37 health, but it heals off every bump it lands.',
  'golem|berserker':
    'The Golem’s 25 bump outhits the Berserker’s 18, but the Berserker has 88 health to 69.',
  'golem|bomber':
    'Stone cuts a Bomber blast from 28 to 22, but bombs still hit the Golem between bumps.',
  'golem|slime':
    'Stone cuts a Slime bump to 20, but the Golem must finish both of the Slime’s halves.',
  'golem|necromancer':
    'The Necromancer’s skull bites of 11 land whole on the Golem, but its own bump is only 14.',
  'golem|chrono':
    'The Chrono never rewinds the Golem’s bumps, and stone takes just 2 off a Chrono bump.',
  'golem|spartan':
    'The Spartan’s shield halves Golem bumps, and stone cuts its spear from 28 to 22.',
  'golem|hunter':
    'Snares hold the slow Golem for Hunter bumps of up to 54, but stone breaks them to 32.',
  'golem|ra':
    'Stone cuts Ra’s flare from 38 to 26, but Ra flares again whenever the Golem leaves it be.',
  'golem|speedster':
    'The Speedster’s bump and rush land on the Golem as two hits, each under stone’s 18.',
  'golem|ghost':
    'The phased Ghost’s passing hits of 12 land whole, but it is solid for most Golem bumps.',
  'golem|inferno':
    'The Inferno’s burns of 3 land whole on the Golem’s stone, but its own bump is only 7.',
  'golem|spider': 'A Spider bump of 18 lands whole on stone, but the Golem’s own bump hits for 25.',
  'golem|hex':
    'The Hex’s 15 bump and 19 curse land nearly whole on stone, 33 to a Golem bump of 25.',
  'golem|boomerang':
    'The Boomerang’s throw hits the Golem for 7 out and back, far under stone’s cap of 18.',
  'golem|sniper':
    'Stone takes just 2 off a Sniper shot, and the Sniper’s 78 health takes four Golem bumps.',
  'golem|banshee': 'The Banshee’s wail is unblockable: all 33 land through the Golem’s stone.',
  'golem|frost':
    'Each Frost bump slows the slow Golem, and the Frost’s 83 health takes four bumps.',
  'golem|quake':
    'The Quake’s shockwaves of 7 and bump of 15 land whole on the Golem, under its cap of 18.',
  'golem|venom':
    'The Venom’s poison lands in hits of 5, far under the 18 the Golem’s stone breaks.',
  'golem|mole':
    'The Mole’s burst of 12 lands whole on stone, and Golem bumps pass over it under ground.',
  'golem|bloom': 'The Bloom’s 52 health is just past two Golem bumps, and it regrows between them.',
  'golem|archer':
    'The Archer’s arrows of 11 land whole on stone, and the slow Golem seldom catches it.',
  'golem|poseidon':
    'Poseidon’s waves dash the Golem into the wall for 14, a hit stone lets through whole.',
  'golem|kraken':
    'The Kraken holds the Golem and crushes it for 12, under the 18 that stone breaks.',
  'golem|thorns':
    'The Thorns’ 18 bump lands whole on the Golem’s stone, and each Golem bump sends 9 back.',
};
