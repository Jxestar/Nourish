import type {FoodCatalogItem} from '../types/nutrition';

export const FOOD_DATABASE: FoodCatalogItem[] = [
  // Breakfast
  {id: 'f-eggs-2', name: 'Pasture-Raised Eggs (2 Large)', servingLabel: '2 large eggs', calories: 144, protein: 12.6, carbs: 0.7, fat: 9.5, fiber: 0, category: 'Breakfast'},
  {id: 'f-oatmeal', name: 'Rolled Oats, Cooked', servingLabel: '1 cup (234 g)', calories: 166, protein: 5.9, carbs: 28.1, fat: 3.6, fiber: 4, category: 'Breakfast'},
  {id: 'f-sourdough', name: 'Artisan Sourdough Toast', servingLabel: '1 slice (52 g)', calories: 135, protein: 5.2, carbs: 26.5, fat: 0.8, fiber: 1.4, category: 'Breakfast'},
  {id: 'f-avocado-toast', name: 'Avocado Toast with Poached Egg', servingLabel: '1 serving', calories: 325, protein: 12.8, carbs: 29.4, fat: 17.6, fiber: 6.2, category: 'Breakfast'},
  {id: 'f-greek-yogurt-bowl', name: 'Greek Yogurt & Berry Bowl', servingLabel: '1 bowl (260 g)', calories: 235, protein: 21.5, carbs: 26.4, fat: 4.5, fiber: 3.8, category: 'Breakfast'},
  {id: 'f-protein-pancakes', name: 'Banana Oat Protein Pancakes', servingLabel: '3 pancakes', calories: 310, protein: 24, carbs: 39, fat: 6.5, fiber: 4.5, category: 'Breakfast'},
  {id: 'f-chia-pudding', name: 'Almond Milk Chia Pudding', servingLabel: '1 jar (210 g)', calories: 220, protein: 7.4, carbs: 19.5, fat: 12.8, fiber: 10.2, category: 'Breakfast'},
  {id: 'f-bagel-cream-cheese', name: 'Whole Wheat Bagel & Light Cream Cheese', servingLabel: '1 bagel', calories: 345, protein: 13.4, carbs: 56.2, fat: 7.8, fiber: 5.1, category: 'Breakfast'},

  // Protein
  {id: 'f-chicken-breast', name: 'Grilled Chicken Breast', servingLabel: '150 g cooked', calories: 248, protein: 46.5, carbs: 0, fat: 5.4, fiber: 0, category: 'Protein'},
  {id: 'f-salmon-fillet', name: 'Wild Atlantic Salmon Fillet', servingLabel: '150 g cooked', calories: 312, protein: 34.2, carbs: 0, fat: 18.6, fiber: 0, category: 'Protein'},
  {id: 'f-turkey-breast', name: 'Roasted Turkey Breast', servingLabel: '120 g', calories: 176, protein: 34.8, carbs: 0, fat: 3.2, fiber: 0, category: 'Protein'},
  {id: 'f-firm-tofu', name: 'Seared Organic Firm Tofu', servingLabel: '150 g', calories: 215, protein: 23.4, carbs: 4.5, fat: 12.1, fiber: 2.3, category: 'Protein'},
  {id: 'f-sirloin-steak', name: 'Lean Top Sirloin Steak', servingLabel: '150 g cooked', calories: 274, protein: 43.5, carbs: 0, fat: 9.8, fiber: 0, category: 'Protein'},
  {id: 'f-shrimp', name: 'Garlic Grilled Shrimp', servingLabel: '140 g', calories: 168, protein: 31.8, carbs: 1.2, fat: 3.4, fiber: 0, category: 'Protein'},
  {id: 'f-tuna-pouch', name: 'Albacore Tuna in Water', servingLabel: '1 can (113 g)', calories: 130, protein: 29, carbs: 0, fat: 1, fiber: 0, category: 'Protein'},
  {id: 'f-tempeh', name: 'Marinated Tempeh', servingLabel: '100 g', calories: 192, protein: 20.3, carbs: 7.6, fat: 10.8, fiber: 5.5, category: 'Protein'},
  {id: 'f-whey-scoop', name: 'Whey Isolate Protein Shake', servingLabel: '1 scoop (32 g)', calories: 120, protein: 27, carbs: 1.5, fat: 0.5, fiber: 0, category: 'Protein'},

  // Grains & Carbs
  {id: 'f-brown-rice', name: 'Steamed Brown Rice', servingLabel: '1 cup cooked (195 g)', calories: 216, protein: 5, carbs: 44.8, fat: 1.8, fiber: 3.5, category: 'Grains'},
  {id: 'f-jasmine-rice', name: 'Steamed Jasmine Rice', servingLabel: '1 cup cooked (158 g)', calories: 205, protein: 4.3, carbs: 44.5, fat: 0.4, fiber: 0.6, category: 'Grains'},
  {id: 'f-quinoa', name: 'Tri-Color Quinoa, Cooked', servingLabel: '1 cup (185 g)', calories: 222, protein: 8.1, carbs: 39.4, fat: 3.6, fiber: 5.2, category: 'Grains'},
  {id: 'f-sweet-potato', name: 'Baked Sweet Potato', servingLabel: '1 medium (150 g)', calories: 135, protein: 3, carbs: 31.1, fat: 0.2, fiber: 4.9, category: 'Grains'},
  {id: 'f-whole-wheat-pasta', name: 'Whole Wheat Pasta, Cooked', servingLabel: '1.5 cups (210 g)', calories: 261, protein: 11.2, carbs: 55.4, fat: 1.2, fiber: 7.8, category: 'Grains'},
  {id: 'f-black-beans', name: 'Seasoned Black Beans', servingLabel: '1/2 cup (86 g)', calories: 114, protein: 7.6, carbs: 20.4, fat: 0.5, fiber: 7.5, category: 'Grains'},

  // Produce
  {id: 'f-avocado-half', name: 'Fresh Hass Avocado', servingLabel: '1/2 medium (75 g)', calories: 120, protein: 1.5, carbs: 6.4, fat: 11, fiber: 5, category: 'Produce'},
  {id: 'f-banana', name: 'Medium Banana', servingLabel: '1 medium (118 g)', calories: 105, protein: 1.3, carbs: 27, fat: 0.4, fiber: 3.1, category: 'Produce'},
  {id: 'f-apple', name: 'Honeycrisp Apple', servingLabel: '1 medium (182 g)', calories: 95, protein: 0.5, carbs: 25.1, fat: 0.3, fiber: 4.4, category: 'Produce'},
  {id: 'f-blueberries', name: 'Fresh Blueberries', servingLabel: '1 cup (148 g)', calories: 84, protein: 1.1, carbs: 21.4, fat: 0.5, fiber: 3.6, category: 'Produce'},
  {id: 'f-broccoli', name: 'Roasted Broccoli Florets', servingLabel: '1.5 cups (135 g)', calories: 78, protein: 3.8, carbs: 9.2, fat: 3.5, fiber: 3.6, category: 'Produce'},
  {id: 'f-mixed-greens', name: 'Baby Spinach & Arugula Salad', servingLabel: '2 cups (60 g)', calories: 16, protein: 1.7, carbs: 2.2, fat: 0.3, fiber: 1.3, category: 'Produce'},
  {id: 'f-edamame', name: 'Steamed Shelled Edamame', servingLabel: '1 cup (155 g)', calories: 188, protein: 18.5, carbs: 13.8, fat: 8.1, fiber: 8, category: 'Produce'},

  // Dairy
  {id: 'f-greek-yogurt-plain', name: 'Nonfat Plain Greek Yogurt', servingLabel: '170 g (3/4 cup)', calories: 100, protein: 18, carbs: 6, fat: 0, fiber: 0, category: 'Dairy'},
  {id: 'f-cottage-cheese', name: 'Low-Fat Cottage Cheese (2%)', servingLabel: '1 cup (226 g)', calories: 183, protein: 24.2, carbs: 10.8, fat: 5.1, fiber: 0, category: 'Dairy'},
  {id: 'f-cheddar', name: 'Aged Sharp Cheddar', servingLabel: '1 oz (28 g)', calories: 114, protein: 6.4, carbs: 0.9, fat: 9.4, fiber: 0, category: 'Dairy'},
  {id: 'f-feta', name: 'Crumbled Feta Cheese', servingLabel: '1 oz (28 g)', calories: 75, protein: 4, carbs: 1.1, fat: 6.1, fiber: 0, category: 'Dairy'},

  // Complete Meals
  {id: 'f-salmon-poke', name: 'Salmon & Avocado Poke Bowl', servingLabel: '1 bowl (420 g)', calories: 585, protein: 38.4, carbs: 56.2, fat: 22.8, fiber: 7.4, category: 'Meals'},
  {id: 'f-med-chicken-bowl', name: 'Mediterranean Grilled Chicken Bowl', servingLabel: '1 bowl (410 g)', calories: 540, protein: 44.2, carbs: 49.5, fat: 18.2, fiber: 8.6, category: 'Meals'},
  {id: 'f-turkey-wrap', name: 'Turkey Avocado Whole-Grain Wrap', servingLabel: '1 wrap', calories: 445, protein: 33.5, carbs: 39.2, fat: 17.4, fiber: 6.8, category: 'Meals'},
  {id: 'f-caesar-chicken', name: 'Grilled Chicken Caesar Salad', servingLabel: '1 large bowl', calories: 470, protein: 41, carbs: 19.5, fat: 25.2, fiber: 4.1, category: 'Meals'},
  {id: 'f-stir-fry-tofu', name: 'Crispy Tofu & Broccoli Stir-Fry', servingLabel: '1 bowl (380 g)', calories: 430, protein: 26.8, carbs: 44.2, fat: 16.4, fiber: 7.2, category: 'Meals'},
  {id: 'f-beef-burrito-bowl', name: 'Steak & Black Bean Burrito Bowl', servingLabel: '1 bowl (450 g)', calories: 620, protein: 46.5, carbs: 58.4, fat: 21.5, fiber: 11.2, category: 'Meals'},
  {id: 'f-lentil-soup', name: 'Tuscan Red Lentil & Vegetable Soup', servingLabel: '1.5 cups (360 g)', calories: 295, protein: 16.4, carbs: 46.2, fat: 5.1, fiber: 11.8, category: 'Meals'},
  {id: 'f-sushi-salmon-roll', name: 'Salmon Avocado Sushi Roll (8 pcs)', servingLabel: '8 pieces', calories: 360, protein: 17.2, carbs: 44.8, fat: 12.6, fiber: 4.2, category: 'Meals'},

  // Snacks
  {id: 'f-almonds', name: 'Raw Roasted Almonds', servingLabel: '1 oz (28 g / ~23 nuts)', calories: 164, protein: 6, carbs: 6.1, fat: 14.2, fiber: 3.5, category: 'Snacks'},
  {id: 'f-peanut-butter', name: 'Natural Creamy Peanut Butter', servingLabel: '2 tbsp (32 g)', calories: 190, protein: 7.5, carbs: 7, fat: 16, fiber: 2.6, category: 'Snacks'},
  {id: 'f-hummus-carrots', name: 'Classic Hummus & Baby Carrots', servingLabel: '4 tbsp + 1 cup carrots', calories: 185, protein: 6.1, carbs: 21.8, fat: 8.6, fiber: 6.4, category: 'Snacks'},
  {id: 'f-protein-bar', name: 'Dark Chocolate Sea Salt Protein Bar', servingLabel: '1 bar (60 g)', calories: 210, protein: 20, carbs: 22, fat: 7, fiber: 8, category: 'Snacks'},
  {id: 'f-dark-choc', name: '72% Dark Chocolate Squares', servingLabel: '3 squares (25 g)', calories: 145, protein: 2.1, carbs: 11.8, fat: 10.6, fiber: 2.9, category: 'Snacks'},
  {id: 'f-rice-cakes', name: 'Lightly Salted Brown Rice Cakes (2)', servingLabel: '2 cakes', calories: 70, protein: 1.6, carbs: 14.6, fat: 0.6, fiber: 0.8, category: 'Snacks'},
  {id: 'f-mixed-nuts', name: 'Walnuts & Pumpkin Seeds Mix', servingLabel: '1 oz (28 g)', calories: 174, protein: 6.2, carbs: 4.1, fat: 15.8, fiber: 2.1, category: 'Snacks'},

  // Drinks
  {id: 'f-oat-latte', name: 'Iced Oat Milk Latte', servingLabel: '12 fl oz', calories: 135, protein: 3.5, carbs: 18.2, fat: 5.2, fiber: 1.5, category: 'Drinks'},
  {id: 'f-matcha-latte', name: 'Unsweetened Almond Matcha Latte', servingLabel: '12 fl oz', calories: 68, protein: 2.4, carbs: 5.2, fat: 3.8, fiber: 1.2, category: 'Drinks'},
  {id: 'f-cold-brew', name: 'Black Cold Brew Coffee', servingLabel: '12 fl oz', calories: 5, protein: 0.3, carbs: 0, fat: 0, fiber: 0, category: 'Drinks'},
  {id: 'f-green-smoothie', name: 'Spinach Mango Protein Smoothie', servingLabel: '16 fl oz', calories: 280, protein: 24.5, carbs: 36.4, fat: 4.2, fiber: 5.8, category: 'Drinks'},
  {id: 'f-electrolyte', name: 'Citrus Electrolyte Water', servingLabel: '16 fl oz', calories: 15, protein: 0, carbs: 3.5, fat: 0, fiber: 0, category: 'Drinks'},
];
