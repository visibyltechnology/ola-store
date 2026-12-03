export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const page = Math.max(1, Math.min(34, Number(req.query?.page) || 1));
  const base = "https://fouanistore.com";
  const headers = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 15; Mobile) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
    "Accept-Language": "en-NG,en;q=0.9",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  };
  const get = async (url: string) => {
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error("Fouani returned HTTP " + response.status);
    return response.text();
  };
  const attr = (tag: string, key: string) => {
    const match = tag.match(new RegExp("\\b" + key + '="([^"]*)"', "i"));
    return match ? match[1].replace(/&amp;/g, "&") : "";
  };
  const category = (name: string) => {
    const n = name.toLowerCase();
    if (/refrigerator|fridge|freezer/.test(n)) return "Refrigerators & Freezers";
    if (/washing machine|washer|dryer/.test(n)) return "Washing Machines";
    if (/\\btv\\b|television|oled|qled|nanocell|monitor|projector/.test(n)) return "TVs & Displays";
    if (/soundbar|speaker|hi-fi|audio|headphone/.test(n)) return "Audio";
    if (/air conditioner|split ac|tower ac|portable ac/.test(n)) return "Air Conditioners";
    if (/inverter|battery|solar|generator|ups/.test(n)) return "Power Solutions";
    if (/cooker|microwave|oven|dishwasher/.test(n)) return "Cookers & Kitchen Appliances";
    if (/table|chair|sofa|furniture|stand/.test(n)) return "Furniture";
    return "Small Appliances";
  };
  try {
    const listingUrl = page === 1 ? base + "/nigeria-en/search" : base + "/nigeria-en/shop?page=" + page;
    const source = await get(listingUrl);
    const starts = [...source.matchAll(/<div class="single-product"/g)].map(m => m.index || 0);
    const cards: any[] = [];
    for (let i = 0; i < starts.length; i++) {
      const block = source.slice(starts[i], starts[i + 1] ?? source.length);
      const anchor = block.match(/<a[^>]*class="imageLink"[^>]*>/i)?.[0] || "";
      const href = attr(anchor, "href");
      const name = block.match(/<img[^>]*title=["']([^"']+)["']/i)?.[1] || "";
      const images = [...block.matchAll(/<img\b[^>]*>/gi)].map(m => m[0]);
      const imageTag = images.find(tag => attr(tag, "src").includes("digitaloceanspaces.com"));
      const image = imageTag ? attr(imageTag, "src").replace("/thumb.webp", "/image.webp") : "";
      const id = href.match(/\/product\/(\d+)/)?.[1];
      if (id && name && image) cards.push({ id, name, url: new URL(href, base).toString(), image, available: !block.includes("out-of-stock.png") });
    }
    const products = await Promise.all(cards.map(async card => {
      try {
        const detail = await get(card.url);
        const marker = detail.indexOf("application/ld+json");
        if (marker < 0) return null;
        const begin = detail.indexOf(">", marker) + 1;
        const end = detail.indexOf("</script>", begin);
        const product = JSON.parse(detail.slice(begin, end));
        const offer = product.offers || {};
        const price = Number(offer.price || 0);
        const productImages = Array.isArray(product.image) ? product.image : [product.image || card.image];
        if (!price || !productImages[0]) return null;
        return {
          sourceId: card.id,
          source: "Fouani Nigeria",
          sourceUrl: card.url,
          name: product.name || card.name,
          title: product.name || card.name,
          description: product.description || "",
          sku: product.sku || "",
          brand: typeof product.brand === "object" ? product.brand?.name || "" : product.brand || "",
          price,
          category: category(product.name || card.name),
          image: productImages[0],
          imageUrl: productImages[0],
          images: productImages,
          stock: String(offer.availability || "").includes("InStock") ? 1 : 0,
          active: String(offer.availability || "").includes("InStock"),
          isActive: String(offer.availability || "").includes("InStock"),
          currency: offer.priceCurrency || "NGN",
        };
      } catch { return null; }
    }));
    const clean = products.filter(Boolean);
    return res.status(200).json({ page, pages: 34, listingCount: cards.length, count: clean.length, products: clean });
  } catch (error: any) {
    return res.status(502).json({ error: error?.message || "Unable to retrieve Fouani catalogue" });
  }
}