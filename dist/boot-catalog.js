// Snapshot reviewed on 2026-12-11. Each tuple holds the sold USD price,
// US men's size on the listing, and Grailed's canonical listing slug.
// Shipping-inclusive sales and listings without a visible sold price are excluded.
export const products = [
  {
    id:"iron",
    brand:"Red Wing",
    name:"Iron Ranger",
    variant:"8111 · Amber Harness",
    retail:349.99,
    style:"Heritage",
    color:"Brown",
    toe:"Cap toe",
    sole:"Mini-lug",
    material:"Oil-tanned leather",
    link:"https://www.redwingshoes.com/mens/heritage/iron-ranger/iron-ranger-08111.html?bvstate=pg%3A8%2Fct%3Ar&cgid=mens",
    note:"Amber Harness 8111. One sale includes a boot tree.",
    sales:[
      [185,7.5,"88876726-red-wing-red-wing-iron-ranger-boots-8111-size-us7-5"],
      [140,9,"55332043-red-wing-x-streetwear-red-wing-leather-8111-iron-ranger-boots"],
      [119,9,"87229539-red-wing-vintage-red-wing-8111-iron-ranger-leather-boots-brown"],
      [190,9.5,"72814867-red-wing-red-wing-iron-ranger-8111-with-new-vibram-lug-sole-9-5d"],
      [190,10,"26059780-red-wing-red-wing-8111-iron-ranger-in-amber-harness-size-10d"],
      [126,9.5,"91481996-red-wing-red-wing-iron-ranger-8111-amber-harness-size-9-5d"]
    ]
  },
  {
    id:"capt",
    brand:"Thursday",
    name:"Captain",
    variant:"Arizona Adobe",
    retail:199,
    style:"Heritage",
    color:"Brown",
    toe:"Cap toe",
    sole:"Studded",
    material:"Matte leather",
    link:"https://thursdayboots.com/products/mens-captain-boot-arizona-adobe",
    note:"Standard Captain across several leather colors, including Arizona Adobe and Black Matte.",
    sales:[
      [90,10.5,"29329311-thursday-boot-company-thursday-captain-boots-size-10-5-arizona-adobe-brown"],
      [90,13,"56259546-thursday-boot-company-thursday-captain-black-matte"],
      [60,11,"78079589-thursday-boot-company-thursday-boots-captain-tobacco-size-11"],
      [101,10,"18708369-thursday-boot-company-thursday-boots-captain-in-dark-olive"],
      [100,10.5,"43723483-thursday-boot-company-chromexcel-cxl-color-8-captain-boot"],
      [87,11,"10091797-thursday-boot-company-thursday-boot-co-terracotta-captain-boot-11d"]
    ]
  },
  {
    id:"black",
    brand:"Red Wing",
    name:"Blacksmith",
    variant:"3345 · Black Prairie",
    retail:329.99,
    style:"Heritage",
    color:"Black",
    toe:"Plain toe",
    sole:"Mini-lug",
    material:"Oil-tanned leather",
    link:"https://www.redwingshoes.com/mens/heritage/blacksmith/blacksmith-03345.html?bvstate=pg%3A4%2Fct%3Ar&cgid=mens-blacksmith",
    note:"Black Prairie 3345. Two listings use the same description but have different sellers and listing IDs.",
    sales:[
      [97,10.5,"99230802-red-wing-red-wing-boots-blacksmith-3345"],
      [199,10.5,"85302226-red-wing-red-wing-boots-blacksmith-3345"],
      [155,9.5,"95587425-red-wing-red-wing-heritage-3345-blacksmith-black-prairie-9-5-ee"],
      [165,10,"78183750-red-wing-blacksmith-3345"]
    ]
  },
  {
    id:"moc",
    brand:"Red Wing",
    name:"Classic Moc",
    variant:"875 · Oro Legacy",
    retail:329.99,
    style:"Work & trail",
    color:"Tan",
    toe:"Moc toe",
    sole:"Wedge",
    material:"Oil-tanned leather",
    link:"https://www.redwingshoes.com/mens/heritage/classic-moc/classic-moc-00875.html?cgid=mens-classic-moc6-inch",
    note:"Six-inch 875. Excludes a listing marked factory seconds.",
    sales:[
      [100,9,"71543129-red-wing-875-classic-moc-6-boot"],
      [95,10.5,"45034494-red-wing-the-classic-moc-style-875"],
      [140,9,"41143245-red-wing-red-wing-875-6in-classic-moc-boot-in-brown"],
      [130,10,"90366283-red-wing-red-wing-875"],
      [125,10,"103444402-red-wing-red-wing-heritage-875-6-moc-toe-boots-in-legacy-leather"],
      [175,9,"26128731-red-wing-875-6-classic-moc-toe-oro-legacy"]
    ]
  },
  {
    id:"alden",
    brand:"Alden",
    name:"Indy 403",
    variant:"403 · Brown Chromexcel",
    retail:730,
    style:"Heritage",
    color:"Brown",
    toe:"Moc toe",
    sole:"Low heel",
    material:"Chromexcel leather",
    link:"https://www.theshoemart.com/alden-403-iconic-alden-indy-boot-brown-chromexcel/",
    note:"Brown Chromexcel 403, including multiple widths.",
    sales:[
      [400,8.5,"78782959-alden-alden-indy-boot-403-brown-chromexcel"],
      [300,10,"96608224-alden-indy-403-boot"],
      [300,9.5,"60665494-alden-alden-403-alden-indy-boot-brown-chromexcel"],
      [300,9.5,"76931609-alden-alden-403-indy-boot-brown-chromexcel-9-5d"],
      [350,9.5,"11364334-alden-alden-indy-boot-403-9-5d-brown-chromexcel"],
      [300,8.5,"16640518-alden-403-indy-boots-brown-chromexcel-size-8-5-e"],
      [230,9,"32132677-alden-alden-indy-403-in-brown-chromexcel-neoprene-cork-sole"],
      [280,8,"71100356-alden-alden-indy-403-in-brown-chromexcel-size-8-d"],
      [220,9.5,"32875277-alden-403-chromexcel-indy-boot"],
      [300,8.5,"46394903-alden-indy-boot-403"],
      [215,8.5,"30602379-alden-alden-403-in-brown"]
    ]
  },
  {
    id:"wall",
    brand:"Clarks",
    name:"Wallabee Boot",
    variant:"Maple suede",
    retail:150,
    style:"Everyday",
    color:"Tan",
    toe:"Moc toe",
    sole:"Wedge",
    material:"Suede",
    link:"https://www.clarks.com/en-us/wallabee-boot/26155516-p",
    note:"Suede Wallabee Boots in maple and brown, including one vintage pair.",
    sales:[
      [60,11,"90888662-clarks-clark-wallabee-boot-maple-suede"],
      [67,11.5,"67093138-clarks-clarks-wallabee-boot-og-maple-suede"],
      [77,10,"88365087-clarks-vintage-clarks-wallabee-brown-suede-boot-size-uk9"],
      [60,9,"38385704-clarks-clark-s-wallabee-boot-dark-brown-suede"]
    ]
  },
  {
    id:"blund",
    brand:"Blundstone",
    name:"Lug 2239",
    variant:"2239 · Rustic Brown",
    retail:219.95,
    style:"Everyday",
    color:"Brown",
    toe:"Plain toe",
    sole:"Deep lug",
    material:"Leather",
    link:"https://buloshoes.com/products/blundstone-mens-2239-chelsea-boot-rustic-brown",
    note:"Rustic Brown 2239 only. Two sales give a limited picture.",
    sales:[
      [90,9,"41600739-blundstone-2239-lug-chelsea-boots-rustic-brown"],
      [81,8,"107537520-blundstone-blundstone-2239-lug-boots"]
    ]
  },
  {
    id:"rm",
    brand:"R.M.Williams",
    name:"Comfort Craftsman",
    variant:"Chestnut yearling",
    retail:589,
    style:"Everyday",
    color:"Brown",
    toe:"Chisel toe",
    sole:"Low heel",
    material:"Yearling leather",
    link:"https://www.rmwilliams.com/comfort-craftsman-boot-yearling-smooth-leather-chestnut.html",
    note:"Leather Comfort Craftsman across colors, including one pair with a replaced heel. Excludes labeled suede and kangaroo variants.",
    sales:[
      [150,10,"73084886-r-m-williams-comfort-craftsman"],
      [200,9.5,"47582920-r-m-williams-comfort-craftsman-chestnut-yearling-aged-chelsea-boots"],
      [75,7.5,"91891501-r-m-williams-rm-williams-comfort-craftsman-brown-chelsea-boots"],
      [225,11,"72850394-r-m-williams-comfort-craftsman"],
      [180,9,"50804588-r-m-williams-rm-williams-comfort-craftsman"],
      [150,11.5,"101892351-r-m-williams-r-m-williams-comfort-craftsman-leather-boot"],
      [75,8,"61841882-r-m-williams-rm-williams-comfort-craftsman-australia-chelsea-black"]
    ]
  },
  {
    id:"docs",
    brand:"Dr. Martens",
    name:"2976 Chelsea",
    variant:"Ambassador · Black",
    retail:180,
    style:"Everyday",
    color:"Black",
    toe:"Plain toe",
    sole:"Grooved",
    material:"Grained leather",
    link:"https://www.drmartens.com/us/en/2976-ambassador-leather-chelsea-boots-black/p/31989001",
    note:"Black 2976 Ambassador. Only two sales. The current model may differ from older versions.",
    sales:[
      [90,9,"75607543-dr-martens-dr-martens-2976-black-ambassador-leather-chelsea-boot"],
      [75,11,"67445860-dr-martens-2976-ambassador-leather-chelsea-boots"]
    ]
  },
  {
    id:"danner",
    brand:"Danner",
    name:"Mountain Light",
    variant:"Brown · GORE-TEX",
    retail:470,
    style:"Work & trail",
    color:"Brown",
    toe:"Plain toe",
    sole:"Deep lug",
    material:"Full-grain leather",
    link:"https://www.danner.com/mtn-light.html",
    note:"Mountain Light across listings without a named collaboration. Includes one pair missing insoles.",
    sales:[
      [320,9,"88888781-danner-danner-mountain-light-boots"],
      [270,12,"69753400-danner-danner-mountain-light-hiking-brown-leather-boots-us-12"],
      [160,13,"83166324-danner-danner-mountain-light-brown-boots-size-13"],
      [230,9,"62021148-danner-danner-mountain-light-boots"],
      [250,10,"99850770-danner-mountain-light-hiking-boots"],
      [200,9,"50648855-danner-danner-mountain-light-hiking-boots"],
      [285,11,"81773615-danner-mountain-light-hiking-boots"]
    ]
  },
  {
    id:"timber",
    brand:"Timberland",
    name:"Premium 6″",
    variant:"Wheat nubuck",
    retail:220,
    style:"Work & trail",
    color:"Tan",
    toe:"Plain toe",
    sole:"Deep lug",
    material:"Nubuck",
    link:"https://www.timberland.com/en-us/p/men/footwear-10039/mens-timberland-premium-6-inch-waterproof-boot-TB110061713",
    note:"Wheat Premium six-inch boots. Excludes Field Boots and pairs labeled Dark Wheat.",
    sales:[
      [192,14,"88027661-timberland-timberland-6-inch-premium-boot-wheat"],
      [105,12,"80097553-timberland-wheat-timberland-6-inch-premium-waterproof-boots"],
      [69,9,"62526568-streetwear-x-timberland-timberland-premium-6-inch-wheat-boots"],
      [65,10,"93922421-timberland-timberland-men-s-premium-6-inch-leather-boot-wheat-nubuck"],
      [120,9.5,"76978371-timberland-6-inch-premium-timberland-boot-wheat-nubuck-size-9-5-wide"],
      [66,13,"32387209-timberland-timberland-premium-6-inch-boots-wheat-nubuck-size-13"]
    ]
  },
  {
    id:"doc",
    brand:"Dr. Martens",
    name:"1460 Smooth",
    variant:"Smooth · Black",
    retail:180,
    style:"Work & trail",
    color:"Black",
    toe:"Plain toe",
    sole:"Grooved",
    material:"Smooth leather",
    link:"https://www.drmartens.com/us/en/1460-smooth-leather-lace-up-boots-black/p/11822006",
    note:"1460 Smooth, excluding pairs labeled Mono, Nappa or Made in England.",
    sales:[
      [145,9,"32705631-dr-martens-dr-martens-1460-black-smooth-leather-lace-up-boots"],
      [30,10,"80056485-dr-martens-dr-martens-1460-8-eye-leather-boots-11822006-black-smooth"],
      [55,11,"87509454-dr-martens-dr-martens-1460-smooth-leather"],
      [57,12,"50197927-dr-martens-dr-martens-1460-boots-smooth-leather"],
      [90,12,"50860397-dr-martens-dr-marten-1460-smooth-leather"]
    ]
  }
];

