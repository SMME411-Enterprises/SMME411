// src/knowledge/sales-agent/templates.ts
export const salesTemplates = {
  facebook_post: {
    structure: [
      "Catchy headline",
      "Problem statement",
      "Solution (your product)",
      "3 key benefits",
      "Call to action",
      "Hashtags"
    ],
    examples: [
      "Don't let your customers walk away... {product} is here!",
      "This {day} special will save you {savings}%..."
    ]
  },
  whatsapp_promotion: {
    structure: [
      "Personal greeting",
      "Urgent offer",
      "Price/benefit",
      "Call to action"
    ],
    examples: [
      "Hi {name}! We've got a special deal for you...",
      "🚨 Limited time offer! {product} at {price}..."
    ]
  },
  flyer: {
    structure: [
      "Headline (large)",
      "Offer",
      "Price",
      "Contact details",
      "Call to action"
    ]
  }
};

export default salesTemplates;
