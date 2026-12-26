/* ══════════════════════════════════════════════════════════════
   KeyDrift v3.0.0 — js/data.js
   10 Prince-Branded Distinct Themes, 10 Professional Fonts,
   Wordlists (EN 200, EN 1000, Hinglish), Categories, Difficulty,
   Sentences, Paragraphs, Quotes, Exam Passages & Achievements.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  const THEMES = [
    { id: 'prince-editorial',     name: 'Prince Editorial',     desc: 'Warm paper · serif accents',      themeColor: '#C4552D', swatches: ['#F6F2EA', '#1C1917', '#C4552D'] },
    { id: 'prince-glassmorphism', name: 'Prince Glassmorphism', desc: 'Frosted light · translucent UI',  themeColor: '#2563EB', swatches: ['#EEF2F7', '#0F172A', '#2E6BD6'] },
    { id: 'prince-royale',        name: 'Prince Royale',        desc: 'Deep ivory · antique brass gold', themeColor: '#A87D28', swatches: ['#1B1A1F', '#F3EDE0', '#C89B3C'] },
    { id: 'prince-carbon',        name: 'Prince Carbon',        desc: 'Carbon weave · anodized dark',    themeColor: '#4A4E57', swatches: ['#141518', '#EFECE6', '#8C94A3'] },
    { id: 'prince-clay',          name: 'Prince Clay',          desc: 'Soft tactile · warm terracotta',  themeColor: '#B85A3A', swatches: ['#F0E7DC', '#2E2622', '#B85A3A'] },
    { id: 'prince-minimal',       name: 'Prince Minimal',       desc: 'Pure monochrome · zero noise',    themeColor: '#18181B', swatches: ['#FFFFFF', '#18181B', '#52525B'] },
    { id: 'prince-midnight',      name: 'Prince Midnight',      desc: 'Calm ink blue · silver dial',     themeColor: '#3B82A6', swatches: ['#0E141E', '#E6EEF5', '#6BA4C8'] },
    { id: 'prince-racing',        name: 'Prince Racing',        desc: 'Motorsport track · crimson apex', themeColor: '#D9413A', swatches: ['#151518', '#F2F0EC', '#D9413A'] },
    { id: 'prince-mechanical',    name: 'Prince Mechanical',    desc: 'PBT keycaps · olive & cream',     themeColor: '#4D6B4A', swatches: ['#EAE7DD', '#242622', '#4D6B4A'] },
    { id: 'prince-spatial',       name: 'Prince Spatial',       desc: 'Airy depth · frosted slate',      themeColor: '#4F5D75', swatches: ['#E8EDF2', '#1C2530', '#4F5D75'] }
  ];

  const UI_FONTS = [
    { id: 'Inter',         name: 'Inter',         stack: '"Inter", system-ui, -apple-system, sans-serif' },
    { id: 'Roboto',        name: 'Roboto',        stack: '"Roboto", system-ui, -apple-system, sans-serif' },
    { id: 'Poppins',       name: 'Poppins',       stack: '"Poppins", system-ui, sans-serif' },
    { id: 'Manrope',       name: 'Manrope',       stack: '"Manrope", system-ui, sans-serif' },
    { id: 'Space Grotesk', name: 'Space Grotesk', stack: '"Space Grotesk", system-ui, sans-serif' },
    { id: 'Outfit',        name: 'Outfit',        stack: '"Outfit", system-ui, sans-serif' }
  ];

  const TYPING_FONTS = [
    { id: 'JetBrains Mono', name: 'JetBrains Mono', stack: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
    { id: 'Fira Code',      name: 'Fira Code',      stack: '"Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
    { id: 'IBM Plex Mono',  name: 'IBM Plex Mono',  stack: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
    { id: 'Space Mono',     name: 'Space Mono',     stack: '"Space Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
    { id: 'Inter',          name: 'Inter (Sans)',   stack: '"Inter", system-ui, sans-serif' },
    { id: 'Manrope',        name: 'Manrope (Sans)', stack: '"Manrope", system-ui, sans-serif' },
    { id: 'Space Grotesk',  name: 'Space Grotesk',  stack: '"Space Grotesk", system-ui, sans-serif' },
    { id: 'Outfit',         name: 'Outfit (Sans)',  stack: '"Outfit", system-ui, sans-serif' },
    { id: 'Roboto',         name: 'Roboto (Sans)',  stack: '"Roboto", system-ui, sans-serif' },
    { id: 'Poppins',        name: 'Poppins (Sans)', stack: '"Poppins", system-ui, sans-serif' }
  ];

  const EN_200 = [
    'the','be','of','and','a','to','in','he','have','it','that','for','they','with','as','not','on','she','at','by',
    'this','we','you','do','but','from','or','which','one','would','all','will','there','say','who','make','when','can','more','if',
    'no','man','out','other','so','what','time','up','go','about','than','into','could','state','only','new','year','some','take','come',
    'these','know','see','use','get','like','then','first','any','work','now','may','such','give','over','think','most','even','find','day',
    'also','after','way','many','must','look','before','great','back','through','long','where','much','should','well','people','down','own','just','because',
    'good','each','those','feel','seem','how','high','too','place','little','world','very','still','nation','hand','old','life','tell','write','become',
    'here','show','house','both','between','need','mean','call','develop','under','last','right','move','thing','general','school','never','same','another','begin',
    'while','number','part','turn','real','leave','might','want','point','form','off','child','few','small','since','against','ask','late','home','interest',
    'large','person','end','open','public','follow','during','present','without','again','hold','govern','around','possible','head','consider','word','program','problem','however',
    'lead','system','set','order','eye','plan','run','keep','face','fact','group','play','stand','increase','early','course','change','help','line','city'
  ];

  const EN_1000_EXTRA = [
    'able','above','accept','accord','account','across','act','action','active','actual','add','address','admit','adopt','adult','advance','advice','affect','afford',
    'afraid','afternoon','age','agency','agent','agree','ahead','air','allow','almost','alone','along','already','always','among','amount','analysis',
    'ancient','angle','animal','announce','annual','answer','appear','apply','approach','approve','area','argue','arm','army','arrange','arrive','art','article','artist',
    'aside','aspect','assess','assist','assume','attack','attempt','attend','audio','author','auto','autumn','avoid','aware','away','baby','balance','ball','band','bank',
    'bar','base','basic','battle','beach','bear','beat','beauty','bed','behind','believe','bell','below','bench','benefit','best','better','beyond','bill','bird',
    'bit','black','blame','blank','block','blood','blue','board','boat','body','bone','book','border','born','boss','bottom','bound','box','boy','brain',
    'branch','brand','brave','bread','break','breath','bridge','brief','bright','bring','broad','broken','brother','brown','brush','budget','build','building','burn','burst',
    'bus','business','busy','buy','buyer','cabin','cable','calm','camera','camp','campus','canal','cancel','candle','canvas','cap','capital','captain','capture','car',
    'carbon','card','care','career','careful','carry','case','cash','cast','catch','cause','cell','center','central','century','certain','chain','chair','chalk','chance',
    'chapter','charge','chart','cheap','check','cheek','cheese','chef','chest','chief','choice','choose','church','circle','citizen','civil','claim','class','classic','clean',
    'clear','clerk','clever','click','client','cliff','climb','clinic','clock','close','cloth','cloud','club','clue','coach','coast','coat','code','coffee','coin',
    'cold','collar','collect','college','color','column','combat','combine','comfort','command','comment','common','company','compare','compete','compile','complex','concept','concern','concert',
    'conduct','confirm','connect','consent','consist','contact','contain','content','contest','context','control','convert','cook','cool','copper','copy','core','corner','correct','cost',
    'cotton','couch','council','count','counter','country','county','couple','courage','court','cousin','cover','craft','crash','create','credit','crew','crime','crisp',
    'critic','crop','cross','crowd','crown','crucial','crystal','culture','cup','cure','curious','current','curve','custom','cycle','daily','damage','dance','danger','dark',
    'data','date','dawn','deal','dealer','dear','debate','debt','decade','decide','deck','declare','decline','deep','defeat','defend','define','degree','delay','deliver',
    'demand','density','depart','depend','deploy','depth','derive','desert','design','desk','detail','detect','device','dial','diary','diesel','diet','differ','digital','dinner',
    'direct','dirt','discuss','dish','disk','display','distant','divide','doctor','dollar','domain','donate','door','double','doubt','dozen','draft','drag','drama','draw',
    'drawer','dream','dress','drift','drill','drink','drive','driver','drop','drum','dry','dual','due','dust','duty','eager','eagle','earn','earth','ease',
    'easily','east','easy','echo','edge','edit','editor','educate','effect','effort','egg','eight','either','elbow','elder','elect','element','eleven','else','email',
    'emerge','emotion','empire','employ','empty','enable','ending','energy','engage','engine','enjoy','enough','ensure','enter','entire','entry','equal','equip','error','escape',
    'essay','estate','ethics','evening','event','ever','every','exact','exam','example','exceed','except','excite','excuse','execute','exist','exit','expand','expect','expense',
    'expert','explain','explore','export','express','extend','extra','fabric','factor','factory','fail','fair','faith','fall','false','fame','family','famous','fan','fancy',
    'farm','farmer','fast','fat','father','fault','favor','fear','feature','federal','feed','fellow','fence','ferry','fetch','fiber','field','fierce','fifth','fifty',
    'fight','figure','file','fill','film','filter','final','finance','finger','finish','fire','firm','fiscal','fish','fit','five','fix','flag','flame','flash',
    'flat','flavor','fleet','flesh','flight','float','flood','floor','flow','flower','fluid','flush','fly','focus','fog','fold','folk','food','foot','force',
    'forest','forever','forget','formal','format','former','forum','forward','fossil','foster','found','four','fourth','frame','frank','free','freedom','freeze','fresh','friend',
    'front','frost','fruit','fuel','full','fully','fun','fund','funny','future','gain','galaxy','game','gap','garage','garden','gas','gate','gather','gauge',
    'gear','gender','gentle','giant','gift','girl','glad','glance','glass','global','glove','glow','glue','goal','gold','golden','golf','grab','grace','grade',
    'grain','grand','grant','graph','grasp','grass','grave','gray','green','greet','grid','grip','ground','growth','guard','guess','guest','guide','guitar','habit',
    'hair','half','hall','handle','hang','happen','happy','harbor','hard','hardly','harm','harvest','hat','health','hear','heart','heat','heavy','height',
    'hello','helmet','hence','hero','hidden','highway','hill','hint','hire','history','hit','hobby','hollow','honest','honor','hook','hope','horizon','horse','host',
    'hot','hotel','hour','huge','human','humor','hundred','hunt','hurry','hurt','ice','icon','idea','ideal','ignore','image','impact','import','impose','improve',
    'inch','income','index','indoor','infant','inform','inner','input','insect','inside','insist','install','instant','instead','intact','intend','intent','invest','invite','iron',
    'island','issue','item','ivory','jacket','jar','jazz','jeans','jet','job','join','joint','joke','journal','journey','joy','judge','juice','jump','junior',
    'justice','kernel','kettle','key','keyboard','kick','kid','kind','king','kitchen','kite','knee','knife','knock','knot','label','labor','lace',
    'lack','ladder','lady','lake','lamp','land','lane','laptop','laser','later','laugh','launch','law','lawn','lawyer','layer','lazy','leaf','league','lean',
    'learn','lease','least','leather','lecture','left','leg','legal','legend','lemon','length','lens','lesson','letter','level','lever','library','license','lid','lift',
    'light','limit','linear','link','lion','liquid','list','listen','literal','live','living','load','loan','local','locate','lock','lodge','logic','logo','lonely',
    'loop','loose','lord','lose','loss','lot','loud','love','lower','loyal','luck','lucky','luggage','lunch','lung','luxury','machine','magnet','mail','main',
    'major','maker','manage','manner','manual','maple','marble','margin','marine','mark','market','marry','mask','mass','master','match','matter','meal','measure','medal',
    'media','medical','medium','meet','member','memory','mental','mentor','menu','mercy','merge','merit','mesh','message','metal','meter','method','middle','midst','mild',
    'mile','milk','mill','mind','mine','minor','mint','minute','mirror','miss','mission','mistake','mix','mobile','mode','model','modern','modest','modify','module',
    'moment','money','monitor','month','mood','moon','moral','morning','mostly','mother','motion','motor','mount','mouse','mouth','movie','muscle','museum','music','mutual',
    'name','narrow','native','nature','navy','near','nearby','nearly','neat','neck','needle','neither','nerve','nest','net','network','neutral','news','next','nice',
    'nickel','night','nine','noble','node','noise','none','noon','normal','north','nose','note','notice','notion','novel','nurse','oak','object','obtain','ocean',
    'offer','office','offset','often','oil','olive','once','online','onto','option','orange','orbit','organ','origin','outer','outlet','output','oval','oven','owner',
    'oxygen','pace','pack','packet','page','pain','paint','pair','palace','pale','palm','panel','panic','paper','parcel','parent','park','party','pass','passage',
    'past','patch','path','pause','pay','peace','peak','pearl','pen','pencil','penny','pepper','percent','perfect','period','permit','petal','phase','phone','photo',
    'phrase','piano','pick','piece','pilot','pine','pink','pipe','pitch','pixel','plain','planet','plant','plate','plaza','please','plenty','plot','plus','pocket',
    'poem','poet','poetry','polar','policy','polish','polite','poll','pond','pool','poor','pop','porch','port','portal','post','potato','potter','pound','pour',
    'powder','power','praise','prefer','prefix','press','pretty','price','pride','prime','print','prior','prism','prize','profit','proof','proper','proud','prove','pulse',
    'pump','punch','pupil','pure','purple','push','puzzle','quality','quart','quarter','queen','query','quest','quick','quiet','quilt','quit','quite','quota','quote',
    'race','racer','radar','radio','rail','rain','raise','rally','ramp','range','rank','rapid','rare','rate','rather','ratio','reach','react','read','reader',
    'ready','reason','recall','recent','recipe','record','reduce','refer','refine','reform','region','regret','reject','relate','relax','relay','relief','remain','remark','remind',
    'remote','remove','render','rent','repair','repeat','reply','report','rescue','reset','resist','resort','result','retain','retire','return','reveal','review','reward','rhythm',
    'ribbon','rice','rich','ride','rider','ridge','rifle','ring','rise','risk','river','road','roast','robot','rock','rocket','role','roll','roof','room',
    'root','rope','rose','rough','round','route','row','royal','rubber','rug','rule','ruler','rural','rush','rust','sacred','safe','safety','sail','salad',
    'salary','sale','salt','sample','sand','sandy','satin','sauce','save','scale','scan','scarf','scene','scent','scheme','scope','score','screen','script','scroll',
    'seal','search','season','seat','second','secret','sector','secure','seed','seek','select','self','seller','send','senior','sense','sensor','series','serve','server',
    'session','settle','seven','shade','shadow','shaft','shake','shall','shape','share','sharp','sheet','shelf','shell','shield','shift','shine','ship','shirt','shock',
    'shoe','shop','shore','short','shot','shout','shower','shut','side','sight','sign','signal','silent','silk','silver','simple','single','sink','sister',
    'site','size','skill','skin','skirt','sky','slate','sleep','slice','slide','slight','slim','slope','slow','smart','smell','smile','smoke','smooth','snack',
    'snap','snow','soap','soccer','social','socket','soft','soil','solar','solid','solve','song','soon','sorry','sort','soul','sound','soup','source','south',
    'space','spare','spark','speak','speed','spell','spend','sphere','spice','spider','spin','spirit','splash','split','spoken','spoon','sport','spot','spray','spread',
    'spring','sprint','square','stable','stack','staff','stage','stain','stair','stake','stamp','star','stare','start','static','status','stay','steady','steam','steel',
    'steep','steer','stem','step','stick','stiff','stock','stone','stop','store','storm','story','stove','strain','strap','stream','street','stress','strict','stride',
    'strike','string','strip','stripe','strong','studio','study','stuff','style','submit','subtle','sudden','sugar','suit','summer','summit','sun','sunny','sunset','super',
    'supply','sure','surely','surf','surge','survey','sweet','swift','swim','swing','switch','symbol','syntax','table','tablet','tackle','tail','talent','talk','tall',
    'tank','tape','target','task','taste','tax','taxi','tea','teach','team','tear','tech','temple','ten','tender','tennis','tense','tent','term','test',
    'text','thank','theme','theory','thick','thin','third','thirty','thorn','though','thread','threat','three','thrive','throat','throw','thumb','ticket','tide','tidy',
    'tiger','tight','tile','timber','timer','tiny','tip','tire','tissue','title','toast','today','toe','token','tomato','tone','tongue','tool','tooth','topic',
    'torch','total','touch','tough','tour','toward','tower','town','toy','trace','track','trade','trail','train','trait','trap','travel','tray','treat','tree',
    'trend','trial','tribe','trick','trim','trip','trophy','truck','true','truly','trunk','trust','truth','tube','tune','tunnel','turkey','twelve','twenty','twice',
    'twist','type','typing','unable','uncle','union','unique','unit','unite','unity','unless','unlike','unlock','until','update','upload','upper','upset','urban','urge',
    'urgent','usage','useful','user','usual','valley','value','valve','van','vary','vast','vault','vector','velvet','vendor','venue','verb','verify','verse','vessel',
    'vest','viable','video','view','viewer','villa','vinyl','violin','virtue','vision','visit','visual','vital','vivid','voice','void','volume','vote','vowel','wagon',
    'waist','wait','wake','walk','wall','wallet','wander','warm','warmth','warn','wash','waste','watch','water','wave','wax','weak','wealth','wear','weave',
    'web','wedge','week','weekly','weight','west','wet','whale','wheat','wheel','while','white','whole','wide','widely','width','wild','willow','win','wind','window'
  ];

  const enSet = new Set(EN_200);
  for (const w of EN_1000_EXTRA) {
    if (enSet.size >= 1000) break;
    enSet.add(w);
  }
  const EN_1000 = Array.from(enSet);

  const HINGLISH = [
    'aaj','kal','subah','raat','samay','waqt','din','saal','ghar','kamra','darwaza','sadak','raasta','gaadi','chabi','speed',
    'practice','karo','seekho','likho','padho','dekho','suno','samjho','banao','chalo','ruko','badho','jeeto','shuru','khatam','dobara',
    'bahut','thoda','zyada','kam','acha','badiya','sahi','galat','tez','dheere','saaf','aasaan','mushkil','zaroori','khaas','naya','purana',
    'mehnat','kamyabi','sapna','lakshya','manzil','himmat','bharosa','dost','yaar','parivar','log','duniya','sheher','gaon','desh','bharat',
    'chai','paani','khana','nashta','kitab','kalam','kagaz','mez','kursi','khidki','baadal','barish','dhoop','hawa','chand','taara',
    'dil','dimaag','haath','ungli','nazar','aawaz','shabd','vakya','bhasha','kahani','geet','khel','daud','safar','yaad','khushi',
    'shanti','muskaan','josh','taqat','dhyan','focus','habit','target','score','record','level','result','report','test','exam','pass',
    'typing','keyboard','button','screen','light','sound','theme','color','dark','paper','drift','track','race','ghost','car','lane',
    'apna','tera','mera','humara','tumhara','sabka','iska','uska','kiska','jiska','koi','sab','kuch','nahi','haan','kyun','kya','kab',
    'kahan','kaise','kaun','kitna','yahan','wahan','jahan','idhar','udhar','upar','neeche','aage','peeche','andar','bahar','saath',
    'bina','baad','pehle','abhi','tabhi','phir','lekin','magar','aur','ya','agar','toh','bhi','sirf','bas','bilkul','zaroor','shayad',
    'hamesha','kabhi','roz','har','ek','do','teen','chaar','paanch','dus','sau','pehela','doosra','aakhiri','lagataar','seedha','ullta',
    'tayaar','pakka','sacha','neek','pyara','sundar','chamakta','mazboot','halka','bhaari','thanda','garam','meetha','khatta','namkeen','taaza'
  ];

  const CODE_WORDS = [
    'const','let','function','return','async','await','import','export','default','class','extends','constructor','promise','resolve','reject',
    'object','array','string','number','boolean','null','undefined','interface','module','schema','query','table','index','select','insert',
    'update','delete','where','order','group','limit','offset','filter','reduce','splice','concat','length','prototype','closure','callback',
    'event','target','listener','dispatch','timeout','interval','request','response','header','status','payload','token','session','cookie',
    'crypto','cipher','hash','verify','validate','sanitize','parse','stringify','render','mount','cache','worker','socket','stream','buffer',
    'branch','commit','merge','rebase','deploy','build','bundle','compile','debug','trace','stack','memory','thread','latency','throughput'
  ];

  const BUSINESS_WORDS = [
    'strategy','revenue','quarter','forecast','budget','margin','equity','growth','market','client','partner','vendor','invoice','receipt',
    'ledger','balance','audit','policy','compliance','governance','roadmap','milestone','timeline','delivery','quality','service','product',
    'pricing','contract','proposal','brief','agenda','summary','report','review','meeting','feedback','metric','target','pipeline','channel',
    'launch','release','retention','adoption','support','onboarding','workflow','process','efficiency','outcome','priority','stakeholder'
  ];

  const LITERATURE_WORDS = [
    'amber','solitude','harbor','horizon','lantern','twilight','whisper','cascade','chronicle','meadow','alabaster','velvet','parchment',
    'echoes','wanderer','compass','silhouette','labyrinth','serenity','momentum','courtyard','tapestry','reverie','beneath','threshold',
    'ember','glimmer','citadel','timber','orchard','meridian','epilogue','melancholy','tranquil','resilience','aperture','monolith'
  ];

  const SENTENCES = [
    'Precision always comes before speed when building durable typing rhythm.',
    'Keep your wrists relaxed and let your eyes read one word ahead of your fingers.',
    'Clean software feels calm because every detail serves a clear purpose.',
    'Every small correction practiced today saves dozens of errors next week.',
    'Great drivers brake early, look through the apex, and accelerate smoothly out of the corner.',
    'Discipline turns daily fifteen minute drills into effortless muscle memory.',
    'Consistent accuracy above ninety six percent unlocks higher top speed naturally.',
    'A quiet desk, a crisp keyboard, and honest feedback create rapid improvement.',
    'Reliable systems validate input early and protect user data by default.',
    'Subah ki shaant practice poora din dhyan aur confidence banati hai.'
  ];

  const PARAGRAPHS = [
    'Typing quickly is less about forcing your fingers to sprint and more about removing hesitation between words. When you slow down just enough to hit the correct key on the first attempt, your brain stops pausing to recover from mistakes. Over a few weeks of calm, daily sessions, steady rhythm naturally accelerates into real drift speed while keeping your accuracy comfortably high.',
    'Modern web applications can feel just as responsive and focused as native desktop software when built with discipline. Clean typography, predictable navigation, fast offline caching, and honest cloud synchronization let users stay immersed in their work rather than fighting distractions or broken interfaces. Thoughtful engineering removes friction until only the craft remains.',
    'Competitive typing races reward consistency under pressure. Many beginners burst past their comfort zone during the opening seconds, rack up several typos, and lose momentum correcting them. Experienced typists treat every race like a smooth mountain pass: hold a balanced pace through tricky punctuation, stay composed when a ghost pulls close, and carry clean speed across the finish line.'
  ];

  const QUOTES = [
    { text: 'Precision precedes speed. Train your fingers to find the right key calmly, and velocity follows without effort.', author: 'KeyDrift Craft' },
    { text: 'Small disciplines repeated with consistency every single day build skills that sudden bursts of energy can never match.', author: 'Editorial Note' },
    { text: 'Simplicity is about subtracting the obvious and adding the meaningful.', author: 'John Maeda' },
    { text: 'Good writing is clear thinking made visible; fluent typing lets your thoughts reach the page before they fade.', author: 'KeyDrift Craft' },
    { text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
    { text: 'The best racers look far ahead through the corner. While typing, let your eyes stay one or two words ahead of your hands.', author: 'Drift Principle' },
    { text: 'Quality is never an accident. It is always the result of intelligent effort and patient refinement.', author: 'John Ruskin' },
    { text: 'Subah ki shanti me ki gayi practice poora din focus banati hai. Dheere likho, sahi likho, aur roz aage badho.', author: 'Hinglish Reflection' },
    { text: 'Simplicity is prerequisite for reliability.', author: 'Edsger W. Dijkstra' },
    { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
    { text: 'Control is faster than chaos. Smooth transitions between keys waste zero motion and protect your accuracy under pressure.', author: 'Mechanical Notes' }
  ];

  const EXAM_PASSAGES = [
    {
      id: 'ssc-admin',
      title: 'Administrative Office Notice (SSC Practice)',
      text: 'All heads of departments are hereby informed that the quarterly review meeting will be convened on Monday at ten thirty in the morning inside the main conference hall. Officers are requested to submit their updated attendance registers, pending correspondence files, and financial expenditure statements at least two working days prior to the scheduled meeting. Strict adherence to record keeping procedures is essential for timely audit verification and transparent public administration. Any branch facing technical delays in digital submission must immediately notify the office superintendent in writing along with the file reference number and expected date of completion.'
    },
    {
      id: 'high-court-1',
      title: 'Judicial Record Summary (High Court Practice)',
      text: 'The appellant submitted a written application seeking condonation of delay in filing the certified copy of the impugned order before the registry. Upon hearing learned counsel for both parties and perusing the affidavit placed on record, the court observed that sufficient cause had been demonstrated to justify the short interval. Consequently, the delay was condoned subject to the condition that all remaining documents be furnished within four weeks from the date of this order. The registry is directed to list the matter for final hearing in due course after verifying proper service of notice upon the respondent.'
    },
    {
      id: 'uppcl-memo',
      title: 'Utility Operations Memo (UPPCL Practice)',
      text: 'Maintenance crews assigned to the eastern distribution division shall carry out scheduled inspection of transformer substations and overhead feeder lines between six in the morning and noon on Sunday. Consumers residing in the affected sectors are to be notified forty eight hours in advance through official public circulars and registered contact numbers. Safety helmets, insulated gloves, and voltage testing instruments must be verified before commencing any field work. Branch engineers shall enter meter calibration readings and load balancing metrics directly into the central logbook upon restoration of normal electricity supply.'
    },
    {
      id: 'digital-india',
      title: 'Public Digital Services Essay',
      text: 'Reliable digital infrastructure has transformed how citizens access essential government services across both urban centers and rural districts. Online portals allow applicants to submit verification documents, track file status, and download official certificates without traveling long distances. However, accurate data entry remains the foundation of every dependable public system. A single misplaced numeral in an identification code or bank account can delay important benefits for weeks. Clerks and data operators who combine disciplined typing speed with consistent accuracy play a vital role in strengthening public trust.'
    },
    {
      id: 'finance-circular',
      title: 'Accounts & Audit Circular',
      text: 'In accordance with standard financial rules, all procurement vouchers exceeding the sanctioned limit must carry counter signatures from the competent authority and verified quotation sheets from at least three registered vendors. Monthly reconciliation between the cashbook balance and treasury statement should be completed before the fifth day of each succeeding month. Any discrepancy noticed during internal verification must be flagged promptly in the observation register with supporting receipts attached. Proper archiving of electronic and physical records safeguards accountability throughout the financial year.'
    }
  ];

  const PRACTICE_PACKS = [
    { id: 'beginner', title: 'Beginner Flow', desc: 'Short, high-frequency words focused on home-row rhythm.', meta: '25 words · Easy', config: { mode: 'words', count: 25, lang: 'en200', difficulty: 'easy', category: 'common', punct: false, nums: false, label: 'Beginner Flow' }, words: ['sad','lad','dad','fad','ask','all','fall','glad','half','dash','hash','lash','flag','hall','wall','call','ball','tall','same','name','fame','came','game','lake','make','take','bake','rake','lane','cane','safe','save','wave','gave','case','base'] },
    { id: 'accuracy', title: 'Accuracy Control', desc: 'Balanced words to build 97%+ precision before speed.', meta: '30 words · Precision', config: { mode: 'words', count: 30, lang: 'en1000', difficulty: 'medium', category: 'common', punct: false, nums: false, label: 'Accuracy Control' }, words: ['clear','steady','focus','margin','polish','detail','strict','record','verify','proper','smooth','bridge','handle','balance','simple','silent','screen','script','system','notice','method','result','reason','signal','source','sample','switch','shadow','silver','symbol'] },
    { id: 'speed', title: 'Speed Burst', desc: 'Flowing words to sustain 60+ WPM drift pace.', meta: '30 seconds · Velocity', config: { mode: 'time', time: 30, lang: 'en200', difficulty: 'easy', category: 'common', punct: false, nums: false, label: 'Speed Burst' }, words: ['the','and','for','with','that','from','this','have','will','make','time','work','into','just','know','take','like','good','some','more','only','over','back','year','hand','line','plan','open','keep','call','help','run','fast','move','word','type'] },
    { id: 'punctuation', title: 'Punctuation Drill', desc: 'Commas, periods, colons, quotes and parentheses.', meta: '40 words · @ Punct', config: { mode: 'words', count: 40, lang: 'en1000', difficulty: 'medium', category: 'common', punct: true, nums: false, label: 'Punctuation Drill' }, words: null },
    { id: 'numbers', title: 'Number Row Drill', desc: 'Numeric sequences to strengthen top-row reach.', meta: '35 words · # Num', config: { mode: 'words', count: 35, lang: 'en200', difficulty: 'medium', category: 'common', punct: false, nums: true, label: 'Number Row Drill' }, words: null },
    { id: 'weak-keys', title: 'Weak Keys Recovery', desc: 'Built dynamically from your actual mistyped keys.', meta: 'Adaptive · Personalized', config: { mode: 'words', count: 30, lang: 'en1000', difficulty: 'medium', category: 'common', punct: false, nums: false, label: 'Weak Keys Drill', isWeakDrill: true }, words: null }
  ];

  const ACHIEVEMENTS = [
    { id: 'first_race', name: 'First Finish',   desc: 'Complete your first typing race' },
    { id: 'speed_40',   name: 'Steady 40',      desc: 'Reach 40+ Net WPM' },
    { id: 'drift_60',   name: 'Drift Unlocked', desc: 'Hit 60+ Net WPM in a race' },
    { id: 'speed_80',   name: 'Apex Driver',    desc: 'Reach 80+ Net WPM' },
    { id: 'speed_100',  name: 'Century Club',   desc: 'Reach 100+ Net WPM' },
    { id: 'acc_98',     name: 'Surgical Hands', desc: 'Finish with 98%+ accuracy (15+ words)' },
    { id: 'exam_pass',  name: 'Exam Ready',     desc: 'Pass an Indian Exam simulation' },
    { id: 'streak_7',   name: '7-Day Rhythm',   desc: 'Maintain a 7-day activity streak' },
    { id: 'garage_5',   name: 'Collector',      desc: 'Unlock 5 vehicles in your garage' },
    { id: 'races_10',   name: 'Track Regular',  desc: 'Complete 10 typing races' }
  ];

  function hashDate(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }
  function mulberry32(a) {
    return function () {
      let t = (a += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function getDailyChallenge(dateKey) {
    const key = dateKey || getTodayKey();
    const rng = mulberry32(hashDate('keydrift-daily-' + key));
    const words = [];
    for (let i = 0; i < 42; i++) words.push(EN_1000[Math.floor(rng() * EN_1000.length)]);
    const out = words.map((w, i) => {
      const r = rng();
      if (i === words.length - 1) return w + '.';
      if (r < 0.1) return w + ',';
      if (r < 0.14) return w + '.';
      return w;
    });
    for (let i = 0; i < out.length; i++) {
      if (i === 0 || out[i - 1].endsWith('.')) out[i] = out[i].charAt(0).toUpperCase() + out[i].slice(1);
    }
    return { dateKey: key, text: out.join(' ') };
  }

  function pickPool(lang, category, difficulty) {
    let base;
    if (lang === 'hinglish') base = HINGLISH;
    else if (category === 'code') base = CODE_WORDS;
    else if (category === 'business') base = BUSINESS_WORDS;
    else if (category === 'literature') base = LITERATURE_WORDS;
    else base = lang === 'en1000' ? EN_1000 : EN_200;
    if (difficulty === 'easy') { const f = base.filter((w) => w.length <= 5); return f.length >= 25 ? f : base; }
    if (difficulty === 'hard') { const f = base.filter((w) => w.length >= 6); return f.length >= 25 ? f : base; }
    return base;
  }

  function generateWords(lang, count, opts = {}) {
    const source = (Array.isArray(opts.customPool) && opts.customPool.length) ? opts.customPool : pickPool(lang, opts.category || 'common', opts.difficulty || 'medium');
    const punct = !!opts.punct, nums = !!opts.nums;
    const list = [];
    let prev = '';
    for (let i = 0; i < count; i++) {
      if (nums && Math.random() < (opts.difficulty === 'hard' ? 0.25 : 0.18)) {
        const len = opts.difficulty === 'easy' ? 2 : opts.difficulty === 'hard' ? 4 : 3;
        let num = '';
        for (let k = 0; k < len; k++) num += k === 0 ? String(1 + Math.floor(Math.random() * 9)) : String(Math.floor(Math.random() * 10));
        list.push(num); prev = num; continue;
      }
      let w = source[Math.floor(Math.random() * source.length)];
      if (source.length > 2 && w === prev) w = source[(source.indexOf(w) + 1) % source.length];
      prev = w; list.push(w);
    }
    if (punct) {
      let capNext = true;
      const marks = [',', ',', ',', '.', '.', ';', ':', '!', '?'];
      for (let i = 0; i < list.length; i++) {
        let w = list[i];
        if (capNext && /^[a-z]/.test(w)) { w = w.charAt(0).toUpperCase() + w.slice(1); capNext = false; }
        const r = Math.random();
        if (i === list.length - 1) { if (!/[.!?]$/.test(w)) w += '.'; }
        else if (r < 0.08 && !/^\d+$/.test(w)) w = '"' + w + '"';
        else if (r < 0.13 && !/^\d+$/.test(w)) w = '(' + w + ')';
        else if (r < 0.34) {
          const mk = marks[Math.floor(Math.random() * marks.length)];
          w += mk;
          if (mk === '.' || mk === '!' || mk === '?') capNext = true;
        }
        list[i] = w;
      }
    }
    return list;
  }

  function generateWeakKeyWords(weakKeys, count = 30) {
    const letters = weakKeys.map((k) => k.key.toLowerCase()).filter((ch) => /^[a-z0-9]$/.test(ch));
    if (!letters.length) return null;
    const pool = EN_1000.filter((w) => letters.some((ch) => w.includes(ch)));
    const scored = pool.map((w) => ({ w, s: letters.reduce((acc, ch) => acc + (w.split(ch).length - 1), 0) })).sort((a, b) => b.s - a.s);
    const topPool = scored.slice(0, Math.min(80, scored.length)).map((x) => x.w);
    return topPool.length ? generateWords('en1000', count, { customPool: topPool }) : null;
  }

  KD.Data = {
    THEMES, UI_FONTS, TYPING_FONTS,
    EN_200, EN_1000, HINGLISH, CODE_WORDS, BUSINESS_WORDS, LITERATURE_WORDS,
    SENTENCES, PARAGRAPHS, QUOTES, EXAM_PASSAGES, PRACTICE_PACKS, ACHIEVEMENTS,
    getTodayKey, getDailyChallenge, generateWords, generateWeakKeyWords
  };
})(window.KeyDrift);
