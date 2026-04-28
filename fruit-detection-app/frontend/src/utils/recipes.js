export const getRecipeSuggestion = (fruitName) => {
  if (!fruitName || typeof fruitName !== "string") return null;

  const normalizedFruit = fruitName.toLowerCase().trim();

  const recipes = {
    apple: {
      title: "Classic Cinnamon Apple Crisp",
      type: "Dessert",
      description: "A warm and comforting baked apple dessert with a crunchy oat and cinnamon topping.",
      prepTime: "15 mins",
      ingredients: ["3-4 Apples", "1/2 cup Oats", "Cinnamon", "Brown Sugar", "Butter"],
      color: "var(--danger)"
    },
    banana: {
      title: "Power Protein Banana Smoothie",
      type: "Smoothie",
      description: "A creamy and energizing smoothie packed with protein, perfect for a quick breakfast or post-workout recovery.",
      prepTime: "5 mins",
      ingredients: ["1 Ripe Banana", "1 cup Milk/Almond Milk", "1 scoop Protein Powder", "1 tbsp Peanut Butter"],
      color: "#eab308" // Yellowish-gold
    },
    orange: {
      title: "Citrus Sunshine Sorbet",
      type: "Dessert",
      description: "A refreshing, sweet, and tangy frozen treat made with fresh orange juice and zest.",
      prepTime: "10 mins (plus freezing)",
      ingredients: ["2-3 Oranges", "Honey or Sugar", "Splash of Lemon Juice"],
      color: "#f97316" // Orange
    },
    cucumber: {
      title: "Cool Cucumber Mint Cooler",
      type: "Beverage",
      description: "A incredibly refreshing and hydrating drink to beat the heat, infused with fresh mint and lime.",
      prepTime: "5 mins",
      ingredients: ["1/2 Cucumber", "Fresh Mint Leaves", "Lime Juice", "Sparkling Water", "Ice"],
      color: "var(--success)"
    }
  };

  return recipes[normalizedFruit] || null;
};
