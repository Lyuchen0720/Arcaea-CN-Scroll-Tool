// 共用计算放在现有热更新脚本中，离线使用无需额外请求。
var ArcPTT = (function(){
  // ArcHelper 7.3.1, Aziteee/ArcHelper app/src/main/assets/arc_charts.json
  // blob 17b4dfdaa25f3f9341fe5f20b6be8c8f063380e6。国际服参考值，非国服实测。
  const reference = {
    "sayonarahatsukoi": {"PST":1.5,"PRS":4.5,"FTR":7,"ETR":8.5},
    "lostcivilization": {"PST":4,"PRS":7,"FTR":9.2,"BYD":9.8},
    "goodtek": {"PST":4,"PRS":6.5,"FTR":9.3,"BYD":9.8},
    "viyella": {"PST":3.5,"PRS":6,"FTR":8.7},
    "rise": {"PST":2.5,"PRS":4,"FTR":7.8},
    "lucifer": {"PST":3.5,"PRS":5.5,"FTR":8.2},
    "fairytale": {"PST":1,"PRS":3.5,"FTR":7,"BYD":9.5},
    "hearditsaid": {"PST":3.5,"PRS":6,"FTR":8.1},
    "babaroque": {"PST":3,"PRS":6.5,"FTR":8.5},
    "memoryfactory": {"PST":2.5,"PRS":5.5,"FTR":8.9},
    "snowwhite": {"PST":2.5,"PRS":5,"FTR":8.4,"BYD":9.7},
    "relentless": {"PST":4.5,"PRS":6.5,"FTR":8},
    "shadesoflight": {"PST":3,"PRS":6,"FTR":8.3,"BYD":9.1},
    "vexaria": {"PST":2.5,"PRS":5,"FTR":7,"BYD":9},
    "essenceoftwilight": {"PST":4.5,"PRS":7,"FTR":9.1},
    "qualia": {"PST":4.5,"PRS":7,"FTR":9.1,"BYD":9.8},
    "pragmatism": {"PST":4.5,"PRS":8.6,"FTR":10.1,"BYD":11.2},
    "sheriruth": {"PST":5.5,"PRS":7.5,"FTR":10},
    "lumia": {"PST":2.5,"PRS":5.5,"FTR":8.4,"BYD":9.5},
    "dement": {"PST":3.5,"PRS":6,"FTR":7.8,"BYD":9.9},
    "dandelion": {"PST":2.5,"PRS":6,"FTR":8.5},
    "anokumene": {"PST":2.5,"PRS":6.5,"FTR":9.2,"BYD":9.9},
    "infinityheaven": {"PST":1.5,"PRS":5.5,"FTR":7.8,"BYD":9.6},
    "partyvinyl": {"PST":4,"PRS":7.8,"FTR":9.4,"BYD":10.3},
    "flashback": {"PST":2,"PRS":5,"FTR":8.9},
    "flyburg": {"PST":3,"PRS":6,"FTR":9},
    "nirvluce": {"PST":2.5,"PRS":7,"FTR":10.2},
    "paradise": {"PST":1,"PRS":4,"FTR":7.8},
    "brandnewworld": {"PST":2,"PRS":4,"FTR":7.8},
    "dataerror": {"PST":3,"PRS":7,"FTR":9.5},
    "crosssoul": {"PST":4,"PRS":7,"FTR":9.4},
    "yourvoiceso": {"PST":3.5,"PRS":6.5,"FTR":9.4},
    "chronostasis": {"PST":3.5,"PRS":7.5,"FTR":8.9},
    "kanagawa": {"PST":1,"PRS":5.5,"FTR":9,"BYD":9.8},
    "moonlightofsandcastle": {"PST":1.5,"PRS":5,"FTR":7.8},
    "reconstruction": {"PST":2.5,"PRS":6,"FTR":8.4},
    "evoltex": {"PST":2,"PRS":7,"FTR":8.9},
    "oracle": {"PST":3,"PRS":5.5,"FTR":9.3},
    "aterlbus": {"PST":4,"PRS":7.5,"FTR":10.2},
    "clotho": {"PST":2,"PRS":5,"FTR":7.8,"ETR":8.8},
    "impurebird": {"PST":2,"PRS":5.5,"FTR":9.4},
    "ignotus": {"PST":3.5,"PRS":6.5,"FTR":9.3,"BYD":9.9},
    "lethaeus": {"PST":3.5,"PRS":6.5,"FTR":9.7},
    "romancewars": {"PST":1,"PRS":4,"FTR":7.8},
    "blossoms": {"PST":1,"PRS":4,"FTR":7},
    "moonheart": {"PST":2.5,"PRS":5.5,"FTR":8.4,"BYD":9.7},
    "genesis": {"PST":2,"PRS":5.5,"FTR":8.2},
    "harutopia": {"PST":1,"PRS":4.5,"FTR":8.5},
    "auxesia": {"PST":3.5,"PRS":6.5,"FTR":9.3},
    "rabbitintheblackroom": {"PST":2.5,"PRS":5.5,"FTR":8.4},
    "modelista": {"PST":3.5,"PRS":7.5,"FTR":9.9},
    "soundwitch": {"PST":3.5,"PRS":6.5,"FTR":9.8},
    "trappola": {"PST":3,"PRS":6,"FTR":9.9,"BYD":10.6},
    "iconoclast": {"PST":4,"PRS":7,"FTR":9.1},
    "conflict": {"PST":4.5,"PRS":7.5,"FTR":10.2},
    "axiumcrisis": {"PST":5.5,"PRS":8.5,"FTR":10.6,"BYD":11.3},
    "grievouslady": {"PST":6.5,"PRS":9.3,"FTR":11.1},
    "dreaminattraction": {"PST":4.5,"PRS":7,"FTR":9.4},
    "redandblue": {"PST":4,"PRS":7.8,"FTR":9.4,"BYD":10.2},
    "onelastdrive": {"PST":2.5,"PRS":5.5,"FTR":8.2},
    "surrender": {"PST":3,"PRS":6.5,"FTR":8.8},
    "yozakurafubuki": {"PST":4.5,"PRS":7,"FTR":9.4},
    "cyanine": {"PST":4,"PRS":7.8,"FTR":10.6},
    "dreamgoeson": {"PST":1.5,"PRS":5,"FTR":7.8},
    "journey": {"PST":3,"PRS":6,"FTR":9.1},
    "specta": {"PST":3.5,"PRS":6.5,"FTR":9.4},
    "quon": {"PST":4,"PRS":6.5,"FTR":9.6},
    "syro": {"PST":3.5,"PRS":6.5,"FTR":9.3},
    "reinvent": {"PST":2.5,"PRS":6.5,"FTR":8.5},
    "silentrush": {"PST":2.5,"PRS":5,"FTR":8.6},
    "singularity": {"PST":4.5,"PRS":7.8,"FTR":10.5,"BYD":10.4},
    "memoryforest": {"PST":3.5,"PRS":6,"FTR":9.8},
    "strongholds": {"PST":2.5,"PRS":5,"FTR":9.2},
    "nexttoyou": {"PST":4.5,"PRS":7,"FTR":8.8,"BYD":9.6},
    "metallicpunisher": {"PST":3,"PRS":7,"FTR":10.3},
    "blaster": {"PST":4,"PRS":7,"FTR":9.3},
    "guardina": {"PST":4,"PRS":8,"FTR":10.4},
    "carminescythe": {"PST":4,"PRS":7.8,"FTR":9.6},
    "bethere": {"PST":4,"PRS":7.5,"FTR":9.4,"BYD":10.5},
    "cyberneciacatharsis": {"PST":4,"PRS":7,"FTR":9.5,"BYD":9.8},
    "callmyname": {"PST":3.5,"PRS":6,"FTR":8.7},
    "inkarusi": {"PST":2,"PRS":4,"FTR":7.8,"BYD":9.4},
    "mazenine": {"PST":3,"PRS":3.5,"FTR":8.9},
    "themessage": {"PST":3,"PRS":6.5,"FTR":9.7},
    "sulfur": {"PST":4,"PRS":6,"FTR":9.7},
    "halcyon": {"PST":5.5,"PRS":8.2,"FTR":10.5},
    "etherstrike": {"PST":5.5,"PRS":8.3,"FTR":10.3},
    "fractureray": {"PST":6,"PRS":9.5,"FTR":11.1},
    "suomi": {"PST":2,"PRS":5,"FTR":7.8,"ETR":8.9},
    "bookmaker": {"PST":4.5,"PRS":6.5,"FTR":8.3,"BYD":10},
    "darakunosono": {"PST":2,"PRS":7,"FTR":9.5},
    "dropdead": {"PST":1.5,"PRS":9.5,"FTR":9.1,"BYD":10.5},
    "fallensquare": {"PST":3,"PRS":7.5,"FTR":9.7},
    "nhelv": {"PST":3,"PRS":6.5,"FTR":9.9,"BYD":10.9},
    "espebranch": {"PST":3.5,"PRS":6,"FTR":9.6},
    "purgatorium": {"PST":2.5,"PRS":6,"FTR":8.4,"BYD":9.6},
    "hikari": {"PST":2.5,"PRS":6,"FTR":8.1},
    "stager": {"PST":3,"PRS":6.5,"FTR":9.5},
    "hallofmirrors": {"PST":3,"PRS":5.5,"FTR":8.2},
    "linearaccelerator": {"PST":2.5,"PRS":6.5,"FTR":9.8},
    "tiferet": {"PST":4.5,"PRS":7.8,"FTR":10.3},
    "alexandrite": {"PST":4.5,"PRS":7.5,"FTR":10},
    "rugie": {"PST":3,"PRS":6,"FTR":9.2},
    "astraltale": {"PST":4.5,"PRS":7,"FTR":9.6},
    "phantasia": {"PST":4,"PRS":5.5,"FTR":9.2},
    "empireofwinter": {"PST":3.5,"PRS":6.5,"FTR":9.1},
    "merlin": {"PST":3,"PRS":5.5,"FTR":8.9,"BYD":9.4},
    "dxfullmetal": {"PST":3,"PRS":6,"FTR":9.7},
    "omakeno": {"PST":3,"PRS":6.5,"FTR":9.5,"BYD":10.3},
    "scarletlance": {"PST":4,"PRS":7,"FTR":10},
    "ouroboros": {"PST":4.5,"PRS":7.5,"FTR":10.7},
    "libertas": {"PST":3.5,"PRS":5.5,"FTR":9.2,"BYD":10.5},
    "solitarydream": {"PST":4,"PRS":7,"FTR":8.8},
    "antithese": {"PST":2,"PRS":5,"FTR":8.8,"BYD":9.6},
    "corruption": {"PST":3,"PRS":6.5,"FTR":9.8},
    "blackterritory": {"PST":3,"PRS":7.5,"FTR":9.8},
    "viciousheroism": {"PST":4,"PRS":7.5,"FTR":10,"BYD":11.2},
    "cyaegha": {"PST":5.5,"PRS":8.4,"FTR":10.7},
    "revixy": {"PST":3,"PRS":7,"FTR":9.1},
    "grimheart": {"PST":2.5,"PRS":5,"FTR":8.7},
    "vector": {"PST":3,"PRS":7,"FTR":9.4},
    "supernova": {"PST":3,"PRS":6,"FTR":9.7},
    "dottodot": {"PST":3,"PRS":6,"FTR":8.3},
    "garakuta": {"PST":4.5,"PRS":6.5,"FTR":10.4},
    "ikazuchi": {"PST":3.5,"PRS":7.5,"FTR":10.3},
    "worldvanquisher": {"PST":2.5,"PRS":5.5,"FTR":10.7},
    "dreadnought": {"PST":4,"PRS":7,"FTR":9.7},
    "particlearts": {},
    "vindication": {"PST":4,"PRS":6.5,"FTR":9.6},
    "heavensdoor": {"PST":4.5,"PRS":7.5,"FTR":9.9,"BYD":10.8},
    "ringedgenesis": {"PST":5.5,"PRS":8.4,"FTR":10.8},
    "chelsea": {"PST":3,"PRS":6,"FTR":8.9},
    "aiueoon": {"PST":3.5,"PRS":6.5,"FTR":9.4},
    "melodyoflove": {"PST":3.5,"PRS":7.5,"FTR":9.6},
    "tiemedowngently": {"PST":3,"PRS":5.5,"FTR":8.3},
    "valhallazero": {"PST":4.5,"PRS":7.5,"FTR":10.2},
    "mirzam": {"PST":4,"PRS":7.5,"FTR":9.9},
    "diode": {"PST":2.5,"PRS":5.5,"FTR":8.1},
    "freefall": {"PST":4,"PRS":7,"FTR":8.6,"BYD":9.8},
    "gloryroad": {"PST":4.5,"PRS":7,"FTR":10.5},
    "monochromeprincess": {"PST":4.5,"PRS":7.8,"FTR":9.7},
    "heavenlycaress": {"PST":3.5,"PRS":7.5,"FTR":9.8,"BYD":10.9},
    "senkyou": {"PST":3,"PRS":5.5,"FTR":8.7},
    "filament": {"PST":4.5,"PRS":7.8,"FTR":9.7},
    "avantraze": {"PST":3.5,"PRS":6.5,"FTR":9.6},
    "battlenoone": {"PST":3.5,"PRS":6.5,"FTR":9.7},
    "laqryma": {"PST":3.5,"PRS":6.5,"FTR":9.1,"BYD":10},
    "einherjar": {"PST":4,"PRS":7,"FTR":9.8,"BYD":10.9},
    "izana": {"PST":5,"PRS":8.3,"FTR":10.3},
    "saikyostronger": {"PST":5.5,"PRS":9.4,"FTR":11},
    "worldexecuteme": {"PST":3.5,"PRS":5,"FTR":8},
    "blrink": {"PST":3.5,"PRS":7.8,"FTR":9.7},
    "oblivia": {"PST":3.5,"PRS":5,"FTR":8.3,"BYD":9.7},
    "amygdata": {"PST":4,"PRS":7.5,"FTR":9.7},
    "corpssansorganes": {"PST":4.5,"PRS":7.8,"FTR":10.6},
    "equilibrium": {"PST":3.5,"PRS":6.5,"FTR":9.4},
    "antagonism": {"PST":4.5,"PRS":7.8,"FTR":9.9},
    "lostdesire": {"PST":4,"PRS":7.8,"FTR":9.8},
    "dantalion": {"PST":5,"PRS":8.2,"FTR":10.8},
    "ifi": {"PST":5.5,"PRS":9.2,"FTR":11.1},
    "tempestissimo": {"PST":7,"PRS":9.5,"FTR":10.7,"BYD":11.7},
    "arcahv": {"PST":4.5,"PRS":7.8,"FTR":9.9},
    "altale": {"PST":2.5,"PRS":5.5,"FTR":9.8,"BYD":10},
    "givemeanightmare": {"PST":3.5,"PRS":5.5,"FTR":8.9},
    "blacklotus": {"PST":3,"PRS":6.5,"FTR":9.7},
    "gekka": {"PST":4,"PRS":6.5,"FTR":8.6},
    "vividtheory": {"PST":2,"PRS":5,"FTR":8.8},
    "onefr": {"PST":2.5,"PRS":6.5,"FTR":8.2},
    "scarletcage": {"PST":4,"PRS":7.5,"FTR":9.8},
    "faintlight": {"PST":3,"PRS":6,"FTR":9.1},
    "feelssoright": {"PST":3.5,"PRS":6.5,"FTR":9.3},
    "teriqma": {"PST":3,"PRS":6.5,"FTR":9.4,"BYD":9.7},
    "mahoroba": {"PST":3,"PRS":6.5,"FTR":9.5},
    "badtek": {"PST":4,"PRS":7,"FTR":9.7},
    "maliciousmischance": {"PST":4,"PRS":7.8,"FTR":10.2},
    "gothiveofra": {"PST":3,"PRS":6.5,"FTR":9.8},
    "buchigireberserker": {"PST":5,"PRS":8.6,"FTR":10.8},
    "galaxyfriends": {"PST":3.5,"PRS":6,"FTR":9.9},
    "crossover": {"PST":4,"PRS":6.5,"FTR":9.4},
    "xeraphinite": {"PST":3,"PRS":7.5,"FTR":9.8},
    "lapis": {"PST":2,"PRS":6,"FTR":9.4},
    "xanatos": {"PST":4,"PRS":7.5,"FTR":10},
    "purpleverse": {"PST":4,"PRS":7.5,"FTR":9.6,"BYD":10.6},
    "alicealamode": {"PST":2.5,"PRS":6.5,"FTR":9.2},
    "eccentrictale": {"PST":2,"PRS":5.5,"FTR":8.4,"BYD":9.9},
    "alicessuitcase": {"PST":3.5,"PRS":6,"FTR":9.1},
    "jump": {"PST":4,"PRS":6,"FTR":9},
    "felis": {"PST":4,"PRS":7.5,"FTR":10.4},
    "besideyou": {"PST":2.5,"PRS":6,"FTR":8.7},
    "heartjackin": {"PST":3,"PRS":5.5,"FTR":9.7},
    "toaliceliddell": {"PST":4,"PRS":7.5,"FTR":10.3},
    "lazyaddiction": {"PST":2.5,"PRS":6,"FTR":9.6},
    "dazzlehop": {"PST":3.5,"PRS":6.5,"FTR":9.7},
    "viyellastears": {"PST":4,"PRS":7.8,"FTR":10.3},
    "omegafour": {"PST":3.5,"PRS":7.8,"FTR":10.8},
    "aprilshowers": {"PST":2,"PRS":5.5,"FTR":8.6},
    "seventhsense": {"PST":3,"PRS":7.8,"FTR":9.9},
    "oshamascramble": {"PST":3.5,"PRS":6.5,"FTR":10},
    "amazingmightyyyy": {"PST":4.5,"PRS":7.8,"FTR":10.7},
    "climax": {"PST":4.5,"PRS":7.8,"FTR":10.4},
    "lastcelebration": {"PST":3.5,"PRS":6.5,"FTR":10.4},
    "gou": {"PST":5.5,"PRS":8.5,"FTR":10.9},
    "glow": {"PST":4,"PRS":7.5,"FTR":9.3},
    "attraqtia": {"PST":4,"PRS":8.3,"FTR":10.6},
    "enchantedlove": {"PST":2,"PRS":4.5,"FTR":8.6},
    "take": {"PST":3,"PRS":6.5,"FTR":10},
    "gimmedablood": {"PST":3.5,"PRS":7.5,"FTR":10.5},
    "bassline": {"PST":3,"PRS":6.5,"FTR":9.3},
    "lifeispiano": {"PST":3.5,"PRS":6,"FTR":9.1},
    "paperwitch": {"PST":2,"PRS":5,"FTR":8.7},
    "crystalgravity": {"PST":3.5,"PRS":6.5,"FTR":9.4},
    "farawaylight": {"PST":4.5,"PRS":7.8,"FTR":9.8},
    "loschen": {"PST":3.5,"PRS":7,"FTR":10.2},
    "aegleseeker": {"PST":5.5,"PRS":9.1,"FTR":11.2},
    "coastalhighway": {"PST":3,"PRS":6,"FTR":9.1},
    "odysseia": {"PST":4,"PRS":7.8,"FTR":9.5},
    "overwhelm": {"PST":5,"PRS":8.5,"FTR":10.6},
    "vandalism": {"PST":3.5,"PRS":7,"FTR":9.7},
    "turbocharger": {"PST":2.5,"PRS":6,"FTR":9},
    "theultimacy": {"PST":3,"PRS":7,"FTR":9.8},
    "rekkaresonance": {"PST":5,"PRS":8.9,"FTR":10.7},
    "kyogenkigo": {"PST":3.5,"PRS":6.5,"FTR":9.3,"BYD":9.9},
    "hivemind": {"PST":4,"PRS":8.6,"FTR":10},
    "seclusion": {"PST":4,"PRS":7.5,"FTR":10.6},
    "smallcloud": {"PST":3,"PRS":6.5,"FTR":9.3,"BYD":10.3},
    "alterale": {"PST":3,"PRS":6,"FTR":9.7},
    "divinelight": {"PST":4.5,"PRS":7.8,"FTR":10.8},
    "mazymetroplex": {"PST":3,"PRS":7.8,"FTR":9.8},
    "quonwacca": {"PST":2.5,"PRS":6,"FTR":8.7,"BYD":10.2},
    "withu": {"PST":2.5,"PRS":6.5,"FTR":9.4},
    "genocider": {"PST":4.5,"PRS":8.9,"FTR":10.8},
    "letyoudivermx": {"PST":3,"PRS":6.5,"FTR":9.4},
    "sheriruthrmx": {"PST":4,"PRS":7.8,"FTR":10.5},
    "eveninginscarlet": {"PST":4,"PRS":7,"FTR":9.5},
    "bluecomet": {"PST":3.5,"PRS":5,"FTR":8.2},
    "energysynergymatrix": {"PST":3.5,"PRS":7,"FTR":9.6,"BYD":10.3},
    "gengaozo": {"PST":4,"PRS":8.1,"FTR":10.1},
    "goldenslaughterer": {"PST":4,"PRS":6.5,"FTR":9.7},
    "lastendconductor": {"PST":3.5,"PRS":7.5,"FTR":9.4,"BYD":10.2},
    "redolentshape": {"PST":4.5,"PRS":7.5,"FTR":10.2},
    "cosmica": {"PST":2.5,"PRS":5,"FTR":8.8},
    "ascent": {"PST":3,"PRS":6,"FTR":9.8},
    "livefastdieyoung": {"PST":4.5,"PRS":8.5,"FTR":10.6},
    "summerfireworks": {"PST":3,"PRS":6.5,"FTR":9.9},
    "firstsnow": {"PST":2.5,"PRS":4.5,"FTR":7.8},
    "bluerose": {"PST":2,"PRS":6,"FTR":9.1},
    "blockedlibrary": {"PST":3.5,"PRS":6.5,"FTR":9.3},
    "neokosmo": {"PST":4,"PRS":7.8,"FTR":9.7},
    "lightningscrew": {"PST":4.5,"PRS":7.8,"FTR":10.5},
    "lightsofmuse": {"PST":2.5,"PRS":6,"FTR":8.9},
    "finalstep": {"PST":3.5,"PRS":6.5,"FTR":9.4},
    "akinokagerou": {"PST":3.5,"PRS":7,"FTR":9.8},
    "medusa": {"PST":4.5,"PRS":7,"FTR":10.1},
    "init": {"PST":4,"PRS":7.5,"FTR":9.8},
    "internetoverdose": {"PST":3,"PRS":6.5,"FTR":8.4},
    "sakurafubuki": {"PST":3.5,"PRS":6.5,"FTR":9.4},
    "nulctrl": {"PST":3,"PRS":7.5,"FTR":9.5},
    "macromod": {"PST":4,"PRS":7.8,"FTR":9.8},
    "neowings": {"PST":4,"PRS":7.5,"FTR":10.2},
    "kissinglucifer": {"PST":4.5,"PRS":7.8,"FTR":10.4},
    "avril": {"PST":3,"PRS":6,"FTR":8.3},
    "aurgelmir": {"PST":4.5,"PRS":8.5,"FTR":10.5},
    "headbonkache": {"PST":4,"PRS":7,"FTR":9.4},
    "ddd": {"PST":2.5,"PRS":6.5,"FTR":8.5},
    "prism": {"PST":2,"PRS":5,"FTR":8},
    "protoflicker": {"PST":3,"PRS":7,"FTR":9.8},
    "stasis": {"PST":4.5,"PRS":7,"FTR":10.8},
    "picopicotranslation": {"PST":2,"PRS":6,"FTR":9.4},
    "nekonote": {"PST":3,"PRS":6,"FTR":9.2},
    "mu": {"PST":3.5,"PRS":7.5,"FTR":9.7},
    "sanskia": {"PST":3.5,"PRS":6,"FTR":8.3},
    "altair": {"PST":2.5,"PRS":6,"FTR":8.5},
    "mukishitsu": {"PST":4,"PRS":6.5,"FTR":9.4},
    "trapcrow": {"PST":4.5,"PRS":7.8,"FTR":9.9},
    "pupa": {"PST":4,"PRS":7.8,"FTR":10.4},
    "defection": {"PST":3.5,"PRS":6.5,"FTR":9.8},
    "infinitestrife": {"PST":4,"PRS":7.5,"FTR":9.9,"BYD":10.9},
    "worldender": {"PST":4,"PRS":7.8,"FTR":10,"BYD":11.1},
    "pentiment": {"PST":7,"PRS":8.7,"FTR":10.4,"BYD":11.5},
    "arcanaeden": {"PST":5.5,"PRS":8.7,"FTR":10.5,"BYD":11.6},
    "testify": {"PST":7.8,"PRS":9.4,"FTR":10.9,"BYD":12},
    "lovelessdress": {"PST":3.5,"PRS":6.5,"FTR":9.7},
    "last": {"PST":4,"PRS":7,"FTR":9,"BYD":9.6},
    "lasteternity": {"BYD":9.7},
    "callimakarma": {"PST":3.5,"PRS":7.5,"FTR":9.8},
    "kokoro": {"PST":1,"PRS":5,"FTR":9.6},
    "aidrew": {"PST":3.5,"PRS":6.5,"FTR":9.8},
    "fluffyflash": {"PST":3.5,"PRS":6.5,"FTR":9.8},
    "goodbyemerry": {"PST":4.5,"PRS":7.5,"FTR":10.6},
    "lamia": {"PST":5,"PRS":8.5,"FTR":11},
    "freemyself": {"PST":4.5,"PRS":7.5,"FTR":10},
    "cocorocosmetic": {"PST":3,"PRS":7,"FTR":9.2},
    "capella": {"PST":4.5,"PRS":7.8,"FTR":10.2},
    "dialnote": {"PST":3,"PRS":6,"FTR":8.8},
    "tsukinimurakumo": {"PST":3,"PRS":6,"FTR":8.7},
    "mantis": {"PST":3,"PRS":7,"FTR":9.4},
    "worldfragments": {"PST":3.5,"PRS":7,"FTR":9.8},
    "astrawalkthrough": {"PST":4.5,"PRS":7.8,"FTR":9.9},
    "chronicle": {"PST":5,"PRS":8.9,"FTR":10.5},
    "nullapophenia": {"PST":4.5,"PRS":8.8,"FTR":10.7},
    "crimsonthrone": {"PST":4,"PRS":8,"FTR":10.6},
    "manicjeer": {"PST":4,"PRS":7.8,"FTR":10.6},
    "hiirogekka": {"PST":3.5,"PRS":6.5,"FTR":10.3},
    "letsrock": {"PST":3,"PRS":7,"FTR":9.7},
    "cycles": {"PST":2,"PRS":5,"FTR":8.8},
    "maxrage": {"PST":3.5,"PRS":6.5,"FTR":9.9},
    "infinity": {"PST":4.5,"PRS":7.8,"FTR":10.6},
    "temptation": {"PST":5,"PRS":8.2,"FTR":10.9},
    "primitivelights": {"PST":5.5,"PRS":8.8,"FTR":10.8},
    "cosmopop": {"PST":2.5,"PRS":6,"FTR":8.8},
    "impact": {"PST":3.5,"PRS":7.8,"FTR":9.6,"BYD":10.4},
    "genesischunithm": {"PST":4,"PRS":7,"FTR":9.8},
    "trrricksters": {"PST":4.5,"PRS":7.5,"FTR":10.1},
    "spidersthread": {"PST":4.5,"PRS":7.8,"FTR":10.8},
    "lostemotion": {"PST":3.5,"PRS":7,"FTR":9.3},
    "gimmick": {"PST":2.5,"PRS":6.5,"FTR":9.5},
    "thesurvivor": {"PST":3.5,"PRS":6.5,"FTR":9.9},
    "newyorkbackraise": {"PST":4.5,"PRS":7,"FTR":9.9},
    "galacticlove": {"PST":3,"PRS":6.5,"FTR":9},
    "lawlesspoint": {"PST":3,"PRS":6,"FTR":9},
    "lostintheabyss": {"PST":3.5,"PRS":6.5,"FTR":9.7},
    "hybris": {"PST":4.5,"PRS":7.8,"FTR":9.8},
    "tothemilkyway": {"PST":5,"PRS":8.9,"FTR":10.4},
    "internetyamero": {"PST":4.5,"PRS":7.8,"FTR":10},
    "bulletwaiting": {"PST":2.5,"PRS":4.5,"FTR":8.1},
    "devillicsphere": {"PST":4,"PRS":7.8,"FTR":9.9},
    "lucidtraveler": {"PST":4.5,"PRS":8.9,"FTR":10.5},
    "chaos": {"PST":5.5,"PRS":7.5,"FTR":10.9},
    "usedtobe": {"PST":4,"PRS":6.5,"FTR":9.2},
    "ultimatetaste": {"PST":3.5,"PRS":6.5,"FTR":9.9},
    "syuten": {"PST":2,"PRS":5,"FTR":8.5},
    "drg": {"PST":3.5,"PRS":7,"FTR":9.4},
    "nnglooms": {"PST":4,"PRS":7.8,"FTR":10.3},
    "ii": {"PST":5,"PRS":8.9,"FTR":10.8},
    "magnolia": {"PST":4.5,"PRS":7.8,"FTR":10.2},
    "sacrifice": {"PST":3.5,"PRS":7.5,"FTR":9.7},
    "rgb": {"PST":4,"PRS":7.8,"FTR":9.8},
    "waitfordawn": {"PST":2.5,"PRS":7.8,"FTR":8.7},
    "ravenspride": {"PST":3,"PRS":7,"FTR":9.4},
    "riseoftheworld": {"PST":4.5,"PRS":8.1,"FTR":10.5},
    "unknownlevels": {"PST":4,"PRS":8.1,"FTR":10.6},
    "abstrusedilemma": {"PST":5.5,"PRS":8.9,"FTR":11.3},
    "matenrou": {"PST":3.5,"PRS":6.5,"FTR":9.8},
    "tothefurthestdream": {"PST":4.5,"PRS":8.5,"FTR":9.8},
    "remindthesouls": {"PST":3.5,"PRS":7,"FTR":9.6},
    "dynitikos": {"PST":4,"PRS":7.5,"FTR":9.5},
    "amekagura": {"PST":4,"PRS":7.5,"FTR":9.9},
    "bbkkbkk": {"PST":4.5,"PRS":7,"FTR":9.7},
    "primevaltexture": {"PST":3,"PRS":7.5,"FTR":9},
    "technicolour": {"PST":3.5,"PRS":7,"FTR":9.8},
    "logos": {"PST":4,"PRS":7.8,"FTR":10.2},
    "egoeimi": {"PST":5.5,"PRS":8.6,"FTR":10.5},
    "arghena": {"PST":7.5,"PRS":9.6,"FTR":11.3},
    "fantasy": {"PST":3,"PRS":7,"FTR":9.4},
    "transientspace": {"PST":2.5,"PRS":7,"FTR":9.5},
    "namelesspassion": {"PST":3,"PRS":7,"FTR":9.8},
    "teravolt": {"PST":5,"PRS":8.9,"FTR":10.8},
    "stratoliner": {"PST":3.5,"PRS":6.5,"FTR":9.6},
    "ouverture": {"PST":2.5,"PRS":7.5,"FTR":9.8},
    "xtreme": {"PST":4.5,"PRS":7.8,"FTR":10.5},
    "edenwacca": {"PST":4.5,"PRS":8.2,"FTR":10.5},
    "metamysteria": {"PST":5,"PRS":7.8,"FTR":10.8},
    "aloneandlorn": {"PST":3,"PRS":6.5,"FTR":9.6},
    "wishuponasnow": {"PST":4.5,"PRS":7.5,"FTR":10.5},
    "overdrive": {"PST":4,"PRS":7.5,"FTR":10.1},
    "felys": {"PST":3,"PRS":6.5,"FTR":9.5},
    "onandon": {"PST":3,"PRS":7,"FTR":9.5},
    "lightmyway": {"PST":4.5,"PRS":7.5,"FTR":9.8},
    "hotarubinoyuki": {"PST":3.5,"PRS":7,"FTR":9.7},
    "theformula": {"PST":3,"PRS":6,"FTR":9.3},
    "lunarossa": {"PST":3,"PRS":6,"FTR":9.7},
    "jingle": {"PST":2.5,"PRS":5.5,"FTR":7.8,"ETR":9.5},
    "innocence": {"PST":3,"PRS":6.5,"FTR":8.5,"ETR":9.7},
    "ionostream": {"PST":3.5,"PRS":6,"FTR":8.7,"ETR":9.7},
    "alephzero": {"PST":5.5,"PRS":8.8,"FTR":10.5},
    "masqueradelegion": {"PST":3.5,"PRS":6.5,"FTR":10},
    "kyorenromance": {"PST":4,"PRS":7.8,"FTR":10.7},
    "qovat": {"PST":4.5,"PRS":8.2,"FTR":10.4},
    "hellohell": {"PST":2.5,"PRS":5,"FTR":7.5,"ETR":9.3},
    "ichirin": {"PST":2.5,"PRS":6.5,"FTR":9.5},
    "awakeninruins": {"PST":3.5,"PRS":7.5,"FTR":9.7},
    "morningloom": {"PST":3,"PRS":6.5,"FTR":8.8,"ETR":9.8},
    "lethalvoltage": {"PST":4.5,"PRS":7.8,"FTR":10.4},
    "mirinae": {"PST":4.5,"PRS":8.3,"FTR":10.4},
    "ultradiaxon": {"PST":4.5,"PRS":8.5,"FTR":10.3},
    "leaveallbehind": {"PST":2,"PRS":5.5,"FTR":9.2},
    "distortedfate": {"PST":4.5,"PRS":7.8,"FTR":9.6,"ETR":10.8},
    "floatingworld": {"PST":3,"PRS":7,"FTR":9.3},
    "chromafill": {"PST":4,"PRS":7,"FTR":10},
    "desive": {"PST":5,"PRS":8,"FTR":9.9,"ETR":10.8},
    "epicurus": {"PST":2.5,"PRS":5.5,"FTR":7.5,"ETR":8.8},
    "tasogare": {"PST":4.5,"PRS":7.8,"FTR":9.5,"ETR":10.5},
    "oldschoolsalvage": {"PST":4,"PRS":7.8,"FTR":9.8},
    "beautifuldreamer": {"PST":4,"PRS":7.8,"FTR":9.9},
    "backtobasics": {"PST":5,"PRS":8.7,"FTR":10.6},
    "stargateextreme": {"PST":4,"PRS":6,"FTR":9.3,"ETR":9.9},
    "signof": {"PST":3,"PRS":6.5,"FTR":9.2},
    "temptationgc": {"PST":4,"PRS":7.8,"FTR":9.8,"ETR":10.5},
    "blackmind": {"PST":5,"PRS":8,"FTR":10.8},
    "hypervision": {"PST":4.5,"PRS":7.5,"FTR":9.8},
    "distortionhuman": {"PST":3,"PRS":6.5,"FTR":9.9},
    "shrink": {"PST":3.5,"PRS":7,"FTR":9.8},
    "invain": {"PST":3.5,"PRS":6.5,"FTR":9.5},
    "hypnotize": {"PST":3.5,"PRS":7,"FTR":8.9,"ETR":9.9},
    "ashenboundary": {"PST":4.5,"PRS":7.8,"FTR":9.9},
    "judgement": {"PST":5.5,"PRS":8.6,"FTR":10.5},
    "alterego": {"PST":6.5,"PRS":9.2,"FTR":10.5,"ETR":11.3},
    "epitaxy": {"PST":3,"PRS":6,"FTR":8.6,"ETR":9.6},
    "waltzforlorelei": {"PST":2.5,"PRS":5.5,"FTR":8.8,"ETR":9.8},
    "dualdoom": {"PST":3.5,"PRS":6.5,"FTR":8.9,"ETR":10.3},
    "invertedworld": {"PST":3,"PRS":7,"FTR":9.5,"ETR":10.7},
    "mvurbd": {"PST":4.5,"PRS":7.8,"FTR":10.6},
    "vulcanus": {"PST":5.5,"PRS":8.5,"FTR":10.9},
    "rainofconflict": {"PST":5,"PRS":7.8,"FTR":9.5,"ETR":10.5},
    "saintorsinner": {"PST":3,"PRS":6,"FTR":8.8,"BYD":10.4},
    "hailstone": {"PST":3.5,"PRS":7,"FTR":9.7},
    "furetemitai": {"PST":2.5,"PRS":6,"FTR":8.4,"ETR":9.4},
    "gensounosatellite": {"PST":2.5,"PRS":6.5,"FTR":8.7,"ETR":10.1},
    "prayer": {"PST":2.5,"PRS":5.5,"FTR":8.2,"ETR":9.1},
    "crimsonquartz": {"PST":3,"PRS":6,"FTR":8.8,"ETR":9.8},
    "thirdsun": {"PST":3.5,"PRS":7,"FTR":9.4,"ETR":10},
    "spiritdauntless": {"PST":4.5,"PRS":7.8,"FTR":10.5},
    "diesirae": {"PST":4.5,"PRS":7.5,"FTR":9.5,"ETR":10.6},
    "astralexe": {"PST":3,"PRS":6,"FTR":9.5},
    "liftoff": {"PST":3,"PRS":6.5,"FTR":8.2,"ETR":9.8},
    "superambulance": {"PST":4.5,"PRS":7.5,"FTR":10.3},
    "dontfightmusic": {"PST":4.5,"PRS":7.8,"FTR":9.3,"ETR":10.7},
    "andrevivemelody": {"PST":5.5,"PRS":8.5,"FTR":10.9},
    "swansong": {"PST":3,"PRS":7.5,"FTR":9.9},
    "renegade": {"PST":4.5,"PRS":7.8,"FTR":9.6,"BYD":10.2},
    "raysofremnant": {"PST":4.5,"PRS":7.5,"FTR":9.7,"BYD":10.4},
    "breachoffaith": {"PST":5.5,"PRS":8.4,"FTR":10.3,"BYD":10.9},
    "lamentrain": {"PST":6.5,"PRS":8.8,"FTR":10.6,"BYD":11.4},
    "designant": {"PST":7.5,"PRS":9.6,"FTR":10.9,"BYD":11.9},
    "astralquant": {"PST":5,"PRS":8.1,"FTR":10.6},
    "ignition": {"PST":3.5,"PRS":6,"FTR":9.8},
    "blazingair": {"PST":3.5,"PRS":6.5,"FTR":8.9,"ETR":10.1},
    "eightem": {"PST":4.5,"PRS":7.8,"FTR":9.5,"ETR":10.3},
    "daat": {"PST":5.5,"PRS":8.4,"FTR":10.9},
    "breakbreak": {"PST":3.5,"PRS":6.5,"FTR":8.8,"ETR":10.3},
    "straightintolights": {"PST":4,"PRS":7.5,"FTR":9.5,"ETR":10.5},
    "virtus": {"PST":5.5,"PRS":8.6,"FTR":9.9,"ETR":10.9},
    "yomibitoshirazu": {"PST":4.5,"PRS":8,"FTR":9.8},
    "aethercrest": {"PST":6,"PRS":8.9,"FTR":10.6,"ETR":11.5},
    "heartache": {"PST":1.5,"PRS":4.5,"FTR":7.5,"ETR":8.7},
    "deathbyglamour": {"PST":2.5,"PRS":5,"FTR":7.8,"ETR":9.4},
    "yourbestnightmare": {"PST":3.5,"PRS":6.5,"FTR":8.9,"BYD":10.2},
    "lastgoodbye": {"PST":2.5,"PRS":6.5,"FTR":8.2,"ETR":9.7},
    "megalovania": {"PST":4.5,"PRS":7.5,"FTR":9.5,"ETR":10.5},
    "megalovaniarmx": {"PST":5.5,"PRS":8.4,"FTR":9.8,"ETR":10.9},
    "placebobattler": {"PST":5.5,"PRS":8.3,"FTR":10.4},
    "blackmirror": {"PST":3.5,"PRS":6.5,"FTR":8.6,"ETR":9.7},
    "shinchoku": {"PST":3.5,"PRS":7.5,"FTR":8.8,"ETR":9.9},
    "trpno": {"PST":4.5,"PRS":7.8,"FTR":10},
    "tau": {"PST":4.5,"PRS":7.8,"FTR":9.7},
    "dullblade": {"PST":4.5,"PRS":8,"FTR":10.5},
    "wontbackdown": {"PST":3.5,"PRS":6.5,"FTR":9.8},
    "dontdie": {"PST":3.5,"PRS":7,"FTR":9.4,"ETR":10.1},
    "ladymadestar": {"PST":2.5,"PRS":6.5,"FTR":8.4,"ETR":9.2},
    "endmoonlight": {"PST":3,"PRS":5.5,"FTR":9.5},
    "uad": {"PST":3.5,"PRS":6.5,"FTR":8.7,"ETR":9.8},
    "oblivion": {"PST":4,"PRS":7,"FTR":9.5,"ETR":10.1},
    "nightmare": {"PST":4.5,"PRS":7.8,"FTR":9.8,"ETR":10.8},
    "tictactoe": {"PST":3.5,"PRS":7.5,"FTR":8.8,"ETR":9.9},
    "satisfaction": {"PST":3.5,"PRS":6.5,"FTR":8.5,"ETR":9.5},
    "someday": {"PST":3,"PRS":6,"FTR":9.5},
    "miles": {"PST":3.5,"PRS":6.5,"FTR":8.2,"ETR":9.8},
    "iwantyou": {"PST":3,"PRS":5.5,"FTR":8.3,"ETR":9.4},
    "syriana": {"PST":4.5,"PRS":7.5,"FTR":9.9},
    "liar": {"PST":4.5,"PRS":7.8,"FTR":10},
    "blythe": {"PST":3,"PRS":7.5,"FTR":9.4,"ETR":10.5},
    "wereallgonnadie": {"PST":5.5,"PRS":8,"FTR":10.1,"ETR":10.9},
    "dematerialized": {"PST":1.5,"PRS":4.5,"FTR":7.5,"ETR":8.3},
    "seethelights": {"PST":3.5,"PRS":6.5,"FTR":8.6,"ETR":9.6},
    "scarletlunar": {"PST":3.5,"PRS":7,"FTR":9.8},
    "dualdependency": {"PST":4.5,"PRS":7.8,"FTR":9.5,"ETR":10.4},
    "lilly": {"PST":5,"PRS":8.4,"FTR":9.9,"ETR":10.8},
    "extradimensional": {"PST":6.5,"PRS":8.8,"FTR":10.6,"ETR":11.3},
    "disintegration": {"PST":4,"PRS":6.5,"FTR":8.3,"ETR":9.8},
    "factorder": {"PST":2.5,"PRS":6.5,"FTR":8.6,"ETR":9.6},
    "incompleteone": {"PST":3.5,"PRS":7.5,"FTR":8.8,"ETR":9.9},
    "chaosblast": {"PST":4.5,"PRS":7.8,"FTR":9.6,"ETR":10.5},
    "welcomequeen": {"PST":5,"PRS":8.5,"FTR":10.1,"ETR":10.9},
    "altergate": {"PST":5.5,"PRS":8.7,"FTR":10.7},
    "acheron": {"PST":3.5,"PRS":7.5,"FTR":9.7},
    "eternitybreak": {"PST":3.5,"PRS":7.5,"FTR":9.6,"ETR":10.4},
    "rostpagegene": {"PST":5,"PRS":8.2,"FTR":10.3},
    "violaillyria": {"PST":2.5,"PRS":6.5,"FTR":9.5},
    "vainspire": {"PST":3.5,"PRS":7,"FTR":8.4,"ETR":9.9},
    "nowayback": {"PST":4.5,"PRS":7.5,"FTR":8.9,"ETR":10.4},
    "andorxor": {"PST":4.5,"PRS":7.8,"FTR":9.9,"ETR":10.8},
    "undyingmacula": {"PST":5.5,"PRS":8.7,"FTR":10.1,"ETR":11},
    "awakening": {"PST":2.5,"PRS":5.5,"FTR":7.5,"ETR":8.7},
    "mod": {"PST":3.5,"PRS":6.5,"FTR":9.4},
    "particle": {"PST":3.5,"PRS":6,"FTR":9.5,"ETR":9.7},
    "paradoxpalette": {"PST":4,"PRS":7.5,"FTR":8.8,"ETR":9.9},
    "xxium": {"PST":2.5,"PRS":7.8,"FTR":9.9,"ETR":10.5},
    "angelsboundary": {"PST":5,"PRS":8.5,"FTR":10.2},
    "xterfusion": {"PST":4.5,"PRS":8.3,"FTR":9.8,"ETR":10.7},
    "infinitedim": {"PST":2.5,"PRS":6,"FTR":8.6,"ETR":10.1},
    "incarnator": {"PST":3.5,"PRS":6.5,"FTR":8.9,"ETR":10.4},
    "zephyrlast": {"PST":3.5,"PRS":7.5,"FTR":9.5,"ETR":10.3},
    "marenyx": {"PST":4.5,"PRS":7.8,"FTR":9.5,"ETR":10.8},
    "codeoblivion": {"PST":5.5,"PRS":8.3,"FTR":9.9,"ETR":10.9},
    "azalea": {"PST":4,"PRS":7,"FTR":9.4,"ETR":10},
    "tabootears": {"PST":3,"PRS":6.5,"FTR":8.4,"ETR":9.8},
    "grandspell": {"PST":4.5,"PRS":8.4,"FTR":10.2},
    "undefined": {"PST":3.5,"PRS":6,"FTR":9.4},
    "mask": {"PST":4.5,"PRS":8,"FTR":9.9},
    "paranoidarc": {"PST":4.5,"PRS":7.8,"FTR":9.6,"ETR":10.5},
    "subsphere": {"PST":5,"PRS":8.1,"FTR":9.6,"ETR":10.6},
    "theraft": {"PST":4.5,"PRS":7.5,"FTR":9.5,"ETR":10.4},
    "omajinai": {"PST":2.5,"PRS":7,"FTR":9.4},
    "chaintonite": {"PST":4,"PRS":6.5,"FTR":8.6,"ETR":9.9},
    "onestepcloser": {"PST":3.5,"PRS":7,"FTR":9.5},
    "mylifeismine": {"PST":2.5,"PRS":5.5,"FTR":8.8,"ETR":10.1},
    "meltyrhapsody": {"PST":3.5,"PRS":7.5,"FTR":9.6,"ETR":10.4},
    "signal": {"PST":4,"PRS":7.8,"FTR":9.8,"ETR":10.7},
    "caramelpop": {"PST":2.5,"PRS":5.5,"FTR":8.1,"ETR":9.1},
    "shinoukyoseki": {"PST":3.5,"PRS":6.5,"FTR":9.7},
    "unknownnum": {"PST":4,"PRS":7,"FTR":9.7},
    "thirdavenue": {"PST":3,"PRS":8.1,"FTR":9.2},
    "vallista": {"PST":4.5,"PRS":7.8,"FTR":9.7},
    "goodrage": {"PST":4.5,"PRS":7.8,"FTR":9.3,"ETR":10.2},
    "cryogenic": {"PST":5,"PRS":7.5,"FTR":9.2,"ETR":10.1},
    "desertrealm": {"PST":4.5,"PRS":8.5,"FTR":10.6},
    "spiderdance": {"PST":2.5,"PRS":5.5,"FTR":7.8,"ETR":9.5},
    "spearofjustice": {"PST":3.5,"PRS":6.5,"FTR":8.6,"ETR":9.9},
    "asgore": {"PST":4.5,"PRS":7.5,"FTR":8.8,"ETR":10.2},
    "mirrorrmx": {"PST":4,"PRS":7,"FTR":9.9},
    "riotsystem": {"PST":4.5,"PRS":7.5,"FTR":9.5,"ETR":10.1},
    "cosmogyral": {"PST":2.5,"PRS":5.5,"FTR":8.6,"ETR":9.8},
    "flexidefine": {"PST":2,"PRS":6,"FTR":9.9},
    "altersist": {"PST":2.5,"PRS":6,"FTR":8.4,"ETR":9.8},
    "csqn": {"PST":4,"PRS":7.5,"FTR":9.6,"ETR":10.3},
    "sucromania": {"PST":3,"PRS":6.5,"FTR":9.1,"ETR":10.1},
    "lavie": {"PST":3.5,"PRS":6,"FTR":8.8,"ETR":9.9},
    "kamippoi": {"PST":3.5,"PRS":7,"FTR":9.3,"ETR":10},
    "override": {"PST":4,"PRS":7.5,"FTR":9.5,"ETR":10.2},
    "telepathy": {"PST":4.5,"PRS":7.8,"FTR":9.6,"ETR":10.4},
    "aishite": {"PST":3.5,"PRS":6.5,"FTR":8.7,"ETR":10.5},
    "synthesis": {"PST":4,"PRS":8.2,"FTR":9.7,"ETR":10.5},
    "acidgod": {"PST":4.5,"PRS":7.8,"FTR":9.9,"ETR":10.9},
    "diein": {"PST":5,"PRS":8.3,"FTR":10.3,"ETR":11.1},
    "chronologia": {"PST":4.5,"PRS":7.8,"FTR":9.8,"ETR":10.8},
    "balor": {"PST":3.5,"PRS":7.5,"FTR":9.5,"ETR":10.1},
    "dreadarea": {"PST":5.5,"PRS":8.3,"FTR":10.3,"INS":11.4},
    "un": {"PST":4.5,"PRS":7.8,"FTR":9.9,"ETR":10.9},
    "rivenpilgrim": {"PST":5.5,"PRS":8.5,"FTR":10.4,"INS":11.5},
    "cataclysmcry": {"PST":6.5,"PRS":8.8,"FTR":10.6,"INS":11.8},
    "deinosphainein": {"PST":7.5,"PRS":9.6,"FTR":10.9,"INS":12},
    "ember": {"PST":5,"PRS":8.1,"FTR":9.9},
    "sacrosanct": {"PST":6.5,"PRS":9.6,"FTR":10.7},
    "chateaudecartes": {"PST":4.5,"PRS":7.8,"FTR":9.4,"ETR":10.3},
    "voyagetofuture": {"PST":2.5,"PRS":5.5,"FTR":7.8,"ETR":9.4},
    "ran": {"PST":3.5,"PRS":6.5,"FTR":8.9,"ETR":9.8},
    "etherdrive": {"PST":3.5,"PRS":6.5,"FTR":8.8,"ETR":10.3},
    "schrago": {"PST":4.5,"PRS":7.5,"FTR":9.4,"ETR":10.2},
    "fatality": {"PST":4.5,"PRS":7.8,"FTR":9.5,"ETR":10.4},
    "parallax": {"PST":5.5,"PRS":8.4,"FTR":9.9,"ETR":11.3},
    "trickmaster": {"PST":4.5,"PRS":7.8,"FTR":9.6,"ETR":10.5},
    "renegadeark": {"PST":2.5,"PRS":5,"FTR":7.8,"ETR":9},
    "missyou": {"PST":2,"PRS":5.5,"FTR":8.4},
    "speedoflight": {"PST":2.5,"PRS":5,"FTR":7.8,"ETR":9.3},
    "fadingsky": {"PST":3.5,"PRS":6.5,"FTR":8.5,"ETR":9.8},
    "radiant": {"PST":3.5,"PRS":6.5,"FTR":8.8,"ETR":10},
    "alive": {"PST":4.5,"PRS":7.8,"FTR":10.2},
    "hascome": {"PST":4,"PRS":7.5,"FTR":9.2,"ETR":10.1},
    "opspectheme": {"PST":4,"PRS":7,"FTR":9.6,"ETR":10.8},
    "somniomancer": {"PST":5,"PRS":8.2,"FTR":9.9,"ETR":10.9},
    "bittertimes": {"PST":3,"PRS":6,"FTR":8,"ETR":9.4},
    "dancingmoon": {"PST":3,"PRS":6,"FTR":8,"ETR":9},
    "macchitodoncho": {"PST":4,"PRS":7,"FTR":9,"ETR":10},
    "everything": {"PST":4,"PRS":7,"FTR":8,"ETR":10},
    "raiden": {"PST":4,"PRS":7,"FTR":9,"ETR":10}
  };
  // 仅填入已独立核实的国服定数，按歌曲 ID 和难度缩写索引。
  const verified = {};
  const names = ['Past','Present','Future','Beyond','Eternal'];
  const tags = ['PST','PRS','FTR','BYD','ETR'];
  function chart(id, diff, fallback){
    const key = String(diff).trim().toUpperCase();
    let i = tags.findIndex((t,j)=>key===t || key===String(j) || key===names[j].toUpperCase());
    const local = verified[id] || {}, ref = reference[id] || {};
    // 国服把 INS 谱面放在难度 3。保留原始签名字段，定数优先匹配真实 BYD。
    const hasIns=local.INS || ref.INS;
    if(hasIns && key==='INS') i=3;
    // 旧 CSV 把难度 4 也写成 Beyond，仅在没有 BYD 或 INS 时纠正。
    if(i===3 && !(local.BYD || ref.BYD || hasIns) && (local.ETR || ref.ETR)) i=4;
    const tag=tags[i];
    const lookup=i===3 && hasIns && (key==='INS' || !(local.BYD || ref.BYD)) ? 'INS' : tag;
    const label=lookup==='INS'?'INS':names[i] || diff;
    if(local[lookup]) return {diff:label, cc:local[lookup], source:'cn'};
    if(ref[lookup]) return {diff:label, cc:ref[lookup], source:'reference'};
    const n=parseFloat(fallback);
    if(!Number.isFinite(n) || n<=0) return {diff:label, cc:0, source:'missing'};
    return {diff:label, cc:Number.isInteger(n)?n+0.4:n, source:'fallback'};
  }
  // 国服 songlist 的 jacketOverride 与难度专属标题。保留歌曲 ID 供签名和定数查询。
  const bydCovers = new Set(["lostcivilization", "goodtek", "fairytale", "shadesoflight", "vexaria", "qualia", "pragmatism", "lumia", "dement", "infinityheaven", "partyvinyl", "kanagawa", "ignotus", "moonheart", "trappola", "axiumcrisis", "redandblue", "singularity", "nexttoyou", "bethere", "cyberneciacatharsis", "inkarusi", "bookmaker", "dropdead", "nhelv", "purgatorium", "libertas", "antithese", "viciousheroism", "heavensdoor", "freefall", "heavenlycaress", "laqryma", "einherjar", "oblivia", "tempestissimo", "purpleverse", "eccentrictale", "kyogenkigo", "smallcloud", "last", "saintorsinner"]);
  const bydTitles = {"pragmatism": "PRAGMATISM -RESURRECTION-", "ignotus": "Ignotus Afterburn", "axiumcrisis": "Axium Divergence", "redandblue": "Red and Blue and Green", "singularity": "Singularity VVVIP", "dropdead": "overdead.", "viciousheroism": "Vicious [ANTi] Heroism", "last": "Last | Moment"};
  function bydArt(id,diff){
    return bydCovers.has(id) && /^(3|BYD|Beyond)$/i.test(String(diff).trim()) ? 'off/byd/'+id+'.jpg' : '';
  }
  // Per-chart jacket overrides. Identical source files share a single asset.
  const extraJackets = {
    "stager": {
      "0": "stager-0.jpg",
      "1": "stager-1.jpg"
    },
    "avril": {
      "0": "avril-0.jpg",
      "1": "avril-1.jpg"
    },
    "prism": {
      "0": "prism-0.jpg",
      "1": "prism-1.jpg"
    },
    "protoflicker": {
      "0": "protoflicker-0.jpg",
      "1": "protoflicker-0.jpg"
    },
    "stasis": {
      "0": "stasis-0.jpg",
      "1": "stasis-1.jpg"
    },
    "lucidtraveler": {
      "2": "lucidtraveler-2.jpg"
    },
    "ii": {
      "0": "ii-0.jpg",
      "1": "ii-1.jpg"
    },
    "tothefurthestdream": {
      "0": "tothefurthestdream-0.jpg",
      "1": "tothefurthestdream-1.jpg"
    }
  };
  function chartArt(id,diff){
    const entry=extraJackets[id];
    if(entry){
      const k=String(diff).trim().toUpperCase();
      const index=tags.findIndex((tag,i)=>k===tag || k===String(i) || k===names[i].toUpperCase());
      if(entry[index]) return 'off/difficulty/'+entry[index];
    }
    return bydArt(id,diff);
  }
  function chartTitle(id,diff,base){
    return bydArt(id,diff) && bydTitles[id] || base;
  }
  function row(r){
    const info=chart(r.id,r.diff,r.cc), s=Number(r.score)||0;
    const bonus=s>=10000000?2:s>=9800000?1+(s-9800000)/200000:(s-9500000)/300000;
    const passed=/^(?:[1-5]|TC|FR|PM|EC|HC|Track Complete|Full Recall|Pure Memory|Easy Clear|Hard Clear)$/i.test(String(r.clear).trim());
    const pot=info.cc && s>0 ? Math.max(0,info.cc+bonus)+(passed?0.2:0) : 0;
    return {...r,...info,song:chartTitle(r.id,info.diff,r.song),rawDiff:r.rawDiff??r.diff,pot};
  }
  function best(rows,n=50){
    const byChart=new Map();
    for(const raw of rows){
      const r=row(raw), key=(r.id||r.song)+'|'+r.diff, old=byChart.get(key);
      if(!r.cc || !(r.score>0)) continue;
      if(!old || r.pot>old.pot || (r.pot===old.pot && r.score>old.score)) byChart.set(key,r);
    }
    return Array.from(byChart.values()).sort((a,b)=>b.pot-a.pot || b.score-a.score).slice(0,n);
  }
  // 本地模型。通关加成已计入每张谱面，不能再叠加到账号估值。
  function summary(list){
    const b50=list.slice(0,50), b10=b50.slice(0,10);
    const sum=a=>a.reduce((v,r)=>v+r.pot,0), s10=sum(b10), s50=sum(b50);
    return {b10,b50,s10,s50,est:(s10+s50)/60};
  }
  function account(me){
    const v=me?.rating;
    return /^(0|[1-9][0-9]*)$/.test(String(v)) && Number.isSafeInteger(+v) ? (+v/1000).toFixed(3) : null;
  }
  function estimate(p){
    return p.b50.length ? (Math.floor(p.est*1000+1e-8)/1000).toFixed(3) : '—';
  }
  return {chart,row,best,summary,account,estimate,bydArt,chartArt,chartTitle};
})();
/* ===== export-engine.js · 导出模板引擎（查分页和预览页共用） =====
   纯 Canvas 绘制，不依赖任何第三方库。
   两款模板：portrait 竖版长图 / wide 横版宽图
   页面只需提供：$('#csv')、LAST、parseCSV、computeBest、computeRecent、
                 avgOf、jacketSrc、imgLoad；
   预览页用 ARC_TPL.build({rows, me, tpl}) 直接出图，不需要上面这些。 */
var ARC_TPL = (function(){

function f_fmt(n){ return String(Math.max(0, Math.round(Number(n) || 0))).padStart(8, '0'); }
function potOf(r){ return r ? ArcPTT.row(r).pot : 0; }
function f_diffLabel(d){
  var m = { 0: 'PAST', 1: 'PRESENT', 2: 'FUTURE', 3: 'BEYOND', 4: 'ETERNAL' };
  if (typeof d === 'string') return d.toUpperCase();
  return m[d] || d;
}

var JACKET_CACHE = {};

function f_rrPath(G, x, y, w, h, r){
  var c = G.c;
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

function f_drawCard(G, x, y, w, h){
  var c = G.c, T = G_theme(G), light = !!(G.TH && G.TH.bg === THEME_LIGHT.bg);
  f_rrPath(G, x, y, w, h, 18);
  if (light){
    c.save();
    c.shadowColor = 'rgba(80,60,120,.07)';
    c.shadowBlur = 10 * (G.s || 1);
    c.shadowOffsetY = 2 * (G.s || 1);
    c.fillStyle = T.card;
    c.fill();
    c.restore();
  } else {
    c.fillStyle = 'rgba(255,255,255,.045)';
    c.fill();
  }
  f_rrPath(G, x, y, w, h, 18);
  c.strokeStyle = light ? T.cardLine : 'rgba(255,255,255,.085)';
  c.lineWidth = 1;
  c.stroke();
}

function G_isLight(G){ return !!(G.TH && G.TH.bg === THEME_LIGHT.bg); }

function f_clipText(G, text, max){
  var c = G.c;
  if (c.measureText(text).width <= max) return text;
  var t = String(text);
  while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}

function f_drawJacket(G, im, x, y, size){
  var c = G.c, s = G.s;
  c.save();
  f_rrPath(G, x, y, size, size, 8);
  c.clip();
  if (im){
    c.drawImage(im, x, y, size, size);
  } else {
    var Tj = G_theme(G);
    c.fillStyle = G_isLight(G) ? Tj.barBg : 'rgba(255,255,255,.07)';
    c.fillRect(x, y, size, size);
    c.fillStyle = G_isLight(G) ? Tj.dim2 : 'rgba(255,255,255,.28)';
    c.font = (22 * s).toFixed(1) + 'px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('♫', x + size / 2, y + size / 2 + 1);
    c.textAlign = 'left';
    c.textBaseline = 'top';
  }
  c.restore();
}

/* 一行成绩：名次 / 封面 / 定数 / 歌名 / 难度+判定 / 分数 / 潜力 */
function f_drawSongRow(G, x, y, w, r, rank, im, sm, opt){
  var c = G.c, s = G.s, T = G_theme(G), light = G_isLight(G);
  var H = (opt && opt.rowH) || 66;

  c.font = '700 ' + (14 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.textAlign = 'right';
  c.textBaseline = 'middle';
  c.fillStyle = rank <= 3 ? (light ? '#d3459a' : '#f472b6') : (light ? '#c9c3d6' : 'rgba(255,255,255,.30)');
  c.fillText(String(rank), x + 40 * s, y + H / 2);
  c.textAlign = 'left';

  var size = H - 12, cy = y + H / 2;
  f_drawJacket(G, im, x + 50 * s, cy - size / 2, size);

  var info = (sm && sm[r.id]) || {};
  var title = r.song || info.title || r.id;
  var diff = f_diffLabel(r.diff);

  var scW = 118 * s;
  var tx = x + 50 * s + size + 14 * s;
  var tw = w - (tx - x) - scW - 22 * s;

  c.font = '700 ' + (13 * s).toFixed(1) + 'px "PingFangSC","Microsoft YaHei",monospace';
  var ccTxt = '[' + (r.cc == null || r.cc === '' ? '-' : String(r.cc)) + ']';
  c.textBaseline = 'top';
  c.textAlign = 'left';
  c.fillStyle = light ? '#8b6cc4' : 'rgba(196,181,253,.85)';
  c.fillText(ccTxt, tx, y + 10 * s);
  var cw2 = c.measureText(ccTxt).width;

  c.font = '600 ' + (17 * s).toFixed(1) + 'px "Microsoft YaHei","Segoe UI",sans-serif';
  c.fillStyle = light ? T.text : '#ece7ff';
  var mx = tx + cw2 + 7 * s;
  c.fillText(f_clipText(G, title, tx + tw - mx), mx, y + 8 * s);

  c.font = (12 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
  c.fillStyle = light ? T.dim : 'rgba(255,255,255,.40)';
  c.fillText(diff, tx, y + 32 * s);
  var dx = tx + c.measureText(diff).width + 10 * s;

  var hasJudge = (typeof r.pure === 'number' && !isNaN(r.pure) && r.pure > 0);
  if (hasJudge){
    var base = (12 * s).toFixed(1) + 'px "PingFangSC","Segoe UI",monospace';
    c.font = base;
    c.fillStyle = light ? '#5f5870' : 'rgba(255,255,255,.58)';
    var a1 = 'P' + r.pure;
    c.fillText(a1, dx, y + 32 * s);
    var x2 = dx + c.measureText(a1).width;
    if (r.shiny > 0){
      c.fillStyle = light ? '#8b6cc4' : 'rgba(196,181,253,.80)';
      var a2 = '+' + r.shiny;
      c.fillText(a2, x2, y + 32 * s);
      x2 += c.measureText(a2).width;
    }
    c.fillStyle = light ? '#d6d1e0' : 'rgba(255,255,255,.22)';
    c.fillText(' · ', x2, y + 32 * s);
    var x3 = x2 + c.measureText(' · ').width;
    c.fillStyle = light ? '#7d768c' : 'rgba(255,255,255,.50)';
    var a3 = 'F' + r.far;
    c.fillText(a3, x3, y + 32 * s);
    var x4 = x3 + c.measureText(a3).width;
    c.fillStyle = light ? '#d6d1e0' : 'rgba(255,255,255,.22)';
    c.fillText(' · ', x4, y + 32 * s);
    var x5 = x4 + c.measureText(' · ').width;
    c.fillStyle = r.lost > 0 ? (light ? '#d9534f' : 'rgba(248,113,113,.78)') : (light ? '#7d768c' : 'rgba(255,255,255,.50)');
    c.fillText('L' + r.lost, x5, y + 32 * s);
  }

  c.textAlign = 'right';
  c.textBaseline = 'top';
  c.font = '700 ' + (18 * s).toFixed(1) + 'px "PingFangSC","Segoe UI",monospace';
  c.fillStyle = light ? T.text : '#ffffff';
  c.fillText(f_fmt(r.score), x + w - 10 * s, y + 9 * s);

  c.font = '700 ' + (14 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = light ? '#8b6cc4' : '#c4b5fd';
  c.fillText(potOf(r).toFixed(3), x + w - 10 * s, y + 32 * s);

  c.textAlign = 'left';

  /* 判定占比条：把 PURE / FAR / LOST 按比例画成一条 3px 的细条挂在行底。
     金色 = PURE（其中 shiny 亮一档），紫色 = FAR，红色 = LOST。
     没有判定数据（老 CSV / 纯分数行）就不画，行高不变。
     judgeBar:false 可以关掉（默认开）。 */
  if (!(opt && opt.judgeBar === false) && typeof r.pure === 'number' && !isNaN(r.pure)){
    var tot = r.pure + (r.far || 0) + (r.lost || 0);
    if (tot > 0){
      var bw = w - 10 * s, bh = 3 * s, by = y + H - 7 * s;
      var bx = x + 50 * s;
      c.save();
      f_rrPath(G, bx, by, bw, bh, bh / 2);
      c.clip();
      c.fillStyle = light ? T.barBg : 'rgba(255,255,255,.07)';
      c.fillRect(bx, by, bw, bh);
      var wPure = bw * (r.pure / tot);
      var wFar  = bw * ((r.far || 0) / tot);
      var wLost = bw - wPure - wFar;
      c.fillStyle = r.lost > 0 ? 'rgba(250,204,21,.92)' : 'rgba(253,224,71,.95)';
      c.fillRect(bx, by, wPure, bh);
      if (wFar > 0.5){
        c.fillStyle = 'rgba(167,139,250,.92)';
        c.fillRect(bx + wPure, by, wFar, bh);
      }
      if (wLost > 0.5){
        c.fillStyle = 'rgba(248,113,113,.95)';
        c.fillRect(bx + wPure + wFar, by, wLost, bh);
      }
      c.restore();
    }
  }
}

/* 多列排版：一列就是列表，两列就是双列 */
function f_drawBlock(G, x, y, w, list, cols, rowH, sm, imgs, opt){
  var gap = 16;
  var colW = (w - gap * (cols - 1)) / cols;
  for (var i = 0; i < list.length; i++){
    var col = i % cols, row = Math.floor(i / cols);
    f_drawSongRow(G, x + col * (colW + gap), y + row * rowH, colW, list[i], i + 1, imgs[coverKey(list[i])], sm, { rowH: rowH, judgeBar: !(opt && opt.judgeBar === false) });
  }
}

/* ===== 导出模板引擎：纯 Canvas，三款模板共用一套绘制原语 ===== */
/* 模板：portrait 竖版长图 · wide 横版宽图 */
/* 所有绘制函数都吃一个 ctx 对象 G：
     G.c 画布上下文  G.ox/G.oy 平移原点（缩放渲染时用）
     G.P 纸面系 → 设备系比例  G.s 视觉尺寸系数（≈1，让 1× 和 2× 视觉一致）
   这样同一份布局代码既能出 1080 宽，也能按倍率放到 2160/3240。 */
var TPL_VER = 2;
var TPL_KEY = 'arcaea_tpl_ver' + TPL_VER;
var TLIST = [
  { id: 'portrait', name: '竖版长图' },
  { id: 'wide',     name: '横版宽图' }
];
var TDESC = {
  portrait: 'BEST 50 五列十行，1400×3947',
  wide:     'BEST 50 十列五行，2200×1713'
};

/* ---------- 明暗主题：全局一份，导出图跟着走 ---------- */
var THEME_KEY = 'arcaea_theme';
/* ---------- 当前搭档卡片 ----------
   数据来自 /user/me：value.character 是当前搭档 id，
   value.character_stats[] 里能找到 level / display_name / profile_image(哈希)。
   立绘由页面侧异步下载后传进来（imgs.charImg），拿不到就退回纯文字卡片。 */
var CHAR_H = 224;

function charInfo(me){
  if (!me) return null;
  var cid = me.character;
  if (cid == null) return null;
  var stats = me.character_stats || [];
  for (var i = 0; i < stats.length; i++){
    if (stats[i] && String(stats[i].character_id) === String(cid)){
      var st = stats[i], dn = st.display_name || {};
      return {
        id: cid,
        name: dn['zh-Hans'] || dn.en || st.name || ('#' + cid),
        level: st.level || 0,
        frag: st.frag || 0,
        prog: st.prog || 0,
        over: st.overdrive || 0,
        profile: st.profile_image || '',
        capped: !!(st.is_uncapped ?? me.is_char_uncapped) && !(st.is_uncapped_override ?? me.is_char_uncapped_override)
      };
    }
  }
  return { id: cid, name: '#' + cid, level: 0, frag: 0, prog: 0, over: 0, profile: '', capped: !!me.is_char_uncapped && !me.is_char_uncapped_override };
}

function charNeeds(d){ var ci = charInfo(d && d.me); return ci && ci.id != null ? [ci] : []; }

/* 立绘缓存：以 profile 哈希做 key，同一角色不会重复下载 */
var CHAR_CACHE = {};
function charLoad(src){
  if (CHAR_CACHE[src]) return Promise.resolve(CHAR_CACHE[src]);
  return new Promise(function(res){
    var im = new Image(), done = false;
    function fin(v){ if (!done){ done = true; CHAR_CACHE[src] = v; res(v); } }
    im.onload = function(){ fin(im); };
    im.onerror = function(){ fin(null); };
    /* 同源本地图不需要 crossOrigin；设了反而在某些浏览器上触发额外预检 */
    im.src = src;
    if (im.complete && im.naturalWidth) fin(im);
  });
}

/* 立绘来源：站内 off/chars/<角色 id>.webp（从游戏 APK 的 assets/char/1080 转出来的）。
   CDN 的 webassets 不给 Access-Control-Allow-Origin，画进 canvas 会污染画布、
   toDataURL 直接抛 SecurityError，所以本地图是唯一可靠来源。 */
var ARC_CHAR_DIR = 'off/chars/';
var ARC_CHAR_EXT = '.webp';
function charSrc(ci){
  if (!ci || ci.id == null) return '';
  return ARC_CHAR_DIR + ci.id + (ci.capped ? 'u' : '') + ARC_CHAR_EXT;
}
function setCharDir(dir, ext){
  if (dir != null) ARC_CHAR_DIR = dir;
  if (ext != null) ARC_CHAR_EXT = ext;
}
async function loadCharImage(d){
  const ci=charInfo(d && d.me);
  if(ci && /^\d+$/.test(String(ci.id))){
    const current=await charLoad(charSrc(ci));
    if(current)return current;
    if(ci.capped){
      const normal=await charLoad(charSrc({id:ci.id}));
      if(normal)return normal;
    }
  }
  return charLoad(charSrc({id:0,capped:true}));
}

/* 画「当前搭档」卡片：立绘贴右上角，卡片落在成绩模块下方。 */
function f_drawCharacter(G, x, y, w, h, ci, im){
  var c = G.c, s = G.s, T = G_theme(G);
  f_drawCard(G, x, y, w, h);

  var hasImg = !!(im && im.naturalWidth);
  /* 立绘：右边缘对齐、底边略高于卡片底，不压到文字 */
  if (hasImg){
    var pad = 18 * s;
    var maxW = w * 0.50, maxH = h - pad * 2;
    var k = Math.min(maxW / im.naturalWidth, maxH / im.naturalHeight);
    var dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    var dx = x + w - dw - pad, dy = y + h - dh - pad;
    c.drawImage(im, dx, dy, dw, dh);
  }

  var tx = x + 28 * s, ty = y + 24 * s;
  var tw = w - (hasImg ? w * 0.50 + 28 * s : 56 * s);

  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = '600 ' + (12.5 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = T.dim;
  c.fillText('CURRENT PARTNER', tx, ty);

  c.font = 'bold ' + (34 * s).toFixed(1) + 'px "Microsoft YaHei","Segoe UI",sans-serif';
  c.fillStyle = T.text;
  c.fillText(f_clipText(G, String(ci.name), tw), tx, ty + 20 * s);

  c.font = '600 ' + (15 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = T.purple;
  c.fillText('Lv.' + ci.level, tx, ty + 66 * s);

  /* 三个数值横排 */
  var items = [
    ['FRAGMENT', ci.frag.toFixed(1)],
    ['PROGRESS', ci.prog.toFixed(1)],
    ['OVERDRIVE', ci.over.toFixed(1)]
  ];
  var gx = tx, gy = ty + 92 * s;
  for (var i = 0; i < items.length; i++){
    c.font = '600 ' + (10.5 * s).toFixed(1) + 'px "PingFangSC",monospace';
    c.fillStyle = T.dim2;
    c.fillText(items[i][0], gx, gy);
    c.font = 'bold ' + (22 * s).toFixed(1) + 'px "PingFangSC","Segoe UI",monospace';
    c.fillStyle = T.text;
    c.fillText(items[i][1], gx, gy + 15 * s);
    gx += Math.min(118 * s, tw / 3);
  }
  c.textAlign = 'left';
  c.textBaseline = 'top';
}

function ThGet(){
  try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; }
  catch(e){ return 'light'; }
}
function ThSet(v){
  v = v === 'dark' ? 'dark' : 'light';
  try { localStorage.setItem(THEME_KEY, v); } catch(e){}
  try { document.documentElement.setAttribute('data-theme', v); } catch(e){}
  try { window.dispatchEvent(new CustomEvent('arcaea-theme', { detail: { theme: v } })); } catch(e){}
  return v;
}
function ThToggle(){ return ThSet(ThGet() === 'dark' ? 'light' : 'dark'); }

function TtGet(){ try { return localStorage.getItem(TPL_KEY) || 'portrait'; } catch(e){ return 'portrait'; } }
function TtSet(v){ try { localStorage.setItem(TPL_KEY, v); } catch(e){} }
function tplSet(v){ try { localStorage.setItem(TPL_KEY, v); } catch(e){} }

function TSIG(){
  var who = '';
  try { if (typeof LAST !== 'undefined' && LAST && LAST.me) who = LAST.me.name || LAST.me.display_name || ''; } catch(e){ who = ''; }
  var n = 0;
  try { n = (typeof LAST !== 'undefined' && LAST && LAST.rows) ? LAST.rows.length : 0; } catch(e){}
  return n + '|' + who + '|' + TtGet();
}

/* 纸面系（布局坐标）→ G 对象 */
function G_make(cv, P, s){
  return { cv: cv, c: cv.getContext('2d'), P: P, s: s || 1, ox: 0, oy: 0 };
}

/* 纸面配色：白纸主题（和查分页同一个调子）。
   TH 挂在 G 上，渲染结束时由 G_free 还原，所以深/浅两套模板可以共存。 */
var THEME_LIGHT = {
  bg: '#ffffff',
  card: '#fafafc',
  cardLine: '#ebe8f2',
  text: '#2b2733',
  dim: '#938fa0',
  dim2: '#b8b3c4',
  accent: '#6b3fa0',
  pink: '#d3459a',
  purple: '#8f6fd0',
  purpleSoft: '#a78bfa',
  pinkSoft: '#e879b6',
  mark: '#1d0b2e',
  rule: '#eae7f0',
  barBg: '#f1eef7',
  logoA: '#1d0b2e', logoB: '#9a7ad0'
};
var THEME_DARK = {
  bg: '#15111f',
  card: '#17121f',
  cardLine: '#2a2438',
  text: '#f0eaff',
  dim: '#9b93ad',
  dim2: '#6c647c',
  accent: '#c4b5fd',
  pink: '#f472b6',
  purple: '#a78bfa',
  purpleSoft: '#c4b5fd',
  pinkSoft: '#f9a8d4',
  mark: '#f0eaff',
  rule: '#2a2438',
  barBg: '#1f1a2b',
  logoA: '#ffffff', logoB: '#a78bfa'
};

function G_theme(G){ return G.TH || THEME_DARK; }

function paintBg(G, W, H, t){
  var c = G.c, T = G_theme(G);
  c.save();
  c.setTransform(G.P, 0, 0, G.P, 0, 0);
  if (t && t.light){
    /* 白纸：纯白底 + 顶部一层极淡的紫色晕，避免大面积死白 */
    c.fillStyle = T.bg;
    c.fillRect(0, 0, W, H);
    var glowW = c.createRadialGradient(W * 0.18, -60, 0, W * 0.18, -60, Math.max(W, 620) * 0.8);
    glowW.addColorStop(0, 'rgba(143,111,208,.10)');
    glowW.addColorStop(0.6, 'rgba(143,111,208,.03)');
    glowW.addColorStop(1, 'rgba(143,111,208,0)');
    c.fillStyle = glowW;
    c.fillRect(0, 0, W, Math.min(H, 460));
    return c.restore();
  }
  var bg = c.createLinearGradient(0, 0, W * 0.6, H);
  bg.addColorStop(0, '#15111f');
  bg.addColorStop(0.45, '#1b1529');
  bg.addColorStop(1, '#110e19');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  var glow = c.createRadialGradient(W * 0.5, -80, 0, W * 0.5, -80, Math.max(W, 720) * 0.95);
  glow.addColorStop(0, 'rgba(139,92,246,.26)');
  glow.addColorStop(0.55, 'rgba(139,92,246,.07)');
  glow.addColorStop(1, 'rgba(139,92,246,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, Math.min(H, 520));
  if (t && t.glow2){
    var g2 = c.createRadialGradient(W * 0.86, H * 0.92, 0, W * 0.86, H * 0.92, W * 0.55);
    g2.addColorStop(0, 'rgba(236,72,153,.16)');
    g2.addColorStop(1, 'rgba(236,72,153,0)');
    c.fillStyle = g2;
    c.fillRect(0, 0, W, H);
  }
  c.restore();
}

/* 标题栏，固定占 96。白纸主题下是「渐变衬线 ARCAEA + 国服成绩」，和网页头部同一套。 */
/* 右上角「生成时间」戳
   三种模板（竖版 / 横版 / 曲绘墙）共用，分别在各自的头部调用一次。
   d 是 Date 对象，传不进来就用当前时间。 */
function f_drawStamp(G, W, PAD, yBottom, opt){
  var c = G.c, s = G.s, light = G_isLight(G), T = G_theme(G);
  opt = opt || {};
  var d = opt.at ? new Date(opt.at) : new Date();
  var p2 = function(n){ return (n < 10 ? '0' : '') + n; };
  var stamp = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())
            + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
  c.save();
  c.textAlign = 'right';
  c.textBaseline = 'alphabetic';
  c.font = '500 ' + (12 * s).toFixed(1) + 'px "PingFangSC","Menlo",monospace';
  c.fillStyle = light ? T.dim2 : 'rgba(196,181,253,.62)';
  c.fillText(stamp, W - PAD, yBottom);
  c.restore();
}

function f_drawHead(G, W, PAD, opt){
  var c = G.c, s = G.s, T = G_theme(G), light = G_isLight(G);
  var big = (opt.big || 42) * s, y = 30;
  c.textAlign = 'left';
  c.textBaseline = 'top';
  if (light && G.logo && G.logo.naturalWidth){
    /* 白纸主题：左上角直接放 ARCAEA 官方 logo（黑底已抠成透明 PNG） */
    var lh = (opt.logoH || 66) * s;
    var lw = lh * (G.logo.naturalWidth / G.logo.naturalHeight);
    var maxW = W - PAD * 2 - (opt.badge ? 220 * s : 0);
    if (lw > maxW){ lw = maxW; lh = lw * (G.logo.naturalHeight / G.logo.naturalWidth); }
    /* 白底上淡投影：先画一层模糊的暗影，再压上 logo 本体 */
    c.save();
    c.shadowColor = 'rgba(60,40,100,.28)';
    c.shadowBlur = 7 * s;
    c.shadowOffsetX = 0;
    c.shadowOffsetY = 2 * s;
    c.drawImage(G.logo, PAD, y - 6 * s, lw, lh);
    c.restore();
  } else if (light){
    /* 拿不到 logo 图就退回文字版：深紫→浅紫→深紫的横向渐变，衬线体，字距拉宽 */
    c.save();
    var lg = c.createLinearGradient(PAD, y, PAD + big * 4.6, y);
    lg.addColorStop(0, '#1d0b2e');
    lg.addColorStop(0.34, '#4a2f88');
    lg.addColorStop(0.52, '#9a7ad0');
    lg.addColorStop(0.74, '#1d0b2e');
    c.font = '500 ' + big.toFixed(1) + 'px "Bodoni MT","Didot","Cinzel","Playfair Display","Palatino Linotype","Times New Roman",serif';
    c.fillStyle = lg;
    if ('letterSpacing' in c) c.letterSpacing = (big * 0.18).toFixed(1) + 'px';
    c.fillText('ARCAEA', PAD, y - big * 0.06);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.restore();
    var tw = c.measureText('ARCAEA').width;
    c.font = '600 ' + Math.round(big * 0.52) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = T.mark;
    c.fillText('国服成绩', PAD + tw + 20 * s, y + Math.round(big * 0.44));
  } else {
    c.font = 'bold ' + big + 'px "Microsoft YaHei","Segoe UI",sans-serif';
    c.fillStyle = '#f0eaff';
    c.fillText('ARCAEA', PAD, y);
    var tw2 = c.measureText('ARCAEA').width;
    c.font = '600 ' + Math.round(big * 0.52) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = '#a78bfa';
    c.fillText('国服成绩', PAD + tw2 + 16 * s, y + Math.round(big * 0.38));
  }
  c.font = (12 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
  c.fillStyle = light ? T.dim : 'rgba(255,255,255,.35)';
  c.textAlign = 'right';
  c.fillText(opt.sub || 'BEST 30 + RECENT 10', W - PAD, y + 58);
  c.textAlign = 'left';
  if (opt.badge){
    c.textAlign = 'right';
    c.font = '600 ' + (13 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = light ? T.dim2 : 'rgba(196,181,253,.55)';
    c.fillText(opt.badge, W - PAD, y + 82);   /* 下移 20px，避免和上面的 sub 重叠 */
    c.textAlign = 'left';
  }
  if (light){
    c.fillStyle = T.rule;
    c.fillRect(PAD, y + 88, W - PAD * 2, 1);
  }
}

/* 账号卡，返回占用高度 */
/* 头衔头像：菱形裁切 + 官方描边 + 右下角档位菱形（和查分页 DOM 里那套口径一致）。
   im 拿不到（没有搭档 / 图没下载成功）时退回原来的紫色渐变圆 + 四角星。 */
var AV_ICON_CACHE = {}, AV_BORDER = null;
function avLoadImg(src){
  if (!src) return Promise.resolve(null);
  if (AV_ICON_CACHE[src] !== undefined) return Promise.resolve(AV_ICON_CACHE[src]);
  return new Promise(function(res){
    var im = new Image(), done = false;
    function fin(v){ if (!done){ done = true; AV_ICON_CACHE[src] = v; res(v); } }
    im.onload = function(){ fin(im); };
    im.onerror = function(){ fin(null); };
    im.src = src;
    if (im.complete && im.naturalWidth) fin(im);
  });
}
function avLoadIcon(cid){
  if (cid == null) return Promise.resolve(null);
  /* 首选从 APK 解出的官方角色头像 off/char_<id>_mini.webp，
     没有再退回旧的 char_<id>_icon.webp / 立绘 */
  return avLoadImg('off/char_' + cid + '_mini.webp').then(function(im){
    if (im) return im;
    return avLoadImg('off/char_' + cid + '_icon.webp');
  }).then(function(im){
    if (im) return im;
    return avLoadImg('off/chars/' + cid + '.webp');
  });
}
function avLoadBorder(){
  if (AV_BORDER) return Promise.resolve(AV_BORDER);
  return avLoadImg('off/char_icon_border.png').then(function(im){
    AV_BORDER = im || null;
    return AV_BORDER;
  });
}
/* 档位：和查分页一致，floor(ptt-6.5) 夹在 0..6 */
function avRank(ptt){
  var n = Math.floor((parseFloat(ptt) || 0) - 6.5);
  return Math.max(0, Math.min(6, n));
}

/* 在 (x,y) 画一个 size×size 的菱形头像；cid/ptt 决定内容，im 是头像图 */
function f_drawAvatar(G, x, y, size, cid, ptt, im){
  var c = G.c, s = G.s;
  var cx = x + size / 2, cy = y + size / 2;
  var half = size / 2;
  function dia(pad){
    var r = half - pad;
    c.beginPath();
    c.moveTo(cx, cy - r);
    c.lineTo(cx + r, cy);
    c.lineTo(cx, cy + r);
    c.lineTo(cx - r, cy);
    c.closePath();
  }
  var hasImg = !!(im && im.naturalWidth);
  if (hasImg){
    c.save();
    dia(0);
    c.clip();
    /* 等比铺满菱形外接框，居中裁切 */
    var iw = im.naturalWidth, ih = im.naturalHeight;
    var scale = Math.max(size / iw, size / ih);
    var dw = iw * scale, dh = ih * scale;
    c.drawImage(im, cx - dw / 2, cy - dh / 2, dw, dh);
    c.restore();
  } else {
    /* 占位：紫色渐变圆 + 四角星（保持和旧版一致） */
    var ag = c.createLinearGradient(x, y, x + size, y + size);
    ag.addColorStop(0, '#8b5cf6');
    ag.addColorStop(1, '#ec4899');
    c.beginPath();
    c.arc(cx, cy, half, 0, Math.PI * 2);
    c.fillStyle = ag;
    c.fill();
    c.fillStyle = '#fff';
    c.font = 'bold ' + Math.round(size * 0.47) + 'px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('✦', cx, cy + 2);
    c.textAlign = 'left';
    c.textBaseline = 'top';
  }
  /* 官方描边叠在最上面，尺寸略大于头像本体 */
  if (AV_BORDER && AV_BORDER.naturalWidth){
    var bs = size * 1.30;
    c.drawImage(AV_BORDER, cx - bs / 2, cy - bs / 2, bs, bs);
  } else {
    c.save();
    dia(0);
    c.lineWidth = Math.max(1.5 * s, 1.5);
    c.strokeStyle = 'rgba(255,255,255,.85)';
    c.stroke();
    c.restore();
  }
  /* 右下角档位菱形 */
  if (cid != null){
    var rk = avRank(ptt);
    var rs = size * 0.42;
    var rx = x + size - rs * 0.55, ry = y + size - rs * 0.55;
    var rimg = AV_ICON_CACHE['__rating_' + rk + '__'];
    if (rimg && rimg.naturalWidth){
      c.drawImage(rimg, rx, ry, rs, rs);
    } else {
      var cxr = rx + rs / 2, cyr = ry + rs / 2, rr = rs / 2;
      c.beginPath();
      c.moveTo(cxr, cyr - rr); c.lineTo(cxr + rr, cyr);
      c.lineTo(cxr, cyr + rr); c.lineTo(cxr - rr, cyr);
      c.closePath();
      c.fillStyle = 'rgba(30,18,48,.85)';
      c.fill();
      c.lineWidth = Math.max(1.2 * s, 1.2);
      c.strokeStyle = 'rgba(255,255,255,.9)';
      c.stroke();
    }
    /* 档位中央写 ptt */
    var pv = (parseFloat(ptt) || 0);
    if (pv > 0){
      c.font = 'bold ' + Math.round(rs * 0.30) + 'px "PingFangSC","Segoe UI",monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#fff';
      c.shadowColor = 'rgba(20,8,34,.95)';
      c.shadowBlur = Math.max(3 * s, 2);
      c.fillText(pv.toFixed(3), rx + rs / 2, ry + rs / 2 + 1);
      c.shadowBlur = 0;
      c.textAlign = 'left';
      c.textBaseline = 'top';
    }
  }
}

/* 预加载：头像 + 描边 + 全部档位菱形都进缓存后再画，避免缺图 */
function preloadAvatars(d){
  var cid = d && d.me ? d.me.character : null;
  var ptt = d && d.me ? (d.me.rating || 0) / 1000 : 0;
  var jobs = [avLoadBorder()];
  jobs.push(avLoadIcon(cid).then(function(im){
    if (cid != null) AV_ICON_CACHE['__char_' + cid + '__'] = im;
    return im;
  }));
  for (var k = 0; k <= 6; k++){
    (function(kk){
      jobs.push(avLoadImg('off/rating_' + kk + '.png').then(function(im){
        AV_ICON_CACHE['__rating_' + kk + '__'] = im;
        return im;
      }));
    })(k);
  }
  return Promise.all(jobs).then(function(){ return { cid: cid, ptt: ptt }; });
}

function f_drawProfile(G, x, y, w, h, me){
  var c = G.c, s = G.s;
  f_drawCard(G, x, y, w, h);
  var av = Math.min(76 * s, h - 32), ax = x + 24, ay = y + (h - av) / 2;
  var cid = me.character;
  f_drawAvatar(G, ax, ay, av, cid,
               ((me.rating || 0) / 1000),
               cid != null ? AV_ICON_CACHE['__char_' + cid + '__'] : null);

  /* 文字块跟头像同一条中线；原先写死的 y+30 / y+76 在卡片变矮时会往下掉 */
  var tx = ax + av + 22 * s;
  var nameY = y + h / 2 - 20 * s;
  var codeY = y + h / 2 + 16 * s;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = G_theme(G).text;
  c.font = 'bold ' + (30 * s).toFixed(1) + 'px "Microsoft YaHei","Segoe UI",sans-serif';
  c.fillText(f_clipText(G, String(me.display_name || me.name || '—'), w * 0.52), tx, nameY);
  c.font = (14 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = G_theme(G).dim;
  c.fillText('USER CODE ' + (me.user_code || ''), tx, codeY);

  c.textAlign = 'right';
  var rnum = ArcPTT.account(me) || '—';
  c.font = 'bold ' + (46 * s).toFixed(1) + 'px "PingFangSC","Segoe UI",monospace';
  var pg = c.createLinearGradient(x + w - 320, y, x + w - 40, y + h);
  pg.addColorStop(0, '#a78bfa');
  pg.addColorStop(1, '#f472b6');
  c.fillStyle = pg;
  c.fillText(rnum, x + w - 30 * s, y + h / 2 + 4 * s);
  c.font = (12 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = G_theme(G).dim2;
  c.fillText('POTENTIAL', x + w - 30 * s, y + h / 2 + 26 * s);
  c.textAlign = 'left';
  c.textBaseline = 'top';
}

/* 区块标题，固定占 54 */
function f_drawBlockHead(G, x, y, w, title, right, rightColor){
  var c = G.c, s = G.s;
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = '600 ' + (20 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
  c.fillStyle = G_isLight(G) ? (G_theme(G).mark) : '#e9e3ff';
  c.fillText(title, x + 22 * s, y + 18);
  if (right){
    c.textAlign = 'right';
    c.font = 'bold ' + (22 * s).toFixed(1) + 'px "PingFangSC",monospace';
    c.fillStyle = G_isLight(G) ? G_theme(G).purple : (rightColor || '#c4b5fd');
    c.fillText(right, x + w - 22 * s, y + 17);
    c.textAlign = 'left';
  }
}

function drawFoot(G, W, H, PAD, alphabetic){
  var c = G.c, s = G.s;
  c.textAlign = 'left';
  c.textBaseline = alphabetic ? 'alphabetic' : 'top';
  c.font = (13 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
  c.fillStyle = G_isLight(G) ? '#a9a3b6' : 'rgba(255,255,255,.26)';
  c.fillText('单曲潜力使用参考定数，本地估算仅供参考，以游戏内为准', PAD, H - 60.5);
  c.textAlign = 'right';
  c.fillText('曲绘版权归 lowiro 所有 · 仅用于曲目识别', W - PAD, H - 60.5);
  c.textAlign = 'left';

  /* 数据来源标记：页面把 verifyCsv() 的结果塞进 window.__ARC_VERIFY__，
     有就画一行，没有（预览页/第三方嵌入）就不画，不打扰。 */
  var vf = (typeof window !== 'undefined') ? window.__ARC_VERIFY__ : null;
  if (vf && vf.text){
    var col = vf.level === 'ok' ? (G_isLight(G) ? '#2bb8d4' : '#4cc9e0')
            : vf.level === 'bad' ? '#d9534f'
            : (G_isLight(G) ? '#b3adc0' : 'rgba(255,255,255,.34)');
    var mark = vf.level === 'ok' ? '✓ ' : (vf.level === 'bad' ? '⚠ ' : '○ ');
    c.font = (12 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = col;
    c.textAlign = 'center';
    c.fillText(mark + vf.text, W / 2, H - 34.5);
    c.textAlign = 'left';
  }
}

/* 曲绘格子（横版网格 / 曲绘墙共用）：封面铺满 + 底部渐隐 + 分数 */
function drawWallTile(G, x, y, w, h, r, rank, im, opt){
  var c = G.c, s = G.s, T = G_theme(G), light = G_isLight(G);
  opt = opt || {};
  /* 坐标一律对齐到整数像素：
     tile 宽是 1080/5 这类除不尽的数（190.4），x/y 会带小数。
     小数坐标下 clip() 的边界和 drawImage 的采样点对不上，
     Chrome 的抗锯齿会让曲绘超出裁剪区域 1px，看起来像"溢出"。
     先把格子对齐成整数、宽高也取整，裁剪边界就和像素格严丝合缝。 */
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  c.save();
  f_rrPath(G, x + 0.5, y + 0.5, w - 1, h - 1, 11);
  c.clip();
  if (im){
    var sw = im.naturalWidth || im.width || 1, sh = im.naturalHeight || im.height || 1;
    var sc = Math.max(w / sw, h / sh);
    c.drawImage(im, x + (w - sw * sc) / 2, y + (h - sh * sc) / 2, sw * sc, sh * sc);
  } else {
    c.fillStyle = light ? T.barBg : 'rgba(255,255,255,.07)';
    c.fillRect(x, y, w, h);
    c.fillStyle = light ? T.dim2 : 'rgba(255,255,255,.22)';
    c.font = (26 * s) + 'px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('♫', x + w / 2, y + h / 2);
    c.textAlign = 'left';
    c.textBaseline = 'top';
  }
  /* 深色主题压一层黑渐变托字；白纸主题改用"白雾"，否则白底上的深字会糊进曲绘 */
  var shade = c.createLinearGradient(0, y + h * (light ? 0.50 : 0.42), 0, y + h);
  if (light){
    shade.addColorStop(0, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(255,255,255,.92)');
  } else {
    shade.addColorStop(0, 'rgba(8,6,14,0)');
    shade.addColorStop(1, 'rgba(8,6,14,.86)');
  }
  c.fillStyle = shade;
  c.fillRect(x, y, w, h);
  c.restore();

  /* 评级图标（off/grade_*.png）：叠在曲绘正中 */
  var _gim = GRADE_IMGS[gradeOf(r.score)];
  if (_gim){
    /* 统一缩放系数（以 EX+ 素材宽 180 为基准）：
       所有评级乘同一个比例，保持素材之间的原始大小关系——
       EX 151 宽、A 84 宽，A 天然就约等于 EX 的一半，不做任何拉伸。 */
    var _sc = (w * 0.40) / 180;
    var _gw = (_gim.naturalWidth || _gim.width || 1) * _sc;
    var _gh = (_gim.naturalHeight || _gim.height || 1) * _sc;
    c.save();
    c.globalAlpha = 0.96;
    /* 左下角：x 留 12，底边留 10 */
    c.drawImage(_gim, x + 12 * s, y + h - _gh - 10 * s, _gw, _gh);
    c.restore();
  }

  f_rrPath(G, x + 0.5, y + 0.5, w - 1, h - 1, 12);
  c.strokeStyle = light ? T.cardLine : 'rgba(255,255,255,.10)';
  c.lineWidth = 1;
  c.stroke();

  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = '700 ' + (13 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = rank <= 3
    ? (light ? T.pink : '#f472b6')
    : (light ? '#ffffff' : 'rgba(255,255,255,.55)');
  c.fillText(String(rank), x + 12 * s, y + 10);

  /* 右上角：难度标签（PST / PRS / FTR / BYD / ETR），按难度配色 */
  var _dn = diffShort(r.diff);
  if (_dn){
    var _fs = 10 * s;
    c.font = '700 ' + _fs.toFixed(1) + 'px "Exo","Segoe UI",sans-serif';
    var _dw = c.measureText(_dn).width;
    var _px = 5 * s, _bh = 15 * s;
    var _bx = x + w - 12 * s - _dw - _px * 2;
    var _by = y + 10 * s;
    f_rrPath(G, _bx, _by, _dw + _px * 2, _bh, 4 * s);
    c.fillStyle = DIFF_COLOR[_dn] || '#a35bd8';
    c.fill();
    c.fillStyle = '#ffffff';
    c.textAlign = 'left';
    c.fillText(_dn, _bx + _px, _by + (_bh - _fs) / 2 - 0.5 * s);
  }

  c.textAlign = 'right';
  c.font = '700 ' + (18 * s * (opt.a || 1)).toFixed(1) + 'px "PingFangSC","PingFangSC","Segoe UI",monospace';
  c.fillStyle = light ? T.mark : '#fff';
  c.fillText(f_fmt(r.score), x + w - 12 * s, y + h - 43 * s * (opt.a || 1));
  c.font = '700 ' + (14 * s * (opt.a || 1)).toFixed(1) + 'px "PingFangSC","PingFangSC",monospace';
  c.fillStyle = light ? T.purple : '#c4b5fd';
  c.fillText(potOf(r).toFixed(3), x + w - 12 * s, y + h - 20 * s * (opt.a || 1));
  c.textAlign = 'left';
}


/* ---------- 数据层：BEST 50 / recent 一次算好，所有模板共用 ---------- */
function csvRows(){
  if (typeof LAST !== 'undefined' && LAST && LAST.rows && LAST.rows.length) return LAST.rows;
  var el = document.querySelector('#csv');
  return (el && typeof parseCSV === 'function') ? parseCSV(el.value) : [];
}

function buildRecentList(me, sm){
  if (!me || !me.recent_score) return [];
  sm = sm || {};
  return me.recent_score.map(function(s){
    var info = sm[s.song_id] || {};
    var d = info.difficulties || {};
    var cc = d[String(s.difficulty)];
    return ArcPTT.row({ id: s.song_id, song: info.title || s.song_id, diff: s.difficulty,
             cc: (cc == null ? '-' : cc), score: s.score,
             clear: s.clear_type,
             shiny: s.shiny_perfect_count || 0,
             pure: (s.perfect_count != null ? s.perfect_count : (s.shiny_perfect_count || 0)),
             far: s.near_count || 0, lost: s.miss_count || 0 });
  });
}

function computeBest(rows,n){ return ArcPTT.best(rows,n||30); }
function computePtt(list){ return ArcPTT.summary(list||[]); }

function computeRecent(rows){
  var cut = Date.now() - 30 * 864e5;
  var rec = [];
  rows.forEach(function(r){
    var t = Date.parse(r.date);
    if (!t || t < cut) return;
    rec.push(ArcPTT.row(r));
  });
  rec.sort(function(a, b){ return b.pot - a.pot; });
  return rec.slice(0, 10);
}

function avgOf(list){
  if (!list || !list.length) return 0;
  return list.reduce(function(s, x){ return s + x.pot; }, 0) / list.length;
}

function collectExportData(opt){
  opt = opt || {};
  var rows = opt.rows || csvRows();
  if (!rows || !rows.length) return null;
  var me = (opt.me !== undefined) ? opt.me
         : ((typeof LAST !== 'undefined' && LAST) ? LAST.me : null);
  var sm = opt.sm || (typeof LAST !== 'undefined' && LAST && LAST.sm) || {};
  var b50 = computeBest(rows, 50);
  return {
    sm: sm, me: me,
    b30: b50.slice(0, 30), b50: b50,
    r10: computeRecent(rows), recent: buildRecentList(me, sm),
    ptt: computePtt(b50)
  };
}

/* 曲绘目录：默认 jackets/；预览页会把它改成查分页的绝对目录。
   仓库里的曲绘是 .webp，老版本包可能是 .jpg，所以按 JACKET_EXTS 依次回退。 */
var ARC_FS_DIR = '', ARC_FS_EXT = '';
var JACKET_EXTS = ['.webp', '.jpg', '.png'];

function TjacketUrl(id){
  var src = '';
  if (typeof jacketSrc === 'function'){
    try { src = jacketSrc(id); } catch(e) { src = ''; }
  }
  if (!src) src = 'jackets/' + id + (ARC_FS_EXT || '.webp');
  if (ARC_FS_DIR && !/^[a-z]+:/i.test(src) && src.charAt(0) !== '/') src = ARC_FS_DIR + src;
  return src;
}

/* 同一个 id 依次试 JACKET_EXTS，第一个能加载的就是它 */
function TjacketUrls(id){
  var base = TjacketUrl(id), out = [base], i = base.lastIndexOf('.');
  if (i > 0){
    var stem = base.slice(0, i);
    JACKET_EXTS.forEach(function(e){ if (base.slice(i) !== e) out.push(stem + e); });
  }
  return out;
}

function coverKey(r){return ArcPTT.chartArt(r.id,r.diff)||r.id;}
function jacketNeeds(d){
  var need = {};
  [d.b50, d.b30, d.r10, d.recent].forEach(function(list){
    if (!list) return;
    list.forEach(function(r){ if (r.id) need[coverKey(r)] = r.id; });
  });
  return need;
}

/* 标题 logo：优先用 off/logo_white.png（官方紫色标识，透明底），失败就算了，head 会退回文字版 */
var LOGO_IMG = null, LOGO_TRIED = false;
function loadLogo(){
  if (LOGO_TRIED) return Promise.resolve(LOGO_IMG);
  LOGO_TRIED = true;
  return new Promise(function(res){
    var im = new Image(), done = false;
    function fin(v){ if (!done){ done = true; LOGO_IMG = v; res(v); } }
    im.onload = function(){ fin(im.naturalWidth ? im : null); };
    im.onerror = function(){ fin(null); };
    setTimeout(function(){ fin(null); }, 4000);
    im.src = 'off/logo_white.png';
  });
}

/* 预览页没有查分页的 imgLoad，就退回本地实现（同样带超时，防止永远转圈） */
function defaultImgLoad(src){
  return new Promise(function(res){
    if (!src) return res(null);
    if (JACKET_CACHE[src]) return res(JACKET_CACHE[src]);
    var done = false;
    function fin(v){ if (!done){ done = true; res(v); } }
    var im = new Image();
    im.onload = function(){ fin(im); };
    im.onerror = function(){ fin(null); };
    setTimeout(function(){ fin(null); }, 8000);
    im.src = src;
  });
}

/* 评级图：off/grade_*.png，键是评级文字（EX+ / EX / AA / A / B / C / D） */
var GRADE_IMGS = {}, GRADE_TRIED = false;
function loadGradeImages(){
  if (GRADE_TRIED) return Promise.resolve(GRADE_IMGS);
  GRADE_TRIED = true;
  var MAP = { 'D': 'grade_d', 'C': 'grade_c', 'B': 'grade_b', 'A': 'grade_a',
              'AA': 'grade_aa', 'EX': 'grade_ex', 'EX+': 'grade_explus' };
  var loader = (typeof imgLoad === 'function') ? imgLoad : defaultImgLoad;
  return Promise.all(Object.keys(MAP).map(function(k){
    return loader('off/' + MAP[k] + '.png').then(function(im){ if (im) GRADE_IMGS[k] = im; });
  })).then(function(){ return GRADE_IMGS; });
}

/* 评级（与游戏一致）：9'900'000 起 EX+，9'800'000 起 EX ... */
/* 难度缩写 + 配色（右上角标签用） */
var DIFF_SHORT = { past: 'PST', present: 'PRS', future: 'FTR', beyond: 'BYD', ins: 'INS', eternal: 'ETR' };
var DIFF_COLOR = { PST: '#4bb6e8', PRS: '#6dc22e', FTR: '#a35bd8', BYD: '#e8324b', INS: '#ac2868', ETR: '#8b5cf6' };
function diffShort(d){
  if (!d) return '';
  var k = String(d).trim().toLowerCase();
  return DIFF_SHORT[k] || '';
}

function gradeOf(sc){
  sc = sc || 0;
  if (sc >= 9900000) return 'EX+';     /* Pure Memory 也归这里 */
  if (sc >= 9800000) return 'EX';
  if (sc >= 9500000) return 'AA';
  if (sc >= 9200000) return 'A';
  if (sc >= 8900000) return 'B';
  if (sc >= 8600000) return 'C';
  return 'D';
}

function loadJacketImages(need){
  var imgs = {};
  var loader = (typeof imgLoad === 'function') ? imgLoad : defaultImgLoad;
  return Promise.all(Object.keys(need).map(function(id){
    var urls = TjacketUrls(need[id]), i = 0;
    if (id !== need[id]) urls.unshift(id);
    function step(){
      if (i >= urls.length) return Promise.resolve(null);
      return loader(urls[i++]).then(function(im){
        if (im) return im;
        return step();
      });
    }
    return step().then(function(im){
      imgs[id] = im;
      if (im) JACKET_CACHE[id] = im;
    });
  })).then(function(){ return imgs; });
}


// BEST 50 两种画幅共享绘制逻辑。坐标为导出 PNG 的实际像素。
function tplSize(tpl){
  return tpl==='wide' ? {W:2200,H:1713} : {W:1400,H:3947};
}
var scoreFonts;
function loadScoreFonts(){
  if(!scoreFonts) scoreFonts=Promise.all([
    ['ArcExo','Exo-SemiBold.ttf'],['ArcNum','TitilliumWeb-SemiBold.ttf']
  ].map(async function(pair){
    try{
      const face=new FontFace(pair[0],'url("off/fonts/'+pair[1]+'")');
      document.fonts.add(await face.load());
    }catch(e){ /* 系统字体兜底 */ }
  }));
  return scoreFonts;
}

// 根据不透明像素确定立绘上缘与头部中心，避开透明留白。
function drawPartner(c,img,W,h,wide){
  if(!img)return;
  const probe=document.createElement('canvas');
  probe.width=probe.height=128;
  const ctx=probe.getContext('2d');
  ctx.drawImage(img,0,0,128,128);
  const pixels=ctx.getImageData(0,0,128,128).data;
  let top=128,sum=0,count=0;
  for(let y=0;y<128 && y<top+25;y++){
    for(let x=0;x<128;x++){
      if(pixels[(128*y+x)*4+3]<100)continue;
      top=Math.min(top,y);sum+=x;count++;
    }
  }
  if(!count)return;
  const aspect=img.width/img.height;
  let w=Math.min(830,aspect*1080);
  let left=Math.max(W-865,Math.min(W-w+75,W-335-w*sum/count/128));
  if(wide){
    // 用上半身的横向覆盖范围估计构图宽度，忽略零散光点和透明边缘。
    const columns=new Uint16Array(128);
    for(let y=top;y<Math.min(top+64,128);y++){
      for(let x=0;x<128;x++){
        if(pixels[(128*y+x)*4+3]>=100)columns[x]++;
      }
    }
    const start=columns.findIndex(n=>n>=3);
    let end=128;
    while(end>0&&columns[end-1]<3)end--;
    const span=start<0?1:(end-start)/128;
    // 宽构图给双人和配饰留空间，窄构图放大人物。
    w=Math.min(720,aspect*780,Math.max(510,440/span));
    const center=start<0?sum/count/128:(start+end)/256;
    left=W-297-w*center;
  }
  const height=w/aspect;
  c.save();
  c.beginPath();c.rect(0,0,W,h);c.clip();
  c.drawImage(img,left,6-height*top/128,w,height);
  c.restore();
}

let scoreLevels;
function loadLevels(){
  if(!scoreLevels)scoreLevels=fetch('songs.json').then(r=>r.json()).then(data=>{
    const levels=Object.create(null);
    for(const song of data.songs){
      const entry=levels[song.id]={};
      ['PST','PRS','FTR','BYD','ETR'].forEach((key,i)=>entry[key]=song.diffs[i]);
    }
    return levels;
  }).catch(()=>({}));
  return scoreLevels;
}
async function buildScoreImage(opt={}){
  const d=opt.data||collectExportData(opt);
  if(!d)return null;
  const tpl=opt.tpl||TtGet(),wide=tpl==='wide',dark=(opt.theme||ThGet())==='dark';
  const {W,H}=tplSize(tpl), me=d.me||{},list=d.b50.slice(0,50);
  const [covers,tower,logo,partner,levels]=await Promise.all([
    loadJacketImages(jacketNeeds({b50:list})),charLoad('off/tower.webp'),
    charLoad('off/arc-cn.png'),loadCharImage(d),loadLevels(),loadScoreFonts()
  ]);
  const cv=document.createElement('canvas');
  cv.width=W;cv.height=H;
  const c=cv.getContext('2d');
  c.imageSmoothingQuality='high';
  const ink=dark?'#f6f2ff':'#29263f',muted=dark?'#d3c9e4':'#766b8a';
  const accent=dark?'#d3adff':'#8053a1',paper=dark?'#242034':'#fff';
  const band=wide?300:480, pad=wide?40:52,cols=wide?10:5,gap=wide?12:16;
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function shape(points,color){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.closePath();c.fillStyle=color;c.fill();
  }
  function text(value,x,y,size,color=ink,align='left',width=W,font='ArcExo',spacing=0){
    c.font=size+'px '+font+', "Microsoft YaHei", sans-serif';
    c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;
    c.letterSpacing=spacing+'px';
    c.fillText(String(value),x,y,width);
  }
  function cover(img,x,y,w,h,focus){
    if(!img){rect(x,y,w,h,dark?'#433957':'#e8e2f1');return;}
    const scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale;
    c.drawImage(img,(img.width-sw)/2,(img.height-sh)*focus,sw,sh,x,y,w,h);
  }
  const bg=c.createLinearGradient(0,0,W*.6,H);
  bg.addColorStop(0,dark?'#181526':'#fafafa');
  bg.addColorStop(.5,dark?'#30283e':'#e9e8f3');
  bg.addColorStop(1,dark?'#14111e':'#faf7f6');
  rect(0,0,W,H,bg);
  cover(tower,0,0,W,band,.45);
  rect(0,0,W,band,dark?'#181127dd':'#ffffff4d');
  drawPartner(c,partner,W,band,wide);
  const ly=wide?42:0;
  shape([[0,ly],[370,ly],[422,ly+54],[370,ly+108],[0,ly+108]],'#fff');
  if(logo)c.drawImage(logo,48,ly+13,306,82);
  else text('Arcaea CN',42,ly+54,40,'#29263f');
  const x=wide?494:72;
  const code=String(me.user_code||'').replace(/^(\d{3})(\d{3})(\d{3})$/,'$1 $2 $3');
  text(code?'PLAYER   /   '+code:'PLAYER',x,wide?62:185,19,muted,'left',365,'ArcNum',4);
  text(me.display_name||me.name||'Arcaea Player',x,wide?115:252,wide?62:76,ink,'left',wide?355:530);
  const actual=ArcPTT.account(me);
  const stats=[[actual?'PTT':'EST. PTT',actual || ArcPTT.estimate(d.ptt||computePtt(list))],
    ['BEST 10',avgOf(list.slice(0,10)).toFixed(3)],['BEST 50',avgOf(list).toFixed(3)]];
  stats.forEach(([label,value],i)=>{
    const sx=(wide?890:72)+i*(wide?200:166),sy=wide?62:333;
    if(i)rect(sx-28,sy-7,1,70,'#aa9fbd88');
    text(label,sx,sy,17,muted,'left',140,'ArcNum',2);
    text(value,sx,sy+42,wide?46:40,i?ink:accent,'left',145,'ArcNum');
  });
  const mid=W/2,cy=band-(wide?16:6),half=wide?185:210,r=wide?38:48;
  shape([[mid-half,cy],[mid-half+40,cy-r],[mid+half-40,cy-r],[mid+half,cy],[mid+half-40,cy+r],[mid-half+40,cy+r]],paper);
  text('BEST 50',mid,cy-10,wide?36:42,ink,'center',310,'ArcNum',7);
  text('最佳成绩',mid,cy+21,14,muted,'center',180,'ArcExo',7);
  const tw=(W-2*pad-gap*(cols-1))/cols,th=wide?254:319,ph=Math.round(tw)-8;
  const diffColors={PST:'#347ba6',PRS:'#428357',FTR:'#794994',BYD:'#a63155',INS:'#982559',ETR:'#237d91'};
  list.forEach((row,i)=>{
    const left=Math.round(pad+(i%cols)*(tw+gap)),y=(band+(wide?32:54))+Math.floor(i/cols)*(wide?266:337);
    const w=Math.round(tw),ix=left+4,iy=y+4,right=left+w-4;
    c.save();c.shadowColor='#37235422';c.shadowBlur=10;c.shadowOffsetY=4;
    rect(left,y,w,th,paper);c.restore();
    const art=covers[coverKey(row)];
    if(art){
      const scale=Math.min(ph/art.width,ph/art.height);
      const aw=art.width*scale,ah=art.height*scale;
      c.drawImage(art,ix+(ph-aw)/2,iy+(ph-ah)/2,aw,ah);
    }else cover(null,ix,iy,ph,ph,.5);
    const bh=wide?23:27;
    shape([[ix,iy],[ix+61,iy],[ix+49,iy+bh],[ix,iy+bh]],i<3?'#946e3d':'#282139eb');
    text('#'+String(i+1).padStart(2,'0'),ix+25,iy+bh/2,wide?16:19,'white','center',43,'ArcNum');
    const diff=['PST','PRS','FTR','BYD','ETR'][row.diff]||diffShort(row.diff)||String(row.diff||'').toUpperCase();
    const level=levels[row.id]?.[diff==='INS'?'BYD':diff]??row.cc??'';
    const bottom=iy+ph;
    shape([[right-87,bottom],[right-75,bottom-bh],[right,bottom-bh],[right,bottom]],diffColors[diff]||'#735a91');
    text(diff+' '+level,right-37,bottom-bh/2,wide?16:18,'white','center',68,'ArcNum');
    let title=String(row.song||row.id||'—');
    const size=wide?16:18;
    c.font=size+'px ArcExo,"Microsoft YaHei",sans-serif';
    if(c.measureText(title).width>w-20){
      const chars=Array.from(title);
      while(chars.length && c.measureText(chars.join('')+'…').width>w-20)chars.pop();
      title=chars.join('')+'…';
    }
    text(title,left+10,bottom+(wide?15:20),size,ink,'left',w-20);
    const sy=y+th-(wide?18:24);
    text(Number(row.score).toLocaleString('en-US'),left+10,sy,wide?24:28,ink,'left',w-(wide?80:90),'ArcNum');
    text(row.pot.toFixed(3),right-6,sy,wide?16:18,accent,'right',wide?54:66,'ArcNum');
  });
  const fy=H-(wide?32:41),date=opt.at||new Date();
  const stamp=[date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('.');
  text('ARCAEA CN   /   SCORE VIEWER',pad,fy,17,muted,'left',365,'ArcNum',3);
  text('GitHub　/　Arcaea-CN-Scroll-Tool',mid,fy,20,ink,'center',460,'ArcNum',1);
  text(stamp,W-pad,fy,17,muted,'right',230,'ArcNum',3);
  return cv;
}
function tplNote(){
  var el = document.getElementById('tplState');
  if (el) el.textContent = TDESC[TtGet()] || '';
}

/* 查分页：模板选择（卡片式；没有卡片容器时退回老的下拉框） */
(function mountTemplatePicker(){
  function paint(){
    var cur = TtGet();
    var cs = document.querySelectorAll('#tplBox .tplcard');
    for (var i = 0; i < cs.length; i++){
      var on = cs[i].getAttribute('data-tpl') === cur;
      cs[i].classList.toggle('on', on);
      cs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  var cards = document.querySelectorAll('#tplBox .tplcard');
  if (cards.length){
    for (let i = 0; i < cards.length; i++){
      (function(btn){
        var id = btn.getAttribute('data-tpl');
        if (TDESC[id]) btn.title = TDESC[id];
        btn.onclick = function(){ TtSet(id); paint(); tplNote(); };
      })(cards[i]);
    }
    paint(); tplNote();
    return;
  }
  var el = document.getElementById('tplSel');
  if (!el) return;
  TLIST.forEach(function(t){
    var o = document.createElement('option');
    o.value = t.id;
    o.textContent = t.name;
    o.title = TDESC[t.id] || '';
    el.appendChild(o);
  });
  el.value = TtGet();
  el.onchange = function(){ TtSet(el.value); tplNote(); };
  tplNote();
})();

/* ---------- 预览窗：先看再下，换模板/清晰度都不用重新查分 ---------- */
var PREVIEW_CACHE_KEY = 'arcaea_preview_' + TPL_VER;

function exportScoreImage(){
  var tpl = TtGet();
  var rows = csvRows();
  if (!rows.length){ alert('没有成绩数据。先粘贴 CSV 或点「查询」。'); return; }
  var w = window.open('preview.html?tpl=' + encodeURIComponent(tpl) + '&theme=' + ThGet(), '_blank');
  if (!w){ alert('预览窗被浏览器拦了，右上角允许弹窗再试。'); return; }
  var me = (typeof LAST !== 'undefined' && LAST) ? (LAST.me || null) : null;
  try { w.ARC_PREVIEW = { rows: rows, me: me, tpl: tpl, theme: ThGet(), verify: window.__ARC_VERIFY__ || null, site: location.href.split('#')[0] }; } catch (e) {}
  try {
    localStorage.setItem(PREVIEW_CACHE_KEY, JSON.stringify({ rows: rows, me: me, site: location.href.split('#')[0] }));
  } catch (e) {}
}


return {
  ver: TPL_VER,
  list: TLIST,
  desc: TDESC,
  get: TtGet,
  set: TtSet,
  themeGet: ThGet,
  themeSet: ThSet,
  themeToggle: ThToggle,
  note: tplNote,
  signature: TSIG,
  exportImage: exportScoreImage,
  build: buildScoreImage,
  setJacketDir: function(dir, ext){ ARC_FS_DIR = dir || ''; ARC_FS_EXT = ext || ''; },
  jacketSrc: TjacketUrls,
  _collect: collectExportData,
  _size: tplSize,
  charInfo: charInfo,
  partnerImage: loadCharImage,
  charSrc: charSrc,
  setCharDir: setCharDir,
  charNeeds: charNeeds
};
})();
