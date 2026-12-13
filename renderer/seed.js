// Dữ liệu khởi đầu, tổng hợp từ các wiki/guide cộng đồng (tháng 12/2026).
// Game mới ra nên số liệu có thể thay đổi theo bản cập nhật; bạn sửa trực tiếp trong app.
// Quy ước: time = "Day" | "Night" | "All day"; seasons = mảng hoặc ["All year"]; weather = "Any" | "Rain"
window.SEED = (() => {
  // Mã của mỗi mục sinh từ tên (vd "c-calico-koi"), nên thêm/xóa/đổi thứ tự trong danh sách không làm lệch
  // dấu "đã bắt" hay chỉnh sửa của người dùng. Đổi tên một mục gốc = mục mới (mất dấu cũ).
  // legacyId là mã cũ theo thứ tự (c0, c1…) của bản trước, chỉ dùng để chuyển dữ liệu đã lưu một lần.
  // => Danh sách dưới đây phải giữ nguyên thứ tự cũ; mục mới thêm vào CUỐI danh sách.
  const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const withIds = (prefix, arr) => arr.map((x, i) => ({ id: prefix + '-' + slug(x.name), legacyId: prefix + i, ...x }));
  const F = (name, category, habitat, region, time, seasons, weather = 'Any', price = null) => ({
    name, category, habitat, region, time,
    seasons: seasons === 'All year' ? ['All year'] : seasons.split(',').map((s) => s.trim()),
    weather, price,
  });

  const creatures = [
    F('Calico Koi', 'Freshwater Fish', 'Rivers', 'Starsea, Hexia', 'All day', 'All year'),
    F('Grass Carp', 'Freshwater Fish', 'Rivers', 'All regions', 'All day', 'All year'),
    F('Rainbow Trout', 'Freshwater Fish', 'Highland lake', 'All regions', 'Day', 'All year'),
    F('Target Puffer', 'Freshwater Fish', 'Rivers', 'All regions', 'Day', 'Spring, Summer'),
    F('Golden Puffer', 'Freshwater Fish', 'Rivers', 'All regions', 'All day', 'Spring, Summer'),
    F('Mosquitofish', 'Freshwater Fish', 'Rivers', 'All regions', 'All day', 'All year'),
    F('Red-Line Torpedo Barb', 'Freshwater Fish', 'Lowland lake', 'Hexia', 'All day', 'All year'),
    F('Redmoon Snakehead', 'Freshwater Fish', 'Star Waterfall', 'All regions', 'Night', 'All year'),
    F('Fire Eel', 'Freshwater Fish', 'Lowland lake', 'All regions', 'Night', 'Spring, Summer'),
    F('Rose Danio', 'Freshwater Fish', 'Lowland lake', 'Hexia', 'All day', 'Spring, Summer'),
    F('Bluegill', 'Freshwater Fish', 'Rivers', 'All regions', 'Day', 'All year'),
    F('Black Carp', 'Freshwater Fish', 'Rivers', 'Hexia', 'All day', 'All year'),
    F('Rice Fish', 'Freshwater Fish', 'Lowland lake', 'All regions', 'All day', 'All year'),
    F('Shadow Bass', 'Freshwater Fish', 'Rivers', 'All regions', 'Night', 'All year'),
    F('White Cloud Minnow', 'Freshwater Fish', 'Lowland lake', 'Hexia', 'All day', 'All year'),
    F('Taimen', 'Freshwater Fish', 'Highland lake', 'Hexia', 'All day', 'Spring, Summer', 'Any', 220),
    F('Kaluga', 'Freshwater Fish', 'Lowland lake', 'Hexia', 'All day', 'All year', 'Any', 197),
    F('Golden Rainbow Trout', 'Freshwater Fish', 'Highland lake', 'All regions', 'All day', 'All year'),
    F('Sockeye Salmon', 'Freshwater Fish', 'Rivers', 'All regions', 'Day', 'All year'),
    F('Black Tilapia', 'Freshwater Fish', 'Rivers', 'All regions', 'All day', 'All year'),
    F('Red Tilapia', 'Freshwater Fish', 'Rivers', 'Starsea, Hexia', 'All day', 'All year'),
    F('Golden Wonder Killifish', 'Freshwater Fish', 'Rivers', 'Starsea, Hexia', 'All day', 'All year'),
    F('Phoenix Barb', 'Freshwater Fish', 'Rivers', 'Starsea, Hexia', 'All day', 'All year'),
    F('Giant Snakehead', 'Freshwater Fish', 'Rivers', 'Starsea, Hexia', 'All day', 'All year'),
    F('Sweetfish', 'Freshwater Fish', 'Rivers', 'All regions', 'All day', 'Spring, Summer'),
    F('Piranha', 'Freshwater Fish', 'Rivers', 'Taffeh', 'All day', 'All year'),
    F('Neon Tetra', 'Freshwater Fish', 'Rivers', 'Taffeh', 'All day', 'Spring, Summer'),
    F('Oscar', 'Freshwater Fish', 'Lowland lake', 'Taffeh', 'Day', 'All year'),
    F('Obscure Snakehead', 'Freshwater Fish', 'Highland lake', 'Taffeh', 'All day', 'Spring, Summer'),
    F('Blackfin Pearlfish', 'Freshwater Fish', 'Rivers', 'Starsea, Taffeh', 'All day', 'All year'),
    F('Speckled Peacock Bass', 'Freshwater Fish', 'Rivers', 'Starsea, Taffeh', 'All day', 'All year'),
    F('Ropefish', 'Freshwater Fish', 'Rivers', 'Starsea, Taffeh', 'Night', 'All year'),
    F('Blue Neon Cichlid', 'Freshwater Fish', 'Rivers', 'Starsea, Taffeh', 'All day', 'All year'),
    F('Orange-Blotched Pacu', 'Freshwater Fish', 'Rivers', 'Starsea, Taffeh', 'All day', 'All year'),
    F('Arapaima', 'Freshwater Fish', 'Rivers', 'Taffeh', 'All day', 'Winter, Spring'),
    F('Zebrafish', 'Freshwater Fish', 'Rivers', 'All regions', 'All day', 'Winter'),
    F('Noodlefish', 'Freshwater Fish', 'Rivers', 'Starsea', 'All day', 'All year'),
    F('Silver Pacu', 'Freshwater Fish', 'Rivers', 'Taffeh', 'Day', 'Winter, Spring'),
    F('Red-Spotted Loach', 'Freshwater Fish', 'Highland lake', 'All regions', 'Night', 'All year', 'Rain'),
    F('Eel Loach', 'Freshwater Fish', 'Star Waterfall', 'All regions', 'All day', 'All year'),
    F('Yellow Dappled Koi', 'Freshwater Fish', 'Highland lake', 'All regions', 'All day', 'All year', 'Rain'),
    F('Hooksnout Carp', 'Freshwater Fish', 'Rivers', 'All regions', 'All day', 'All year'),
    F("Light's Bitterling", 'Freshwater Fish', 'Rivers', 'All regions', 'All day', 'All year'),
    F('River Tonguesole', 'Freshwater Fish', 'Rivers', 'Starsea, Hexia', 'Night', 'All year'),
    F('Dwarf Snakehead', 'Freshwater Fish', 'Rivers', 'Starsea, Hexia', 'All day', 'All year'),
    F('Sharpbelly', 'Freshwater Fish', 'Highland lake', 'All regions', 'All day', 'Spring, Summer'),
    F('River Trout', 'Freshwater Fish', 'Star Waterfall', 'All regions', 'All day', 'Spring, Summer'),
    F('Red-Striped Perch', 'Freshwater Fish', 'Rivers', 'All regions', 'All day', 'All year'),
    F('Spined Loach', 'Freshwater Fish', 'Rivers', 'All regions', 'Night', 'All year'),
    F('Electric Yellow Cichlid', 'Freshwater Fish', 'Rivers', 'Starsea, Taffeh', 'Day', 'All year'),
    F('Moonfish', 'Saltwater Fish', 'Sea', 'All regions', 'Night', 'All year', 'Any', 189),
    F('Blackspot Tuskfish', 'Saltwater Fish', 'Sea', 'All regions', 'All day', 'All year', 'Any', 197),
    F('Orangeback Fairy-Wrasse', 'Saltwater Fish', 'Sea', 'Hexia', 'All day', 'All year', 'Any', 206),
    F('Peppermint Angelfish', 'Saltwater Fish', 'Sea', 'Hexia', 'Day', 'Spring, Summer', 'Any', 190),
    F('Ornate Angelfish', 'Saltwater Fish', 'Sea', 'All regions', 'Day', 'All year', 'Any', 189),
    F('Seagrass Wrasse', 'Saltwater Fish', 'Sea', 'Taffeh', 'Night', 'Winter, Spring', 'Any', 184),
    F('Bluefin Tuna', 'Saltwater Fish', 'Sea (đảo mùa Tuyết rơi)', 'Starsea', 'All day', 'All year', 'Any', 220),
  ];
  creatures.splice(0, creatures.length, ...withIds('c', creatures));

  const R = (name, tier, station, ingredients, extra = {}) => ({ name, tier, station, ingredients, ...extra });
  const recipes = [
    R('Carrot & Meat Stew', 'Simple', 'Cooking Pot', 'Cà rốt (Plump/Strange) + Meat', { strength: 50, buff: 'Mighty Strike I (40%)', sell: 20, unlock: 'Chef Lv4' }),
    R('Chilled Fruit Noodles', 'Simple', 'Cooking Pot', 'Sweet Fruit + Rare ingredient + Wheat', { strength: 60, buff: 'Power Spread I (40%)', sell: 20, unlock: 'Chef Lv4' }),
    R('Grilled Fish & Veggies', 'Simple', 'Oven', 'Freshwater Fish + Vegetable', { strength: 45, sell: 10, unlock: 'Chef Lv4' }),
    R('Country-Style Congee', 'Simple', 'Cooking Pot', 'Any Mushroom + Any Grain'),
    R('Crab & Clam Stir-Fry', 'Simple', 'Cooking Pot', 'Any Crab + Any Shellfish'),
    R('Four Seasons Soup', 'Simple', 'Cooking Pot', 'Fruit (Plump/Strange) + Any Vegetable'),
    R('Fruity Seafood Laksa', 'Simple', 'Cooking Pot', 'Any Fruit + Any Seafood'),
    R('Grain Porridge', 'Simple', 'Cooking Pot', 'Any Grain + Any Grain'),
    R('Mushroom & Fish Broth', 'Simple', 'Cooking Pot', 'Any Mushroom + Any Fish'),
    R('Mushroom Soup', 'Simple', 'Cooking Pot', 'Any Mushroom + Any Mushroom'),
    R('Crystal Fish Rice', 'Signature', 'Cooking Pot', 'Rare Freshwater Fish + Rice + Vegetable'),
    R('Shrimp & Fish Tempura', 'Signature', 'Cooking Pot', 'Rare Shrimp + Grain + Fish', { strength: 80 }),
    R('Spicy Salsa Wrap', 'Signature', 'Cooking Pot', 'Pepper (Plump/Strange) + Meat + Grain'),
    R('Chakalaka Clam Chowder', 'Signature', 'Cooking Pot', 'Rare Shellfish + Pepper + Vegetable'),
    R('Chromabloom Melon Tea', 'Signature', 'Cooking Pot', '2 Melon + Rare Flower'),
    R('Hearty Mixed Stew', 'Signature', 'Cooking Pot', 'Mushroom + Vegetable + Corn (Plump/Strange)'),
    R('Urchin Shell Steamed Egg', 'Signature', 'Cooking Pot', 'Rare Sea Urchin + Crab + Egg', { strength: 70, sell: 20 }),
    R('Spicy Lobster Soup', 'Signature', 'Cooking Pot', 'Any Fruit + Any Pepper + Rare Lobster', { strength: 90 }),
    R('Rare Crab & Spring Bamboo Broth', 'Signature', 'Cooking Pot', 'Rare Crab + 2 Bamboo Shoot'),
    R('Pitaya Berry Bowl', 'Signature', 'Cooking Pot', 'Dragon Fruit + Blueberry + Milk'),
    R('Dreamy Fish Trio', 'Signature', 'Cooking Pot', 'Gold-grade Saltwater Fish + Mushroom + Tomato'),
    R('Dreamy Fresh-Catch Sushi', 'Banquet', 'Cooking Pot', 'Gold-grade Fish + 2 Rice + Vegetable'),
    R('Dreamy Cabbage Spring Rolls', 'Banquet', 'Cooking Pot', '2 Meat + Vegetable + Gold Cabbage'),
    R('Dreamy Chili-Garlic Crab Pot', 'Banquet', 'Cooking Pot', 'Garlic + Pepper + Meat + Dreamcrown ingredient + Crab', { strength: 190, buff: 'Lightfoot III (100%)', sell: 50, unlock: 'Chef Lv8' }),
    R('Dreamy Tomato Noodle Soup', 'Banquet', 'Cooking Pot', 'Garlic + Wheat + Milk + Dreamcrown ingredient + Tomato', { strength: 190, buff: 'Quick Tilling III (100%)', sell: 50, unlock: 'Chef Lv9' }),
    R('Dreamy Volcano Seafood Rice', 'Banquet', 'Cooking Pot', 'Seafood + Vegetable + Rice + Dreamcrown ingredient + Pepper', { strength: 190, buff: 'Power Spread III (100%)', sell: 50, unlock: 'Chef Lv9' }),
    R('Bamboo Apple Slushie', 'Secret', 'Cooking Pot', 'Bamboo Shoot + Fruit (Plump/Strange)', { note: 'Yunguo dạy' }),
    R('Caterpillar Fungus Herbal Remedy', 'Secret', '', '', { note: 'Dorjelang dạy. Chưa có nguyên liệu, bạn tự bổ sung' }),
    R('Campfire-Grilled Fish', 'Secret', '', '', { note: 'Msafiri dạy. Chưa có nguyên liệu, bạn tự bổ sung' }),
    R('Carapulcra Stew', 'Secret', '', '', { note: 'Harpeno dạy. Chưa có nguyên liệu, bạn tự bổ sung' }),
    R('BBQ Meatshrooms', 'Secret', '', '', { note: 'Rebella dạy. Chưa có nguyên liệu, bạn tự bổ sung' }),
  ];
  recipes.splice(0, recipes.length, ...withIds('r', recipes));

  const N = (name, role, animal, galaxy, birthday, loves, likes, dislikes, meet, teaches = '') => ({ name, role, animal, galaxy, birthday, loves, likes, dislikes, meet, teaches });
  const neighbors = [
    N('Yunguo', 'Cultivator', 'Red panda', 'Hexia', 'Sep 19', 'Apple, Bamboo Log, Bamboo Apple Slushie, Granny\'s Veggie Fried Rice', 'Farm decor, Green, Red, Bamboo, Fertilizer', 'Black, Plastic', 'Có sẵn từ ngày đầu', 'Bamboo Apple Slushie'),
    N('Isaki', 'Battle Beetle Trainer', 'Shiba Inu', 'Hexia', 'Jul 22', 'Kabuto Beetle, Rustic Dog House, Golden Daikabutomaru Statue, Kabuto Rice Bun', 'Beetles, Yellow, Wood, Sporty style', 'Fish and seafood, Classic style', 'Hàng xóm thứ 2 nếu chọn Hexia; Starsea Voyage nếu chọn Taffeh'),
    N('Msafiri', 'Adventure Guide', 'Snow leopard / Caracal (nguồn chưa thống nhất)', 'Taffeh', 'Aug 8', 'Yellowbloom Potted Cactus, Grainharvester\'s Haystacks, Handmade Tabby Cat Plushie', 'Brown, Natural fiber, Grilled dishes', 'Bathtubs, Drinks', 'Hàng xóm thứ 2 nếu chọn Taffeh; Starsea Voyage nếu chọn Hexia', 'Campfire-Grilled Fish'),
    N('Dorjelang', 'Hatmaker', 'Bull', 'Hexia', 'May 2', 'Cloudherder\'s Hatmaking Chest, Caterpillar Fungus Herbal Remedy', 'Red, Orange, Hats, Grilled dishes, Natural fiber', 'Beetles, Metal', 'Starsea Voyages (Hexia H83), Bond 3 + 1 slot', 'Caterpillar Fungus Herbal Remedy'),
    N('Manna', 'Action Actor', 'Golden snub-nosed monkey', 'Hexia', 'Feb 22', 'Chưa xác nhận', 'Black, White, Dishes with fruit, Slippers', 'Spicy dishes, Recycling bins', 'Starsea Voyages (Hexia H83), Bond 3 + 1 slot'),
    N('Harpeno', 'Starsea Patrol Officer', 'Harpy eagle', 'Taffeh', 'Dec 7', 'Harborlight Signal Mood Light, EV Charging Station, Carapulcra Stew', 'Stews, Wood, Glasses, Multicolor', 'Laptops, Glass', 'Starsea Voyages (Taffeh T31), Bond 3 + 1 slot', 'Carapulcra Stew'),
    N('Tika', 'Agriculture Student', 'Alpaca', 'Taffeh', 'Aug 16', 'Avocado', 'Farm decor, Green, Wood, Dishes with fruit', 'Wildgrass, Study supplies', 'Starsea Voyages (Taffeh), Bond 3 + 1 slot'),
    N('Heyu', 'Hot Spring Innkeeper', 'Red-crowned crane', 'Hexia', 'Feb 15', 'Crane of Longevity, Calligraphy Set, Leisurely Pause Tea Stove, Di San Xian', 'White, Black, Desserts', 'Fish and seafood', 'Đến cùng mùa Tuyết rơi (Season of Snowfall)'),
    N('Medowlyn', 'Plushie Designer', 'Sheep', 'Norvanya', 'Jul 5', 'Fluffy Clouds Plushie, Cloudlet Cookies, Sleepymoon Nightgown, Wildgrass', 'Plushies, Blue, White, Flowers, Dresses', 'Metal, Beach critters', 'Đến cùng mùa Tuyết rơi (Season of Snowfall)'),
    N('Rebella', 'Gemsmith', 'Snow leopard', 'Norvanya', 'Feb 9', 'Goldflux Ore, BBQ Meatshrooms', 'Green, Teal, Stone, Meat dishes, Fridges', 'Plastic, Classic style, Vegetarian dishes', 'Đến cùng mùa Tuyết rơi (Season of Snowfall)', 'BBQ Meatshrooms'),
    N('Mobai', 'Coordinator (NPC cố định)', 'Komondor dog', 'Home Planet', 'Feb 19', '', '', '', 'Có sẵn; Loomi Co. housing, giấy phép'),
    N('Elsasani', 'Starsea Racer (NPC cố định)', 'Pink hare', 'Home Planet', '', '', '', '', 'Có sẵn; quản lý chuyến đi Starsea'),
    N('Glenn', 'Shopkeeper (NPC cố định)', 'Squirrel', 'Home Planet', 'May 1', 'Country-Style Congee, Sunlit Tomato Harvest Soup', '', '', 'Có sẵn; cửa hàng Glenn\'s Goods'),
    N('Mors', 'Omni-Gallery Curator (NPC cố định)', 'Ecologist', 'Home Planet', 'Dec 8', 'Seafood Congee', '', '', 'Theo cốt truyện; tặng 35 loài để nhận Giftarium & Omni-Vouchers'),
    N('Trixie', 'Event Coordinator (NPC cố định)', 'Azure-winged magpie', 'Home Planet', '', '', '', '', 'Theo cốt truyện'),
  ];
  neighbors.splice(0, neighbors.length, ...withIds('n', neighbors));

  // ---------- Việt hoá ----------
  // Giữ nguyên tên riêng trong game (tên cá, món, nhân vật, vật phẩm, vùng) để dễ đối chiếu.
  // Chữ gốc tiếng Anh được giữ trong trường _en để vẫn tìm kiếm được bằng tiếng Anh.
  const VI = {
    habitat: {
      Rivers: 'Sông', 'Highland lake': 'Hồ cao nguyên', 'Lowland lake': 'Hồ đồng bằng',
      'Star Waterfall': 'Thác Sao', Sea: 'Biển',
    },
    region: { 'All regions': 'Mọi vùng' },
    station: { 'Cooking Pot': 'Nồi nấu', Oven: 'Lò nướng', Blender: 'Máy xay' },
    galaxy: { 'Home Planet': 'Hành tinh nhà' },
    ingredient: {
      Meat: 'Thịt', 'Sweet Fruit': 'Trái cây ngọt', 'Rare ingredient': 'Nguyên liệu hiếm', Wheat: 'Lúa mì',
      'Freshwater Fish': 'Cá nước ngọt', Vegetable: 'Rau củ', 'Any Mushroom': 'Nấm bất kỳ', 'Any Grain': 'Ngũ cốc bất kỳ',
      'Any Crab': 'Cua bất kỳ', 'Any Shellfish': 'Sò ốc bất kỳ', Fruit: 'Trái cây', 'Any Vegetable': 'Rau củ bất kỳ',
      'Any Fruit': 'Trái cây bất kỳ', 'Any Seafood': 'Hải sản bất kỳ', 'Any Fish': 'Cá bất kỳ',
      'Rare Freshwater Fish': 'Cá nước ngọt hiếm', Rice: 'Gạo', 'Rare Shrimp': 'Tôm hiếm', Grain: 'Ngũ cốc', Fish: 'Cá',
      Pepper: 'Ớt', 'Rare Shellfish': 'Sò ốc hiếm', Melon: 'Dưa lưới', 'Rare Flower': 'Hoa hiếm', Mushroom: 'Nấm',
      Corn: 'Ngô', 'Rare Sea Urchin': 'Nhím biển hiếm', Crab: 'Cua', Egg: 'Trứng', 'Any Pepper': 'Ớt bất kỳ',
      'Rare Lobster': 'Tôm hùm hiếm', 'Rare Crab': 'Cua hiếm', 'Bamboo Shoot': 'Măng', 'Dragon Fruit': 'Thanh long',
      Blueberry: 'Việt quất', Milk: 'Sữa', 'Gold-grade Saltwater Fish': 'Cá nước mặn hạng vàng', Tomato: 'Cà chua',
      'Gold-grade Fish': 'Cá hạng vàng', 'Gold Cabbage': 'Bắp cải vàng', Garlic: 'Tỏi',
      'Dreamcrown ingredient': 'Nguyên liệu Dreamcrown', Seafood: 'Hải sản',
    },
    taste: {
      'Farm decor': 'Đồ trang trí nông trại', Green: 'Xanh lá', Red: 'Đỏ', Bamboo: 'Tre', Fertilizer: 'Phân bón',
      Black: 'Đen', Plastic: 'Nhựa', Beetles: 'Bọ cánh cứng', Yellow: 'Vàng', Wood: 'Gỗ', 'Sporty style': 'Phong cách thể thao',
      'Fish and seafood': 'Cá và hải sản', 'Classic style': 'Phong cách cổ điển', Brown: 'Nâu', 'Natural fiber': 'Sợi tự nhiên',
      'Grilled dishes': 'Món nướng', Bathtubs: 'Bồn tắm', Drinks: 'Đồ uống', Orange: 'Cam', Hats: 'Mũ', Metal: 'Kim loại',
      White: 'Trắng', 'Dishes with fruit': 'Món có trái cây', Slippers: 'Dép lê', 'Spicy dishes': 'Món cay',
      'Recycling bins': 'Thùng tái chế', Stews: 'Món hầm', Glasses: 'Kính mắt', Multicolor: 'Nhiều màu', Laptops: 'Laptop',
      Glass: 'Thủy tinh', Wildgrass: 'Cỏ dại (Wildgrass)', 'Study supplies': 'Đồ dùng học tập', Desserts: 'Món tráng miệng',
      Plushies: 'Thú nhồi bông', Blue: 'Xanh dương', Flowers: 'Hoa', Dresses: 'Váy', 'Beach critters': 'Sinh vật bãi biển',
      Teal: 'Xanh mòng két', Stone: 'Đá', 'Meat dishes': 'Món thịt', Fridges: 'Tủ lạnh', 'Vegetarian dishes': 'Món chay',
    },
    role: {
      Cultivator: 'Nông dân', 'Battle Beetle Trainer': 'Huấn luyện viên bọ chiến', 'Adventure Guide': 'Hướng dẫn viên phiêu lưu',
      Hatmaker: 'Thợ làm mũ', 'Action Actor': 'Diễn viên hành động', 'Starsea Patrol Officer': 'Sĩ quan tuần tra Starsea',
      'Agriculture Student': 'Sinh viên nông nghiệp', 'Hot Spring Innkeeper': 'Chủ nhà trọ suối nước nóng',
      'Plushie Designer': 'Nhà thiết kế thú bông', Gemsmith: 'Thợ kim hoàn', Coordinator: 'Điều phối viên',
      'Starsea Racer': 'Tay đua Starsea', Shopkeeper: 'Chủ cửa hàng', 'Omni-Gallery Curator': 'Quản lý Omni-Gallery',
      'Event Coordinator': 'Điều phối sự kiện',
    },
    animal: {
      'Red panda': 'Gấu trúc đỏ', 'Shiba Inu': 'Chó Shiba Inu', 'Snow leopard': 'Báo tuyết', Caracal: 'Linh miêu tai đen',
      Bull: 'Bò đực', 'Golden snub-nosed monkey': 'Khỉ mũi hếch vàng', 'Harpy eagle': 'Đại bàng Harpy',
      Alpaca: 'Lạc đà Alpaca', 'Red-crowned crane': 'Sếu đầu đỏ', Sheep: 'Cừu', 'Komondor dog': 'Chó Komondor',
      'Pink hare': 'Thỏ rừng hồng', Squirrel: 'Sóc', Ecologist: 'Nhà sinh thái học', 'Azure-winged magpie': 'Chim ác là cánh xanh',
    },
  };
  const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };

  // Dịch một cụm, giữ nguyên số lượng phía trước ("2 Rice") và chú thích trong ngoặc ("Pepper (Plump/Strange)")
  const term = (dict, s) => {
    const m = /^(\d+\s+)?(.*?)(\s*\(.*\))?$/.exec(s.trim());
    return (m[1] || '') + (dict[m[2]] ?? m[2]) + (m[3] || '');
  };
  const terms = (dict, s, sep) => (s ? s.split(sep).map((x) => term(dict, x)).join(sep === ',' ? ', ' : sep) : s);
  const meetVi = (s) => (s || '')
    .replace(/Starsea Voyages?/g, 'Chuyến du hành Starsea')
    .replace('Bond 3 + 1 slot', 'Thân thiết cấp 3 + 1 chỗ trống')
    .replace('housing', 'nhà ở');

  const localize = (item, rules) => {
    const en = [];
    for (const [key, fn] of Object.entries(rules)) {
      const before = item[key];
      if (!before) continue;
      const after = fn(before);
      if (after !== before) { en.push(before); item[key] = after; }
    }
    if (en.length) item._en = en.join(' ');
    return item;
  };

  creatures.forEach((c) => localize(c, {
    habitat: (v) => term(VI.habitat, v),
    region: (v) => VI.region[v] ?? v,
  }));
  recipes.forEach((r) => localize(r, {
    station: (v) => VI.station[v] ?? v,
    ingredients: (v) => terms(VI.ingredient, v, ' + '),
    unlock: (v) => v.replace(/Chef Lv(\d+)/, 'Đầu bếp cấp $1'),
  }));
  neighbors.forEach((n) => localize(n, {
    role: (v) => term(VI.role, v),
    animal: (v) => v.split(' / ').map((x) => term(VI.animal, x)).join(' / '),
    galaxy: (v) => VI.galaxy[v] ?? v,
    birthday: (v) => v.replace(/^([A-Z][a-z]{2}) (\d+)$/, (all, mo, d) => (MONTHS[mo] ? `${d}/${MONTHS[mo]}` : all)),
    likes: (v) => terms(VI.taste, v, ','),
    dislikes: (v) => terms(VI.taste, v, ','),
    meet: meetVi,
  }));

  return { creatures, recipes, neighbors, version: '2026-12' };
})();
