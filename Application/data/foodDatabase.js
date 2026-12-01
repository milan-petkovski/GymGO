/**
 * GymGO Standardized Nutrition & Meal Catalog (560+ items)
 * All nutrition values in per100g are standardized per 100 grams of edible portion.
 */

export const FOOD_CATEGORIES = [
  'All',
  'Poultry & Meat',
  'Fish & Seafood',
  'Eggs & Dairy',
  'Grains & Carbs',
  'Fruits',
  'Vegetables',
  'Nuts & Fats',
  'Supplements',
  'Prepared Meals',
  'Snacks & Sweets',
  'Drinks & Smoothies',
];

function normalizeSearchText(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/\u0111/g, 'dj')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function createFood(id, name, category, protein, carbs, fats, defaultServingGrams, servingLabel) {
  const calories = Math.round(protein * 4 + carbs * 4 + fats * 9);
  const _searchName = normalizeSearchText(name);
  const _searchHaystack = `${_searchName} ${normalizeSearchText(category)} ${normalizeSearchText(servingLabel)}`;
  return {
    id,
    name,
    category,
    per100g: {
      calories,
      protein,
      carbs,
      fats,
    },
    defaultServingGrams,
    servingLabel,
    _searchName,
    _searchHaystack,
  };
}

export const FOOD_DATABASE = [
  // Poultry & Meat (35 items)
  createFood('pm_001', 'Chicken Breast (Cooked, Skinless)', 'Poultry & Meat', 31.0, 0.0, 3.6, 150, '1 medium breast (150g)'),
  createFood('pm_002', 'Chicken Breast (Raw, Skinless)', 'Poultry & Meat', 22.5, 0.0, 2.6, 180, '1 raw breast (180g)'),
  createFood('pm_003', 'Chicken Thigh (Cooked, Skinless)', 'Poultry & Meat', 26.0, 0.0, 10.9, 120, '2 thighs (120g)'),
  createFood('pm_004', 'Chicken Thigh (Roasted with Skin)', 'Poultry & Meat', 24.0, 0.0, 15.5, 130, '1 large thigh (130g)'),
  createFood('pm_005', 'Chicken Drumstick (Roasted)', 'Poultry & Meat', 27.0, 0.0, 9.0, 110, '2 drumsticks (110g)'),
  createFood('pm_006', 'Chicken Wings (Roasted)', 'Poultry & Meat', 23.8, 0.0, 19.5, 120, '4 wings (120g)'),
  createFood('pm_007', 'Ground Chicken (93% Lean, Cooked)', 'Poultry & Meat', 27.3, 0.0, 8.1, 140, '1 cooked portion (140g)'),
  createFood('pm_008', 'Rotisserie Chicken Breast (Skinless)', 'Poultry & Meat', 28.5, 0.5, 4.5, 140, '1 carved serving (140g)'),
  createFood('pm_009', 'Turkey Breast (Roasted, Skinless)', 'Poultry & Meat', 29.9, 0.0, 2.1, 150, '1 sliced serving (150g)'),
  createFood('pm_010', 'Sliced Deli Turkey Breast', 'Poultry & Meat', 21.8, 1.8, 1.6, 85, '3 slices (85g)'),
  createFood('pm_011', 'Ground Turkey (93% Lean, Cooked)', 'Poultry & Meat', 27.4, 0.0, 9.4, 140, '1 cooked patty (140g)'),
  createFood('pm_012', 'Ground Turkey (99% Fat-Free, Cooked)', 'Poultry & Meat', 30.2, 0.0, 1.5, 140, '1 cooked portion (140g)'),
  createFood('pm_013', 'Turkey Bacon (Pan-Cooked)', 'Poultry & Meat', 29.0, 3.2, 24.0, 28, '2 crispy strips (28g)'),
  createFood('pm_014', 'Lean Ground Beef (95% Lean, Cooked)', 'Poultry & Meat', 29.2, 0.0, 6.4, 140, '1 cooked portion (140g)'),
  createFood('pm_015', 'Ground Beef (90% Lean, Cooked)', 'Poultry & Meat', 26.8, 0.0, 11.8, 140, '1 burger patty (140g)'),
  createFood('pm_016', 'Ground Beef (85% Lean, Cooked)', 'Poultry & Meat', 25.9, 0.0, 15.4, 140, '1 burger patty (140g)'),
  createFood('pm_017', 'Ground Beef (80% Lean, Cooked)', 'Poultry & Meat', 25.0, 0.0, 19.2, 140, '1 burger patty (140g)'),
  createFood('pm_018', 'Beef Top Sirloin Steak (Grilled)', 'Poultry & Meat', 29.8, 0.0, 8.2, 170, '1 steak (170g)'),
  createFood('pm_019', 'Beef Ribeye Steak (Grilled)', 'Poultry & Meat', 24.2, 0.0, 21.5, 200, '1 steak (200g)'),
  createFood('pm_020', 'Beef Tenderloin Filet Mignon (Grilled)', 'Poultry & Meat', 28.4, 0.0, 12.6, 160, '1 filet (160g)'),
  createFood('pm_021', 'Beef Flank Steak (Grilled)', 'Poultry & Meat', 28.7, 0.0, 8.8, 160, '1 sliced serving (160g)'),
  createFood('pm_022', 'Beef New York Strip Steak (Grilled)', 'Poultry & Meat', 27.6, 0.0, 14.2, 180, '1 steak (180g)'),
  createFood('pm_023', 'Beef Chuck Roast (Slow-Braised)', 'Poultry & Meat', 31.0, 0.0, 14.8, 150, '1 shredded serving (150g)'),
  createFood('pm_024', 'Beef Jerky (Lean Original)', 'Poultry & Meat', 33.2, 11.0, 8.5, 30, '1 snack pack (30g)'),
  createFood('pm_025', 'Pork Tenderloin (Roasted)', 'Poultry & Meat', 26.2, 0.0, 3.5, 150, '1 medallion serving (150g)'),
  createFood('pm_026', 'Pork Loin Chop (Grilled, Boneless)', 'Poultry & Meat', 28.5, 0.0, 8.6, 150, '1 pork chop (150g)'),
  createFood('pm_027', 'Pulled Pork Shoulder (Roasted)', 'Poultry & Meat', 25.4, 0.0, 16.5, 140, '1 cooked serving (140g)'),
  createFood('pm_028', 'Canadian Back Bacon (Cooked)', 'Poultry & Meat', 24.2, 1.4, 8.0, 56, '2 slices (56g)'),
  createFood('pm_029', 'Pork Streaky Bacon (Pan-Fried)', 'Poultry & Meat', 35.0, 1.4, 40.0, 24, '2 crispy slices (24g)'),
  createFood('pm_030', 'Prosciutto Dry-Cured Ham', 'Poultry & Meat', 28.0, 0.5, 12.0, 40, '3 thin slices (40g)'),
  createFood('pm_031', 'Lamb Loin Chop (Grilled)', 'Poultry & Meat', 26.0, 0.0, 17.8, 140, '2 lamb chops (140g)'),
  createFood('pm_032', 'Ground Lamb (Cooked)', 'Poultry & Meat', 24.8, 0.0, 19.6, 140, '1 cooked portion (140g)'),
  createFood('pm_033', 'Venison Loin Steak (Roasted)', 'Poultry & Meat', 30.2, 0.0, 3.2, 150, '1 steak (150g)'),
  createFood('pm_034', 'Ground Bison (90% Lean, Cooked)', 'Poultry & Meat', 28.4, 0.0, 10.2, 140, '1 patty (140g)'),
  createFood('pm_035', 'Duck Breast (Skinless, Seared)', 'Poultry & Meat', 27.5, 0.0, 6.2, 150, '1 breast fillet (150g)'),

  // Fish & Seafood (27 items)
  createFood('fs_001', 'Atlantic Salmon Fillet (Baked)', 'Fish & Seafood', 25.4, 0.0, 12.4, 160, '1 fillet (160g)'),
  createFood('fs_002', 'Wild Sockeye Salmon (Cooked)', 'Fish & Seafood', 27.3, 0.0, 7.6, 150, '1 fillet (150g)'),
  createFood('fs_003', 'Smoked Salmon (Cold-Smoked Lox)', 'Fish & Seafood', 18.3, 0.0, 4.3, 60, '2 oz slices (60g)'),
  createFood('fs_004', 'Canned Tuna in Water (Drained)', 'Fish & Seafood', 25.5, 0.0, 0.9, 120, '1 drained can (120g)'),
  createFood('fs_005', 'Canned Tuna in Olive Oil (Drained)', 'Fish & Seafood', 26.5, 0.0, 8.2, 110, '1 drained can (110g)'),
  createFood('fs_006', 'Yellowfin Ahi Tuna Steak (Seared)', 'Fish & Seafood', 29.9, 0.0, 1.3, 160, '1 steak (160g)'),
  createFood('fs_007', 'Atlantic Cod Fillet (Baked)', 'Fish & Seafood', 22.8, 0.0, 0.9, 170, '1 fillet (170g)'),
  createFood('fs_008', 'Tilapia Fillet (Baked)', 'Fish & Seafood', 26.2, 0.0, 2.7, 150, '1 fillet (150g)'),
  createFood('fs_009', 'Pacific Halibut Fillet (Baked)', 'Fish & Seafood', 24.5, 0.0, 2.3, 160, '1 fillet (160g)'),
  createFood('fs_010', 'Mahi-Mahi Fillet (Grilled)', 'Fish & Seafood', 23.7, 0.0, 0.9, 160, '1 fillet (160g)'),
  createFood('fs_011', 'Mediterranean Sea Bass (Baked)', 'Fish & Seafood', 23.6, 0.0, 2.6, 160, '1 fillet (160g)'),
  createFood('fs_012', 'Rainbow Trout Fillet (Baked)', 'Fish & Seafood', 24.3, 0.0, 6.8, 150, '1 fillet (150g)'),
  createFood('fs_013', 'Haddock Fillet (Baked)', 'Fish & Seafood', 24.2, 0.0, 0.9, 160, '1 fillet (160g)'),
  createFood('fs_014', 'Alaskan Pollock Fillet (Baked)', 'Fish & Seafood', 23.5, 0.0, 1.1, 160, '1 fillet (160g)'),
  createFood('fs_015', 'Sardines in Spring Water (Drained)', 'Fish & Seafood', 24.6, 0.0, 8.6, 90, '1 can drained (90g)'),
  createFood('fs_016', 'Sardines in Olive Oil (Drained)', 'Fish & Seafood', 24.6, 0.0, 11.5, 90, '1 can drained (90g)'),
  createFood('fs_017', 'Atlantic Mackerel Fillet (Roasted)', 'Fish & Seafood', 23.9, 0.0, 17.8, 130, '1 fillet (130g)'),
  createFood('fs_018', 'Anchovy Fillets (Canned, Drained)', 'Fish & Seafood', 28.9, 0.0, 9.7, 30, '6 fillets (30g)'),
  createFood('fs_019', 'Shrimp (Peeled, Cooked)', 'Fish & Seafood', 24.0, 0.2, 0.3, 140, '12 large shrimp (140g)'),
  createFood('fs_020', 'Tiger Prawns (Grilled)', 'Fish & Seafood', 23.6, 0.5, 1.2, 140, '1 serving (140g)'),
  createFood('fs_021', 'Sea Scallops (Pan-Seared)', 'Fish & Seafood', 20.5, 5.4, 1.4, 130, '5 large scallops (130g)'),
  createFood('fs_022', 'Lobster Tail Meat (Steamed)', 'Fish & Seafood', 20.5, 1.3, 0.9, 140, '1 tail (140g)'),
  createFood('fs_023', 'Blue Crab Lump Meat (Cooked)', 'Fish & Seafood', 20.2, 0.0, 1.5, 120, '1 cup lump meat (120g)'),
  createFood('fs_024', 'Blue Mussels (Steamed)', 'Fish & Seafood', 23.8, 7.4, 4.5, 150, '1 bowl shelled (150g)'),
  createFood('fs_025', 'Clams (Steamed)', 'Fish & Seafood', 25.6, 5.1, 2.0, 130, '1 serving shelled (130g)'),
  createFood('fs_026', 'Squid Calamari Tubes (Steamed)', 'Fish & Seafood', 18.0, 3.1, 1.5, 140, '1 serving (140g)'),
  createFood('fs_027', 'Octopus (Boiled or Grilled)', 'Fish & Seafood', 29.8, 4.4, 2.1, 140, '1 serving (140g)'),

  // Eggs & Dairy (32 items)
  createFood('ed_001', 'Whole Chicken Egg (Large, Boiled)', 'Eggs & Dairy', 12.6, 1.1, 10.6, 50, '1 large egg (50g)'),
  createFood('ed_002', 'Whole Eggs (2 Large)', 'Eggs & Dairy', 12.6, 1.1, 10.6, 100, '2 large eggs (100g)'),
  createFood('ed_003', 'Liquid Pasteurized Egg Whites', 'Eggs & Dairy', 10.9, 0.7, 0.2, 150, '5 egg whites (150g)'),
  createFood('ed_004', 'Egg Yolk (Separated)', 'Eggs & Dairy', 15.9, 3.6, 26.5, 34, '2 yolks (34g)'),
  createFood('ed_005', 'Scrambled Eggs (Cooked with Light Butter)', 'Eggs & Dairy', 10.8, 1.6, 11.8, 120, '2 scrambled eggs (120g)'),
  createFood('ed_006', 'Greek Yogurt (0% Nonfat, Plain)', 'Eggs & Dairy', 10.3, 3.6, 0.4, 200, '1 bowl (200g)'),
  createFood('ed_007', 'Greek Yogurt (2% Low-Fat, Plain)', 'Eggs & Dairy', 9.9, 3.8, 1.9, 200, '1 bowl (200g)'),
  createFood('ed_008', 'Greek Yogurt (5% Whole Milk, Plain)', 'Eggs & Dairy', 9.0, 3.9, 5.0, 170, '1 cup (170g)'),
  createFood('ed_009', 'Icelandic Skyr Yogurt (0% Plain)', 'Eggs & Dairy', 11.0, 4.0, 0.2, 170, '1 container (170g)'),
  createFood('ed_010', 'Plain Natural Yogurt (Whole Milk)', 'Eggs & Dairy', 3.5, 4.7, 3.3, 200, '1 cup (200g)'),
  createFood('ed_011', 'Cottage Cheese (1% Low-Fat)', 'Eggs & Dairy', 12.4, 2.7, 1.0, 200, '1 cup (200g)'),
  createFood('ed_012', 'Cottage Cheese (2% Reduced-Fat)', 'Eggs & Dairy', 11.8, 3.6, 2.3, 200, '1 cup (200g)'),
  createFood('ed_013', 'Cottage Cheese (4% Whole Milk)', 'Eggs & Dairy', 11.1, 3.4, 4.3, 200, '1 cup (200g)'),
  createFood('ed_014', 'Quark Fresh Protein Cheese (0.2% Fat)', 'Eggs & Dairy', 12.0, 4.0, 0.2, 200, '1 tub (200g)'),
  createFood('ed_015', 'Ricotta Cheese (Part-Skim)', 'Eggs & Dairy', 11.4, 5.1, 7.9, 125, '1/2 cup (125g)'),
  createFood('ed_016', 'Mozzarella Cheese (Part-Skim, Shredded)', 'Eggs & Dairy', 24.3, 2.8, 15.9, 30, '1/4 cup shredded (30g)'),
  createFood('ed_017', 'Fresh Buffalo Mozzarella', 'Eggs & Dairy', 18.0, 2.2, 21.0, 60, '2 slices (60g)'),
  createFood('ed_018', 'Sharp Cheddar Cheese', 'Eggs & Dairy', 24.9, 1.3, 33.1, 30, '1 slice / cube (30g)'),
  createFood('ed_019', 'Parmesan Cheese (Aged, Grated)', 'Eggs & Dairy', 35.8, 3.2, 25.8, 15, '2 tbsp grated (15g)'),
  createFood('ed_020', 'Greek Feta Cheese', 'Eggs & Dairy', 14.2, 4.1, 21.3, 40, '1/3 cup crumbled (40g)'),
  createFood('ed_021', 'Swiss Emmental Cheese', 'Eggs & Dairy', 27.0, 1.4, 27.8, 30, '1 slice (30g)'),
  createFood('ed_022', 'Gouda Cheese', 'Eggs & Dairy', 24.9, 2.2, 27.4, 30, '1 slice (30g)'),
  createFood('ed_023', 'Halloumi Grilling Cheese', 'Eggs & Dairy', 21.3, 2.2, 25.0, 60, '2 grilled slices (60g)'),
  createFood('ed_024', 'Cream Cheese (Light Spread)', 'Eggs & Dairy', 7.8, 6.8, 15.3, 30, '2 tbsp (30g)'),
  createFood('ed_025', 'Whole Cow Milk (3.25% Fat)', 'Eggs & Dairy', 3.2, 4.8, 3.3, 240, '1 glass (240ml)'),
  createFood('ed_026', 'Reduced-Fat Milk (2% Fat)', 'Eggs & Dairy', 3.3, 4.8, 2.0, 240, '1 glass (240ml)'),
  createFood('ed_027', 'Skim Nonfat Milk (0% Fat)', 'Eggs & Dairy', 3.4, 5.0, 0.1, 240, '1 glass (240ml)'),
  createFood('ed_028', 'Ultra-Filtered High-Protein Milk (2%)', 'Eggs & Dairy', 5.4, 2.5, 1.9, 240, '1 glass (240ml)'),
  createFood('ed_029', 'Plain Low-Fat Kefir', 'Eggs & Dairy', 3.8, 4.5, 1.0, 240, '1 glass (240ml)'),
  createFood('ed_030', 'Unsweetened Almond Milk', 'Eggs & Dairy', 0.5, 0.3, 1.1, 240, '1 cup (240ml)'),
  createFood('ed_031', 'Unsweetened Soy Milk', 'Eggs & Dairy', 3.3, 1.6, 1.8, 240, '1 cup (240ml)'),
  createFood('ed_032', 'Original Oat Milk', 'Eggs & Dairy', 1.0, 6.7, 1.5, 240, '1 cup (240ml)'),

  // Grains & Carbs (38 items)
  createFood('gc_001', 'Rolled Old-Fashioned Oats (Dry)', 'Grains & Carbs', 13.2, 67.7, 6.5, 60, '1/2 cup dry (60g)'),
  createFood('gc_002', 'Oatmeal Porridge (Cooked in Water)', 'Grains & Carbs', 2.5, 12.0, 1.4, 240, '1 cooked bowl (240g)'),
  createFood('gc_003', 'Steel-Cut Oats (Dry)', 'Grains & Carbs', 12.5, 68.0, 6.2, 50, '1/3 cup dry (50g)'),
  createFood('gc_004', 'Cream of Rice Cereal (Dry)', 'Grains & Carbs', 6.7, 80.0, 0.6, 50, '1 serving dry (50g)'),
  createFood('gc_005', 'Corn Flakes Cereal', 'Grains & Carbs', 7.5, 84.0, 0.4, 40, '1 bowl dry (40g)'),
  createFood('gc_006', 'Low-Sugar Protein Granola', 'Grains & Carbs', 18.0, 54.0, 12.0, 50, '1/2 cup (50g)'),
  createFood('gc_007', 'White Jasmine Rice (Cooked)', 'Grains & Carbs', 2.7, 28.2, 0.3, 200, '1 cooked cup (200g)'),
  createFood('gc_008', 'White Basmati Rice (Cooked)', 'Grains & Carbs', 3.5, 25.2, 0.4, 200, '1 cooked cup (200g)'),
  createFood('gc_009', 'Brown Long-Grain Rice (Cooked)', 'Grains & Carbs', 2.7, 25.6, 1.0, 200, '1 cooked cup (200g)'),
  createFood('gc_010', 'Sushi Short-Grain Rice (Cooked)', 'Grains & Carbs', 2.4, 28.7, 0.2, 180, '1 bowl (180g)'),
  createFood('gc_011', 'Wild Rice (Cooked)', 'Grains & Carbs', 4.0, 21.3, 0.3, 180, '1 cooked cup (180g)'),
  createFood('gc_012', 'Quinoa (Cooked)', 'Grains & Carbs', 4.4, 21.3, 1.9, 185, '1 cooked cup (185g)'),
  createFood('gc_013', 'Moroccan Couscous (Cooked)', 'Grains & Carbs', 3.8, 23.2, 0.2, 175, '1 cooked cup (175g)'),
  createFood('gc_014', 'Bulgur Wheat (Cooked)', 'Grains & Carbs', 3.1, 18.6, 0.2, 180, '1 cooked cup (180g)'),
  createFood('gc_015', 'Buckwheat Groats Kasha (Cooked)', 'Grains & Carbs', 3.4, 19.9, 0.6, 170, '1 cooked cup (170g)'),
  createFood('gc_016', 'Farro Ancient Grain (Cooked)', 'Grains & Carbs', 5.0, 26.5, 0.8, 170, '1 cooked cup (170g)'),
  createFood('gc_017', 'White Durum Spaghetti Pasta (Cooked)', 'Grains & Carbs', 5.8, 30.9, 0.9, 200, '1 cooked plate (200g)'),
  createFood('gc_018', 'Whole Wheat Pasta (Cooked)', 'Grains & Carbs', 5.3, 26.5, 0.8, 200, '1 cooked plate (200g)'),
  createFood('gc_019', 'Chickpea High-Protein Pasta (Cooked)', 'Grains & Carbs', 11.8, 28.5, 2.2, 180, '1 cooked plate (180g)'),
  createFood('gc_020', 'Rice Vermicelli Noodles (Cooked)', 'Grains & Carbs', 1.8, 24.0, 0.2, 180, '1 cooked bowl (180g)'),
  createFood('gc_021', 'Udon Wheat Noodles (Cooked)', 'Grains & Carbs', 3.4, 21.6, 0.5, 200, '1 bowl (200g)'),
  createFood('gc_022', 'Artisan Sourdough Bread', 'Grains & Carbs', 9.0, 51.0, 1.8, 80, '2 slices (80g)'),
  createFood('gc_023', 'Whole Wheat Sandwich Bread', 'Grains & Carbs', 12.5, 43.1, 3.5, 70, '2 slices (70g)'),
  createFood('gc_024', 'Sprouted Grain Ezekiel Bread', 'Grains & Carbs', 11.8, 44.1, 1.5, 68, '2 slices (68g)'),
  createFood('gc_025', 'White Toast Bread', 'Grains & Carbs', 8.9, 49.4, 3.3, 60, '2 slices (60g)'),
  createFood('gc_026', 'Plain Bakery Bagel', 'Grains & Carbs', 10.5, 53.0, 1.6, 105, '1 medium bagel (105g)'),
  createFood('gc_027', 'English Muffin (Whole Grain)', 'Grains & Carbs', 8.8, 42.0, 2.0, 60, '1 muffin (60g)'),
  createFood('gc_028', 'Large Flour Tortilla Wrap', 'Grains & Carbs', 8.2, 49.5, 7.6, 65, '1 large wrap (65g)'),
  createFood('gc_029', 'Whole Wheat High-Fiber Tortilla', 'Grains & Carbs', 9.5, 41.0, 5.5, 62, '1 large wrap (62g)'),
  createFood('gc_030', 'Corn Tortilla', 'Grains & Carbs', 5.7, 44.6, 2.9, 50, '2 small tortillas (50g)'),
  createFood('gc_031', 'Puffed Brown Rice Cakes (Plain)', 'Grains & Carbs', 8.2, 81.5, 2.8, 18, '2 rice cakes (18g)'),
  createFood('gc_032', 'Sweet Potato (Baked, Flesh)', 'Grains & Carbs', 2.0, 20.7, 0.1, 200, '1 large sweet potato (200g)'),
  createFood('gc_033', 'White Russet Potato (Baked)', 'Grains & Carbs', 2.5, 21.2, 0.1, 220, '1 large potato (220g)'),
  createFood('gc_034', 'Baby Red Potatoes (Boiled)', 'Grains & Carbs', 1.9, 19.6, 0.1, 200, '5 baby potatoes (200g)'),
  createFood('gc_035', 'Black Beans (Cooked, Drained)', 'Grains & Carbs', 8.9, 23.7, 0.5, 150, '1 cup drained (150g)'),
  createFood('gc_036', 'Chickpeas Garbanzo Beans (Cooked)', 'Grains & Carbs', 8.9, 27.4, 2.6, 150, '1 cup drained (150g)'),
  createFood('gc_037', 'Green or Brown Lentils (Cooked)', 'Grains & Carbs', 9.0, 20.1, 0.4, 180, '1 cooked cup (180g)'),
  createFood('gc_038', 'Shelled Edamame Soybeans (Steamed)', 'Grains & Carbs', 11.9, 8.9, 5.2, 130, '1 cup shelled (130g)'),

  // Fruits (28 items)
  createFood('fr_001', 'Banana (Ripe, Peeled)', 'Fruits', 1.1, 22.8, 0.3, 120, '1 medium banana (120g)'),
  createFood('fr_002', 'Honeycrisp or Gala Apple', 'Fruits', 0.3, 13.8, 0.2, 180, '1 medium apple (180g)'),
  createFood('fr_003', 'Granny Smith Green Apple', 'Fruits', 0.4, 13.6, 0.2, 180, '1 medium apple (180g)'),
  createFood('fr_004', 'Fresh Blueberries', 'Fruits', 0.7, 14.5, 0.3, 140, '1 cup (140g)'),
  createFood('fr_005', 'Fresh Strawberries', 'Fruits', 0.7, 7.7, 0.3, 150, '1 cup halves (150g)'),
  createFood('fr_006', 'Fresh Raspberries', 'Fruits', 1.2, 11.9, 0.7, 125, '1 cup (125g)'),
  createFood('fr_007', 'Fresh Blackberries', 'Fruits', 1.4, 9.6, 0.5, 140, '1 cup (140g)'),
  createFood('fr_008', 'Navel Orange (Peeled)', 'Fruits', 0.9, 11.8, 0.1, 140, '1 medium orange (140g)'),
  createFood('fr_009', 'Mandarin Clementine', 'Fruits', 0.8, 12.0, 0.2, 85, '1 clementine (85g)'),
  createFood('fr_010', 'Ruby Red Grapefruit', 'Fruits', 0.8, 10.7, 0.1, 150, '1/2 grapefruit (150g)'),
  createFood('fr_011', 'Green Kiwi Fruit', 'Fruits', 1.1, 14.7, 0.5, 75, '1 medium kiwi (75g)'),
  createFood('fr_012', 'Fresh Pineapple Chunks', 'Fruits', 0.5, 13.1, 0.1, 165, '1 cup chunks (165g)'),
  createFood('fr_013', 'Ripe Mango Slices', 'Fruits', 0.8, 15.0, 0.4, 165, '1 cup sliced (165g)'),
  createFood('fr_014', 'Watermelon Diced', 'Fruits', 0.6, 7.6, 0.2, 200, '1 large wedge (200g)'),
  createFood('fr_015', 'Cantaloupe Melon', 'Fruits', 0.8, 8.2, 0.2, 175, '1 cup diced (175g)'),
  createFood('fr_016', 'Honeydew Melon', 'Fruits', 0.5, 9.1, 0.1, 175, '1 cup diced (175g)'),
  createFood('fr_017', 'Red Seedless Grapes', 'Fruits', 0.7, 18.1, 0.2, 150, '1 cup grapes (150g)'),
  createFood('fr_018', 'Yellow Peach', 'Fruits', 0.9, 9.5, 0.3, 150, '1 medium peach (150g)'),
  createFood('fr_019', 'Nectarine', 'Fruits', 1.1, 10.6, 0.3, 140, '1 medium nectarine (140g)'),
  createFood('fr_020', 'Bartlett Pear', 'Fruits', 0.4, 15.2, 0.1, 175, '1 medium pear (175g)'),
  createFood('fr_021', 'Black Plum', 'Fruits', 0.7, 11.4, 0.3, 130, '2 plums (130g)'),
  createFood('fr_022', 'Sweet Dark Cherries (Pitted)', 'Fruits', 1.1, 16.0, 0.2, 140, '1 cup pitted (140g)'),
  createFood('fr_023', 'Pomegranate Arils (Seeds)', 'Fruits', 1.7, 18.7, 1.2, 100, '1/2 cup seeds (100g)'),
  createFood('fr_024', 'Fresh Papaya', 'Fruits', 0.5, 10.8, 0.3, 150, '1 cup cubed (150g)'),
  createFood('fr_025', 'Medjool Dates (Pitted)', 'Fruits', 1.8, 75.0, 0.2, 48, '2 Medjool dates (48g)'),
  createFood('fr_026', 'Seedless Raisins', 'Fruits', 3.1, 79.2, 0.5, 40, '1 small box (40g)'),
  createFood('fr_027', 'Dried Apricots', 'Fruits', 3.4, 62.6, 0.5, 40, '5 dried halves (40g)'),
  createFood('fr_028', 'Fresh Figs', 'Fruits', 0.8, 19.2, 0.3, 100, '2 medium figs (100g)'),

  // Vegetables (30 items)
  createFood('vg_001', 'Broccoli Florets (Steamed)', 'Vegetables', 2.4, 7.2, 0.4, 150, '1 cup florets (150g)'),
  createFood('vg_002', 'Cauliflower Florets (Steamed)', 'Vegetables', 1.8, 4.1, 0.5, 150, '1 cup florets (150g)'),
  createFood('vg_003', 'Fresh Baby Spinach (Raw)', 'Vegetables', 2.9, 3.6, 0.4, 80, '2 large handfuls (80g)'),
  createFood('vg_004', 'Curly Kale Leaves (Raw)', 'Vegetables', 3.3, 8.8, 0.9, 70, '2 cups chopped (70g)'),
  createFood('vg_005', 'Romaine Cos Lettuce', 'Vegetables', 1.2, 3.3, 0.3, 100, '2 cups shredded (100g)'),
  createFood('vg_006', 'Crisp Iceberg Lettuce', 'Vegetables', 0.9, 3.0, 0.1, 100, '2 cups shredded (100g)'),
  createFood('vg_007', 'Peppery Rocket Arugula', 'Vegetables', 2.6, 3.7, 0.7, 50, '2 cups leaves (50g)'),
  createFood('vg_008', 'Asparagus Spears (Grilled)', 'Vegetables', 2.4, 4.1, 0.2, 130, '8 spears (130g)'),
  createFood('vg_009', 'Green French Beans (Steamed)', 'Vegetables', 1.9, 7.9, 0.3, 130, '1 cup (130g)'),
  createFood('vg_010', 'Brussels Sprouts (Roasted)', 'Vegetables', 3.4, 9.0, 0.5, 140, '1 cup halves (140g)'),
  createFood('vg_011', 'Zucchini Courgette (Sliced)', 'Vegetables', 1.2, 3.1, 0.3, 160, '1 medium zucchini (160g)'),
  createFood('vg_012', 'Fresh Cucumber (With Peel)', 'Vegetables', 0.7, 3.6, 0.1, 150, '1/2 cucumber (150g)'),
  createFood('vg_013', 'Red Sweet Bell Pepper', 'Vegetables', 1.0, 6.0, 0.3, 120, '1 medium pepper (120g)'),
  createFood('vg_014', 'Green Bell Pepper', 'Vegetables', 0.9, 4.6, 0.2, 120, '1 medium pepper (120g)'),
  createFood('vg_015', 'Yellow Bell Pepper', 'Vegetables', 1.0, 6.3, 0.2, 120, '1 medium pepper (120g)'),
  createFood('vg_016', 'Vine-Ripened Tomato', 'Vegetables', 0.9, 3.9, 0.2, 130, '1 medium tomato (130g)'),
  createFood('vg_017', 'Sweet Cherry Tomatoes', 'Vegetables', 0.9, 3.9, 0.2, 140, '1 cup whole (140g)'),
  createFood('vg_018', 'Crunchy Orange Carrots', 'Vegetables', 0.9, 9.6, 0.2, 120, '2 medium carrots (120g)'),
  createFood('vg_019', 'Celery Stalks', 'Vegetables', 0.7, 3.0, 0.2, 100, '2 large stalks (100g)'),
  createFood('vg_020', 'White Button Mushrooms', 'Vegetables', 3.1, 3.3, 0.3, 100, '1 cup sliced (100g)'),
  createFood('vg_021', 'Cremini Baby Bella Mushrooms', 'Vegetables', 2.5, 4.3, 0.1, 100, '1 cup sliced (100g)'),
  createFood('vg_022', 'Red Onion (Sliced)', 'Vegetables', 1.1, 9.3, 0.1, 60, '1/2 medium onion (60g)'),
  createFood('vg_023', 'Yellow Cooking Onion', 'Vegetables', 1.1, 9.3, 0.1, 80, '1/2 onion (80g)'),
  createFood('vg_024', 'Fresh Garlic Cloves', 'Vegetables', 6.4, 33.1, 0.5, 10, '3 cloves (10g)'),
  createFood('vg_025', 'Sweet Green Peas (Boiled)', 'Vegetables', 5.4, 15.6, 0.2, 140, '1 cup peas (140g)'),
  createFood('vg_026', 'Sweet Yellow Corn Kernels', 'Vegetables', 3.4, 21.0, 1.5, 140, '1 cup kernels (140g)'),
  createFood('vg_027', 'Shredded Green Cabbage', 'Vegetables', 1.3, 5.8, 0.1, 100, '1 cup shredded (100g)'),
  createFood('vg_028', 'Cooked Red Beetroot', 'Vegetables', 1.7, 10.0, 0.2, 130, '1 cup sliced (130g)'),
  createFood('vg_029', 'Eggplant Aubergine (Grilled)', 'Vegetables', 0.8, 8.7, 0.2, 150, '1 cup cubes (150g)'),
  createFood('vg_030', 'Butternut Squash (Roasted)', 'Vegetables', 0.9, 10.5, 0.1, 180, '1 cup cubed (180g)'),

  // Nuts & Fats (23 items)
  createFood('nf_001', 'Natural Peanut Butter (100% Peanuts)', 'Nuts & Fats', 25.1, 20.0, 50.4, 32, '2 tbsp (32g)'),
  createFood('nf_002', 'Smooth Roasted Almond Butter', 'Nuts & Fats', 21.0, 18.8, 55.5, 32, '2 tbsp (32g)'),
  createFood('nf_003', 'Creamy Cashew Butter', 'Nuts & Fats', 17.6, 27.6, 49.4, 32, '2 tbsp (32g)'),
  createFood('nf_004', 'Whole Raw Almonds', 'Nuts & Fats', 21.2, 21.6, 49.9, 28, '1 oz handful (28g)'),
  createFood('nf_005', 'English Walnut Halves', 'Nuts & Fats', 15.2, 13.7, 65.2, 28, '14 halves (28g)'),
  createFood('nf_006', 'Roasted Salted Cashews', 'Nuts & Fats', 15.3, 32.7, 46.4, 28, '1 oz handful (28g)'),
  createFood('nf_007', 'Shelled Pistachio Kernels', 'Nuts & Fats', 20.2, 27.2, 45.3, 28, '1 oz kernels (28g)'),
  createFood('nf_008', 'Pecan Halves', 'Nuts & Fats', 9.2, 13.9, 72.0, 28, '1 oz halves (28g)'),
  createFood('nf_009', 'Macadamia Nuts', 'Nuts & Fats', 7.9, 13.8, 75.8, 28, '10 nuts (28g)'),
  createFood('nf_010', 'Brazil Nuts', 'Nuts & Fats', 14.3, 11.7, 67.1, 28, '6 nuts (28g)'),
  createFood('nf_011', 'Roasted Hazelnuts', 'Nuts & Fats', 15.0, 17.6, 62.4, 28, '1 oz handful (28g)'),
  createFood('nf_012', 'Pumpkin Seeds (Pepitas)', 'Nuts & Fats', 30.2, 10.7, 49.1, 28, '2 tbsp (28g)'),
  createFood('nf_013', 'Roasted Sunflower Seed Kernels', 'Nuts & Fats', 19.3, 24.1, 49.8, 28, '2 tbsp (28g)'),
  createFood('nf_014', 'Black Chia Seeds', 'Nuts & Fats', 16.5, 42.1, 30.7, 15, '1 tbsp (15g)'),
  createFood('nf_015', 'Milled Golden Flaxseed', 'Nuts & Fats', 18.3, 28.9, 42.2, 15, '2 tbsp (15g)'),
  createFood('nf_016', 'Shelled Hemp Hearts', 'Nuts & Fats', 31.6, 8.7, 48.8, 30, '3 tbsp (30g)'),
  createFood('nf_017', 'Sesame Tahini Paste', 'Nuts & Fats', 17.0, 21.2, 53.8, 30, '2 tbsp (30g)'),
  createFood('nf_018', 'Hass Avocado (Fresh Flesh)', 'Nuts & Fats', 2.0, 8.5, 14.7, 100, '1/2 large avocado (100g)'),
  createFood('nf_019', 'Extra Virgin Olive Oil', 'Nuts & Fats', 0.0, 0.0, 100.0, 14, '1 tbsp (14g)'),
  createFood('nf_020', 'Cold-Pressed Coconut Oil', 'Nuts & Fats', 0.0, 0.0, 100.0, 14, '1 tbsp (14g)'),
  createFood('nf_021', 'Grass-Fed Unsalted Butter', 'Nuts & Fats', 0.9, 0.1, 81.1, 14, '1 tbsp pat (14g)'),
  createFood('nf_022', 'Clarified Ghee Butter', 'Nuts & Fats', 0.0, 0.0, 99.5, 14, '1 tbsp (14g)'),
  createFood('nf_023', 'Dark Chocolate (85% Cacao)', 'Nuts & Fats', 8.8, 32.0, 46.0, 25, '2 squares (25g)'),

  // Supplements (17 items)
  createFood('sp_001', 'Whey Protein Isolate Powder (Vanilla)', 'Supplements', 84.0, 3.0, 1.5, 30, '1 level scoop (30g)'),
  createFood('sp_002', 'Whey Protein Concentrate Powder (Chocolate)', 'Supplements', 76.0, 8.0, 5.5, 32, '1 scoop (32g)'),
  createFood('sp_003', 'Micellar Casein Night Protein', 'Supplements', 78.0, 5.5, 2.0, 34, '1 scoop (34g)'),
  createFood('sp_004', 'Vegan Pea & Brown Rice Protein', 'Supplements', 73.0, 7.5, 5.0, 32, '1 scoop (32g)'),
  createFood('sp_005', 'Egg White Protein Powder', 'Supplements', 80.0, 4.0, 0.5, 30, '1 scoop (30g)'),
  createFood('sp_006', 'Hydrolyzed Collagen Peptides', 'Supplements', 90.0, 0.0, 0.0, 20, '2 scoops (20g)'),
  createFood('sp_007', 'Clear Whey Refreshing Isolate', 'Supplements', 82.0, 2.5, 0.3, 25, '1 scoop (25g)'),
  createFood('sp_008', 'Lean Mass Gainer Powder', 'Supplements', 24.0, 65.0, 3.5, 150, '2 large scoops (150g)'),
  createFood('sp_009', 'High-Protein Bar (20g Low Sugar)', 'Supplements', 33.3, 32.0, 11.5, 60, '1 bar (60g)'),
  createFood('sp_010', 'Crispy Layered Protein Wafer Bar', 'Supplements', 30.0, 36.0, 14.0, 55, '1 bar (55g)'),
  createFood('sp_011', 'Baked Soft Protein Cookie', 'Supplements', 26.0, 44.0, 12.5, 75, '1 cookie (75g)'),
  createFood('sp_012', 'Ready-to-Drink Protein Shake (30g)', 'Supplements', 9.1, 1.5, 0.9, 330, '1 bottle (330ml)'),
  createFood('sp_013', 'Highly Branched Cyclic Dextrin (HBCD)', 'Supplements', 0.0, 97.0, 0.0, 40, '1 intra-workout scoop (40g)'),
  createFood('sp_014', 'Pure Maltodextrin Carbs Powder', 'Supplements', 0.0, 95.0, 0.0, 50, '1 scoop (50g)'),
  createFood('sp_015', 'Post-Workout Dextrose Glucose Powder', 'Supplements', 0.0, 92.0, 0.0, 40, '1 scoop (40g)'),
  createFood('sp_016', 'Essential Amino Acids (EAA Powder)', 'Supplements', 70.0, 5.0, 0.0, 12, '1 scoop (12g)'),
  createFood('sp_017', 'Powdered Peanut Butter (Defatted PB)', 'Supplements', 46.2, 30.8, 11.5, 16, '2 tbsp dry (16g)'),

  // Prepared Meals (25 items)
  createFood('ml_001', 'Grilled Chicken, Jasmine Rice & Broccoli Bowl', 'Prepared Meals', 12.8, 15.2, 2.4, 420, '1 meal prep bowl (420g)'),
  createFood('ml_002', 'Lean Beef Fajita & Black Bean Burrito Bowl', 'Prepared Meals', 11.6, 14.8, 4.5, 430, '1 bowl (430g)'),
  createFood('ml_003', 'Teriyaki Glazed Salmon & Basmati Rice Bowl', 'Prepared Meals', 11.4, 16.5, 5.2, 400, '1 bowl (400g)'),
  createFood('ml_004', 'Turkey Meatballs with Marinara & Spaghetti', 'Prepared Meals', 10.8, 16.2, 3.8, 400, '1 plate (400g)'),
  createFood('ml_005', 'Ahi Tuna Poke Bowl with Sushi Rice & Edamame', 'Prepared Meals', 10.5, 17.4, 3.1, 410, '1 poke bowl (410g)'),
  createFood('ml_006', 'Overnight Whey Protein Oats with Blueberries', 'Prepared Meals', 11.2, 18.5, 2.8, 320, '1 jar (320g)'),
  createFood('ml_007', 'Egg White, Turkey & Spinach Omelette', 'Prepared Meals', 13.8, 1.8, 3.2, 260, '1 large omelette (260g)'),
  createFood('ml_008', 'Grilled Sirloin Steak, Sweet Potato & Asparagus', 'Prepared Meals', 13.2, 11.4, 4.1, 420, '1 dinner plate (420g)'),
  createFood('ml_009', 'Greek Chicken Souvlaki Pita Wrap with Tzatziki', 'Prepared Meals', 13.5, 18.0, 4.8, 310, '1 stuffed pita (310g)'),
  createFood('ml_010', 'Garlic Shrimp Stir-Fry with Rice Noodles', 'Prepared Meals', 10.2, 16.8, 2.9, 380, '1 wok bowl (380g)'),
  createFood('ml_011', 'Grilled Chicken Caesar Salad (Light Dressing)', 'Prepared Meals', 13.4, 4.2, 5.6, 330, '1 large salad (330g)'),
  createFood('ml_012', 'Red Lentil & Chickpea Coconut Curry with Rice', 'Prepared Meals', 5.8, 19.4, 3.9, 400, '1 bowl (400g)'),
  createFood('ml_013', 'Cottage Cheese, Pineapple & Almond Bowl', 'Prepared Meals', 10.2, 8.4, 3.6, 280, '1 bowl (280g)'),
  createFood('ml_014', 'Peanut Butter, Banana & Whey Smoothie', 'Prepared Meals', 8.8, 11.6, 3.4, 400, '1 tall shake (400ml)'),
  createFood('ml_015', 'Post-Workout Mixed Berry Isolate Smoothie', 'Prepared Meals', 8.4, 9.2, 0.6, 380, '1 tall shake (380ml)'),
  createFood('ml_016', 'Smashed Avocado & 2 Poached Eggs on Sourdough', 'Prepared Meals', 9.4, 18.2, 9.8, 250, '2 topped slices (250g)'),
  createFood('ml_017', 'High-Protein Grilled Chicken Quesadilla', 'Prepared Meals', 16.4, 19.5, 8.2, 260, '1 folded quesadilla (260g)'),
  createFood('ml_018', 'Lean Beef Bolognese over Whole Wheat Pasta', 'Prepared Meals', 11.2, 16.4, 3.9, 410, '1 plate (410g)'),
  createFood('ml_019', 'Crispy Tofu & Edamame Teriyaki Quinoa Bowl', 'Prepared Meals', 8.6, 15.8, 4.4, 390, '1 bowl (390g)'),
  createFood('ml_020', 'Roast Turkey & Swiss Whole Wheat Sub', 'Prepared Meals', 14.2, 19.8, 5.1, 270, '1 6-inch sub (270g)'),
  createFood('ml_021', 'Mediterranean Salmon & Feta Quinoa Salad', 'Prepared Meals', 11.8, 10.2, 6.8, 360, '1 salad bowl (360g)'),
  createFood('ml_022', 'Pulled BBQ Chicken & Sweet Potato Mash Bowl', 'Prepared Meals', 12.2, 14.6, 2.8, 390, '1 bowl (390g)'),
  createFood('ml_023', 'Fluffy Whey Protein Pancakes Stack', 'Prepared Meals', 16.5, 22.0, 3.4, 200, '3 pancakes (200g)'),
  createFood('ml_024', 'Tuna Greek Yogurt Salad Whole Wheat Wrap', 'Prepared Meals', 15.0, 15.6, 3.2, 250, '1 wrap (250g)'),
  createFood('ml_025', 'Cajun Chicken, Quinoa & Roasted Peppers Bowl', 'Prepared Meals', 12.6, 13.8, 3.1, 400, '1 bowl (400g)'),
  createFood('ml_026', 'Burek with Meat (Bakery Pastry)', 'Prepared Meals', 8.9, 25.4, 15.8, 250, '1 quarter burek (250g)'),
  createFood('ml_027', 'Burek with Cheese (Bakery Pastry)', 'Prepared Meals', 8.4, 26.8, 14.5, 250, '1 quarter burek (250g)'),
  createFood('ml_028', 'Gibanica Serbian Cheese Pie', 'Prepared Meals', 9.2, 22.5, 13.8, 220, '1 large slice (220g)'),
  createFood('ml_029', 'Cevapi Grilled Beef Sausages in Somun', 'Prepared Meals', 14.5, 21.0, 12.6, 300, '5 cevapi + 1/2 somun (300g)'),
  createFood('ml_030', 'Grilled Pljeskavica Beef Patty', 'Prepared Meals', 19.2, 3.5, 16.4, 200, '1 patty (200g)'),
  createFood('ml_031', 'Karadjordjeva Stuffed Schnitzel (Breaded)', 'Prepared Meals', 14.8, 12.2, 17.5, 280, '1 schnitzel (280g)'),
  createFood('ml_032', 'Sarma Stuffed Cabbage Rolls with Meat', 'Prepared Meals', 6.8, 7.2, 5.4, 320, '2 rolls (320g)'),
  createFood('ml_033', 'Prebranac Baked Beans Casserole', 'Prepared Meals', 6.4, 18.5, 5.8, 300, '1 bowl (300g)'),
  createFood('ml_034', 'Slow-Cooked Beef Goulash', 'Prepared Meals', 11.4, 6.2, 6.5, 350, '1 bowl (350g)'),
  createFood('ml_035', 'Stuffed Bell Peppers (Punjene Paprike)', 'Prepared Meals', 6.2, 8.8, 4.9, 340, '2 peppers (340g)'),
  createFood('ml_036', 'Shopska Salad with Feta Cheese', 'Prepared Meals', 3.4, 4.2, 6.8, 280, '1 bowl (280g)'),
  createFood('ml_037', 'Margherita Pizza (Classic Thin Crust)', 'Prepared Meals', 10.6, 31.2, 8.8, 320, '1/2 medium pizza (320g)'),
  createFood('ml_038', 'Pepperoni Pizza (Classic Crust)', 'Prepared Meals', 11.8, 30.4, 12.4, 320, '1/2 medium pizza (320g)'),
  createFood('ml_039', 'Classic Beef Burger on Brioche Bun', 'Prepared Meals', 13.8, 22.4, 11.6, 240, '1 burger (240g)'),
  createFood('ml_040', 'Double Cheeseburger', 'Prepared Meals', 16.2, 20.5, 15.8, 280, '1 double burger (280g)'),
  createFood('ml_041', 'Crispy Chicken Burger', 'Prepared Meals', 12.4, 24.6, 11.8, 230, '1 burger (230g)'),
  createFood('ml_042', 'Chicken Gyros / Shawarma Pita Wrap', 'Prepared Meals', 11.2, 22.8, 8.4, 340, '1 wrap (340g)'),
  createFood('ml_043', 'French Fries (Salted, Fried)', 'Prepared Meals', 3.4, 41.4, 14.7, 150, '1 medium portion (150g)'),
  createFood('ml_044', 'Beef Lasagna Bolognese', 'Prepared Meals', 9.2, 13.4, 7.6, 350, '1 slice (350g)'),
  createFood('ml_045', 'Spaghetti Carbonara', 'Prepared Meals', 8.4, 22.6, 10.2, 340, '1 plate (340g)'),
  createFood('ml_046', 'Creamy Pesto Chicken Pasta', 'Prepared Meals', 12.1, 21.4, 8.9, 360, '1 plate (360g)'),
  createFood('ml_047', 'Club Sandwich with Chicken & Bacon', 'Prepared Meals', 12.5, 21.8, 9.4, 280, '1 triple sandwich (280g)'),
  createFood('ml_048', 'Grilled Cheese Toastie', 'Prepared Meals', 13.2, 28.4, 16.2, 160, '1 sandwich (160g)'),
  createFood('ml_049', 'Chicken Pad Thai with Peanuts', 'Prepared Meals', 9.6, 22.4, 6.8, 380, '1 plate (380g)'),
  createFood('ml_050', 'Tonkotsu Ramen Noodle Soup with Egg', 'Prepared Meals', 6.4, 12.8, 5.2, 500, '1 large bowl (500g)'),
  createFood('ml_051', 'Butter Chicken with Basmati Rice', 'Prepared Meals', 10.4, 16.8, 7.2, 400, '1 plate (400g)'),
  createFood('ml_052', 'Salmon Sushi Nigiri & Maki Mix', 'Prepared Meals', 9.4, 24.2, 3.6, 260, '8 pieces (260g)'),
  createFood('ml_053', 'California Roll Sushi', 'Prepared Meals', 5.2, 23.5, 4.1, 240, '8 pieces (240g)'),
  createFood('ml_054', 'Shakshuka (2 Eggs in Spiced Tomato Sauce)', 'Prepared Meals', 5.8, 5.4, 5.6, 320, '1 skillet (320g)'),
  createFood('ml_055', 'Wiener Schnitzel (Breaded Veal or Pork)', 'Prepared Meals', 15.6, 14.2, 12.8, 220, '1 schnitzel (220g)'),
  createFood('ml_056', 'Crispy Chicken Nuggets', 'Prepared Meals', 15.2, 16.4, 17.8, 140, '8 nuggets (140g)'),
  createFood('ml_057', 'Fish & Chips (Battered Cod & Fries)', 'Prepared Meals', 9.2, 24.6, 11.4, 360, '1 serving (360g)'),
  createFood('ml_058', 'Greek Salad with Olives & Feta', 'Prepared Meals', 3.6, 4.8, 8.9, 300, '1 large bowl (300g)'),
  createFood('ml_059', 'Chicken Noodle Vegetable Soup', 'Prepared Meals', 4.6, 6.2, 1.4, 350, '1 warm bowl (350ml)'),
  createFood('ml_060', 'Creamy Mushroom Soup', 'Prepared Meals', 2.2, 5.8, 4.4, 320, '1 bowl (320ml)'),

  // Extra Everyday Meats, Fish, Dairy, Grains & Spreads
  createFood('pm_036', 'Veal Steak (Grilled, Lean)', 'Poultry & Meat', 28.6, 0.0, 5.4, 160, '1 steak (160g)'),
  createFood('pm_037', 'Smoked Deli Ham (Lean)', 'Poultry & Meat', 19.5, 1.5, 3.8, 80, '4 slices (80g)'),
  createFood('pm_038', 'Dry Pork Salami (Kulen / Pepperoni)', 'Poultry & Meat', 22.8, 1.8, 34.0, 40, '6 slices (40g)'),
  createFood('pm_039', 'Chicken Breast Schnitzel (Pan-Seared)', 'Poultry & Meat', 24.5, 8.5, 9.2, 180, '1 cutlet (180g)'),
  createFood('pm_040', 'Grilled Pork Neck (Svinjski Vrat)', 'Poultry & Meat', 22.4, 0.0, 18.6, 180, '1 grilled steak (180g)'),
  createFood('fs_028', 'Grilled Sea Bream Fillet (Orada)', 'Fish & Seafood', 22.8, 0.0, 4.5, 160, '1 fillet (160g)'),
  createFood('fs_029', 'Crispy Fried Calamari Rings', 'Fish & Seafood', 15.6, 14.8, 11.2, 160, '1 serving (160g)'),
  createFood('ed_033', 'Serbian Kajmak (Creamy Clotted Dairy)', 'Eggs & Dairy', 3.2, 2.4, 52.0, 30, '1 tbsp scoop (30g)'),
  createFood('ed_034', 'Sour Cream (20% Fat, Pavlaka)', 'Eggs & Dairy', 2.8, 3.4, 20.0, 50, '2 tbsp (50g)'),
  createFood('ed_035', 'Drinkable Salted Yogurt (Ayran / Jogurt)', 'Eggs & Dairy', 3.0, 4.1, 2.8, 250, '1 glass (250ml)'),
  createFood('ed_036', 'Chocolate Flavored Milk (2% Fat)', 'Eggs & Dairy', 3.3, 11.2, 2.0, 250, '1 glass (250ml)'),
  createFood('ed_037', 'Fried Whole Egg (Sunny-Side Up)', 'Eggs & Dairy', 12.8, 0.9, 14.2, 50, '1 fried egg (50g)'),
  createFood('ed_038', 'Plain 3-Egg Omelette', 'Eggs & Dairy', 11.8, 1.2, 13.6, 160, '1 omelette (160g)'),
  createFood('gc_039', 'French Butter Croissant', 'Grains & Carbs', 8.2, 45.8, 21.0, 65, '1 croissant (65g)'),
  createFood('gc_040', 'Rustic White Baguette', 'Grains & Carbs', 8.8, 55.2, 1.4, 80, '2 thick slices (80g)'),
  createFood('gc_041', 'Dark Rye Bread', 'Grains & Carbs', 8.5, 48.3, 3.3, 70, '2 slices (70g)'),
  createFood('gc_042', 'Cornmeal Polenta (Kacamak, Cooked)', 'Grains & Carbs', 2.1, 16.5, 1.2, 250, '1 bowl (250g)'),
  createFood('gc_043', 'Mashed Potatoes with Milk & Butter', 'Grains & Carbs', 2.1, 16.2, 4.2, 200, '1 scoop (200g)'),
  createFood('gc_044', 'Fruit & Nut Muesli (Dry)', 'Grains & Carbs', 10.2, 66.0, 7.5, 60, '1/2 cup (60g)'),
  createFood('gc_045', 'Classic Buttermilk Pancakes', 'Grains & Carbs', 6.4, 28.3, 9.7, 150, '2 medium pancakes (150g)'),
  createFood('gc_046', 'Brioche Burger Bun', 'Grains & Carbs', 9.2, 51.0, 7.8, 60, '1 bun (60g)'),
  createFood('nf_024', 'Ajvar (Roasted Red Pepper Spread)', 'Nuts & Fats', 1.5, 9.8, 6.2, 50, '2 tbsp (50g)'),
  createFood('nf_025', 'Classic Chickpea Hummus', 'Nuts & Fats', 7.9, 14.3, 9.6, 60, '2 tbsp (60g)'),
  createFood('nf_026', 'Fresh Avocado Guacamole', 'Nuts & Fats', 2.0, 8.5, 14.0, 60, '2 tbsp (60g)'),
  createFood('nf_027', 'Classic Mayonnaise', 'Nuts & Fats', 1.0, 0.6, 75.0, 15, '1 tbsp (15g)'),
  createFood('nf_028', 'Light Reduced-Fat Mayonnaise', 'Nuts & Fats', 0.9, 6.5, 28.0, 15, '1 tbsp (15g)'),
  createFood('nf_029', 'Tomato Ketchup', 'Nuts & Fats', 1.3, 25.8, 0.2, 20, '1 tbsp (20g)'),
  createFood('nf_030', 'Natural Blossom Honey', 'Nuts & Fats', 0.3, 82.4, 0.0, 21, '1 tbsp (21g)'),
  createFood('nf_031', 'Hazelnut Cocoa Spread (Nutella)', 'Nuts & Fats', 6.3, 57.5, 30.9, 20, '1 tbsp (20g)'),

  // Snacks & Sweets (18 items)
  createFood('sn_001', 'Creamy Milk Chocolate Bar', 'Snacks & Sweets', 7.6, 59.4, 29.7, 40, '4 squares (40g)'),
  createFood('sn_002', 'Classic Salted Potato Chips', 'Snacks & Sweets', 6.5, 53.0, 34.0, 45, '1 small bag (45g)'),
  createFood('sn_003', 'Salted Pretzel Sticks (Stapici)', 'Snacks & Sweets', 9.8, 79.0, 3.2, 40, '1 snack bag (40g)'),
  createFood('sn_004', 'Lightly Salted Air-Popped Popcorn', 'Snacks & Sweets', 12.0, 74.0, 4.5, 35, '3 cups popped (35g)'),
  createFood('sn_005', 'Tortilla Corn Chips (Nachos)', 'Snacks & Sweets', 7.0, 63.0, 23.0, 45, '1 handful (45g)'),
  createFood('sn_006', 'Palacinke Crepes with Hazelnut Spread', 'Snacks & Sweets', 6.2, 38.4, 14.2, 160, '2 rolled crepes (160g)'),
  createFood('sn_007', 'New York Baked Cheesecake Slice', 'Snacks & Sweets', 5.5, 25.5, 22.5, 130, '1 slice (130g)'),
  createFood('sn_008', 'Classic Italian Tiramisu', 'Snacks & Sweets', 4.8, 24.5, 16.8, 130, '1 portion (130g)'),
  createFood('sn_009', 'Warm Apple Pie Slice', 'Snacks & Sweets', 2.4, 34.0, 11.0, 140, '1 slice (140g)'),
  createFood('sn_010', 'Walnut & Honey Baklava', 'Snacks & Sweets', 6.5, 49.0, 22.0, 90, '2 pieces (90g)'),
  createFood('sn_011', 'Vanilla Bean Ice Cream', 'Snacks & Sweets', 3.5, 23.6, 11.0, 100, '2 scoops (100g)'),
  createFood('sn_012', 'Chocolate Chip Cookie', 'Snacks & Sweets', 5.2, 65.0, 23.0, 40, '1 bakery cookie (40g)'),
  createFood('sn_013', 'Hazelnut Wafer Biscuits (Napolitanke)', 'Snacks & Sweets', 5.4, 62.0, 27.0, 45, '4 wafers (45g)'),
  createFood('sn_014', 'Homemade Banana Bread Slice', 'Snacks & Sweets', 4.5, 51.0, 10.5, 80, '1 thick slice (80g)'),
  createFood('sn_015', 'Glazed Yeast Donut', 'Snacks & Sweets', 4.9, 51.0, 22.0, 65, '1 donut (65g)'),
  createFood('sn_016', 'Chocolate Fudge Brownie', 'Snacks & Sweets', 5.8, 54.0, 21.5, 70, '1 square (70g)'),
  createFood('sn_017', 'Greek Yogurt & Berry Granola Parfait', 'Snacks & Sweets', 7.8, 16.4, 2.8, 240, '1 cup parfait (240g)'),
  createFood('sn_018', 'Roasted Salted Peanuts', 'Snacks & Sweets', 25.8, 16.1, 49.2, 35, '1 handful (35g)'),

  // Drinks & Smoothies (16 items)
  createFood('dr_001', 'Black Coffee / Double Espresso (Unsweetened)', 'Drinks & Smoothies', 0.1, 0.2, 0.0, 120, '1 cup (120ml)'),
  createFood('dr_002', 'Cappuccino (Whole Milk, No Sugar)', 'Drinks & Smoothies', 2.4, 3.6, 2.5, 200, '1 regular cup (200ml)'),
  createFood('dr_003', 'Cafe Latte (Low-Fat Milk)', 'Drinks & Smoothies', 2.6, 4.0, 1.4, 300, '1 tall glass (300ml)'),
  createFood('dr_004', 'Iced Caramel Latte (Sweetened)', 'Drinks & Smoothies', 2.1, 9.8, 1.8, 350, '1 tall glass (350ml)'),
  createFood('dr_005', 'Matcha Green Tea Oat Latte', 'Drinks & Smoothies', 1.1, 7.4, 1.5, 300, '1 cup (300ml)'),
  createFood('dr_006', 'Freshly Squeezed Orange Juice (100%)', 'Drinks & Smoothies', 0.7, 10.4, 0.2, 250, '1 glass (250ml)'),
  createFood('dr_007', 'Clear Apple Juice (100%)', 'Drinks & Smoothies', 0.1, 11.3, 0.1, 250, '1 glass (250ml)'),
  createFood('dr_008', 'Homemade Sweetened Lemonade', 'Drinks & Smoothies', 0.1, 9.5, 0.0, 300, '1 glass (300ml)'),
  createFood('dr_009', 'Classic Cola / Regular Soda', 'Drinks & Smoothies', 0.0, 10.6, 0.0, 330, '1 can (330ml)'),
  createFood('dr_010', 'Zero Sugar Diet Soda', 'Drinks & Smoothies', 0.0, 0.0, 0.0, 330, '1 can (330ml)'),
  createFood('dr_011', 'Isotonic Sports Electrolyte Drink', 'Drinks & Smoothies', 0.0, 6.0, 0.0, 500, '1 bottle (500ml)'),
  createFood('dr_012', 'Green Spinach, Apple & Ginger Smoothie', 'Drinks & Smoothies', 1.4, 11.8, 0.4, 350, '1 bottle (350ml)'),
  createFood('dr_013', 'Chocolate Banana Whey Protein Shake', 'Drinks & Smoothies', 9.2, 9.8, 1.6, 400, '1 shaker (400ml)'),
  createFood('dr_014', 'Strawberry Banana Oat Smoothie', 'Drinks & Smoothies', 2.8, 14.5, 1.2, 380, '1 tall glass (380ml)'),
  createFood('dr_015', 'Classic Lager Beer (5% ABV)', 'Drinks & Smoothies', 0.5, 3.6, 0.0, 500, '1 pint / can (500ml)'),
  createFood('dr_016', 'Dry Red Wine', 'Drinks & Smoothies', 0.1, 2.6, 0.0, 150, '1 glass (150ml)'),

  // Extended Poultry & Meat (+18 items)
  createFood('pm_041', 'Roasted Whole Chicken (Mixed Meat)', 'Poultry & Meat', 27.3, 0.0, 13.6, 170, '1 quarter chicken (170g)'),
  createFood('pm_042', 'Grilled Chicken Skewers (Raznjici)', 'Poultry & Meat', 26.8, 1.2, 5.8, 180, '2 skewers (180g)'),
  createFood('pm_043', 'Pan-Seared Chicken Liver', 'Poultry & Meat', 24.5, 0.9, 6.5, 140, '1 cooked portion (140g)'),
  createFood('pm_044', 'Stewed Chicken Gizzards', 'Poultry & Meat', 30.4, 0.0, 2.7, 140, '1 cooked portion (140g)'),
  createFood('pm_045', 'Crispy Fried Chicken Breast', 'Poultry & Meat', 22.4, 10.8, 13.5, 170, '1 fried breast (170g)'),
  createFood('pm_046', 'BBQ Pulled Chicken', 'Poultry & Meat', 24.2, 8.6, 4.8, 150, '1 cooked serving (150g)'),
  createFood('pm_047', 'Roasted Turkey Drumstick', 'Poultry & Meat', 27.8, 0.0, 7.2, 170, '1 drumstick meat (170g)'),
  createFood('pm_048', 'Smoked Beef Brisket', 'Poultry & Meat', 26.5, 0.6, 18.8, 160, '3 thick slices (160g)'),
  createFood('pm_049', 'Pan-Seared Beef Liver', 'Poultry & Meat', 26.5, 5.1, 4.7, 140, '1 cooked slice (140g)'),
  createFood('pm_050', 'Roast Beef Deli Slices', 'Poultry & Meat', 24.0, 1.2, 4.5, 85, '4 slices (85g)'),
  createFood('pm_051', 'Dried Beef Prsuta / Bresaola', 'Poultry & Meat', 32.0, 0.5, 3.2, 50, '5 thin slices (50g)'),
  createFood('pm_052', 'Beef Tartare (Seasoned)', 'Poultry & Meat', 20.5, 1.8, 9.5, 140, '1 serving (140g)'),
  createFood('pm_053', 'BBQ Grilled Pork Ribs', 'Poultry & Meat', 22.8, 7.5, 21.4, 180, '4 ribs meat (180g)'),
  createFood('pm_054', 'Smoked Pork Loin (Pecenica)', 'Poultry & Meat', 27.4, 1.0, 6.2, 60, '5 slices (60g)'),
  createFood('pm_055', 'Smoked Pork Hanger (Dimljena Vesalica)', 'Poultry & Meat', 24.6, 0.5, 11.8, 180, '1 grilled steak (180g)'),
  createFood('pm_056', 'Grilled Pork Sausages (Kobasice)', 'Poultry & Meat', 17.5, 2.2, 26.8, 150, '2 sausages (150g)'),
  createFood('pm_057', 'Frankfurter Hot Dog Sausage (Virsla)', 'Poultry & Meat', 11.8, 2.6, 22.5, 100, '2 sausages (100g)'),
  createFood('pm_058', 'Mortadella / Bologna Deli Slice', 'Poultry & Meat', 14.2, 3.0, 24.6, 60, '3 slices (60g)'),

  // Extended Fish & Seafood (+10 items)
  createFood('fs_030', 'Grilled Carp Fillet (Saran)', 'Fish & Seafood', 22.8, 0.0, 7.2, 170, '1 steak (170g)'),
  createFood('fs_031', 'Pan-Seared Catfish Fillet (Som)', 'Fish & Seafood', 18.6, 0.0, 8.4, 170, '1 fillet (170g)'),
  createFood('fs_032', 'Baked Pike-Perch Fillet (Smudj)', 'Fish & Seafood', 23.4, 0.0, 1.4, 170, '1 fillet (170g)'),
  createFood('fs_033', 'Fresh Grilled Sardines', 'Fish & Seafood', 24.2, 0.0, 11.4, 150, '5 grilled sardines (150g)'),
  createFood('fs_034', 'Hot-Smoked Trout Fillet', 'Fish & Seafood', 24.8, 0.0, 6.5, 125, '1 fillet (125g)'),
  createFood('fs_035', 'Pickled Herring Fillets', 'Fish & Seafood', 14.2, 9.6, 18.0, 100, '3 pieces (100g)'),
  createFood('fs_036', 'Breaded Fish Fingers (Baked)', 'Fish & Seafood', 12.6, 18.5, 9.8, 120, '4 fish fingers (120g)'),
  createFood('fs_037', 'Pan-Seared Salmon Burger Patty', 'Fish & Seafood', 21.0, 5.2, 9.6, 130, '1 patty (130g)'),
  createFood('fs_038', 'Imitation Crab Sticks (Surimi)', 'Fish & Seafood', 7.6, 14.8, 0.9, 100, '4 sticks (100g)'),
  createFood('fs_039', 'Canned Mackerel in Tomato Sauce', 'Fish & Seafood', 16.5, 3.8, 10.2, 125, '1 can (125g)'),

  // Extended Eggs & Dairy (+20 items)
  createFood('ed_039', 'Boiled Whole Eggs (3 Large)', 'Eggs & Dairy', 12.6, 1.1, 10.6, 150, '3 large eggs (150g)'),
  createFood('ed_040', 'Poached Egg (Large)', 'Eggs & Dairy', 12.5, 0.7, 9.5, 50, '1 poached egg (50g)'),
  createFood('ed_041', 'Cheese & Ham 3-Egg Omelette', 'Eggs & Dairy', 14.8, 1.6, 15.2, 200, '1 filled omelette (200g)'),
  createFood('ed_042', 'Spinach & Feta 3-Egg Omelette', 'Eggs & Dairy', 12.4, 2.2, 13.8, 210, '1 filled omelette (210g)'),
  createFood('ed_043', 'Young White Cheese (Mladi Sir)', 'Eggs & Dairy', 12.8, 2.4, 11.2, 100, '1 thick slice (100g)'),
  createFood('ed_044', 'Trappist Semi-Hard Cheese (Trapist)', 'Eggs & Dairy', 25.4, 1.2, 28.5, 35, '2 slices (35g)'),
  createFood('ed_045', 'Smoked Kachkaval Cheese (Dimljeni Kackavalj)', 'Eggs & Dairy', 26.2, 1.5, 29.0, 35, '2 slices (35g)'),
  createFood('ed_046', 'French Brie Soft Cheese', 'Eggs & Dairy', 20.8, 0.5, 27.7, 40, '1 wedge (40g)'),
  createFood('ed_047', 'Camembert Soft Cheese', 'Eggs & Dairy', 19.8, 0.5, 24.3, 40, '1 wedge (40g)'),
  createFood('ed_048', 'Gorgonzola / Blue Cheese', 'Eggs & Dairy', 21.4, 2.3, 28.7, 30, '2 tbsp crumbled (30g)'),
  createFood('ed_049', 'Edam Sliced Cheese', 'Eggs & Dairy', 25.0, 1.4, 27.8, 30, '1 slice (30g)'),
  createFood('ed_050', 'Full-Fat Cream Cheese Spread', 'Eggs & Dairy', 6.2, 4.1, 34.2, 30, '2 tbsp (30g)'),
  createFood('ed_051', 'Italian Mascarpone Cheese', 'Eggs & Dairy', 4.6, 3.6, 44.0, 30, '2 tbsp (30g)'),
  createFood('ed_052', 'Sweetened Whipped Cream (Slag)', 'Eggs & Dairy', 2.2, 12.5, 22.0, 30, '2 tbsp dollop (30g)'),
  createFood('ed_053', 'Cultured Low-Fat Buttermilk', 'Eggs & Dairy', 3.3, 4.8, 0.9, 240, '1 glass (240ml)'),
  createFood('ed_054', 'Thick Cultured Yogurt (Kiselo Mleko)', 'Eggs & Dairy', 3.8, 4.5, 3.2, 180, '1 cup (180g)'),
  createFood('ed_055', 'Strawberry Fruit Yogurt', 'Eggs & Dairy', 3.6, 13.8, 2.6, 180, '1 cup (180g)'),
  createFood('ed_056', 'Vanilla High-Protein Pudding (20g)', 'Eggs & Dairy', 10.0, 5.2, 1.5, 200, '1 cup (200g)'),
  createFood('ed_057', 'Chocolate High-Protein Pudding (20g)', 'Eggs & Dairy', 10.0, 5.6, 1.6, 200, '1 cup (200g)'),
  createFood('ed_058', 'Sweetened Condensed Milk', 'Eggs & Dairy', 7.9, 54.4, 8.7, 30, '2 tbsp (30g)'),

  // Extended Grains & Carbs (+22 items)
  createFood('gc_047', 'Balkan Somun / Lepinja Flatbread', 'Grains & Carbs', 8.6, 53.5, 1.8, 120, '1 medium somun (120g)'),
  createFood('gc_048', 'Bakery Kifla Crescent Roll', 'Grains & Carbs', 8.4, 52.0, 6.8, 70, '1 roll (70g)'),
  createFood('gc_049', 'Sesame Bread Ring (Djevrek / Simit)', 'Grains & Carbs', 9.8, 56.0, 5.4, 100, '1 ring (100g)'),
  createFood('gc_050', 'Italian Ciabatta Bread', 'Grains & Carbs', 9.1, 51.8, 3.4, 85, '1 roll (85g)'),
  createFood('gc_051', 'Soft White Pita Pocket Bread', 'Grains & Carbs', 9.1, 55.7, 1.2, 65, '1 pita (65g)'),
  createFood('gc_052', 'Thin Lavash Flatbread Wrap', 'Grains & Carbs', 9.4, 54.2, 1.8, 60, '1 sheet (60g)'),
  createFood('gc_053', 'Crusty Kaiser Bread Roll', 'Grains & Carbs', 9.6, 53.2, 2.8, 60, '1 roll (60g)'),
  createFood('gc_054', 'Cheesy Garlic Bread Slices', 'Grains & Carbs', 9.2, 42.5, 14.8, 90, '2 slices (90g)'),
  createFood('gc_055', 'Olive Oil Rosemary Focaccia', 'Grains & Carbs', 8.4, 48.0, 9.2, 85, '1 square (85g)'),
  createFood('gc_056', 'Crispy Breadsticks (Grisini)', 'Grains & Carbs', 11.2, 71.0, 8.5, 30, '6 sticks (30g)'),
  createFood('gc_057', 'Dark Chocolate Coated Rice Cakes', 'Grains & Carbs', 6.8, 63.0, 21.5, 34, '2 cakes (34g)'),
  createFood('gc_058', 'Semolina Milk Pudding (Griz)', 'Grains & Carbs', 3.8, 17.5, 2.4, 240, '1 warm bowl (240g)'),
  createFood('gc_059', 'Cinnamon Apple Oatmeal (Cooked)', 'Grains & Carbs', 3.2, 16.4, 1.8, 260, '1 warm bowl (260g)'),
  createFood('gc_060', 'Overnight Chia Berry Pudding', 'Grains & Carbs', 4.6, 13.8, 5.2, 200, '1 jar (200g)'),
  createFood('gc_061', 'Classic Egg & Milk French Toast', 'Grains & Carbs', 8.2, 26.8, 10.6, 140, '2 slices (140g)'),
  createFood('gc_062', 'Sweet Belgian Waffle (Plain)', 'Grains & Carbs', 6.8, 43.2, 14.5, 95, '1 waffle (95g)'),
  createFood('gc_063', 'Potato Gnocchi (Boiled)', 'Grains & Carbs', 3.8, 32.0, 0.8, 200, '1 cooked bowl (200g)'),
  createFood('gc_064', 'Cheese-Filled Tortellini (Cooked)', 'Grains & Carbs', 9.8, 34.5, 6.2, 200, '1 cooked plate (200g)'),
  createFood('gc_065', 'Vegetable Basmati Rice Pilaf', 'Grains & Carbs', 3.4, 24.8, 3.2, 220, '1 bowl (220g)'),
  createFood('gc_066', 'Seasoned Roasted Potato Wedges', 'Grains & Carbs', 2.8, 26.5, 6.8, 180, '1 serving (180g)'),
  createFood('gc_067', 'Air-Fried Homemade French Fries', 'Grains & Carbs', 3.2, 28.4, 4.5, 160, '1 serving (160g)'),
  createFood('gc_068', 'White Cannellini Kidney Beans (Cooked)', 'Grains & Carbs', 9.7, 25.1, 0.4, 160, '1 cup (160g)'),

  // Extended Fruits (+12 items)
  createFood('fr_029', 'Fresh Ripe Apricots', 'Fruits', 1.4, 11.1, 0.4, 140, '4 apricots (140g)'),
  createFood('fr_030', 'Fresh Lemon (Peeled & Juice)', 'Fruits', 1.1, 9.3, 0.3, 60, '1 medium lemon (60g)'),
  createFood('fr_031', 'Fresh Sour Cherries (Visnje)', 'Fruits', 1.0, 12.2, 0.3, 140, '1 cup pitted (140g)'),
  createFood('fr_032', 'Green Seedless White Grapes', 'Fruits', 0.7, 17.8, 0.2, 150, '1 cup grapes (150g)'),
  createFood('fr_033', 'Fresh Quince Fruit (Dunja)', 'Fruits', 0.4, 15.3, 0.1, 150, '1 medium quince (150g)'),
  createFood('fr_034', 'Fresh Passion Fruit Pulp', 'Fruits', 2.2, 23.4, 0.7, 60, '3 passion fruits (60g)'),
  createFood('fr_035', 'Fresh Dragon Fruit (Pitaya)', 'Fruits', 1.2, 13.0, 0.4, 160, '1 cup cubed (160g)'),
  createFood('fr_036', 'Dried Sweetened Cranberries', 'Fruits', 0.2, 82.8, 1.1, 40, '1/3 cup (40g)'),
  createFood('fr_037', 'Dried Mango Slices', 'Fruits', 2.4, 78.6, 1.2, 40, '4 slices (40g)'),
  createFood('fr_038', 'Pitted Dried Prunes (Suve Sljive)', 'Fruits', 2.2, 63.9, 0.4, 45, '5 prunes (45g)'),
  createFood('fr_039', 'Unsweetened Applesauce', 'Fruits', 0.2, 11.3, 0.1, 125, '1/2 cup (125g)'),
  createFood('fr_040', 'Frozen Mixed Berries Blend', 'Fruits', 0.9, 12.1, 0.4, 140, '1 cup berries (140g)'),

  // Extended Vegetables (+12 items)
  createFood('vg_031', 'Pickled Cucumbers (Kiseli Krastavci)', 'Vegetables', 0.5, 2.4, 0.2, 80, '3 pickles (80g)'),
  createFood('vg_032', 'Roasted Red Peppers in Vinegar', 'Vegetables', 1.1, 6.2, 0.4, 100, '2 roasted peppers (100g)'),
  createFood('vg_033', 'Fermented Sauerkraut (Kiseli Kupus)', 'Vegetables', 0.9, 4.3, 0.1, 140, '1 cup drained (140g)'),
  createFood('vg_034', 'Green Pitted Olives', 'Vegetables', 1.0, 3.8, 15.3, 35, '10 olives (35g)'),
  createFood('vg_035', 'Black Kalamata Olives', 'Vegetables', 1.4, 6.0, 17.5, 35, '8 olives (35g)'),
  createFood('vg_036', 'Sun-Dried Tomatoes (Drained)', 'Vegetables', 5.1, 23.3, 14.1, 30, '4 pieces (30g)'),
  createFood('vg_037', 'Crisp Red Radishes', 'Vegetables', 0.7, 3.4, 0.1, 100, '1 cup sliced (100g)'),
  createFood('vg_038', 'Sliced Fresh Leeks (Praziluk)', 'Vegetables', 1.5, 14.2, 0.3, 100, '1 cup chopped (100g)'),
  createFood('vg_039', 'Fresh Spring Green Onions', 'Vegetables', 1.8, 7.3, 0.2, 40, '3 scallions (40g)'),
  createFood('vg_040', 'Steamed Mixed Garden Vegetables', 'Vegetables', 2.8, 11.5, 0.4, 160, '1 cup (160g)'),
  createFood('vg_041', 'Pickled Jalapeno Slices', 'Vegetables', 0.9, 4.7, 0.4, 30, '2 tbsp (30g)'),
  createFood('vg_042', 'Fresh Green Chili Pepper', 'Vegetables', 2.0, 9.5, 0.2, 25, '1 pepper (25g)'),

  // Extended Nuts, Fats & Condiments (+15 items)
  createFood('nf_032', 'Low-Sodium Soy Sauce', 'Nuts & Fats', 8.1, 4.9, 0.1, 15, '1 tbsp (15ml)'),
  createFood('nf_033', 'Sweet Teriyaki Glaze Sauce', 'Nuts & Fats', 5.9, 15.6, 0.0, 18, '1 tbsp (18g)'),
  createFood('nf_034', 'Sriracha Hot Chili Sauce', 'Nuts & Fats', 2.0, 19.2, 0.9, 15, '1 tbsp (15g)'),
  createFood('nf_035', 'Basil Pesto Genovese Sauce', 'Nuts & Fats', 4.6, 6.2, 42.0, 25, '1.5 tbsp (25g)'),
  createFood('nf_036', 'Creamy Caesar Salad Dressing', 'Nuts & Fats', 2.2, 3.3, 52.0, 30, '2 tbsp (30g)'),
  createFood('nf_037', 'Balsamic Vinegar Glaze', 'Nuts & Fats', 0.5, 42.0, 0.0, 15, '1 tbsp (15g)'),
  createFood('nf_038', 'Smoky Barbecue (BBQ) Sauce', 'Nuts & Fats', 0.8, 40.8, 0.6, 30, '2 tbsp (30g)'),
  createFood('nf_039', 'Classic Yellow Mustard (Senf)', 'Nuts & Fats', 4.4, 5.3, 4.0, 15, '1 tbsp (15g)'),
  createFood('nf_040', 'Creamy Tartar Dipping Sauce', 'Nuts & Fats', 1.2, 11.4, 24.5, 30, '2 tbsp (30g)'),
  createFood('nf_041', 'Greek Tzatziki Cucumber Yogurt Dip', 'Nuts & Fats', 3.4, 4.2, 6.2, 60, '2 tbsp (60g)'),
  createFood('nf_042', 'Urnebes Spicy Cheese & Pepper Dip', 'Nuts & Fats', 10.5, 4.8, 19.5, 50, '2 tbsp (50g)'),
  createFood('nf_043', 'Pure Canadian Maple Syrup', 'Nuts & Fats', 0.0, 67.0, 0.1, 20, '1 tbsp (20g)'),
  createFood('nf_044', 'Strawberry Fruit Jam (Dzem)', 'Nuts & Fats', 0.4, 65.0, 0.1, 20, '1 tbsp (20g)'),
  createFood('nf_045', 'Refined Sunflower Cooking Oil', 'Nuts & Fats', 0.0, 0.0, 100.0, 14, '1 tbsp (14g)'),
  createFood('nf_046', 'Rendered Pork Lard (Svinjska Mast)', 'Nuts & Fats', 0.0, 0.0, 100.0, 14, '1 tbsp (14g)'),

  // Extended Supplements (+6 items)
  createFood('sp_018', 'Hydrolyzed Whey Isolate (Fast Digest)', 'Supplements', 86.0, 2.0, 1.0, 30, '1 scoop (30g)'),
  createFood('sp_019', 'High-Protein Instant Oatmeal Cup', 'Supplements', 24.0, 56.0, 6.5, 65, '1 dry cup (65g)'),
  createFood('sp_020', 'Whey Protein Pancake Mix (Dry)', 'Supplements', 34.0, 46.0, 5.2, 50, '1 serving dry (50g)'),
  createFood('sp_021', 'Plant-Based Vegan Protein Bar', 'Supplements', 31.0, 34.0, 12.0, 60, '1 bar (60g)'),
  createFood('sp_022', 'Fudge Protein Brownie Bar', 'Supplements', 30.0, 36.0, 10.5, 65, '1 brownie bar (65g)'),
  createFood('sp_023', 'Post-Workout Carb & Creatine Blend', 'Supplements', 10.0, 82.0, 0.5, 50, '1 scoop (50g)'),

  // Extended Prepared Meals - Balkan, Home-Cooked & Global (+62 items)
  createFood('ml_061', 'Musaka (Potato & Minced Beef Casserole)', 'Prepared Meals', 8.4, 11.2, 7.8, 320, '1 large square (320g)'),
  createFood('ml_062', 'Podvarak (Roasted Sauerkraut with Pork)', 'Prepared Meals', 9.2, 4.6, 11.4, 300, '1 plate (300g)'),
  createFood('ml_063', 'Pasulj sa Slaninom (Bean Stew with Bacon)', 'Prepared Meals', 7.2, 14.5, 5.4, 360, '1 deep bowl (360g)'),
  createFood('ml_064', 'Piletina u Belom Sosu (Creamy Garlic Chicken)', 'Prepared Meals', 14.6, 4.2, 10.8, 280, '1 serving (280g)'),
  createFood('ml_065', 'Leskovacka Muckalica (Pork & Pepper Stew)', 'Prepared Meals', 12.8, 5.4, 9.2, 320, '1 bowl (320g)'),
  createFood('ml_066', 'Djuvec (Baked Rice, Meat & Vegetable Stew)', 'Prepared Meals', 7.6, 16.4, 5.2, 340, '1 plate (340g)'),
  createFood('ml_067', 'Proja (Serbian Cornbread with Cheese)', 'Prepared Meals', 7.8, 32.5, 11.8, 140, '2 squares (140g)'),
  createFood('ml_068', 'Ustipci (Fried Balkan Dough Fritters)', 'Prepared Meals', 7.2, 42.0, 15.5, 140, '4 pieces (140g)'),
  createFood('ml_069', 'Krompirusa (Crispy Potato Phyllo Pie)', 'Prepared Meals', 4.6, 31.2, 11.6, 250, '1 quarter pie (250g)'),
  createFood('ml_070', 'Zeljanica (Spinach & Cheese Phyllo Pie)', 'Prepared Meals', 7.8, 24.5, 12.8, 250, '1 quarter pie (250g)'),
  createFood('ml_071', 'Popara (Warm Bread with Cheese & Butter)', 'Prepared Meals', 6.4, 24.2, 8.6, 260, '1 bowl (260g)'),
  createFood('ml_072', 'Riblja Corba (Balkan Fish Soup)', 'Prepared Meals', 6.8, 4.2, 2.6, 350, '1 bowl (350ml)'),
  createFood('ml_073', 'Teleca Corba (Creamy Veal Soup)', 'Prepared Meals', 5.8, 5.6, 4.2, 350, '1 bowl (350ml)'),
  createFood('ml_074', 'Paradajz Corba (Homemade Tomato Soup)', 'Prepared Meals', 1.6, 7.8, 1.8, 330, '1 bowl (330ml)'),
  createFood('ml_075', 'Srpska Salata (Tomato, Cucumber & Chili)', 'Prepared Meals', 1.1, 4.4, 3.2, 240, '1 bowl (240g)'),
  createFood('ml_076', 'Tarator Cold Cucumber Yogurt Soup', 'Prepared Meals', 3.1, 4.0, 3.8, 300, '1 bowl (300ml)'),
  createFood('ml_077', 'Ruska Salata (Olivier Potato & Ham Salad)', 'Prepared Meals', 4.8, 10.6, 13.8, 200, '1 bowl (200g)'),
  createFood('ml_078', 'Pileca Salata (Creamy Chicken & Sesame Salad)', 'Prepared Meals', 11.4, 4.2, 14.2, 200, '1 bowl (200g)'),
  createFood('ml_079', 'Cufte u Paradajz Sosu (Meatballs in Tomato)', 'Prepared Meals', 10.4, 7.8, 8.6, 320, '4 meatballs + sauce (320g)'),
  createFood('ml_080', 'Dimljena Vesalica u Somunu Sandwich', 'Prepared Meals', 15.8, 24.5, 8.4, 300, '1 sandwich (300g)'),
  createFood('ml_081', 'Gurmanska Pljeskavica (Stuffed Spicy Patty)', 'Prepared Meals', 18.4, 4.2, 21.5, 250, '1 large patty (250g)'),
  createFood('ml_082', 'Punjena Pljeskavica (Cheese-Stuffed Patty)', 'Prepared Meals', 19.6, 3.8, 20.2, 250, '1 large patty (250g)'),
  createFood('ml_083', 'Turkey Breast with Baked Mlinci (Curetina)', 'Prepared Meals', 14.2, 18.6, 8.8, 360, '1 plate (360g)'),
  createFood('ml_084', 'Chicken & Mushroom Risotto (Rizoto)', 'Prepared Meals', 9.4, 21.2, 5.4, 360, '1 plate (360g)'),
  createFood('ml_085', 'Seafood Risotto (Rizoto Plodovi Mora)', 'Prepared Meals', 9.8, 22.0, 4.6, 360, '1 plate (360g)'),
  createFood('ml_086', 'Sutlijas (Sweet Cinnamon Rice Pudding)', 'Prepared Meals', 3.4, 21.8, 2.2, 220, '1 bowl (220g)'),
  createFood('ml_087', 'Big Double Beef Burger (Special Sauce)', 'Prepared Meals', 12.2, 21.4, 14.2, 240, '1 burger (240g)'),
  createFood('ml_088', 'Quarter Pounder Beef Cheeseburger', 'Prepared Meals', 15.2, 20.8, 13.8, 210, '1 burger (210g)'),
  createFood('ml_089', 'Crispy Chicken Tenders / Strips', 'Prepared Meals', 18.4, 15.6, 13.2, 160, '4 tenders (160g)'),
  createFood('ml_090', 'Spicy Buffalo Chicken Wings', 'Prepared Meals', 21.2, 3.4, 18.6, 180, '6 wings (180g)'),
  createFood('ml_091', 'Philly Cheesesteak Sub Sandwich', 'Prepared Meals', 13.8, 20.4, 11.8, 290, '1 sub (290g)'),
  createFood('ml_092', 'Grilled Tuna Melt Sandwich', 'Prepared Meals', 15.4, 23.2, 12.6, 220, '1 sandwich (220g)'),
  createFood('ml_093', 'Classic BLT Bacon Lettuce Tomato Sandwich', 'Prepared Meals', 10.6, 24.8, 12.4, 210, '1 sandwich (210g)'),
  createFood('ml_094', 'Ham & Cheese Croissant Sandwich', 'Prepared Meals', 12.4, 29.5, 17.8, 145, '1 filled croissant (145g)'),
  createFood('ml_095', 'Chicken & Avocado Flour Burrito', 'Prepared Meals', 11.4, 23.8, 7.6, 360, '1 large burrito (360g)'),
  createFood('ml_096', 'Beef Street Tacos (3 Soft Tacos)', 'Prepared Meals', 12.6, 18.4, 9.2, 270, '3 tacos (270g)'),
  createFood('ml_097', 'Baked Chicken Cheese Enchiladas', 'Prepared Meals', 10.8, 16.5, 8.4, 340, '2 enchiladas (340g)'),
  createFood('ml_098', 'Loaded Nachos Supreme with Cheese', 'Prepared Meals', 8.2, 28.4, 16.5, 240, '1 shared plate (240g)'),
  createFood('ml_099', 'Classic Hot Dog in Soft Bun', 'Prepared Meals', 10.4, 24.6, 14.8, 130, '1 hot dog (130g)'),
  createFood('ml_100', 'Pizza Capricciosa (Ham, Mushrooms, Cheese)', 'Prepared Meals', 11.6, 29.8, 9.8, 340, '1/2 medium pizza (340g)'),
  createFood('ml_101', 'Pizza Quattro Formaggi (Four Cheese)', 'Prepared Meals', 12.8, 29.4, 13.6, 320, '1/2 medium pizza (320g)'),
  createFood('ml_102', 'Pizza Vesuvio (Ham & Mozzarella)', 'Prepared Meals', 11.8, 30.2, 9.4, 330, '1/2 medium pizza (330g)'),
  createFood('ml_103', 'Pizza Diavola (Spicy Salami)', 'Prepared Meals', 11.4, 29.6, 12.8, 330, '1/2 medium pizza (330g)'),
  createFood('ml_104', 'Folded Italian Calzone Pizza', 'Prepared Meals', 11.2, 31.4, 10.4, 320, '1 calzone (320g)'),
  createFood('ml_105', 'Creamy Chicken Alfredo Fettuccine', 'Prepared Meals', 11.2, 20.4, 10.8, 360, '1 plate (360g)'),
  createFood('ml_106', 'Creamy Baked Mac & Cheese', 'Prepared Meals', 8.6, 22.4, 11.6, 300, '1 bowl (300g)'),
  createFood('ml_107', 'Penne Arrabbiata (Spicy Tomato Pasta)', 'Prepared Meals', 5.2, 26.8, 3.8, 340, '1 plate (340g)'),
  createFood('ml_108', 'Basil Pesto & Parmesan Gnocchi', 'Prepared Meals', 6.4, 26.5, 9.2, 320, '1 plate (320g)'),
  createFood('ml_109', 'Wok Chicken Fried Rice with Egg', 'Prepared Meals', 9.2, 24.4, 5.8, 360, '1 bowl (360g)'),
  createFood('ml_110', 'Chicken Chow Mein Stir-Fry Noodles', 'Prepared Meals', 9.4, 21.6, 6.2, 360, '1 box (360g)'),
  createFood('ml_111', 'Sweet & Sour Crispy Chicken with Rice', 'Prepared Meals', 8.8, 26.2, 6.4, 380, '1 plate (380g)'),
  createFood('ml_112', 'Beef & Broccoli Garlic Stir-Fry', 'Prepared Meals', 11.8, 7.6, 5.4, 320, '1 bowl (320g)'),
  createFood('ml_113', 'Crispy Fried Vegetable Spring Rolls', 'Prepared Meals', 4.6, 28.4, 11.2, 120, '3 rolls (120g)'),
  createFood('ml_114', 'Steamed Pork or Chicken Dumplings (Gyoza)', 'Prepared Meals', 9.8, 24.2, 6.8, 180, '6 dumplings (180g)'),
  createFood('ml_115', 'Falafel & Hummus Pita Wrap', 'Prepared Meals', 7.8, 28.4, 10.2, 280, '1 wrap (280g)'),
  createFood('ml_116', 'Doner Kebab Box with Fries & Sauce', 'Prepared Meals', 11.4, 22.8, 13.4, 380, '1 box (380g)'),
  createFood('ml_117', 'Crispy Fish Fillet Burger with Tartar', 'Prepared Meals', 10.6, 26.2, 12.8, 180, '1 burger (180g)'),
  createFood('ml_118', 'Crispy Breaded Onion Rings', 'Prepared Meals', 3.8, 36.2, 16.4, 110, '8 rings (110g)'),
  createFood('ml_119', 'Fried Mozzarella Cheese Sticks', 'Prepared Meals', 14.6, 24.2, 16.8, 130, '4 sticks (130g)'),
  createFood('ml_120', 'Crispy Golden Hash Browns', 'Prepared Meals', 2.6, 28.4, 14.2, 110, '2 patties (110g)'),
  createFood('ml_121', 'Eggs Benedict with Hollandaise Sauce', 'Prepared Meals', 10.4, 14.2, 14.6, 270, '2 halves (270g)'),
  createFood('ml_122', 'Egg, Bacon & Cheese Breakfast Bagel', 'Prepared Meals', 13.4, 28.8, 12.2, 210, '1 filled bagel (210g)'),

  // Extended Snacks & Sweets (+20 items)
  createFood('sn_019', 'Plazma Biscuits (Whole or Ground Keks)', 'Snacks & Sweets', 11.9, 68.7, 12.0, 50, '6 biscuits (50g)'),
  createFood('sn_020', 'Jaffa Orange Chocolate Sponge Cakes', 'Snacks & Sweets', 4.6, 68.5, 9.2, 50, '4 cakes (50g)'),
  createFood('sn_021', 'Oreo Chocolate Sandwich Cookies', 'Snacks & Sweets', 4.8, 69.0, 20.0, 44, '4 cookies (44g)'),
  createFood('sn_022', 'KitKat 4-Finger Chocolate Wafer Bar', 'Snacks & Sweets', 6.5, 62.4, 26.8, 42, '1 bar (42g)'),
  createFood('sn_023', 'Snickers Peanut & Caramel Bar', 'Snacks & Sweets', 8.6, 60.5, 22.8, 50, '1 standard bar (50g)'),
  createFood('sn_024', 'Mars Caramel & Nougat Chocolate Bar', 'Snacks & Sweets', 4.4, 69.2, 16.6, 51, '1 standard bar (51g)'),
  createFood('sn_025', 'Kinder Bueno Hazelnut Cream Wafer', 'Snacks & Sweets', 8.6, 49.5, 37.3, 43, '2 twin bars (43g)'),
  createFood('sn_026', 'Ferrero Rocher Hazelnut Truffles', 'Snacks & Sweets', 8.2, 44.4, 42.7, 38, '3 truffles (38g)'),
  createFood('sn_027', 'Bounty Coconut Milk Chocolate Bar', 'Snacks & Sweets', 3.8, 58.9, 25.7, 57, '2 pieces (57g)'),
  createFood('sn_028', 'Smoki Peanut Corn Puffs (Flips)', 'Snacks & Sweets', 13.2, 51.5, 28.5, 50, '1 standard bag (50g)'),
  createFood('sn_029', 'Creamy White Chocolate Bar', 'Snacks & Sweets', 5.9, 59.2, 32.1, 40, '4 squares (40g)'),
  createFood('sn_030', 'Dark Chocolate (70% Cacao)', 'Snacks & Sweets', 7.8, 36.4, 42.6, 30, '3 squares (30g)'),
  createFood('sn_031', 'Fruity Gummy Bears Candy', 'Snacks & Sweets', 6.9, 77.4, 0.1, 40, '1 handful (40g)'),
  createFood('sn_032', 'Sweet & Salty Nut Trail Mix', 'Snacks & Sweets', 13.8, 44.6, 29.4, 45, '1/3 cup (45g)'),
  createFood('sn_033', 'Glazed Cinnamon Roll', 'Snacks & Sweets', 6.2, 54.5, 16.8, 95, '1 roll (95g)'),
  createFood('sn_034', 'Double Chocolate Bakery Muffin', 'Snacks & Sweets', 5.4, 49.2, 19.6, 110, '1 muffin (110g)'),
  createFood('sn_035', 'Blueberry Bakery Muffin', 'Snacks & Sweets', 5.2, 51.8, 15.4, 110, '1 muffin (110g)'),
  createFood('sn_036', 'Pita sa Jabukama (Balkan Apple Strudel)', 'Snacks & Sweets', 3.6, 38.4, 9.8, 160, '1 piece (160g)'),
  createFood('sn_037', 'High-Protein Low-Calorie Ice Cream', 'Snacks & Sweets', 6.8, 16.5, 2.8, 150, '1/2 pint (150g)'),
  createFood('sn_038', 'Crispy Rice Marshmallow Treat Bar', 'Snacks & Sweets', 4.2, 76.0, 9.6, 35, '1 square (35g)'),

  // Extended Drinks & Smoothies (+16 items)
  createFood('dr_017', 'Regular Energy Drink', 'Drinks & Smoothies', 0.0, 11.2, 0.0, 250, '1 can (250ml)'),
  createFood('dr_018', 'Sugar-Free Zero Energy Drink', 'Drinks & Smoothies', 0.0, 0.4, 0.0, 250, '1 can (250ml)'),
  createFood('dr_019', 'Espresso Macchiato', 'Drinks & Smoothies', 1.2, 1.8, 1.1, 90, '1 small cup (90ml)'),
  createFood('dr_020', 'Flat White Coffee (Whole Milk)', 'Drinks & Smoothies', 2.8, 4.1, 2.9, 180, '1 cup (180ml)'),
  createFood('dr_021', 'Chocolate Cafe Mocha', 'Drinks & Smoothies', 2.8, 10.6, 2.6, 300, '1 tall cup (300ml)'),
  createFood('dr_022', 'Creamy Hot Chocolate', 'Drinks & Smoothies', 3.4, 11.8, 3.2, 250, '1 mug (250ml)'),
  createFood('dr_023', 'Spiced Chai Tea Latte', 'Drinks & Smoothies', 2.0, 10.4, 1.6, 300, '1 cup (300ml)'),
  createFood('dr_024', 'Sweetened Iced Peach Tea', 'Drinks & Smoothies', 0.0, 7.6, 0.0, 330, '1 bottle (330ml)'),
  createFood('dr_025', 'Unsweetened Brewed Green Tea', 'Drinks & Smoothies', 0.0, 0.2, 0.0, 250, '1 mug (250ml)'),
  createFood('dr_026', 'Pure Coconut Water', 'Drinks & Smoothies', 0.7, 3.7, 0.2, 330, '1 carton (330ml)'),
  createFood('dr_027', 'Cranberry Juice Cocktail', 'Drinks & Smoothies', 0.0, 12.2, 0.1, 250, '1 glass (250ml)'),
  createFood('dr_028', 'Salted 100% Tomato Juice', 'Drinks & Smoothies', 0.8, 3.5, 0.1, 250, '1 glass (250ml)'),
  createFood('dr_029', 'Sweet Mango Lassi Yogurt Drink', 'Drinks & Smoothies', 2.8, 14.6, 1.8, 300, '1 glass (300ml)'),
  createFood('dr_030', 'Classic Mojito Cocktail', 'Drinks & Smoothies', 0.0, 10.8, 0.0, 240, '1 glass (240ml)'),
  createFood('dr_031', 'Gin & Tonic Cocktail', 'Drinks & Smoothies', 0.0, 7.2, 0.0, 240, '1 glass (240ml)'),
  createFood('dr_032', 'Vodka Soda with Fresh Lime', 'Drinks & Smoothies', 0.0, 0.4, 0.0, 240, '1 glass (240ml)'),
];

export const FOOD_DATABASE_COUNT = FOOD_DATABASE.length;

const MEAL_SYNONYMS = {
  meso: 'meat',
  mesom: 'meat',
  piletina: 'chicken',
  piletinom: 'chicken',
  pilece: 'chicken',
  belo: 'chicken breast',
  curetina: 'turkey',
  curece: 'turkey',
  junetina: 'beef',
  govedina: 'beef',
  teletina: 'veal',
  svinjetina: 'pork',
  jagnjetina: 'lamb',
  patka: 'duck',
  slanina: 'bacon',
  sunka: 'ham',
  prsuta: 'prsuta',
  kulen: 'salami',
  kobasica: 'sausage',
  kobasice: 'sausages',
  virsla: 'frankfurter',
  virsle: 'frankfurter',
  dzigerica: 'liver',
  cevapi: 'cevapi',
  pljeskavica: 'pljeskavica',
  vesalica: 'vesalica',
  raznjici: 'skewers',
  snicla: 'schnitzel',
  karadjordjeva: 'karadjordjeva',
  riba: 'fish',
  losos: 'salmon',
  tuna: 'tuna',
  tunjevina: 'tuna',
  pastrmka: 'trout',
  orada: 'sea bream',
  saran: 'carp',
  som: 'catfish',
  smudj: 'pike',
  sardina: 'sardines',
  skusa: 'mackerel',
  lignje: 'calamari',
  skampi: 'shrimp',
  hobotnica: 'octopus',
  jaja: 'egg',
  jaje: 'egg',
  kajgana: 'scrambled eggs',
  omlet: 'omelette',
  sir: 'cheese',
  sirom: 'cheese',
  kackavalj: 'kachkaval',
  trapist: 'trappist',
  kajmak: 'kajmak',
  pavlaka: 'sour cream',
  jogurt: 'yogurt',
  mleko: 'milk',
  kiselo: 'kiselo mleko',
  kefir: 'kefir',
  puding: 'pudding',
  slag: 'whipped cream',
  maslac: 'butter',
  puter: 'butter',
  pirinac: 'rice',
  pirincem: 'rice',
  riza: 'rice',
  hleb: 'bread',
  tost: 'toast',
  somun: 'somun',
  lepinja: 'lepinja',
  kifla: 'kifla',
  djevrek: 'djevrek',
  devrek: 'djevrek',
  kroasan: 'croissant',
  pecivo: 'bread',
  krompir: 'potato',
  krompirom: 'potato',
  pomfrit: 'fries',
  pire: 'mashed potatoes',
  testenina: 'pasta',
  makarone: 'pasta',
  spagete: 'spaghetti',
  njoke: 'gnocchi',
  lazanje: 'lasagna',
  pica: 'pizza',
  ovsena: 'oatmeal',
  ovsene: 'oats',
  griz: 'semolina',
  kacamak: 'polenta',
  palenta: 'polenta',
  proja: 'proja',
  burek: 'burek',
  pita: 'pie',
  gibanica: 'gibanica',
  zeljanica: 'zeljanica',
  krompirusa: 'krompirusa',
  ustipci: 'ustipci',
  popara: 'popara',
  sutlijas: 'sutlijas',
  pasulj: 'beans',
  prebranac: 'prebranac',
  sarma: 'sarma',
  musaka: 'musaka',
  podvarak: 'podvarak',
  gulas: 'goulash',
  cufte: 'cufte',
  muckalica: 'muckalica',
  djuvec: 'djuvec',
  duvec: 'djuvec',
  karadordeva: 'karadjordjeva',
  smud: 'smudj',
  rizoto: 'risotto',
  corba: 'soup',
  supa: 'soup',
  salata: 'salad',
  sopska: 'shopska',
  srpska: 'srpska',
  ruska: 'ruska',
  pileca: 'chicken',
  giros: 'gyros',
  kebab: 'kebab',
  susi: 'sushi',
  sendvic: 'sandwich',
  burger: 'burger',
  plazma: 'plazma',
  smoki: 'smoki',
  keks: 'biscuits',
  napolitanke: 'wafer',
  stapici: 'pretzel',
  cips: 'chips',
  kokice: 'popcorn',
  palacinke: 'palacinke',
  palacinka: 'palacinke',
  kolac: 'cake',
  torta: 'cake',
  krofna: 'donut',
  krofne: 'donut',
  mafin: 'muffin',
  vafle: 'waffle',
  sladoled: 'ice cream',
  cokolada: 'chocolate',
  cokoladom: 'chocolate',
  nutelom: 'nutella',
  kafa: 'coffee',
  espreso: 'espresso',
  kapucino: 'cappuccino',
  caj: 'tea',
  sok: 'juice',
  limunada: 'lemonade',
  kola: 'cola',
  energetsko: 'energy drink',
  pivo: 'beer',
  vino: 'wine',
  smuti: 'smoothie',
  sejk: 'shake',
  vocni: 'fruit',
  voce: 'fruit',
  povrce: 'vegetables',
  banana: 'banana',
  jabuka: 'apple',
  kruska: 'pear',
  jagoda: 'strawberries',
  jagode: 'strawberries',
  borovnice: 'blueberries',
  maline: 'raspberries',
  lubenica: 'watermelon',
  dinja: 'melon',
  breskva: 'peach',
  kajsija: 'apricots',
  sljiva: 'plum',
  grozdje: 'grapes',
  pomorandza: 'orange',
  limun: 'lemon',
  visnje: 'sour cherries',
  tresnje: 'cherries',
  paradajz: 'tomato',
  krastavac: 'cucumber',
  paprika: 'pepper',
  luk: 'onion',
  kupus: 'cabbage',
  brokoli: 'broccoli',
  spanac: 'spinach',
  tikvice: 'zucchini',
  sargarepa: 'carrots',
  grasak: 'peas',
  kukuruz: 'corn',
  pecurke: 'mushrooms',
  masline: 'olives',
  kikiriki: 'peanut',
  badem: 'almonds',
  orah: 'walnut',
  orasi: 'walnut',
  lesnik: 'hazelnuts',
  indijski: 'cashews',
  pistaci: 'pistachio',
  med: 'honey',
  dzem: 'jam',
  ajvar: 'ajvar',
  urnebes: 'urnebes',
  majonez: 'mayonnaise',
  kecap: 'ketchup',
  senf: 'mustard',
  ulje: 'oil',
  mast: 'lard',
};

/**
 * Searches FOOD_DATABASE by text query (English or Serbian, diacritic-insensitive)
 * and optional category filter with smart relevance ranking.
 */
export function searchFoods(query = '', category = 'All', limit = 50) {
  const safeLimit = Math.max(1, Number(limit) || 50);
  const selectedCategory = String(category || 'All').trim();

  const pool =
    !selectedCategory || selectedCategory === 'All'
      ? FOOD_DATABASE
      : FOOD_DATABASE.filter((item) => item.category === selectedCategory);

  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) {
    return pool.slice(0, safeLimit);
  }

  const rawTokens = normalizedQuery.split(' ').filter(Boolean);
  const tokenVariants = rawTokens.map((tok) => {
    const syn = MEAL_SYNONYMS[tok];
    return syn ? [tok, normalizeSearchText(syn)] : [tok];
  });

  const matches = [];

  for (const item of pool) {
    const lowerName = item._searchName || normalizeSearchText(item.name);
    const haystack = item._searchHaystack || lowerName;

    let allMatch = true;
    let allInName = true;

    for (const variants of tokenVariants) {
      const matchedInHaystack = variants.some((v) => {
        if (haystack.includes(v)) return true;
        if (v.includes(' ')) {
          return v.split(' ').every((part) => haystack.includes(part));
        }
        return false;
      });
      if (!matchedInHaystack) {
        allMatch = false;
        break;
      }

      const matchedInName = variants.some((v) => {
        if (lowerName.includes(v)) return true;
        if (v.includes(' ')) {
          return v.split(' ').every((part) => lowerName.includes(part));
        }
        return false;
      });
      if (!matchedInName) {
        allInName = false;
      }
    }

    if (!allMatch) continue;

    let rank = 10;
    const firstVariantStarts = tokenVariants[0].some((v) => lowerName.startsWith(v));
    if (lowerName === normalizedQuery) {
      rank = 100;
    } else if (lowerName.startsWith(normalizedQuery)) {
      rank = 88;
    } else if (allInName) {
      rank = firstVariantStarts ? 76 : 62;
    } else if (firstVariantStarts) {
      rank = 42;
    }

    matches.push({ item, rank });
  }

  matches.sort((a, b) => b.rank - a.rank || a.item.name.localeCompare(b.item.name));
  return matches.slice(0, safeLimit).map((m) => m.item);
}

/**
 * Scales per-100g food macros to any serving weight in grams.
 */
export function calculateFoodMacros(foodItem, grams) {
  if (!foodItem || !foodItem.per100g) {
    return { calories: 0, protein: 0, carbs: 0, fats: 0, grams: 0 };
  }

  const rawGrams =
    grams === undefined || grams === null || grams === ''
      ? Number(foodItem.defaultServingGrams || 100)
      : Number(grams);

  if (!Number.isFinite(rawGrams) || rawGrams <= 0) {
    return { calories: 0, protein: 0, carbs: 0, fats: 0, grams: 0 };
  }

  const ratio = rawGrams / 100;
  const { calories = 0, protein = 0, carbs = 0, fats = 0 } = foodItem.per100g;

  return {
    calories: Math.round(calories * ratio),
    protein: Math.round(protein * ratio * 10) / 10,
    carbs: Math.round(carbs * ratio * 10) / 10,
    fats: Math.round(fats * ratio * 10) / 10,
    grams: Math.round(rawGrams),
  };
}

/**
 * Computes total kcal from macronutrient grams (4 kcal/g protein & carbs, 9 kcal/g fat).
 */
export function calculateCaloriesFromMacros(protein = 0, carbs = 0, fats = 0) {
  const p = Math.max(0, Number(protein) || 0);
  const c = Math.max(0, Number(carbs) || 0);
  const f = Math.max(0, Number(fats) || 0);
  return Math.round(p * 4 + c * 4 + f * 9);
}

export const MEAL_STYLE_OPTIONS = [
  { id: 'light', label: 'Light' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'high_protein', label: 'High-Protein' },
  { id: 'rich', label: 'Rich' },
];

const MEAL_STYLE_PROFILES = {
  light: {
    cal: 340,
    p: 24,
    c: 36,
    f: 11,
    label: 'Light Meal Estimate',
    scale: 0.85,
  },
  balanced: {
    cal: 520,
    p: 32,
    c: 55,
    f: 18,
    label: 'Balanced Meal Estimate',
    scale: 1.0,
  },
  high_protein: {
    cal: 540,
    p: 48,
    c: 44,
    f: 16,
    label: 'High-Protein Meal Estimate',
    scale: 1.0,
    bonusProtein: 12,
  },
  rich: {
    cal: 760,
    p: 28,
    c: 76,
    f: 36,
    label: 'Rich / Fast Food Estimate',
    scale: 1.2,
  },
};

const PORTION_MULTIPLIERS = {
  small: 0.7,
  medium: 1.0,
  large: 1.4,
};

function applyMealStyleAdjustment(macros, mealStyle = 'balanced') {
  const profile = MEAL_STYLE_PROFILES[mealStyle] || MEAL_STYLE_PROFILES.balanced;
  if (mealStyle === 'balanced') {
    return macros;
  }
  if (mealStyle === 'high_protein') {
    const bonusP = profile.bonusProtein || 12;
    const protein = Math.round(macros.protein + bonusP);
    const carbs = Math.round(macros.carbs);
    const fats = Math.round(macros.fats);
    return {
      calories: Math.round(macros.calories + bonusP * 4),
      protein,
      carbs,
      fats,
    };
  }
  const s = profile.scale || 1.0;
  return {
    calories: Math.round(macros.calories * s),
    protein: Math.round(macros.protein * s),
    carbs: Math.round(macros.carbs * s),
    fats: Math.round(macros.fats * s),
  };
}

/**
 * Estimates calories and macros for a free-text custom meal name + portion size ('small' | 'medium' | 'large')
 * and optional meal style ('light' | 'balanced' | 'high_protein' | 'rich').
 * Matches single or multi-ingredient meals against FOOD_DATABASE with Serbian/English synonym support,
 * falling back to style-calibrated portion baselines if the dish name is unrecognized.
 */
export function estimateCustomMealNutrition(
  mealName = '',
  portionSize = 'medium',
  mealStyle = 'balanced'
) {
  const mult = PORTION_MULTIPLIERS[portionSize] || 1.0;
  const profile = MEAL_STYLE_PROFILES[mealStyle] || MEAL_STYLE_PROFILES.balanced;
  const raw = normalizeSearchText(mealName);

  if (!raw) {
    return {
      calories: Math.round(profile.cal * mult),
      protein: Math.round(profile.p * mult),
      carbs: Math.round(profile.c * mult),
      fats: Math.round(profile.f * mult),
      matchedLabel: profile.label,
      confidence: 'baseline',
    };
  }

  const stopWords = new Set(['i', 'sa', 's', 'and', 'with', 'in', 'na', 'od', 'u', 'of', 'the', 'a']);
  const rawTokens = raw.split(' ').filter(Boolean);
  const expandedTokens = rawTokens
    .filter((t) => !stopWords.has(t))
    .map((t) => MEAL_SYNONYMS[t] || t);
  const normalizedPhrase = expandedTokens.join(' ');

  // 1. Direct search on expanded phrase
  const directMatches = normalizedPhrase ? searchFoods(normalizedPhrase, 'All', 3) : [];
  if (directMatches.length > 0) {
    const best = directMatches[0];
    const scaled = calculateFoodMacros(best, Math.round((best.defaultServingGrams || 200) * mult));
    const adjusted = applyMealStyleAdjustment(
      {
        calories: scaled.calories,
        protein: Math.round(scaled.protein),
        carbs: Math.round(scaled.carbs),
        fats: Math.round(scaled.fats),
      },
      mealStyle
    );
    return {
      ...adjusted,
      matchedLabel: best.name,
      confidence: 'high',
    };
  }

  // 2. Multi-ingredient blend (e.g. "piletina i pirinac", "chicken and salad")
  const ingredientTokens = expandedTokens.filter((t) => t.length >= 3);
  const matchedFoods = [];
  const seenIds = new Set();

  for (const tok of ingredientTokens) {
    const found = searchFoods(tok, 'All', 1);
    if (found.length > 0 && !seenIds.has(found[0].id)) {
      seenIds.add(found[0].id);
      matchedFoods.push(found[0]);
    }
    if (matchedFoods.length >= 3) break;
  }

  if (matchedFoods.length > 0) {
    let totalCal = 0;
    let totalP = 0;
    let totalC = 0;
    let totalF = 0;

    matchedFoods.forEach((food) => {
      const m = calculateFoodMacros(food, Math.round((food.defaultServingGrams || 150) * mult));
      totalCal += m.calories;
      totalP += m.protein;
      totalC += m.carbs;
      totalF += m.fats;
    });

    const adjusted = applyMealStyleAdjustment(
      {
        calories: Math.round(totalCal),
        protein: Math.round(totalP),
        carbs: Math.round(totalC),
        fats: Math.round(totalF),
      },
      mealStyle
    );

    return {
      ...adjusted,
      matchedLabel: matchedFoods.map((f) => f.name.split('(')[0].trim()).join(' + '),
      confidence: 'blended',
    };
  }

  // 3. Style-calibrated portion baseline when dish is completely custom/unknown
  return {
    calories: Math.round(profile.cal * mult),
    protein: Math.round(profile.p * mult),
    carbs: Math.round(profile.c * mult),
    fats: Math.round(profile.f * mult),
    matchedLabel: `${profile.label} (${portionSize})`,
    confidence: 'baseline',
  };
}
