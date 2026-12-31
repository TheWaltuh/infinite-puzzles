// Rebuilds js/data-words.js from the SCOWL lists.  npm i wordlist-english && node tools/build-words.js
const fs = require('fs'), path = require('path'), w = require('wordlist-english');
const tiers = (...t) => t.flatMap(n => [...w['english/' + n], ...(w['english/american/' + n] || [])]);
const bad = /^(arse|bitch|boob|crap|cunt|cock|damn|dick|dyke|fag|fart|fuck|gook|homo|kike|nazi|nigg|paki|penis|piss|poof|porn|prick|pussy|queer|rape|rapist|raping|semen|sex|shit|slut|spic|suicid|tits?$|titt|turd|twat|wank|whore|anal|anus|kill|murder|corpse|incest|genocid|coon|chink|retard|tranny|negro|orgasm|orgy|erotic|vagina|vulva|scrot|testic|rectum|nipple|bastard|bugger|bloody|bollock|dildo|lesb|spunk|molest|torture|hooker|pimp|cancer|tumou?r|heroin|cocaine)/;
const ok = x => /^[a-z]{4,7}$/.test(x) && !bad.test(x);
const uniq = a => [...new Set(a.filter(ok))].sort();
const common = uniq(tiers(10, 20)), all = uniq(tiers(10, 20, 35, 40, 50, 55, 60)), set = new Set(common);
fs.writeFileSync(path.join(__dirname, '../js/data-words.js'),
  `/* From SCOWL (see WORDS-LICENSE.txt), 4 to 7 letters. COMMON words appear in puzzles; EXTRA ones are also accepted. */\nG.COMMON="${common.join(' ')}";\nG.EXTRA="${all.filter(x => !set.has(x)).join(' ')}";\n`);
console.log(common.length, all.length);
