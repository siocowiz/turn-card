const native = window.TurnCardNative,
  decor = {
    'a-wild-venture': {
      color: '240 101 139',
      aspect: 0.6121076233183856,
      cover: '/covers/a-wild-venture.webp',
    },
    'aeons-end': { color: '240 115 101', aspect: 0.8312958435207825 },
    'alien-frontiers': {
      color: '240 116 52',
      aspect: 1.0294784580498866,
      cover: '/covers/alien-frontiers.webp',
    },
    apiary: { color: '240 162 101', aspect: 1.0 },
    arboretum: { color: '134 101 240', aspect: 0.7140077821011673, cover: '/covers/arboretum.webp' },
    'architects-of-the-west-kingdom': { color: '240 91 48', aspect: 1.0 },
    'bear-raid': { color: '240 204 94', aspect: 0.6305882352941177 },
    bohnanza: { color: '240 227 38', aspect: 0.6188235294117647 },
    'bomb-busters': {
      color: '240 101 104',
      aspect: 0.9917582417582418,
      cover: '/covers/bomb-busters.webp',
    },
    botswana: { color: '240 172 38', aspect: 0.7176470588235294 },
    'brass-birmingham': { color: '240 170 101', aspect: 1.0 },
    bus: { color: '64 176 240', aspect: 1.2878787878787878 },
    'cafe-baras': { color: '240 141 70', aspect: 0.6094117647058823 },
    'caper-europe': {
      color: '101 208 240',
      aspect: 1.002053388090349,
      cover: '/covers/caper-europe.webp',
    },
    cascadia: { color: '99 170 240', aspect: 1.0 },
    'castle-combo': {
      color: '101 199 240',
      aspect: 0.7245657568238213,
      cover: '/covers/castle-combo.webp',
    },
    chinatown: {},
    'citizens-of-the-spark': { color: '76 210 240', aspect: 0.6894117647058824 },
    'clank-catacombs': { color: '101 240 227', aspect: 1.0, cover: '/covers/clank-catacombs.webp' },
    'clans-of-caledonia': {
      color: '212 240 93',
      aspect: 1.3873517786561265,
      cover: '/covers/clans-of-caledonia.webp',
    },
    'codenames-philippine-edition': { color: '240 143 38', aspect: 0.6964705882352941 },
    'combo-creatures-the-quick-ones': {
      color: '38 209 240',
      aspect: 0.6900269541778976,
      cover: '/covers/combo-creatures-the-quick-ones.webp',
    },
    'combo-creatures-the-witty-ones': {
      color: '240 221 43',
      aspect: 0.6967213114754098,
      cover: '/covers/combo-creatures-the-witty-ones.webp',
    },
    concordia: { color: '240 97 112', aspect: 0.6933333333333334, cover: '/covers/concordia.webp' },
    'concordia-salsa': {
      color: '78 159 240',
      aspect: 0.7105263157894737,
      cover: '/covers/concordia-salsa.webp',
    },
    'creature-caravan': { color: '95 240 144', aspect: 1.0, cover: '/covers/creature-caravan.webp' },
    'critter-kitchen': {
      color: '101 240 225',
      aspect: 0.7601918465227818,
      cover: '/covers/critter-kitchen.webp',
    },
    cryptid: { color: '38 224 240', aspect: 0.7741176470588236 },
    'deep-sea-adventure-boost': {
      color: '42 237 240',
      aspect: 0.5737704918032787,
      cover: '/covers/deep-sea-adventure-boost.webp',
    },
    'dice-forge': { color: '234 101 240', aspect: 1.0, cover: '/covers/dice-forge.webp' },
    'dice-forge-rebellion': {
      color: '240 166 94',
      aspect: 0.4523281596452328,
      cover: '/covers/dice-forge-rebellion.webp',
    },
    'duel-for-cardia': {
      color: '101 133 240',
      aspect: 0.7402031930333817,
      cover: '/covers/duel-for-cardia.webp',
    },
    'el-grande': { color: '240 179 101', aspect: 1.0, cover: '/covers/el-grande.webp' },
    'eternal-decks': { color: '101 113 240', aspect: 1.0 },
    'five-tribes-the-djinns-of-naqala': {
      color: '71 162 240',
      aspect: 0.9958419958419958,
      cover: '/covers/five-tribes-the-djinns-of-naqala.webp',
    },
    'flamecraft-duals': { color: '240 148 94', aspect: 1.0, cover: '/covers/flamecraft-duals.webp' },
    'flip-7': { color: '38 240 229', aspect: 0.7157894736842105, cover: '/covers/flip-7.webp' },
    fliptoons: { color: '89 185 240', aspect: 0.6900212314225053, cover: '/covers/fliptoons.webp' },
    'fliptoons-season-2': {
      color: '240 134 88',
      aspect: 0.6949152542372882,
      cover: '/covers/fliptoons-season-2.webp',
    },
    gizmos: { color: '240 173 81', aspect: 0.8785529715762274 },
    'gloomhaven-buttons-bugs': {
      color: '240 120 56',
      aspect: 1.3761467889908257,
      cover: '/covers/gloomhaven-buttons-bugs.webp',
    },
    'gold-country': {
      color: '38 179 240',
      aspect: 0.6909492273730684,
      cover: '/covers/gold-country.webp',
    },
    'gwent-the-legendary-card-game': {
      color: '240 147 73',
      aspect: 0.8393939393939394,
      cover: '/covers/gwent-the-legendary-card-game.webp',
    },
    'hansa-teutonica': {
      color: '240 100 74',
      aspect: 0.7139303482587065,
      cover: '/covers/hansa-teutonica.webp',
    },
    harmonies: { color: '240 205 98', aspect: 1.0 },
    harvest: { color: '240 114 71', aspect: 1.0, cover: '/covers/harvest.webp' },
    'high-society': {
      color: '62 240 225',
      aspect: 0.7557251908396947,
      cover: '/covers/high-society.webp',
    },
    honeypot: { color: '240 113 46', aspect: 1.0, cover: '/covers/honeypot.webp' },
    iki: { color: '240 160 101', aspect: 1.0, cover: '/covers/iki.webp' },
    'in-the-hall-of-the-mountain-king': { color: '240 111 64', aspect: 1.0029498525073746 },
    'invincible-the-card-game': {
      color: '240 230 41',
      aspect: 0.7992957746478874,
      cover: '/covers/invincible-the-card-game.webp',
    },
    ito: { color: '240 186 101', aspect: 0.7290836653386454, cover: '/covers/ito.webp' },
    jaipur: { color: '240 111 58', aspect: 0.5683760683760684, cover: '/covers/jaipur.webp' },
    'keep-the-heroes-out-guild-masters-revenge': { color: '46 170 240', aspect: 1.0 },
    'keep-the-heroes-out-underground-market': { color: '240 142 90', aspect: 0.9714285714285714 },
    'kronologic-paris-1920': {
      color: '240 85 60',
      aspect: 0.649616368286445,
      cover: '/covers/kronologic-paris-1920.webp',
    },
    'kushi-express': { color: '240 123 38', aspect: 1.0 },
    'kushi-express-grandmaster': {
      color: '240 41 38',
      aspect: 0.5,
      cover: '/covers/kushi-express-grandmaster.webp',
    },
    'lords-of-waterdeep-scoundrels-of-skullport': {
      color: '240 130 101',
      aspect: 0.8145363408521303,
      cover: '/covers/lords-of-waterdeep-scoundrels-of-skullport.webp',
    },
    'lorenzo-il-magnifico': {
      color: '240 157 60',
      aspect: 0.7181467181467182,
      cover: '/covers/lorenzo-il-magnifico.webp',
    },
    'lost-cities': {
      color: '240 195 101',
      aspect: 0.8567708333333334,
      cover: '/covers/lost-cities.webp',
    },
    lure: { color: '98 240 214', aspect: 1.0, cover: '/covers/lure.webp' },
    'lure-deep-waters': {
      color: '38 188 240',
      aspect: 1.3333333333333333,
      cover: '/covers/lure-deep-waters.webp',
    },
    'magical-athlete': {
      color: '240 67 38',
      aspect: 1.4059405940594059,
      cover: '/covers/magical-athlete.webp',
    },
    'magical-athlete-second-wind': {
      color: '38 240 104',
      aspect: 1.3979933110367893,
      cover: '/covers/magical-athlete-second-wind.webp',
    },
    megaland: { color: '240 101 107', aspect: 1.0079787234042554, cover: '/covers/megaland.webp' },
    'misfit-heroes': {
      color: '240 124 59',
      aspect: 0.7626811594202898,
      cover: '/covers/misfit-heroes.webp',
    },
    'modern-art': { color: '101 148 240', aspect: 1.1929824561403508 },
    'monkey-palace': { color: '70 199 240', aspect: 1.0, cover: '/covers/monkey-palace.webp' },
    'moon-colony-bloodbath': {
      color: '240 93 86',
      aspect: 1.0,
      cover: '/covers/moon-colony-bloodbath.webp',
    },
    orleans: { color: '240 153 88', aspect: 0.7148217636022514, cover: '/covers/orleans.webp' },
    'orleans-invasion': {
      color: '57 174 240',
      aspect: 0.645748987854251,
      cover: '/covers/orleans-invasion.webp',
    },
    'orleans-trade-intrigue': {
      color: '240 173 85',
      aspect: 0.6875,
      cover: '/covers/orleans-trade-intrigue.webp',
    },
    'p-i': { color: '240 98 56', aspect: 0.7137404580152672, cover: '/covers/p-i.webp' },
    'pan-am-the-game': { color: '38 153 240', aspect: 1.0, cover: '/covers/pan-am-the-game.webp' },
    'parks-europe': {
      color: '177 240 101',
      aspect: 0.9920634920634921,
      cover: '/covers/parks-europe.webp',
    },
    patchwork: { color: '240 179 101', aspect: 1.0 },
    'peanuts-talent-show': {
      color: '240 62 68',
      aspect: 0.6805054151624549,
      cover: '/covers/peanuts-talent-show.webp',
    },
    pond: { color: '234 240 38', aspect: 1.02803738317757, cover: '/covers/pond.webp' },
    'project-l': { color: '62 208 240', aspect: 0.9548387096774194, cover: '/covers/project-l.webp' },
    'puerto-rico-1897': {
      color: '240 168 101',
      aspect: 0.7229437229437229,
      cover: '/covers/puerto-rico-1897.webp',
    },
    radlands: { color: '240 101 211', aspect: 0.5668016194331984, cover: '/covers/radlands.webp' },
    'res-arcana': { color: '240 148 82', aspect: 1.0 },
    'res-arcana-duo': { color: '240 130 64', aspect: 1.0 },
    'res-arcana-lux-et-tenebrae': { color: '240 167 101', aspect: 0.4988235294117647 },
    'rival-restaurants': { color: '240 96 77', aspect: 1.0, cover: '/covers/rival-restaurants.webp' },
    'robinson-crusoe-adventures-on-the-cursed-island': {
      color: '101 240 214',
      aspect: 1.0,
      cover: '/covers/robinson-crusoe-adventures-on-the-cursed-island.webp',
    },
    'sea-salt-paper': { color: '101 218 240', aspect: 0.725, cover: '/covers/sea-salt-paper.webp' },
    'shackleton-base-a-journey-to-the-moon': {
      color: '90 52 240',
      aspect: 1.0,
      cover: '/covers/shackleton-base-a-journey-to-the-moon.webp',
    },
    'shallow-sea': { color: '56 142 240', aspect: 1.0, cover: '/covers/shallow-sea.webp' },
    'sherlock-13': { color: '240 123 84', aspect: 1.0, cover: '/covers/sherlock-13.webp' },
    'sky-team': { color: '101 211 240', aspect: 0.6293859649122807, cover: '/covers/sky-team.webp' },
    'space-base': { color: '101 194 240', aspect: 1.0, cover: '/covers/space-base.webp' },
    'space-base-the-emergence-of-shy-pluto': {
      color: '38 161 240',
      aspect: 0.7365079365079366,
      cover: '/covers/space-base-the-emergence-of-shy-pluto.webp',
    },
    'splendor-duel': {
      color: '101 146 240',
      aspect: 0.6004366812227074,
      cover: '/covers/splendor-duel.webp',
    },
    'star-wars-the-deckbuilding-game': {
      color: '104 101 240',
      aspect: 0.7867647058823529,
      cover: '/covers/star-wars-the-deckbuilding-game.webp',
    },
    'star-wars-the-deckbuilding-game-mandalorian-faction-pack': {
      color: '101 209 240',
      aspect: 0.6398046398046398,
      cover: '/covers/star-wars-the-deckbuilding-game-mandalorian-faction-pack.webp',
    },
    'star-wars-the-deckbuilding-game-rebels-empire-reinforcements-expansion': {
      color: '150 101 240',
      aspect: 0.7881578947368421,
      cover: '/covers/star-wars-the-deckbuilding-game-rebels-empire-reinforcements-expansion.webp',
    },
    'stardew-valley-the-board-game': {
      color: '240 184 76',
      aspect: 1.0,
      cover: '/covers/stardew-valley-the-board-game.webp',
    },
    'steampunk-rally-fusion': {
      color: '240 146 98',
      aspect: 0.9980430528375733,
      cover: '/covers/steampunk-rally-fusion.webp',
    },
    'super-motherload': {
      color: '101 163 240',
      aspect: 0.9683377308707124,
      cover: '/covers/super-motherload.webp',
    },
    'survive-the-island': {
      color: '240 103 101',
      aspect: 1.0,
      cover: '/covers/survive-the-island.webp',
    },
    tacta: { color: '240 101 139', aspect: 0.7704081632653061, cover: '/covers/tacta.webp' },
    'the-crew-mission-deep-sea': {
      color: '38 209 240',
      aspect: 0.6980609418282548,
      cover: '/covers/the-crew-mission-deep-sea.webp',
    },
    'the-gang': { color: '240 111 76', aspect: 1.0, cover: '/covers/the-gang.webp' },
    'the-lord-of-the-rings-duel-for-middle-earth': {
      color: '240 150 62',
      aspect: 0.6108786610878661,
      cover: '/covers/the-lord-of-the-rings-duel-for-middle-earth.webp',
    },
    'the-lord-of-the-rings-fate-of-the-fellowship': { color: '240 94 66', aspect: 1.0 },
    'the-quest-for-el-dorado': { color: '240 189 54', aspect: 0.9315068493150684 },
    'the-search-for-lost-species': {
      color: '101 240 111',
      aspect: 1.0,
      cover: '/covers/the-search-for-lost-species.webp',
    },
    'the-search-for-planet-x': {
      color: '81 186 240',
      aspect: 1.0,
      cover: '/covers/the-search-for-planet-x.webp',
    },
    'the-white-castle': {
      color: '240 101 140',
      aspect: 0.7823275862068966,
      cover: '/covers/the-white-castle.webp',
    },
    'the-white-castle-matcha': {
      color: '240 86 52',
      aspect: 0.7685714285714286,
      cover: '/covers/the-white-castle-matcha.webp',
    },
    'tiny-epic-galaxies': {
      color: '240 67 73',
      aspect: 1.5050251256281406,
      cover: '/covers/tiny-epic-galaxies.webp',
    },
    'toy-battle': { color: '240 179 89', aspect: 1.0, cover: '/covers/toy-battle.webp' },
    'tulip-bubble': { color: '240 112 87', aspect: 1.0 },
    'valeria-card-kingdoms': {
      color: '101 215 240',
      aspect: 0.726890756302521,
      cover: '/covers/valeria-card-kingdoms.webp',
    },
    'wandering-towers': {
      color: '94 182 240',
      aspect: 0.6641025641025641,
      cover: '/covers/wandering-towers.webp',
    },
    'war-chest': { color: '240 164 101', aspect: 1.111587982832618, cover: '/covers/war-chest.webp' },
    'wingspan-pocket': { color: '101 181 240', aspect: 0.6875, cover: '/covers/wingspan-pocket.webp' },
    yokohama: { color: '101 182 240', aspect: 1.0, cover: '/covers/yokohama.webp' },
    zenith: { color: '240 143 101', aspect: 1.0059171597633136 },
  };
const icons = {
  minus:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M4 12H20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  book: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  diagonal:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M4 20L20 4M5 4H20V19" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  box: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22M8 4.3L17 9.2" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  cards:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M4 18L1 6L6 5M9 21L7 4L20 2L22 19Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  history:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 10A9 9 0 1 1 5 18M2 5V11H8M12 7V12L16 14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  clock:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 6V12L16 14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  pin: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 6L11 3L21 6V18L11 21L3 18ZM3 6L11 10L21 6M11 10V21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  back: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M20 12H4M11 5L4 12L11 19" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  swap: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M2 7H20L15 2M22 17H4L9 22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  plus: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M4 12H20M12 4V20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  shelf:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M2 20H22M3 16V4H7V16ZM10 16V4H13V16ZM19 16L16 5L19 4L22 15Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  stats:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M4 20V14M12 20V3M20 20V9" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  close:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M5 5L19 19M5 19L19 5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  grid: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  play: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M7 4L20 12L7 20Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  down: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M5 9L12 16L19 9" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  players:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M12 8A4 4 0 1 1 4 8A4 4 0 1 1 12 8M1 20Q2 14 8 14Q14 14 15 20M16 5Q22 8 16 12M17 15Q21 15 22 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  up: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M5 15L12 8L19 15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  flag: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M5 22V3Q9 1 13 4Q17 7 21 4V15Q17 18 13 15Q9 12 5 14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  check:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 12L9 18L21 5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  alert:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M12 3L22 21H2ZM12 10V14M12 17V17.1" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  more: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M5 12h.1M12 12h.1M19 12h.1" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  list: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 5H5M9 5H21M3 12H5M9 12H21M3 19H5M9 19H21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  backup:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 15V21H21V15M12 16V3M7 8L12 3L17 8" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  log: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 21L4 16L17 3Q18 2 19 3L21 5Q22 6 21 7L8 20ZM15 5L19 9" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  camera:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  settings:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 6H8M12 6H21M3 12H14M18 12H21M3 18H6M10 18H21M8 4H12V8H8ZM14 10H18V14H14ZM6 16H10V20H6Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  restore:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M3 15V21H21V15M12 3V16M7 11L12 16L17 11" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  next: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M4 12H20M13 5L20 12L13 19" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  right:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M9 5L16 12L9 19" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
  search:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g transform="translate(0.0 0.0) rotate(0) scale(1.0)"><path d="M17 17L22 22M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
};
const gameIndex = new Map(),
  guideIndex = new Map();
const $ = (s) => document.querySelector(s),
  byId = (id) => gameIndex.get(id),
  list = (s) => s.split(' ').map(byId).filter(Boolean);
const icon = (k) => icons[k],
  esc = (v) =>
    String(v ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
icons.star =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1 15 8 23 9 17 15 19 23 12 19 5 23 7 15 1 9 9 8Z"/></svg>';
icons.bookmark =
  '<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"><path d="M5 21V5Q5 3 7 3H17Q19 3 19 5V21L12 16Z"/></svg>';
icons.go =
  '<svg width="20" height="20" viewBox="0 0 24 24"><path d="M6 3L21 12L6 21Z" fill="currentColor"/></svg>';
