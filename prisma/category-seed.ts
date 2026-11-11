import { PrismaClient } from "../app/generated/prisma/client";

type SeedCategory = {
  name: string;
  slug: string;
  sortOrder?: number;
  keywords?: string;
  children?: SeedCategory[];
};

/**
 * Marketplace category tree. Existing slugs must stay stable so Admin
 * "Sync from seed" upserts in place. Do not nest new children under a
 * slug that is already a leaf — that would block listing on that node.
 */
export const CATEGORY_TREE: SeedCategory[] = [
  {
    name: "Electronics",
    slug: "electronics",
    sortOrder: 1,
    children: [
      {
        name: "Mobiles",
        slug: "electronics-mobiles",
        children: [
          { name: "Smartphones", slug: "electronics-mobiles-smartphones", keywords: "mobile phone android iphone 5g smartphones redmi samsung vivo oppo realme pixel oneplus" },
          { name: "Feature Phones", slug: "electronics-mobiles-feature-phones", keywords: "keypad phone basic mobile jio feature phone dual sim" },
          {
            name: "Mobile Accessories",
            slug: "electronics-mobiles-accessories",
            keywords: "case cover cable",
            children: [
              { name: "Chargers & Cables", slug: "electronics-mobiles-chargers", keywords: "charger cable adapter fast charging type c usb c lightning brick" },
              { name: "Cases & Covers", slug: "electronics-mobiles-cases", keywords: "back cover phone case tempered glass flip cover pouch" },
              { name: "Power Banks", slug: "electronics-mobiles-powerbanks", keywords: "power bank portable charger 10000mah 20000mah" },
              { name: "Screen Guards", slug: "electronics-mobiles-screen-guards", keywords: "tempered glass screen protector gorilla glass" },
              { name: "Memory Cards", slug: "electronics-mobiles-memory-cards", keywords: "sd card microsd memory card pendrive otg" },
              { name: "Selfie Sticks & Gimbals", slug: "electronics-mobiles-selfie", keywords: "selfie stick tripod gimbal ring light" },
            ],
          },
        ],
      },
      {
        name: "Audio",
        slug: "electronics-audio",
        children: [
          { name: "Earbuds & TWS", slug: "electronics-audio-earbuds", keywords: "earbuds tws wireless earphone bluetooth airdopes airpods buds" },
          { name: "Headphones", slug: "electronics-audio-headphones", keywords: "headphone over ear wired wireless headset" },
          { name: "Speakers", slug: "electronics-audio-speakers", keywords: "speaker bluetooth soundbar home audio party speaker" },
          { name: "Neckbands", slug: "electronics-audio-neckbands", keywords: "neckband bluetooth earphone wireless in ear" },
          { name: "Microphones", slug: "electronics-audio-mics", keywords: "microphone mic condenser lapel podcast" },
        ],
      },
      {
        name: "Laptops & Computers",
        slug: "electronics-laptops",
        children: [
          { name: "Laptops", slug: "electronics-laptops-laptops", keywords: "laptop notebook computer dell hp lenovo asus macbook" },
          { name: "Gaming Laptops", slug: "electronics-laptops-gaming", keywords: "gaming laptop rtx graphic card nvidia" },
          { name: "Computer Accessories", slug: "electronics-laptops-accessories", keywords: "keyboard mouse monitor webcam pendrive usb hub" },
          { name: "Tablets", slug: "electronics-laptops-tablets", keywords: "tablet ipad android tab" },
          { name: "Printers & Scanners", slug: "electronics-laptops-printers", keywords: "printer scanner inkjet laser toner" },
          { name: "Storage", slug: "electronics-laptops-storage", keywords: "ssd hdd hard disk external drive nvme" },
        ],
      },
      {
        name: "Wearables",
        slug: "electronics-wearables",
        children: [
          { name: "Smartwatches", slug: "electronics-wearables-smartwatches", keywords: "smartwatch fitness apple boat noise fireboltt" },
          { name: "Fitness Bands", slug: "electronics-wearables-fitness-bands", keywords: "fitness band mi band activity tracker" },
        ],
      },
      {
        name: "Cameras",
        slug: "electronics-cameras",
        children: [
          { name: "DSLR & Mirrorless", slug: "electronics-cameras-dslr", keywords: "dslr camera mirrorless canon nikon sony" },
          { name: "Action Cameras", slug: "electronics-cameras-action", keywords: "gopro action camera insta360" },
          { name: "Camera Accessories", slug: "electronics-cameras-accessories", keywords: "tripod lens bag memory card camera" },
        ],
      },
      {
        name: "Smart Home",
        slug: "electronics-smarthome",
        children: [
          { name: "Smart Lights", slug: "electronics-smarthome-lights", keywords: "smart bulb alexa google light strip" },
          { name: "Security Cameras", slug: "electronics-smarthome-cctv", keywords: "cctv ip camera doorbell security" },
          { name: "Smart Plugs & Assistants", slug: "electronics-smarthome-plugs", keywords: "smart plug alexa echo google nest" },
        ],
      },
    ],
  },
  {
    name: "TVs & Appliances",
    slug: "tvs-appliances",
    sortOrder: 2,
    children: [
      {
        name: "Televisions",
        slug: "tvs-appliances-televisions",
        children: [
          { name: "LED TVs", slug: "tvs-appliances-led-tvs", keywords: "led tv television 32 inch 43 inch 55 inch" },
          { name: "Smart TVs", slug: "tvs-appliances-smart-tvs", keywords: "smart tv android tv fire tv google tv" },
        ],
      },
      {
        name: "Home Appliances",
        slug: "tvs-appliances-home",
        children: [
          { name: "Washing Machines", slug: "tvs-appliances-washing-machines", keywords: "washing machine washer semi automatic front load top load" },
          { name: "Refrigerators", slug: "tvs-appliances-refrigerators", keywords: "fridge refrigerator double door single door freezer" },
          { name: "Air Conditioners", slug: "tvs-appliances-ac", keywords: "ac air conditioner split inverter 1 ton 1.5 ton" },
          { name: "Mixer Grinders", slug: "tvs-appliances-mixer-grinders", keywords: "mixer grinder juicer blender prestige" },
          { name: "Microwave Ovens", slug: "tvs-appliances-microwave", keywords: "microwave oven convection grill otg" },
          { name: "Water Purifiers", slug: "tvs-appliances-purifiers", keywords: "ro uv water purifier kent aquaguard" },
          { name: "Irons & Steamers", slug: "tvs-appliances-irons", keywords: "iron steam iron press garment steamer" },
          { name: "Fans", slug: "tvs-appliances-fans", keywords: "ceiling fan pedestal table fan cooler" },
          { name: "Geysers", slug: "tvs-appliances-geysers", keywords: "geyser water heater instant storage" },
          { name: "Vacuum Cleaners", slug: "tvs-appliances-vacuum", keywords: "vacuum cleaner wet dry mop robot" },
        ],
      },
      {
        name: "Kitchen Appliances",
        slug: "tvs-appliances-kitchen",
        children: [
          { name: "Induction & Chimneys", slug: "tvs-appliances-induction", keywords: "induction cooktop chimney hob stove" },
          { name: "Air Fryers", slug: "tvs-appliances-airfryer", keywords: "air fryer oven toaster" },
          { name: "Electric Kettles", slug: "tvs-appliances-kettles", keywords: "kettle electric kettle flask" },
        ],
      },
    ],
  },
  {
    name: "Fashion",
    slug: "fashion",
    sortOrder: 3,
    children: [
      {
        name: "Men",
        slug: "fashion-men",
        children: [
          { name: "T-Shirts & Shirts", slug: "fashion-men-tshirts", keywords: "tshirt t-shirt tee shirt men polo casual formal menswear" },
          { name: "Jeans & Trousers", slug: "fashion-men-jeans", keywords: "jeans pant trouser men denim chinos cargo" },
          { name: "Shoes", slug: "fashion-men-shoes", keywords: "shoes men sneaker formal sports sandal loafers" },
          { name: "Ethnic Wear", slug: "fashion-men-ethnic", keywords: "kurta pajama sherwani nehru jacket ethnic men" },
          { name: "Innerwear", slug: "fashion-men-innerwear", keywords: "vest underwear brief trunk boxers innerwear men" },
          { name: "Winterwear", slug: "fashion-men-winter", keywords: "jacket hoodie sweater sweatshirt blazer men" },
          { name: "Sportswear", slug: "fashion-men-sportswear", keywords: "trackpant shorts gym wear sports men" },
          { name: "Accessories", slug: "fashion-men-accessories", keywords: "belt wallet cap sunglasses handkerchief men" },
        ],
      },
      {
        name: "Women",
        slug: "fashion-women",
        children: [
          { name: "Sarees", slug: "fashion-women-sarees", keywords: "saree sari silk banarasi designer kanjeevaram" },
          { name: "Kurtas & Kurtis", slug: "fashion-women-kurtas", keywords: "kurta kurti ethnic wear anarkali tunic" },
          { name: "Western Wear", slug: "fashion-women-western", keywords: "top jeans western blouse shirt women" },
          { name: "Dresses & Gowns", slug: "fashion-women-dresses", keywords: "dress gown party wear maxi midi women" },
          { name: "Lehengas & Ethnic Sets", slug: "fashion-women-lehengas", keywords: "lehenga choli salwar kameez palazzo set ethnic" },
          { name: "Dupattas & Stoles", slug: "fashion-women-dupattas", keywords: "dupatta stole scarf shawl" },
          { name: "Lingerie & Innerwear", slug: "fashion-women-lingerie", keywords: "bra panty lingerie innerwear nightwear" },
          { name: "Handbags", slug: "fashion-women-handbags", keywords: "handbag purse clutch sling tote bag women" },
          { name: "Footwear", slug: "fashion-women-footwear", keywords: "heels sandals flats juttis sneakers women shoes" },
          { name: "Winterwear", slug: "fashion-women-winter", keywords: "jacket sweater hoodie shrug women winter" },
        ],
      },
      {
        name: "Kids Fashion",
        slug: "fashion-kids",
        children: [
          { name: "Boys Clothing", slug: "fashion-kids-boys", keywords: "boys tshirt shirt pant kids clothing" },
          { name: "Girls Clothing", slug: "fashion-kids-girls", keywords: "girls frock dress lehenga kids clothing" },
          { name: "Kids Footwear", slug: "fashion-kids-footwear", keywords: "kids shoes sandals school shoes" },
        ],
      },
    ],
  },
  {
    name: "Beauty",
    slug: "beauty",
    sortOrder: 4,
    children: [
      {
        name: "Makeup",
        slug: "beauty-makeup",
        children: [
          { name: "Lipstick", slug: "beauty-makeup-lipstick", keywords: "lipstick lip color matte liquid gloss crayon" },
          { name: "Face Makeup", slug: "beauty-makeup-face", keywords: "foundation compact blush primer concealer compact powder" },
          { name: "Eye Makeup", slug: "beauty-makeup-eyes", keywords: "kajal eyeliner mascara kohl eyeshadow" },
          { name: "Nail Care", slug: "beauty-makeup-nails", keywords: "nail polish remover manicure" },
        ],
      },
      {
        name: "Skin Care",
        slug: "beauty-skincare",
        children: [
          { name: "Moisturizers", slug: "beauty-skincare-moisturizers", keywords: "moisturizer cream face lotion hydrating" },
          { name: "Sunscreen", slug: "beauty-skincare-sunscreen", keywords: "sunscreen spf sun protection lotion" },
          { name: "Cleansers", slug: "beauty-skincare-cleansers", keywords: "face wash cleanser foaming gel" },
          { name: "Serums & Face Oils", slug: "beauty-skincare-serums", keywords: "serum vitamin c niacinamide face oil" },
          { name: "Face Masks", slug: "beauty-skincare-masks", keywords: "face mask sheet pack clay" },
        ],
      },
      {
        name: "Hair Care",
        slug: "beauty-hair",
        children: [
          { name: "Shampoo & Conditioner", slug: "beauty-hair-shampoo", keywords: "shampoo conditioner hair wash" },
          { name: "Hair Oil & Serum", slug: "beauty-hair-oil", keywords: "hair oil serum amla coconut argan" },
          { name: "Hair Color & Styling", slug: "beauty-hair-color", keywords: "hair color dye gel wax straightener" },
        ],
      },
      {
        name: "Bath & Body",
        slug: "beauty-bath",
        children: [
          { name: "Soaps & Body Wash", slug: "beauty-bath-soap", keywords: "soap body wash shower gel" },
          { name: "Deodorants", slug: "beauty-bath-deo", keywords: "deodorant deo roll on antiperspirant" },
          { name: "Fragrances", slug: "beauty-bath-fragrance", keywords: "perfume cologne attar fragrance edt" },
        ],
      },
    ],
  },
  {
    name: "Home & Furniture",
    slug: "home-furniture",
    sortOrder: 5,
    children: [
      {
        name: "Furniture",
        slug: "home-furniture-furniture",
        children: [
          { name: "Sofas & Seating", slug: "home-furniture-sofas", keywords: "sofa couch seating living room recliner" },
          { name: "Beds & Wardrobes", slug: "home-furniture-beds", keywords: "bed wardrobe almirah mattress bedroom" },
          { name: "Tables & Chairs", slug: "home-furniture-tables", keywords: "dining table study table chair office" },
          { name: "Storage & Racks", slug: "home-furniture-storage", keywords: "shelf rack shoe rack tv unit storage" },
        ],
      },
      {
        name: "Home Decor",
        slug: "home-furniture-decor",
        children: [
          { name: "Wall Decor", slug: "home-furniture-wall-decor", keywords: "wall decor painting frame clock sticker" },
          { name: "Lighting", slug: "home-furniture-lighting", keywords: "lamp light bulb led chandelier night lamp" },
          { name: "Showpieces", slug: "home-furniture-showpieces", keywords: "showpiece idol figurine vase decor" },
          { name: "Curtains & Blinds", slug: "home-furniture-curtains", keywords: "curtain blinds drape window" },
        ],
      },
      {
        name: "Kitchen & Dining",
        slug: "home-furniture-kitchen",
        children: [
          { name: "Cookware", slug: "home-kitchen-cookware", keywords: "kadhai tawa pressure cooker pan nonstick" },
          { name: "Dinnerware", slug: "home-kitchen-dinnerware", keywords: "plate bowl glass dinner set crockery" },
          { name: "Kitchen Storage", slug: "home-kitchen-storage", keywords: "container jar spice box lunch box" },
          { name: "Kitchen Tools", slug: "home-kitchen-tools", keywords: "chopper knife peeler grater spatula" },
        ],
      },
      {
        name: "Furnishing",
        slug: "home-furniture-furnishing",
        children: [
          { name: "Bedsheets & Blankets", slug: "home-furnishing-bedsheets", keywords: "bedsheet blanket comforter duvet pillow cover" },
          { name: "Bath Linen", slug: "home-furnishing-bath", keywords: "towel bath mat bathrobe" },
          { name: "Cushions & Mats", slug: "home-furnishing-cushions", keywords: "cushion pillow floor mat doormat" },
        ],
      },
    ],
  },
  {
    name: "Grocery",
    slug: "grocery",
    sortOrder: 6,
    children: [
      {
        name: "Staples",
        slug: "grocery-staples",
        children: [
          { name: "Rice & Flour", slug: "grocery-staples-rice", keywords: "rice atta flour basmati wheat daliya maida sooji" },
          { name: "Pulses", slug: "grocery-staples-pulses", keywords: "dal pulse moong chana masoor toor urad" },
          { name: "Oils & Ghee", slug: "grocery-staples-oils", keywords: "oil ghee mustard sunflower olive refined" },
          { name: "Spices", slug: "grocery-staples-spices", keywords: "masala spice turmeric chilli garam masala" },
          { name: "Sugar & Salt", slug: "grocery-staples-sugar", keywords: "sugar salt jaggery gur sweetener" },
        ],
      },
      {
        name: "Snacks & Beverages",
        slug: "grocery-snacks",
        children: [
          { name: "Namkeen & Chips", slug: "grocery-snacks-namkeen", keywords: "namkeen chips bhujia farsan wafers" },
          { name: "Biscuits & Cookies", slug: "grocery-snacks-biscuits", keywords: "biscuit cookie rusk khari" },
          { name: "Tea & Coffee", slug: "grocery-snacks-tea", keywords: "tea coffee green tea chai" },
          { name: "Health Drinks", slug: "grocery-snacks-drinks", keywords: "horlicks bournvita juice squash health drink" },
          { name: "Dry Fruits", slug: "grocery-snacks-dryfruits", keywords: "almond cashew raisin dry fruit pista walnut" },
        ],
      },
    ],
  },
  {
    name: "Baby & Kids",
    slug: "baby-kids",
    sortOrder: 7,
    children: [
      { name: "Diapers & Wipes", slug: "baby-kids-diapers", keywords: "diaper nappy pampers huggies wipes" },
      { name: "Baby Clothing", slug: "baby-kids-clothing", keywords: "infant clothes romper onesie baby dress" },
      {
        name: "Toys & Games",
        slug: "baby-kids-toys",
        keywords: "toy game puzzle doll",
        children: [
          { name: "Educational Toys", slug: "baby-kids-toys-educational", keywords: "toy learning blocks puzzle abacus" },
          { name: "Soft Toys", slug: "baby-kids-toys-soft", keywords: "teddy bear soft toy plush doll" },
          { name: "Remote Control Toys", slug: "baby-kids-toys-rc", keywords: "rc car remote control toy helicopter" },
          { name: "Board Games", slug: "baby-kids-toys-board", keywords: "board game ludo chess cards uno" },
        ],
      },
      { name: "School Supplies", slug: "baby-kids-school", keywords: "bag bottle lunchbox stationery school" },
      {
        name: "Baby Care",
        slug: "baby-kids-care",
        children: [
          { name: "Baby Bath & Skin", slug: "baby-kids-bath", keywords: "baby lotion oil powder shampoo johnson himalaya" },
          { name: "Feeding", slug: "baby-kids-feeding", keywords: "feeding bottle nipple formula sippy cup" },
          { name: "Strollers & Gear", slug: "baby-kids-strollers", keywords: "stroller pram car seat walker" },
        ],
      },
    ],
  },
  {
    name: "Sports & Fitness",
    slug: "sports-fitness",
    sortOrder: 8,
    children: [
      { name: "Gym Equipment", slug: "sports-gym", keywords: "dumbbell treadmill yoga mat home gym kettlebell" },
      { name: "Cricket", slug: "sports-cricket", keywords: "cricket bat ball stumps gloves pads" },
      { name: "Football", slug: "sports-football", keywords: "football soccer shoes goalkeeper" },
      { name: "Cycling", slug: "sports-cycling", keywords: "cycle bicycle helmet pump lock" },
      { name: "Badminton", slug: "sports-badminton", keywords: "badminton racket shuttlecock yonex" },
      { name: "Yoga", slug: "sports-yoga", keywords: "yoga mat block strap pilates" },
      { name: "Running & Training", slug: "sports-running", keywords: "running shoes skipping rope resistance band" },
    ],
  },
  {
    name: "Books & Stationery",
    slug: "books-stationery",
    sortOrder: 9,
    children: [
      { name: "Books", slug: "books-fiction", keywords: "novel book reading fiction nonfiction" },
      { name: "Notebooks & Diaries", slug: "books-notebooks", keywords: "notebook diary register journal" },
      { name: "Pens & Pencils", slug: "books-pens", keywords: "pen pencil marker highlighter gel" },
      { name: "Exam Prep", slug: "books-exam", keywords: "jee neet upsc board exam guide sample paper" },
      { name: "Children's Books", slug: "books-children", keywords: "story book picture book kids coloring" },
      { name: "Art Supplies", slug: "books-art", keywords: "crayon colour sketch paint brush canvas" },
    ],
  },
  {
    name: "Automotive",
    slug: "automotive",
    sortOrder: 10,
    children: [
      { name: "Bike Accessories", slug: "automotive-bike", keywords: "helmet cover lock bike mobile holder" },
      { name: "Car Accessories", slug: "automotive-car", keywords: "seat cover mat perfume charger car" },
      { name: "Helmets", slug: "automotive-helmets", keywords: "helmet riding safety isi" },
      { name: "Car Care", slug: "automotive-car-care", keywords: "car shampoo polish wax microfiber" },
      { name: "Riding Gear", slug: "automotive-riding-gear", keywords: "riding jacket gloves knee guard" },
      { name: "Vehicle Lights", slug: "automotive-lights", keywords: "headlight fog lamp led indicator" },
    ],
  },
  {
    name: "Pet Supplies",
    slug: "pet-supplies",
    sortOrder: 11,
    children: [
      { name: "Dog Food", slug: "pet-dog-food", keywords: "dog food pedigree drools royal canin" },
      { name: "Cat Food", slug: "pet-cat-food", keywords: "cat food whiskas me-o kitty" },
      { name: "Pet Accessories", slug: "pet-accessories", keywords: "leash collar bowl bed pet" },
      { name: "Pet Grooming", slug: "pet-grooming", keywords: "pet shampoo brush tick flea" },
      { name: "Pet Toys", slug: "pet-toys", keywords: "chew toy ball pet toy" },
    ],
  },
  {
    name: "Health & Wellness",
    slug: "health-wellness",
    sortOrder: 12,
    children: [
      { name: "Vitamins & Supplements", slug: "health-vitamins", keywords: "vitamin protein supplement omega multivitamin" },
      { name: "Medical Devices", slug: "health-devices", keywords: "bp monitor thermometer glucometer oximeter" },
      { name: "Ayurveda", slug: "health-ayurveda", keywords: "ayurvedic herbal churna chyawanprash" },
      { name: "Protein & Nutrition", slug: "health-protein", keywords: "whey protein mass gainer bcaa creatine" },
      { name: "First Aid", slug: "health-first-aid", keywords: "bandage antiseptic cotton first aid kit" },
      { name: "Adult Care", slug: "health-adult", keywords: "adult diaper sanitizer mask thermometer" },
    ],
  },
  {
    name: "Jewellery",
    slug: "jewellery",
    sortOrder: 13,
    children: [
      { name: "Fashion Jewellery", slug: "jewellery-fashion", keywords: "earring necklace artificial jewellery set" },
      { name: "Gold & Silver", slug: "jewellery-gold", keywords: "gold silver coin chain 22k 18k" },
      { name: "Watches", slug: "jewellery-watches", keywords: "watch wrist analog digital titan fossil" },
      { name: "Earrings", slug: "jewellery-earrings", keywords: "earring jhumka stud hoop bali" },
      { name: "Necklaces & Chains", slug: "jewellery-necklaces", keywords: "necklace chain pendant mangalsutra" },
      { name: "Bangles & Bracelets", slug: "jewellery-bangles", keywords: "bangle bracelet kada kangan" },
    ],
  },
  {
    name: "Bags & Luggage",
    slug: "bags-luggage",
    sortOrder: 14,
    children: [
      { name: "Backpacks", slug: "bags-backpacks", keywords: "backpack school bag laptop bag rucksack" },
      { name: "Luggage", slug: "bags-luggage-trolley", keywords: "suitcase trolley strolley duffle travel bag" },
      { name: "Wallets", slug: "bags-wallets", keywords: "wallet purse card holder leather" },
      { name: "Laptop Bags", slug: "bags-laptop", keywords: "laptop bag sleeve messenger office" },
    ],
  },
];

export async function seedCategories(prisma: PrismaClient): Promise<Record<string, string>> {
  const slugToId: Record<string, string> = {};

  async function createNode(node: SeedCategory, parentId: string | null, sortOrder: number) {
    const cat = await prisma.category.upsert({
      where: { slug: node.slug },
      update: { name: node.name, parentId, sortOrder, keywords: node.keywords, isActive: true },
      create: { name: node.name, slug: node.slug, parentId, sortOrder, keywords: node.keywords, isActive: true },
    });
    slugToId[node.slug] = cat.id;
    if (node.children) {
      for (let i = 0; i < node.children.length; i++) {
        await createNode(node.children[i], cat.id, i);
      }
    }
  }

  for (let i = 0; i < CATEGORY_TREE.length; i++) {
    await createNode(CATEGORY_TREE[i], null, CATEGORY_TREE[i].sortOrder ?? i);
  }

  return slugToId;
}
