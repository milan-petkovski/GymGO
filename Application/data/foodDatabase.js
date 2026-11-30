/**
 * GymGO Standardized Nutrition & Meal Catalog (250+ items)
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
];

function createFood(id, name, category, protein, carbs, fats, defaultServingGrams, servingLabel) {
  const calories = Math.round(protein * 4 + carbs * 4 + fats * 9);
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
];

/**
 * Searches FOOD_DATABASE by text query and optional category filter with smart relevance ranking.
 */
export function searchFoods(query = '', category = 'All', limit = 40) {
  const safeLimit = Math.max(1, Number(limit) || 40);
  const selectedCategory = String(category || 'All').trim();

  const pool =
    !selectedCategory || selectedCategory === 'All'
      ? FOOD_DATABASE
      : FOOD_DATABASE.filter((item) => item.category === selectedCategory);

  const normalizedQuery = String(query || '').toLowerCase().trim();
  if (!normalizedQuery) {
    return pool.slice(0, safeLimit);
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const matches = [];

  for (const item of pool) {
    const lowerName = item.name.toLowerCase();
    const lowerCat = item.category.toLowerCase();
    const lowerServing = item.servingLabel.toLowerCase();
    const haystack = `${lowerName} ${lowerCat} ${lowerServing}`;

    const allTokensMatch = tokens.every((tok) => haystack.includes(tok));
    if (!allTokensMatch) continue;

    let rank = 10;
    if (lowerName === normalizedQuery) {
      rank = 100;
    } else if (lowerName.startsWith(normalizedQuery)) {
      rank = 85;
    } else if (tokens.every((tok) => lowerName.includes(tok))) {
      rank = lowerName.startsWith(tokens[0]) ? 75 : 60;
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
