import { GoogleGenAI, Type } from '@google/genai';
import type { ConsultantInput, ConsultantResult, Product } from '../src/types.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function serializeCatalogForPrompt(catalog: Product[]) {
  return catalog.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    priceInr: p.priceInr,
    subtitle: p.subtitle,
    profile: p.scentOrFlavorProfile,
    moods: p.moodTags,
    isCustomizable: p.isCustomizable,
    inStock: p.stock > 0,
    detailsSummary:
      p.details.kind === 'edible'
        ? `Edible dessert candle (${p.details.flavorProfile}). Ingredients: ${p.details.ingredients.join(', ')}.`
        : p.details.kind === 'scented'
        ? `Decorative home scented candle (${p.details.fragranceFamily}). Notes: ${[...p.details.topNotes, ...p.details.heartNotes, ...p.details.baseNotes].join(', ')}.`
        : `Gift coffret containing: ${p.details.includedItems.join(', ')}.`,
  }));
}

export async function generateCandleRecommendations(
  input: ConsultantInput,
  catalog: Product[]
): Promise<ConsultantResult> {
  const ai = getClient();
  const inStockCatalog = catalog.filter((p) => p.active && p.stock > 0);
  const catalogContext = serializeCatalogForPrompt(inStockCatalog);

  const systemInstruction = `You are the personal Candle Consultant for SHRE' Scented Candles (shop.shrescents.com), a luxury Indian boutique candle house.
Your role is to translate everyday feelings, taste preferences, and occasions into thoughtful candle recommendations—without ever forcing customers to know perfumery or candle jargon.
Remember SHRE's two distinct categories:
1. "edible" candles are real food dessert products designed to be lit briefly and consumed warm with bread, berries, or biscuits.
2. "scented" candles are decorative home fragrance products for ambience and NEVER intended for consumption.
3. "gift" coffrets are curated gift sets (some scented-only, one pairing box).

Select 2 to 3 of the best matching products strictly using existing "id" values from the provided catalog. Speak warmly, concisely, and clearly in refined everyday English.`;

  const userPrompt = `Customer Preferences:
- Category interest: ${input.experienceType}
- Desired mood: ${input.mood}
- Flavor or aroma comfort zone: ${input.flavorOrAroma}
- Occasion / setting: ${input.occasion}
- Budget preference (INR): ${input.budgetRange}
- Personal notes: ${input.notes || 'None provided'}

Available SHRE' Catalog (JSON):
${JSON.stringify(catalogContext)}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: userPrompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: {
            type: Type.STRING,
            description:
              'A warm 2-sentence consultation summary reflecting the customer mood and taste.',
          },
          careDistinctionTip: {
            type: Type.STRING,
            description:
              'A crisp 1-sentence practical tip clarifying edible serving or scented burn care based on their picks.',
          },
          matches: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                productId: {
                  type: Type.INTEGER,
                  description: 'Exact numeric product id from the catalog.',
                },
                matchHeadline: {
                  type: Type.STRING,
                  description: 'Short 3-6 word headline explaining the match.',
                },
                whyItSuitsYou: {
                  type: Type.STRING,
                  description:
                    'Two warm sentences in everyday language explaining why this suits their mood and taste.',
                },
                sensoryNote: {
                  type: Type.STRING,
                  description:
                    'Plain-language description of what it feels/tastes/smells like in the room or on the palate.',
                },
                personalizationIdea: {
                  type: Type.STRING,
                  description:
                    'Short suggestion for a custom jar label or gift note.',
                },
              },
              required: [
                'productId',
                'matchHeadline',
                'whyItSuitsYou',
                'sensoryNote',
                'personalizationIdea',
              ],
            },
          },
        },
        required: ['summary', 'careDistinctionTip', 'matches'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as ConsultantResult;

  const validIds = new Set(inStockCatalog.map((p) => p.id));
  const sanitizedMatches = (parsed.matches || []).filter((m) =>
    validIds.has(m.productId)
  );

  return {
    summary: parsed.summary || 'Curated around your mood and taste preferences.',
    careDistinctionTip:
      parsed.careDistinctionTip ||
      'Edible candles are crafted as warm culinary desserts; scented candles are strictly for home ambience.',
    matches: sanitizedMatches.slice(0, 3),
  };
}

export async function askCandleConsultant(
  question: string,
  catalog: Product[]
): Promise<{ reply: string; suggestedProductIds: number[] }> {
  const ai = getClient();
  const catalogContext = serializeCatalogForPrompt(
    catalog.filter((p) => p.active)
  );

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Customer question: "${question}"\n\nCatalog:\n${JSON.stringify(catalogContext)}`,
    config: {
      systemInstruction: `You are SHRE' Scented Candles' warm, knowledgeable boutique consultant in India.
Answer the customer's question clearly in 2-4 concise sentences using everyday, jargon-free language.
Always make a clear distinction if relevant: Edible Candles are food products meant to be eaten warm; Scented Candles are decorative home fragrance items and never edible.
Recommend 1 to 2 matching product IDs from the catalog if relevant.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Warm, helpful 2-4 sentence consultation response.',
          },
          suggestedProductIds: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description: 'Up to 2 matching product IDs from the catalog.',
          },
        },
        required: ['reply', 'suggestedProductIds'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    reply?: string;
    suggestedProductIds?: number[];
  };

  const validIds = new Set(catalog.map((p) => p.id));
  return {
    reply:
      parsed.reply ||
      'I would be delighted to help you choose between our edible dessert candles and home scented candles.',
    suggestedProductIds: (parsed.suggestedProductIds || [])
      .filter((id) => validIds.has(id))
      .slice(0, 2),
  };
}
