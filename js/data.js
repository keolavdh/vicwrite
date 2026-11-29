// VicWrite data: stroke guides, handwriting models, letter families, practice words.
// Stroke starts (green) and finishes (red) are in VIC Modern Cursive font units (1000/em, baseline 0),
// read from the Department of Education's Models A and B (CC BY, State of Victoria).
// Each stroke: [startX, startY, finishX, finishY, direction, isBar]. Bars run right-to-left for left-handers.
export const STROKES = {"a":[[432,394,506,128,"ccw"]],"b":[[215,777,446,406,"down"]],"c":[[363,367,344,126,"ccw"]],"d":[[454,407,566,125,"ccw"]],"e":[[153,187,357,151,"right"]],"f":[[369,777,54,-16,"ccw"],[50,443,275,516,"right",1]],"g":[[433,406,74,-321,"ccw"]],"h":[[241,780,461,118,"down"]],"i":[[187,389,285,115,"down"],[212,488,212,488,"dot"]],"j":[[304,363,8,-289,"down"],[320,474,320,474,"dot"]],"k":[[235,780,459,87,"down"]],"l":[[228,783,287,123,"down"]],"m":[[111,326,881,123,"ur"]],"n":[[114,351,600,137,"ur"]],"o":[[361,377,476,378,"ccw"]],"p":[[192,386,595,120,"down"]],"q":[[440,396,471,-175,"ccw"]],"r":[[81,376,411,391,"ur"]],"s":[[347,366,91,38,"ccw"]],"t":[[291,577,331,142,"down"],[125,376,362,421,"right",1]],"u":[[181,394,495,80,"down"]],"v":[[145,393,438,376,"down"]],"w":[[151,395,667,393,"down"]],"x":[[198,282,586,136,"ur"],[587,375,115,46,"dl"]],"y":[[173,396,67,-273,"down"]],"z":[[100,296,118,-243,"right"]],"0":[[345,378,376,359,"ccw"]],"1":[[320,389,234,13,"down"]],"2":[[206,311,405,13,"cw"]],"3":[[244,362,162,13,"cw"]],"4":[[331,400,466,216,"dl"],[342,297,291,17,"down"]],"5":[[264,385,129,37,"down"],[264,385,421,389,"right",1]],"6":[[317,389,209,167,"ccw"]],"7":[[166,391,185,9,"right"]],"8":[[378,369,382,354,"ccw"]],"9":[[417,393,309,12,"ccw"]],"A":[[551,779,104,21,"dl"],[551,779,755,23,"dr"],[288,331,667,348,"right",1]],"B":[[226,778,118,18,"down"],[226,778,118,18,"right"]],"C":[[538,785,626,126,"ccw"]],"D":[[179,791,75,29,"down"],[179,791,75,29,"right"]],"E":[[157,774,67,20,"down"],[157,774,407,784,"right",1],[109,407,360,398,"right",1],[62,39,321,22,"right",1]],"F":[[139,776,57,12,"down"],[139,776,424,783,"right",1],[101,424,337,400,"right",1]],"G":[[588,751,531,23,"ccw"]],"H":[[187,778,82,23,"down"],[615,782,490,22,"down"],[120,400,567,400,"right",1]],"I":[[199,784,85,18,"down"]],"J":[[613,780,78,46,"down"]],"K":[[242,770,114,22,"down"],[632,766,611,13,"dl"]],"L":[[197,782,429,15,"down"]],"M":[[375,787,116,24,"dl"],[375,787,1014,19,"dr"]],"N":[[169,781,94,21,"down"],[169,781,611,23,"dr"],[682,781,611,23,"down"]],"O":[[468,780,512,767,"ccw"]],"P":[[181,751,72,16,"down"],[181,751,174,405,"right"]],"Q":[[432,742,472,733,"ccw"],[399,80,554,-69,"dr"]],"R":[[217,756,88,14,"down"],[217,756,490,16,"right"]],"S":[[487,764,94,61,"ccw"]],"T":[[265,789,151,16,"down"],[0,789,474,789,"right",1]],"U":[[165,783,564,17,"down"]],"V":[[-7,786,649,787,"dr"]],"W":[[8,787,1154,779,"dr"]],"X":[[156,789,567,10,"dr"],[639,786,79,24,"dl"]],"Y":[[-4,786,598,784,"dr"],[292,306,288,20,"down"]],"Z":[[117,787,613,14,"right"]]};

// Advance widths (font units) used to centre letters.
export const ADV = {"a":614,"b":512,"c":464,"d":671,"e":467,"f":421,"g":495,"h":551,"i":395,"j":327,"k":570,"l":395,"m":993,"n":715,"o":562,"p":677,"q":541,"r":494,"s":435,"t":459,"u":621,"v":524,"w":765,"x":702,"y":518,"z":467,"0":554,"1":554,"2":554,"3":554,"4":554,"5":554,"6":554,"7":554,"8":554,"9":554,"A":867,"B":647,"C":710,"D":727,"E":466,"F":484,"G":695,"H":699,"I":284,"J":692,"K":742,"L":522,"M":1131,"N":776,"O":776,"P":598,"Q":733,"R":618,"S":583,"T":539,"U":777,"V":641,"W":1162,"X":719,"Y":658,"Z":712};

export const MODELS = {
  A: { code: 'A', name: 'Unjoined, right-handed, single lines', short: 'Right-hand · lines', left: false, thirds: false, joined: false },
  B: { code: 'B', name: 'Unjoined, left-handed, single lines', short: 'Left-hand · lines', left: true, thirds: false, joined: false },
  C: { code: 'C', name: 'Unjoined, right-handed, dotted thirds', short: 'Right-hand · thirds', left: false, thirds: true, joined: false },
  D: { code: 'D', name: 'Unjoined, left-handed, dotted thirds', short: 'Left-hand · thirds', left: true, thirds: true, joined: false },
  E: { code: 'E', name: 'Joined', short: 'Joined', left: false, thirds: true, joined: true },
  F: { code: 'F', name: 'Joined, using speed loops', short: 'Speed loops', left: false, thirds: true, joined: true }
};

export const SETS = {
  lower: { label: 'abc', groups: [
    { name: 'Down letters', letters: 'iltjuy' },
    { name: 'Round letters', letters: 'cadogqesf' },
    { name: 'Tunnel letters', letters: 'nmhrbpk' },
    { name: 'Zig-zag letters', letters: 'vwxz' }
  ] },
  upper: { label: 'ABC', groups: [{ name: 'Capitals', letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' }] },
  num: { label: '123', groups: [{ name: 'Numbers', letters: '0123456789' }] }
};

export const VERB = {
  down: 'go straight down', ccw: 'go up and over to the left, round', cw: 'go up and over to the right, round',
  right: 'go across to the right', left: 'go across to the left', dl: 'slide down to the left',
  dr: 'slide down to the right', ur: 'go up and over to the right', dot: 'add the dot'
};

// Short, decodable practice words. Phrases are kept short so they fit the writing lines.
export const WORDS = [
  'a cat', 'a dog', 'a big hat', 'in the sun', 'a red hen', 'up the hill', 'six pigs', 'a fox', 'jump',
  'a wet frog', 'yes', 'a kid', 'zip it', 'a cup', 'quiz', 'look at me', 'go dad go', 'a good dog',
  'my mum', 'I can run', 'the van', 'a box', 'we sing', 'a black bat', 'help me', 'quick', 'a yak',
  'the zoo', 'the moon', 'a fish', 'let us play', 'a web', 'a log', 'very wet', 'hop on top'
];
export const NAMES = {
  A: 'Ava', B: 'Ben', C: 'Cara', D: 'Dev', E: 'Eli', F: 'Finn', G: 'Gus', H: 'Hana', I: 'Isla', J: 'Jack',
  K: 'Kai', L: 'Leo', M: 'Mia', N: 'Noah', O: 'Ollie', P: 'Pia', Q: 'Quinn', R: 'Ruby', S: 'Sam', T: 'Tom',
  U: 'Uma', V: 'Vic', W: 'Will', X: 'Xavi', Y: 'Yuki', Z: 'Zara'
};
export const NUMBER_LINES = ['1 2 3 4 5', '6 7 8 9 0', '10 20 30', '12 34 56', '7 8 9'];
