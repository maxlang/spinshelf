import {skinPrices} from './skin-prices.js';
// Community inventories. Shape and paint are illustrative. Keep price evidence separate.
export const source={
 shelf:['r/AsianBeauty','My current skincare inventory + an unreasonable number of sunscreens','https://www.reddit.com/r/AsianBeauty/comments/1wvyic0/my_current_skincare_inventory_an_unreasonable/','The full 34-product inventory includes 15 sun products and two prescriptions. The post includes alternatives. The board shows everything the author listed.'],
 ritual:['r/AsianBeauty','Current (Bougie) Routine & Shelfie','https://www.reddit.com/r/AsianBeauty/comments/oldigz/','The twelve pictured products listed by the author. Prescription items are shown only for completeness.'],
 office:['r/EDC','Bag dump, IT professional (UK)','https://www.reddit.com/r/EDC/comments/1i5p55r/','The work kit, including six cables and four flash drives. The author didn’t specify the connector mix or colors. The pouch is included.'],
 tech:['r/EDC','Every (work) Day Carry · Satcom Engineer','https://www.reddit.com/r/EDC/comments/n8577q/','A selection from an engineer’s kit, including two laptops, a headlamp and two key sets. Some similar silhouettes stand in for the exact models.'],
 kitchen:['r/BuyItForLife','Started buying for LIFE','https://www.reddit.com/r/BuyItForLife/comments/1lhu3n8/started_buying_for_life/','Six items from the original post, with one skillet representing a family set. The larger kitchen adds the author’s wish list and picks from two comment threads.'],
 cheap:['r/BuyItForLife','What are some surprisingly cheap BIFL products?','https://www.reddit.com/r/BuyItForLife/comments/1y84gi9/what_are_some_surprisingly_cheap_bifl_products/','A selection of household items mentioned by commenters. Owner reports alone cannot establish service life.']
};
const skin=[
 ['ma:nyo','Pure Cleansing Oil','Cleanser','pump','f4d985','faf2d7','654020'],
 ['KOSÉ','Softymo Speedy Cleansing Oil','Cleanser','pump','f5a5b6','ffe8e8','963758'],
 ['ROUND LAB','1025 Dokdo Cleanser','Cleanser','tube','fbfcf5','b6d4e4','255476'],
 ['Sulwhasoo','Gentle Cleansing Foam','Cleanser','pump','ffd69e','edd1a9','834e2a'],
 ['ROUND LAB','1025 Dokdo Cleansing Milk','Cleanser','pump','fffefa','f8f9f7','366292'],
 ['COSRX','The 6 Peptide Skin Booster','Essence','mist','dce9ed','202223','152428'],
 ['MISSHA','Time Revolution First Essence Enriched','Essence','bottle','eeebdd','bbaca2','695849'],
 ['Timeless','20% Vitamin C + E Ferulic Acid Serum','Serum','mist','f6bb30','f9f9f8','613a0d'],
 ['Timeless','Coenzyme Q10 Serum','Serum','dropper','2156a3','171617','ffffff'],
 ['DECORTÉ','Liposome Advanced Repair Serum','Serum','mist','865589','c5acc5','fff8f3'],
 ['VT','PDRN 100 Essence','Essence','mist','edeeeb','c5c2bd','242728'],
 ['ma:nyo','Bifida Biome Complex Ampoule','Serum','dropper','7a412f','231a16','fff2dc'],
 ['Remedy','15% Azelaic Acid Complex','Serum','mist','dfe3f6','d3d6f0','3a3962'],
 ['SKIN1004','Centella Soothing Cream','Moisturizer','tube','efd6ac','fffaf5','784526'],
 ['AESTURA','Atobarrier 365 Cream','Moisturizer','tube','f5f7fc','6182b7','28518a'],
 ['ILLIYOON','Ceramide Ato Concentrate Cream','Moisturizer','tube','fffdf8','657e9d','204169'],
 ['VT','PDRN Air Cloud Sunscreen','Sun care','tube','e5edff','f5f9ff','2b4e8a'],
 ['Bioré','UV Aqua Rich Watery Essence','Sun care','tube','2599d7','e2f3fd','f8fcff'],
 ['ROUND LAB','Birch Juice Sunscreen Mild Up','Sun care','tube','f3fcfe','f4fbfe','488498'],
 ['numbuzin','No.1 Clear Filter Sun Essence','Sun care','tube','d8e9cf','e3eecf','206340'],
 ['SKIN1004','Hyalu-Cica Water-Fit Sun Serum','Sun care','tube','edf7f9','72b0c6','246579'],
 ['Haruharu','Black Rice Airyfit Daily Sunscreen','Sun care','tube','f9ce6a','ccacda','574123'],
 ['Isehan','Kiss Me Mommy UV Aqua Milk','Sun care','milk','f7cc44','f4a23c','6c401b'],
 ['Benton','Air Fit UV Defense Sun Cream','Sun care','tube','cce6bc','fffdf0','25472e'],
 ['ROUND LAB','1025 Dokdo Sun Cream','Sun care','tube','f2f6ff','759ecd','253d69'],
 ['ROUND LAB','Birch Juice Moisturizing Sunscreen','Sun care','tube','fbfdfb','b6d7ec','226997'],
 ['Tage','Cica-Tree Water Jelly Sun Serum','Sun care','tube','addaca','318177','224e41'],
 ['ANESSA','Perfect UV Skincare Milk','Sun care','milk','d9ac68','d4a053','643c12'],
 ['Alba Botanica','Sheer Mineral Face Sunscreen Lotion','Sun care','tube','ffc05e','f9e9bb','573717'],
 ['ROUND LAB','Birch Juice Sun Serum (US)','Sun care','tube','eaf1fa','3277cb','164b90'],
 ['ROUND LAB','Birch Juice UVLOCK (US)','Sun care','tube','f7faf7','abcae4','315e83'],
 ['EADEM','Cashmere Peel Milky Exfoliant','Exfoliant','bottle','eba683','ead8cd','78391f'],
 ['Prescription','Azelaic acid 15%','Prescription','tube','efefee','cccccb','5e6062'],
 ['Altreno','Tretinoin lotion 0.05%','Prescription','tube','fcf2ed','dbbdc1','9c3f59'],
 ['Troiareuke','PIT Cleansing Milk','Cleanser','pump','fffceb','e1d5ba','6e5b3d'],
 ['SK-II','Facial Treatment Essence','Essence','bottle','f1e6d9','babdbb','9c133a'],
 ['Sulwhasoo','First Care Activating Serum','Serum','mist','ee9c4d','ac673d','5e3013'],
 ['Dermatica','Custom prescription','Prescription','mist','efeee4','ecc765','3e3a2e'],
 ['Dear, Klairs','Fundamental Ampule Mist','Mist','mist','ece5d3','f9f5ed','62594d'],
 ['Dear, Klairs','Fundamental Watery Oil Drop','Serum','dropper','ded8ce','fcfcfc','4c4847'],
 ['Donginbi','Red Ginseng Power Repair Emulsion','Emulsion','bottle','8c3034','bc844e','ffebbe'],
 ['Dear, Klairs','Fundamental Water Gel Cream','Moisturizer','jar','d6d3c6','fffdfa','3a3631'],
 ['Sulwhasoo','Overnight Vitalizing Mask','Mask','tube','bd723a','da9761','fff1db'],
 ['Phymongshe','Aqua Blemish Cream','Moisturizer','jar','fff8f6','e8e4e0','4d3c39'],
 ['Bioderma','Photoderm Max Aquafluide','Sun care','milk','ffe080','ffb043','463517']
];
export const skincare=skin.map(([brand,name,group,shape,body,cap,ink],i)=>{
  const key='s'+String(i+1).padStart(2,'0');
  const [price,quantity,unit,link]=skinPrices[key]||[];
  return {key,id:key,brand,name,group,price,quantity,unit,link,finish:group+(quantity?' · '+quantity+' '+unit:''),src:'assets/vanity-'+key+'.webp',type:'Skincare',ref:i<34?'shelf':'ritual',
    rx:group==='Prescription',vessel:{shape,body:'#'+body,cap:'#'+cap,ink:'#'+ink,accent:'#'+ink,volume:''}};
});
const kit=[
 ['pouch','Tech pouch','Organizer','Storage'],['dell','Laptop','Dell','Computer'],['cord','Coiled cable','USB','Cable'],['lead','White cable','USB','Cable'],['wire','Black cable','USB','Cable'],
 ['dongle','USB-C to USB adapter','USB','Adapter'],['ether','USB-C Ethernet adapter','USB','Network'],['lan','USB-A Ethernet adapter','USB','Network','ether'],['stick','Flash drive','USB','Storage'],
 ['bank','Magnetic power bank','Maker','Power'],['wired','Lightning earphones','Apple','Audio'],['bose','NC 700 headphones','Bose','Audio'],
 ['reader','Kindle','Amazon','Reading'],['spray','Travel body spray','Travel','Care'],['wipes','Pocket wipes','Travel','Care'],['carton','Paracetamol','Personal kit','Medicine'],
 ['rotring','Ballpoint pen','Rotring','Writing'],['pencil','Mechanical pencil','Rotring','Writing'],['gs','GS01 pen','OHTO','Writing'],['gsmp','GS01 pencil','OHTO','Writing','gs'],
 ['casio','G-Shock','Casio','Time'],['beam','Headlamp','Arlec','Lighting'],['keys','Home and car keys','Key ring','Access'],['badge','Work keys','Retractable lanyard','Access'],['belt','Leather belt','Everyday','Clothing'],['mb','MacBook Pro','Apple','Computer'],
 ['hpz','ZBook','HP','Computer','dell'],['qc','QuietComfort 35 II','Bose','Audio','bose'],['rush','RUSH12 2.0','5.11','Bags','edc-daypack'],['edge','The Edge wallet','The Edge','Wallet','edc-card'],['ray','Chromance','Ray-Ban','Eyewear','edc-shades']
];
const kitchen=[
 ['oyster','Signature Dutch oven','Le Creuset','7 qt · Oyster'],['blend','5200 blender','Vitamix','Countertop'],['mixer','Artisan stand mixer','KitchenAid','Countertop'],['cerise','Signature Dutch oven','Le Creuset','2.25 qt · Cerise'],
 ['ironpan','Cast iron skillet','Inherited','Family cookware'],['santoku','iChef Santoku','DFD','7 inch · Kitchen prep'],['braise','Braiser','Le Creuset','Author’s wish list'],['steelpan','Steel fry pan','Le Creuset','Stainless steel'],['saute','Sauté pan','All-Clad','6 qt · Stainless steel'],['stock','Stockpot','Kitchen','Stainless steel'],
 ['grinder','Coffee grinder','Kitchen','Countertop'],['toaster','Toaster','Kitchen','Two slice'],
 ['opener','Can opener','OXO','Kitchen prep'],['peel','Peeler','OXO','Kitchen prep'],['strain','Strainer','OXO','Kitchen prep'],['tongs','Tongs','OXO','Kitchen prep'],['pop','Pop container','OXO','Storage'],
 ['cup','Travel mug','YETI','Drinkware'],['flask','Water bottle','24Bottles','Drinkware'],['brew','Drip brewer','Mr. Coffee','Countertop'],['spatula','Metal spatula','Thrifted','Wood handle']
];
export const carryItems=kit.map(([key,name,brand,group,asset=key],i)=>({key,id:key,brand,name,group,finish:group,src:'assets/'+(asset.startsWith('edc-')?asset:'gear-'+asset)+'.webp',type:'Everyday carry',ref:i<20?'office':'tech'}));
export const homeItems=kitchen.map(([key,name,brand,finish],i)=>({key,id:key,brand,name,group:'Kitchen',finish,src:'assets/home-'+key+'.webp',type:'Buy it for life',ref:i<12?'kitchen':'cheap',owner:i<6?'Original post':i===6?'Wish list':'Comment pick'}));
