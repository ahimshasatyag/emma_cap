export default async function handler(req, res) {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = (
    process.env.GOOGLE_FONTS_API_KEY ||
    process.env.VITE_GOOGLE_FONTS_API_KEY ||
    ''
  ).trim();

  if (!apiKey) {
    return res.status(503).json({
      error:
        'GOOGLE_FONTS_API_KEY atau VITE_GOOGLE_FONTS_API_KEY belum ditambahkan di Environment Variables Vercel.',
    });
  }

  try {
    const endpoint = `https://www.googleapis.com/webfonts/v1/webfonts?key=${encodeURIComponent(
      apiKey,
    )}&sort=popularity`;
    const upstream = await fetch(endpoint);

    if (!upstream.ok) {
      let detail = `HTTP ${upstream.status}`;
      try {
        const body = await upstream.json();
        if (body?.error?.message) detail = body.error.message;
      } catch {
        // Pertahankan kode status HTTP
      }
      return res.status(upstream.status).json({ error: detail });
    }

    const data = await upstream.json();
    const items = (data.items ?? [])
      .filter((item) => Boolean(item?.family && item?.category))
      .map((item) => ({
        family: item.family,
        category: item.category,
        variants: Array.isArray(item.variants) ? item.variants : ['regular'],
      }));

    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json({ items });
  } catch (err) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Gagal menghubungi Google Fonts API.',
    });
  }
}
