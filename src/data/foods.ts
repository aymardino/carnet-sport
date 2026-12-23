import type { Food } from '../types';

/*
 * Aliments courants : valeurs moyennes pour 100 g (ou 100 ml), à titre indicatif.
 * Pour un produit précis, le scan du code-barres (Open Food Facts) donne l'étiquette exacte.
 * [id, nom FR, nom EN, kcal, protéines, glucides, lipides, fibres, portion FR, portion EN, g]
 */
type Row = [string, string, string, number, number, number, number, number, string?, string?, number?];

const ROWS: Row[] = [
  // Féculents et céréales (cuits sauf mention)
  ['riz_blanc', 'Riz blanc cuit', 'White rice, cooked', 130, 2.7, 28, 0.3, 0.4, '1 assiette', '1 plate', 200],
  ['riz_complet', 'Riz complet cuit', 'Brown rice, cooked', 123, 2.7, 25.6, 1, 1.8, '1 assiette', '1 plate', 200],
  ['riz_basmati', 'Riz basmati cuit', 'Basmati rice, cooked', 121, 3.5, 25, 0.4, 0.4, '1 assiette', '1 plate', 200],
  ['pates', 'Pâtes cuites', 'Pasta, cooked', 157, 5.8, 30.9, 0.9, 1.8, '1 assiette', '1 plate', 220],
  ['pates_completes', 'Pâtes complètes cuites', 'Whole wheat pasta, cooked', 149, 6, 28, 1.1, 4, '1 assiette', '1 plate', 220],
  ['semoule', 'Semoule / couscous cuit', 'Couscous, cooked', 112, 3.8, 23.2, 0.2, 1.4, '1 assiette', '1 plate', 200],
  ['quinoa', 'Quinoa cuit', 'Quinoa, cooked', 120, 4.4, 21.3, 1.9, 2.8, '1 assiette', '1 plate', 180],
  ['boulgour', 'Boulgour cuit', 'Bulgur, cooked', 83, 3.1, 18.6, 0.2, 4.5, '1 assiette', '1 plate', 180],
  ['avoine', 'Flocons d\'avoine', 'Rolled oats', 375, 13.5, 58.7, 7, 10, '1 bol', '1 bowl', 50],
  ['baguette', 'Pain baguette', 'Baguette bread', 270, 9, 55, 1.2, 2.7, '1/4 de baguette', '1/4 baguette', 60],
  ['pain_complet', 'Pain complet', 'Wholemeal bread', 247, 10.7, 41, 3.4, 7, '1 tranche', '1 slice', 35],
  ['pain_mie', 'Pain de mie', 'Sandwich bread', 265, 8.5, 49, 3.6, 3, '1 tranche', '1 slice', 25],
  ['pdt', 'Pommes de terre cuites à l\'eau', 'Boiled potatoes', 80, 1.8, 17, 0.1, 1.8, '1 portion', '1 serving', 200],
  ['patate_douce', 'Patate douce cuite', 'Sweet potato, cooked', 90, 2, 20.7, 0.2, 3.3, '1 portion', '1 serving', 200],
  ['frites', 'Frites', 'French fries', 290, 3.4, 36, 14.5, 3.5, '1 portion moyenne', '1 medium serving', 120],
  ['puree', 'Purée de pommes de terre', 'Mashed potatoes', 98, 2, 14, 3.9, 1.3, '1 portion', '1 serving', 200],
  ['lentilles', 'Lentilles cuites', 'Lentils, cooked', 116, 9, 20, 0.4, 7.9, '1 portion', '1 serving', 200],
  ['pois_chiches', 'Pois chiches cuits', 'Chickpeas, cooked', 164, 8.9, 27.4, 2.6, 7.6, '1 portion', '1 serving', 150],
  ['haricots_rouges', 'Haricots rouges cuits', 'Kidney beans, cooked', 127, 8.7, 22.8, 0.5, 6.4, '1 portion', '1 serving', 150],
  ['haricots_blancs', 'Haricots blancs cuits', 'White beans, cooked', 139, 9.7, 25, 0.4, 6.3, '1 portion', '1 serving', 150],
  ['mais', 'Maïs doux', 'Sweet corn', 86, 3.3, 19, 1.4, 2.7, '1 petite boîte', '1 small can', 140],
  ['galette_riz', 'Galette de riz', 'Rice cake', 387, 8, 81, 3, 4, '1 galette', '1 cake', 9],
  ['tortilla', 'Tortilla de blé', 'Flour tortilla', 310, 8, 52, 7.5, 3, '1 tortilla', '1 tortilla', 60],
  ['corn_flakes', 'Corn flakes', 'Corn flakes', 378, 7, 84, 0.9, 3, '1 bol', '1 bowl', 40],
  ['muesli', 'Muesli', 'Muesli', 360, 10, 62, 6, 8, '1 bol', '1 bowl', 50],
  ['granola', 'Granola', 'Granola', 470, 10, 60, 20, 7, '1 bol', '1 bowl', 50],
  // Afrique, Antilles
  ['plantain', 'Banane plantain cuite à l\'eau', 'Plantain, boiled', 116, 0.8, 31, 0.2, 2.3, '1 plantain', '1 plantain', 180],
  ['alloco', 'Banane plantain frite (alloco)', 'Fried plantain', 250, 1, 35, 12, 2.3, '1 portion', '1 serving', 150],
  ['manioc', 'Manioc cuit', 'Cassava, cooked', 125, 1, 30, 0.3, 1.8, '1 portion', '1 serving', 200],
  ['attieke', 'Attiéké', 'Attiéké (cassava couscous)', 175, 1, 40, 0.5, 2, '1 portion', '1 serving', 200],
  ['igname', 'Igname cuite', 'Yam, cooked', 116, 1.5, 27.5, 0.1, 3.9, '1 portion', '1 serving', 200],
  ['foufou', 'Foufou (manioc)', 'Fufu (cassava)', 160, 1, 38, 0.3, 1.5, '1 boule', '1 ball', 250],
  ['gari', 'Gari (sec)', 'Gari (dry)', 357, 1, 85, 0.5, 2, '1 bol', '1 bowl', 80],
  ['mil', 'Mil cuit (couscous ou bouillie)', 'Millet, cooked', 119, 3.5, 23.7, 1, 1.3, '1 portion', '1 serving', 200],
  ['gombo', 'Gombo', 'Okra', 33, 1.9, 7.5, 0.2, 3.2, '1 portion', '1 serving', 100],
  // Viandes, poissons, œufs
  ['poulet_blanc', 'Blanc de poulet cuit', 'Chicken breast, cooked', 165, 31, 0, 3.6, 0, '1 filet', '1 breast', 150],
  ['poulet_cuisse', 'Cuisse de poulet cuite, sans peau', 'Chicken thigh, cooked, skinless', 175, 24, 0, 8.5, 0, '1 cuisse', '1 thigh', 120],
  ['dinde', 'Escalope de dinde cuite', 'Turkey cutlet, cooked', 135, 29, 0, 1.7, 0, '1 escalope', '1 cutlet', 130],
  ['boeuf_5', 'Bœuf haché 5 % cuit', 'Ground beef 5%, cooked', 165, 26, 0, 6.5, 0, '1 steak', '1 patty', 100],
  ['boeuf_15', 'Bœuf haché 15 % cuit', 'Ground beef 15%, cooked', 250, 24, 0, 17, 0, '1 steak', '1 patty', 100],
  ['steak', 'Steak de bœuf cuit', 'Beef steak, cooked', 180, 29, 0, 7, 0, '1 steak', '1 steak', 150],
  ['porc', 'Filet mignon de porc cuit', 'Pork tenderloin, cooked', 145, 26, 0, 4.3, 0, '1 portion', '1 serving', 150],
  ['jambon', 'Jambon blanc', 'Cooked ham', 115, 20, 1, 3.5, 0, '1 tranche', '1 slice', 40],
  ['agneau', 'Agneau cuit', 'Lamb, cooked', 260, 25, 0, 17.5, 0, '1 portion', '1 serving', 150],
  ['saumon', 'Saumon cuit', 'Salmon, cooked', 206, 22, 0, 13, 0, '1 pavé', '1 fillet', 125],
  ['thon', 'Thon au naturel (boîte)', 'Canned tuna in water', 116, 26, 0, 1, 0, '1 boîte égouttée', '1 can, drained', 110],
  ['cabillaud', 'Cabillaud cuit', 'Cod, cooked', 105, 23, 0, 0.9, 0, '1 pavé', '1 fillet', 150],
  ['crevettes', 'Crevettes cuites', 'Shrimp, cooked', 99, 24, 0.2, 0.3, 0, '1 portion', '1 serving', 120],
  ['sardines', 'Sardines à l\'huile, égouttées', 'Sardines in oil, drained', 208, 24.6, 0, 11.5, 0, '1 boîte', '1 can', 90],
  ['maquereau', 'Maquereau cuit', 'Mackerel, cooked', 239, 24, 0, 16, 0, '1 filet', '1 fillet', 120],
  ['tilapia', 'Tilapia cuit', 'Tilapia, cooked', 128, 26, 0, 2.7, 0, '1 filet', '1 fillet', 150],
  ['oeuf', 'Œuf entier', 'Whole egg', 143, 12.6, 0.7, 9.5, 0, '1 œuf', '1 egg', 50],
  ['blanc_oeuf', 'Blanc d\'œuf', 'Egg white', 52, 11, 0.7, 0.2, 0, '1 blanc', '1 white', 33],
  ['tofu', 'Tofu ferme', 'Firm tofu', 144, 15.6, 2.8, 8.7, 2.3, '1 portion', '1 serving', 125],
  ['whey', 'Protéine whey (poudre)', 'Whey protein powder', 380, 78, 8, 5, 0, '1 dose', '1 scoop', 30],
  // Produits laitiers
  ['lait_demi', 'Lait demi-écrémé', 'Semi-skimmed milk', 46, 3.3, 4.8, 1.6, 0, '1 verre (250 ml)', '1 glass (250 ml)', 250],
  ['lait_ecreme', 'Lait écrémé', 'Skimmed milk', 34, 3.4, 5, 0.1, 0, '1 verre (250 ml)', '1 glass (250 ml)', 250],
  ['lait_entier', 'Lait entier', 'Whole milk', 64, 3.2, 4.8, 3.6, 0, '1 verre (250 ml)', '1 glass (250 ml)', 250],
  ['skyr', 'Skyr nature', 'Plain skyr', 63, 11, 4, 0.2, 0, '1 pot', '1 pot', 150],
  ['fromage_blanc_0', 'Fromage blanc 0 %', 'Fat-free quark', 47, 7.8, 4, 0.1, 0, '1 bol', '1 bowl', 200],
  ['fromage_blanc_3', 'Fromage blanc 3 %', 'Quark 3%', 75, 7, 4, 3.2, 0, '1 bol', '1 bowl', 200],
  ['yaourt', 'Yaourt nature', 'Plain yogurt', 55, 4.2, 5.2, 1.8, 0, '1 pot', '1 pot', 125],
  ['yaourt_grec', 'Yaourt à la grecque', 'Greek yogurt', 120, 5.5, 4, 9.5, 0, '1 pot', '1 pot', 150],
  ['fromage_blanc_0_vanille', 'Fromage blanc 0 % vanille (sucré)', 'Fat-free vanilla quark (sweetened)', 72, 6.8, 10.5, 0.2, 0, '1 pot', '1 pot', 100],
  ['fromage_blanc_3_vanille', 'Fromage blanc 3 % vanille (sucré)', 'Vanilla quark 3% (sweetened)', 105, 6.5, 13, 3, 0, '1 pot', '1 pot', 100],
  ['fromage_blanc_fruits', 'Fromage blanc aux fruits', 'Fruit quark', 100, 6, 14, 2.2, 0.3, '1 pot', '1 pot', 100],
  ['skyr_vanille', 'Skyr vanille', 'Vanilla skyr', 78, 9.5, 9, 0.2, 0, '1 pot', '1 pot', 150],
  ['skyr_fruits', 'Skyr aux fruits', 'Fruit skyr', 85, 8.5, 11.5, 0.2, 0.3, '1 pot', '1 pot', 150],
  ['yaourt_fruits', 'Yaourt aux fruits', 'Fruit yogurt', 95, 3.6, 14.5, 2.4, 0.2, '1 pot', '1 pot', 125],
  ['yaourt_vanille', 'Yaourt à la vanille', 'Vanilla yogurt', 92, 3.8, 13.5, 2.5, 0, '1 pot', '1 pot', 125],
  ['petit_suisse', 'Petit-suisse nature', 'Petit-suisse (plain)', 108, 9, 3.5, 6.5, 0, '2 petits-suisses', '2 pots', 120],
  ['faisselle', 'Faisselle 6 %', 'Faisselle (6% fat)', 108, 7, 3.5, 7, 0, '1 pot', '1 pot', 100],
  ['dessert_proteine_vanille', 'Dessert protéiné vanille', 'High-protein vanilla pudding', 75, 10, 6.5, 1.2, 0, '1 pot', '1 pot', 200],
  ['cottage', 'Cottage cheese', 'Cottage cheese', 98, 11, 3.4, 4.3, 0, '1 pot', '1 pot', 200],
  ['emmental', 'Emmental', 'Emmental cheese', 380, 28.5, 0, 29.5, 0, '1 portion', '1 serving', 30],
  ['mozzarella', 'Mozzarella', 'Mozzarella', 250, 18, 1, 19, 0, '1 boule', '1 ball', 125],
  ['feta', 'Feta', 'Feta', 265, 14, 1.5, 22, 0, '1 portion', '1 serving', 30],
  ['camembert', 'Camembert', 'Camembert', 290, 20, 0.5, 23, 0, '1 portion', '1 serving', 30],
  ['beurre', 'Beurre', 'Butter', 745, 0.7, 0.6, 82, 0, '1 noisette', '1 pat', 10],
  ['creme', 'Crème fraîche 30 %', 'Crème fraîche 30%', 300, 2.4, 3, 30, 0, '1 c. à soupe', '1 tbsp', 15],
  // Fruits
  ['banane', 'Banane', 'Banana', 89, 1.1, 20, 0.3, 2.6, '1 banane', '1 banana', 120],
  ['pomme', 'Pomme', 'Apple', 52, 0.3, 13.8, 0.2, 2.4, '1 pomme', '1 apple', 150],
  ['orange', 'Orange', 'Orange', 47, 0.9, 11.8, 0.1, 2.4, '1 orange', '1 orange', 150],
  ['fraises', 'Fraises', 'Strawberries', 32, 0.7, 7.7, 0.3, 2, '1 barquette', '1 punnet', 250],
  ['myrtilles', 'Myrtilles', 'Blueberries', 57, 0.7, 14.5, 0.3, 2.4, '1 poignée', '1 handful', 80],
  ['raisin', 'Raisin', 'Grapes', 69, 0.7, 18, 0.2, 0.9, '1 grappe', '1 bunch', 150],
  ['kiwi', 'Kiwi', 'Kiwi', 61, 1.1, 14.7, 0.5, 3, '1 kiwi', '1 kiwi', 75],
  ['mangue', 'Mangue', 'Mango', 60, 0.8, 15, 0.4, 1.6, '1/2 mangue', '1/2 mango', 150],
  ['ananas', 'Ananas', 'Pineapple', 50, 0.5, 13, 0.1, 1.4, '1 tranche', '1 slice', 100],
  ['poire', 'Poire', 'Pear', 57, 0.4, 15, 0.1, 3.1, '1 poire', '1 pear', 170],
  ['pasteque', 'Pastèque', 'Watermelon', 30, 0.6, 7.6, 0.2, 0.4, '1 tranche', '1 slice', 300],
  ['avocat', 'Avocat', 'Avocado', 160, 2, 8.5, 14.7, 6.7, '1/2 avocat', '1/2 avocado', 70],
  ['dattes', 'Dattes', 'Dates', 282, 2.5, 75, 0.4, 8, '1 datte', '1 date', 8],
  ['compote', 'Compote sans sucre ajouté', 'Unsweetened applesauce', 52, 0.2, 12.5, 0.1, 1.5, '1 gourde', '1 pouch', 90],
  ['jus_orange', 'Jus d\'orange', 'Orange juice', 45, 0.7, 10.4, 0.2, 0.2, '1 verre (200 ml)', '1 glass (200 ml)', 200],
  // Légumes
  ['brocoli', 'Brocoli cuit', 'Broccoli, cooked', 35, 2.4, 7.2, 0.4, 3.3, '1 portion', '1 serving', 150],
  ['haricots_verts', 'Haricots verts cuits', 'Green beans, cooked', 35, 1.9, 7.9, 0.3, 3.2, '1 portion', '1 serving', 150],
  ['courgette', 'Courgette cuite', 'Zucchini, cooked', 17, 1.2, 3.1, 0.3, 1, '1 portion', '1 serving', 150],
  ['carotte', 'Carotte', 'Carrot', 41, 0.9, 9.6, 0.2, 2.8, '1 carotte', '1 carrot', 80],
  ['tomate', 'Tomate', 'Tomato', 18, 0.9, 3.9, 0.2, 1.2, '1 tomate', '1 tomato', 120],
  ['concombre', 'Concombre', 'Cucumber', 15, 0.7, 3.6, 0.1, 0.5, '1/2 concombre', '1/2 cucumber', 150],
  ['salade', 'Salade verte', 'Green salad', 15, 1.4, 2.9, 0.2, 1.3, '1 bol', '1 bowl', 50],
  ['epinards', 'Épinards cuits', 'Spinach, cooked', 23, 3, 3.8, 0.3, 2.4, '1 portion', '1 serving', 150],
  ['poivron', 'Poivron', 'Bell pepper', 31, 1, 6, 0.3, 2.1, '1 poivron', '1 pepper', 150],
  ['champignons', 'Champignons', 'Mushrooms', 22, 3.1, 3.3, 0.3, 1, '1 portion', '1 serving', 100],
  ['oignon', 'Oignon', 'Onion', 40, 1.1, 9.3, 0.1, 1.7, '1 oignon', '1 onion', 100],
  ['petits_pois', 'Petits pois cuits', 'Green peas, cooked', 84, 5.4, 15.6, 0.2, 5.5, '1 portion', '1 serving', 150],
  ['chou_fleur', 'Chou-fleur cuit', 'Cauliflower, cooked', 23, 1.8, 4.1, 0.5, 2.3, '1 portion', '1 serving', 150],
  ['aubergine', 'Aubergine cuite', 'Eggplant, cooked', 35, 0.8, 8.7, 0.2, 2.5, '1 portion', '1 serving', 150],
  // Matières grasses, oléagineux
  ['huile_olive', 'Huile d\'olive', 'Olive oil', 884, 0, 0, 100, 0, '1 c. à soupe', '1 tbsp', 10],
  ['huile_tournesol', 'Huile de tournesol', 'Sunflower oil', 884, 0, 0, 100, 0, '1 c. à soupe', '1 tbsp', 10],
  ['beurre_cacahuete', 'Beurre de cacahuète', 'Peanut butter', 588, 25, 20, 50, 6, '1 c. à soupe', '1 tbsp', 15],
  ['amandes', 'Amandes', 'Almonds', 579, 21, 21.6, 50, 12.5, '1 poignée', '1 handful', 25],
  ['noix', 'Noix', 'Walnuts', 654, 15, 13.7, 65, 6.7, '1 poignée', '1 handful', 25],
  ['cajou', 'Noix de cajou', 'Cashews', 553, 18, 30, 44, 3.3, '1 poignée', '1 handful', 25],
  ['cacahuetes', 'Cacahuètes grillées', 'Roasted peanuts', 585, 24, 21.5, 49.6, 8.4, '1 poignée', '1 handful', 25],
  ['chia', 'Graines de chia', 'Chia seeds', 486, 16.5, 42, 30.7, 34, '1 c. à soupe', '1 tbsp', 12],
  ['chocolat_noir', 'Chocolat noir 70 %', 'Dark chocolate 70%', 598, 7.8, 45.9, 42.6, 10.9, '1 carré', '1 square', 10],
  // Sucré, snacks, plats
  ['sucre', 'Sucre', 'Sugar', 400, 0, 100, 0, 0, '1 morceau', '1 cube', 5],
  ['miel', 'Miel', 'Honey', 304, 0.3, 82.4, 0, 0, '1 c. à café', '1 tsp', 7],
  ['confiture', 'Confiture', 'Jam', 260, 0.4, 65, 0.1, 1, '1 c. à soupe', '1 tbsp', 20],
  ['pate_tartiner', 'Pâte à tartiner chocolat-noisette', 'Chocolate hazelnut spread', 539, 6.3, 57.5, 30.9, 3, '1 c. à soupe', '1 tbsp', 15],
  ['biscuits', 'Biscuits secs', 'Plain biscuits', 440, 7, 70, 15, 2.5, '1 biscuit', '1 biscuit', 10],
  ['croissant', 'Croissant', 'Croissant', 406, 8.2, 45.8, 21, 2.6, '1 croissant', '1 croissant', 60],
  ['pain_chocolat', 'Pain au chocolat', 'Pain au chocolat', 414, 7.5, 47, 22, 2.5, '1 pain au chocolat', '1 pastry', 65],
  ['barre_prot', 'Barre protéinée', 'Protein bar', 360, 33, 33, 12, 5, '1 barre', '1 bar', 60],
  ['chips', 'Chips', 'Potato chips', 536, 7, 53, 34, 4, '1 petit paquet', '1 small bag', 30],
  ['pizza', 'Pizza margherita', 'Margherita pizza', 230, 10, 28, 9, 2, '1 part', '1 slice', 125],
  ['burger', 'Burger (fast-food)', 'Burger (fast food)', 254, 13, 28, 10, 1.5, '1 burger', '1 burger', 200],
  ['kebab', 'Sandwich kebab', 'Kebab sandwich', 220, 11, 22, 10, 1.5, '1 sandwich', '1 sandwich', 350],
  // Boissons
  ['soda', 'Soda sucré', 'Sugary soda', 42, 0, 10.6, 0, 0, '1 canette (330 ml)', '1 can (330 ml)', 330],
  ['soda_zero', 'Soda zéro', 'Diet soda', 0.4, 0, 0, 0, 0, '1 canette (330 ml)', '1 can (330 ml)', 330],
  ['biere', 'Bière', 'Beer', 43, 0.5, 3.6, 0, 0, '1 demi (250 ml)', '1 half pint (250 ml)', 250],
  ['vin', 'Vin rouge', 'Red wine', 85, 0.1, 2.6, 0, 0, '1 verre (125 ml)', '1 glass (125 ml)', 125],
  ['cafe', 'Café noir', 'Black coffee', 2, 0.1, 0, 0, 0, '1 tasse', '1 cup', 150],
  ['jus_pomme', 'Jus de pomme', 'Apple juice', 46, 0.1, 11, 0.1, 0.2, '1 verre (200 ml)', '1 glass (200 ml)', 200],
  // Sauces
  ['mayonnaise', 'Mayonnaise', 'Mayonnaise', 680, 1, 0.6, 75, 0, '1 c. à soupe', '1 tbsp', 15],
  ['ketchup', 'Ketchup', 'Ketchup', 112, 1.2, 25.8, 0.1, 0.3, '1 c. à soupe', '1 tbsp', 15],
  ['sauce_tomate', 'Sauce tomate', 'Tomato sauce', 45, 1.6, 7, 1.3, 1.5, '1 portion', '1 serving', 100],
  ['vinaigrette', 'Vinaigrette', 'Salad dressing', 450, 0.5, 5, 47, 0, '1 c. à soupe', '1 tbsp', 15],
  ['sauce_soja', 'Sauce soja', 'Soy sauce', 53, 8, 4.9, 0.6, 0.8, '1 c. à soupe', '1 tbsp', 15]
];

/* Produits de marque courants (étiquette du produit, aussi trouvés au scan sans connexion) : [id, nom, marque, code-barres, kcal, P, G, L, fibres, portion, g] */
type Branded = [string, string, string, string, number, number, number, number, number, string, number];
const BRANDED: Branded[] = [
  ['crownfield_avoine', 'Flocons d\'avoine', 'Crownfield (Lidl)', '20003166', 372, 13.5, 58.7, 7, 10, '1 bol', 50],
  ['crownfield_avoine_bio', 'Flocons d\'avoine bio, fins', 'Crownfield (Lidl)', '40897677', 371, 13.2, 59.5, 6.7, 9.7, '1 portion', 40]
];

const BRANDED_FOODS: Food[] = BRANDED.map(([id, fr, brand, barcode, kcal, p, c, f, fib, pf, g]) => ({
  id: 'b_' + id, fr, en: fr, brand, barcode, source: 'base' as const,
  per100: { kcal, p, c, f, fib },
  portion: { label: { fr: pf, en: pf === '1 bol' ? '1 bowl' : '1 serving' }, g }
}));

export const BASE_FOODS: Food[] = [...ROWS.map(([id, fr, en, kcal, p, c, f, fib, pf, pe, g]) => ({
  id: 'b_' + id, fr, en, source: 'base' as const,
  per100: { kcal, p, c, f, fib },
  portion: pf && g ? { label: { fr: pf, en: pe ?? pf }, g } : undefined
})), ...BRANDED_FOODS];
