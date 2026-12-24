/* Photos d'illustration : Wikimedia Commons, licences libres. [fichier, auteur, licence] */
const FILES: Record<string, [string, string, string]> = {
  porridge: ["9/9c/Banana_oatmeal_2.jpg", "Shisma", 'CC BY 4.0'],
  porridge_myrt: ["b/b0/Banana_blueberry_oatmeal.jpg", "Shisma", 'CC BY 4.0'],
  granola: ["9/94/Granola,_yogurt,_fruit._(16696981528).jpg", "Arnold Gatilao", 'CC BY 2.0'],
  skyr_myrt: ["c/c7/Vegan_yogurt,_March_2012.jpg", "Veganbaking.net", 'CC BY-SA 2.0'],
  omelette: ["b/b1/FoodOmelete.jpg", "Renee Comet", 'Public domain'],
  brouilles: ["2/20/Scrambed_eggs.jpg", "Takeaway", 'CC BY-SA 3.0'],
  avocado: ["5/5b/Avocado_toast_at_Voyager_Espresso_(33134505776).jpg", "Bex Walton", 'CC BY 2.0'],
  pancakes: ["4/40/Foodiesfeed.com_pouring-honey-on-pancakes-with-walnuts.jpg", "Mae Mu", 'CC0'],
  pain_perdu: ["4/42/FrenchToast.JPG", "Jonathunder", 'CC BY-SA 3.0'],
  shakshuka: ["1/18/Shakshuka_by_Calliopejen1.jpg", "Calliopejen1", 'CC BY-SA 3.0'],
  bol_yaourt: ["d/d1/Yogurt_fruit_bowl.jpg", "Jumbocombo0811", 'CC BY-SA 4.0'],
  smoothie: ["0/0c/Kiwi_Smoothie.jpg", "rawpixel.com", 'CC0'],
  salade_fruits: ["7/74/Fruktsallad_(Fruit_salad).jpg", "dnm", 'CC BY-SA 3.0'],
  cottage: ["1/16/Cottagecheese200px.jpg", "Fastily", 'CC BY-SA 3.0'],
  blanc: ["7/7b/Skimmed_milk_quark_on_spoon.jpg", "SKopp", 'CC BY-SA 4.0'],
  pomme_four: ["f/f9/Hot_and_Sweet_Baked_Apples_-_50495578482.jpg", "Alabama Extension", 'CC0'],
  riz_lait: ["4/40/Kheer_with_condensed_milk..JPG", "Shivangisj", 'CC BY-SA 4.0'],
  noix: ["f/fd/2021-05-15_04_45_03_A_sample_of_Kirkland_Trail_Mix_in_the_Dulles_section_of_Sterling,_Loudoun_County,_Virginia.jpg", "Famartin", 'CC BY-SA 4.0'],
  mafe: ["3/31/Mafe.malien.jpg", "Marshiayers", 'CC0'],
  yassa: ["4/45/Poulet_Yassa_Chicken_rice_with_onion_sauce.jpg", "T.K. Naliaka", 'CC BY-SA 4.0'],
  tiep: ["5/51/Thieboudienne.JPG", "KVDP", 'Public domain'],
  jollof: ["0/0a/Jollof_Rice_with_Stew.jpg", "Noahalorwu", 'CC BY-SA 4.0'],
  garba: ["7/73/Le_Garba.jpg", "Didierwiki", 'CC0'],
  attieke: ["e/e9/Attiéké_Poisson_Fumé.jpg", "Papischou", 'CC BY-SA 4.0'],
  alloco: ["1/1b/Le_populaire_alloco_poulet.jpg", "Val59", 'CC BY-SA 4.0'],
  chili: ["5/50/Bowl_of_chili.jpg", "Carstor", 'CC BY-SA 2.5'],
  bolo: ["4/4d/Tagliatelle_al_ragù_(image_modified).jpg", "Ivan Vighetto", 'CC BY-SA 3.0'],
  couscous: ["0/0c/Moroccan_cuscus,_from_Casablanca,_September_2018.jpg", "Lmmima", 'CC BY-SA 4.0'],
  grecque: ["f/f2/Greece_Food_Horiatiki.JPG", "Jpatokal", 'CC BY-SA 4.0'],
  nicoise: ["8/88/Nizza-Salat_an_der_F_Mittelmeerküste.JPG", "Wusel007", 'CC BY-SA 3.0'],
  cesar: ["2/23/Caesar_salad_(2).jpg", "Geoff Peters", 'CC BY 2.0'],
  poke: ["5/5d/Shoyu_and_onion_poke.jpg", "Aquateamhungerforce", 'CC BY-SA 4.0'],
  riz_saute: ["c/c3/Koh_Mak,_Thailand,_Fried_rice_with_seafood,_Thai_fried_rice.jpg", "Vyacheslav Argenberg", 'CC BY 4.0'],
  bibimbap: ["4/44/Dolsot-bibimbap.jpg", "Sous Chef", 'CC BY 2.0'],
  fajitas: ["e/e2/Chicken_fajita_platter,_Lone_Star_Texas_Grill,_Windsor,_Ontario,_2025-06-14_03.jpg", "Crisco 1492", 'CC BY-SA 4.0'],
  burrito: ["6/60/Burrito.JPG", "samuelfernandezrivera", 'CC0'],
  wrap: ["f/f8/Smoked_chicken_and_avocado_wrap.jpg", "Takeaway", 'CC BY-SA 3.0'],
  ratatouille: ["3/37/Ratatouille_home_cooked.jpg", "Jack145945", 'CC0'],
  buddha: ["5/53/BuddhaBowlLot.jpg", "PizzaMan", 'CC BY-SA 4.0'],
  hachis: ["5/52/Homerton_College_-_Shepherd's_pie_(cropped).jpg", "Oxfordian Kissuth", 'CC BY-SA 3.0'],
  soupe: ["6/61/EgFoodLentilSoup.jpg", "Roland Unger", 'CC BY-SA 3.0'],
  salade_pates: ["e/e1/Pasta_salad_closeup.JPG", "Brynn", 'CC BY-SA 3.0'],
  tajine: ["3/3a/Tajine-marocain-un-plat-varie-et-sain_(cropped).jpg", "BBouchra00", 'CC BY-SA 4.0'],
  tortilla: ["4/49/Tortilla_de_patata_-_San_Sebastián.jpg", "Kent Wang", 'CC BY-SA 2.0'],
  steak: ["9/96/Steack_with_onions,_fried_potatoes_and_green_beans,_brewery_Kundmüller.jpg", "Nemracc", 'CC BY-SA 4.0'],
  poulet_riz: ["8/85/Liat_Portal_for_Foodie_Disorder_-_Grilled_chicken_with_rice,_potatoes_and_vegetables.jpg", "HaJunkiyada", 'CC BY-SA 4.0'],
  poulet_patate: ["7/72/Liat_Portal_for_Foodie_Disorder_-_Homemade_Roasted_Chicken_with_Vegetables.jpg", "HaJunkiyada", 'CC BY-SA 4.0'],
  saumon_patate: ["d/d0/Liat_Portal_for_Foodie_Disorder_-_Grilled_salmon_with_sweet_potatoes.jpg", "HaJunkiyada", 'CC BY-SA 4.0'],
  saumon_puree: ["2/24/2022-01-29_20_53_20_Blackened_Cajun_Salmon_(6_oz._blackened_and_grilled_salmon_fillet_with_garlic_mashed_potatoes_and_steamed_broccoli)_at_the_Applebee's_in_Fair_Lakes,_Fairfax_County,_Virginia.jpg", "Famartin", 'CC BY-SA 4.0'],
  pates_thon: ["6/6a/Spaghetti_with_tuna.jpg", "Adry0104", 'CC BY-SA 4.0'],
  pates_crev: ["5/50/Shrimp_pasta.jpg", "FranHogan", 'CC BY-SA 4.0'],
  curry: ["e/e1/Friday_dinner_-_Curry_chicken_with_bell_peppers_and_rice_-_01.jpg", "Infrogmation of New Orleans", 'CC BY-SA 4.0'],
  taouk: ["4/40/Tavuk_Şiş.jpg", "Garrett Ziegler", 'CC BY-SA 4.0'],
  mujaddara: ["c/c9/Mujaddara.jpg", "Bazel", 'CC BY-SA 3.0'],
  oyakodon: ["2/29/Oyakodon_003.jpg", "Ocdp", 'CC0'],
  club: ["5/51/Club_sandwich_at_Café_Picnic.jpg", "JIP", 'CC BY-SA 4.0'],
};
const enc = (s: string) => encodeURIComponent(s).replace(/%2F/g, '/');

export interface RecipePhoto { url: string; author: string; license: string; page: string }
export function recipePhoto(id: string | undefined): RecipePhoto | null {
  const f = id ? FILES[id] : undefined;
  if (!f) return null;
  const name = f[0].slice(5);
  // Commons renomme la vignette quand le nom du fichier est trop long ; les petites images sont servies telles quelles
  const url = id === 'poke' ? `https://upload.wikimedia.org/wikipedia/commons/${enc(f[0])}`
    : `https://thumb.wikimedia.org/wikipedia/commons/thumb/${enc(f[0])}/500px-${name.length > 160 ? 'thumbnail.jpg' : enc(name)}`;
  return { url, author: f[1], license: f[2], page: `https://commons.wikimedia.org/wiki/File:${enc(name)}` };
}
export const PHOTO_IDS = Object.keys(FILES);
