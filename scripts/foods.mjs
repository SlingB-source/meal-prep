// Builds app/foods.js from foods.csv of github.com/DavidArthur2/food-nutrition-dataset (CC0, USDA FoodData Central values, unchanged).
// Usage: node scripts/foods.mjs path/to/foods.csv
import{readFileSync,writeFileSync}from'node:fs';
const rows=readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/).map(l=>{const o=[];let c='',q=false;for(let i=0;i<l.length;i++){const x=l[i];if(q){if(x==='"'){if(l[i+1]==='"'){c+=x;i++}else q=false}else c+=x}else if(x==='"')q=true;else if(x===','){o.push(c);c=''}else c+=x}o.push(c);return o});
const H=rows[0],by=Object.fromEntries(rows.slice(1).map(r=>[r[0],Object.fromEntries(H.map((h,i)=>[h,r[i]]))]));
// id: [USDA row, name, aisle, tags, how to show amounts]. pc = grams each, ml = grams per ml, can = drained grams per can.
const P='Produce',M='Meat and fish',D='Dairy and eggs',B='Bakery',C='Cans and jars',G='Dry goods',F='Frozen',Y='Pantry';
const pc=(g,one,many)=>({pc:g,one,many:many||one+'s'}),ml=d=>({ml:d}),can=(g,size)=>({can:g,size});
const L={
 chicken:['chicken-breast','chicken breast, boneless',M,'meat'],thigh:['chicken-thigh-raw','chicken thighs, boneless and skinless',M,'meat'],
 turkey:['ground-turkey','ground turkey',M,'meat'],beef:['ground-beef-85-15','lean ground beef',M,'meat beef'],
 salmon:['salmon','salmon fillet',M,'fish'],cod:['cod-raw','cod fillet',M,'fish'],shrimp:['shrimp','raw shrimp, peeled',M,'shellfish'],
 tuna:['tuna','canned tuna in water, drained',C,'fish',can(120,'170 g can')],csalmon:['canned-salmon','canned salmon',C,'fish',can(213,'213 g can')],
 tofu:['tofu','firm tofu',P,'soy'],tempeh:['tempeh','tempeh',P,'soy'],edamame:['edamame','shelled edamame, frozen',F,'soy'],
 egg:['eggs','eggs',D,'egg',pc(50,'egg')],white:['egg-white','egg whites, carton',D,'egg',ml(1.03)],
 yogurt:['greek-yogurt','plain Greek yogurt',D,'dairy'],cottage:['cottage-cheese','cottage cheese, 2%',D,'dairy'],milk:['two-percent-milk','2% milk',D,'dairy',ml(1.03)],
 feta:['feta-cheese','feta',D,'dairy'],cheddar:['cheddar-cheese','cheddar, grated',D,'dairy'],mozz:['mozzarella-cheese','mozzarella, grated',D,'dairy'],parm:['parmesan-cheese','parmesan, grated',D,'dairy'],
 soymilk:['soy-milk','soy milk',D,'soy',ml(1.03)],
 rice:['white-rice-raw','long grain white rice',G,''],quinoa:['raw-quinoa','quinoa',G,''],pasta:['pasta','dry pasta',G,'gluten'],wwpasta:['dry-whole-wheat-pasta','dry whole wheat spaghetti',G,'gluten'],
 oats:['oatmeal','rolled oats',G,'gluten'],redlentil:['red-lentils','dry red lentils',G,''],lentil:['dry-lentils','dry green lentils',G,''],
 chia:['chia-seeds','chia seeds',G,''],hemp:['hemp-seeds','hemp hearts',G,''],pumpkin:['pumpkin-seeds','pumpkin seeds',G,''],sesame:['sesame-seeds','sesame seeds',G,'sesame'],
 tortilla:['flour-tortilla','large flour tortillas',B,'gluten',pc(72,'large flour tortilla')],pita:['pita-bread','pitas',B,'gluten',pc(57,'medium pita')],bread:['whole-wheat-bread','whole wheat bread',B,'gluten',pc(32,'slice of whole wheat bread','slices of whole wheat bread')],
 blackbean:['canned-black-beans','canned black beans, drained',C,'',can(330,'540 ml can')],kidney:['kidney-beans','canned kidney beans, drained',C,'',can(330,'540 ml can')],chickpea:['canned-chickpeas','canned chickpeas, drained',C,'',can(330,'540 ml can')],whitebean:['white-beans','canned white beans, drained',C,'',can(330,'540 ml can')],
 corn:['canned-corn','canned corn, drained',C,'',can(250,'341 ml can')],tomatoes:['canned-tomatoes','canned diced tomatoes',C,'',can(796,'796 ml can')],marinara:['marinara-sauce','marinara sauce',C,'',ml(1.03)],salsa:['salsa','salsa',C,'',ml(1.05)],coconut:['coconut-milk','canned coconut milk',C,'',can(400,'400 ml can')],paste:['tomato-paste','tomato paste',C,'',ml(1.1)],
 pb:['peanut-butter','smooth peanut butter',C,'nuts',ml(1.07)],
 broccoli:['broccoli','broccoli, in florets',P,''],pepper:['bell-pepper','bell peppers',P,'',pc(150,'bell pepper')],spinach:['spinach','spinach',P,''],onion:['onion','onions',P,'',pc(140,'onion')],garlic:['garlic','garlic',P,'',pc(3,'garlic clove')],ginger:['ginger','fresh ginger',P,''],
 carrot:['carrot','carrots',P,'',pc(65,'carrot')],celery:['celery','celery',P,'',pc(45,'celery stalk')],zucchini:['zucchini','zucchini',P,'',pc(196,'zucchini','zucchini')],cucumber:['cucumber','cucumber',P,'',pc(300,'cucumber')],tomato:['tomato','cherry tomatoes',P,''],
 potato:['potato','potatoes',P,''],sweet:['sweet-potato','sweet potatoes',P,''],cabbage:['cabbage','green cabbage, shredded',P,''],kale:['kale','kale',P,''],scallion:['green-onions','green onions',P,'',pc(15,'green onion')],lemon:['lemon','lemons',P,'',pc(60,'lemon')],lime:['lime','limes',P,'',pc(67,'lime')],
 banana:['banana','bananas',P,'',pc(118,'banana')],strawberry:['strawberry','strawberries',P,''],blueberry:['frozen-blueberries','frozen blueberries',F,''],peas:['frozen-peas','frozen peas',F,''],
 oil:['olive-oil','olive oil',Y,'',ml(.92)],soy:['soy-sauce','soy sauce',Y,'soy gluten',ml(1.15)],honey:['honey','honey',Y,'',ml(1.42)],sesoil:['sesame-oil','sesame oil',Y,'sesame',ml(.92)],sriracha:['sriracha','sriracha',Y,'',ml(1.1)]};
const n=x=>Math.round(+x*100)/100,out={};
for(const[id,[slug,name,aisle,tags,u]]of Object.entries(L)){const r=by[slug];if(!r)throw Error('missing '+slug);out[id]={name,aisle,tags:tags?tags.split(' '):[],...u,kcal:n(r.energy_kcal),p:n(r.protein_g),c:n(r.carbs_g),f:n(r.fat_g),fdc:+r.fdc_id}}
writeFileSync(new URL('../app/foods.js',import.meta.url),'// Built by scripts/foods.mjs. Values per 100 g: USDA FoodData Central, by FDC id.\nexport const FOODS={\n'+Object.entries(out).map(([k,v])=>`${k}:${JSON.stringify(v)}`).join(',\n')+'\n};\nexport const AISLES='+JSON.stringify([P,M,D,B,F,C,G,Y])+';\n');
