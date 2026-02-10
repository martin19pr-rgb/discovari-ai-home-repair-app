export async function getDamagePricing(data: {
  propertyType: string;
  location: string;
  description: string;
}) {
  const baseUrl = import.meta.env.VITE_API_URL || '';
  const res = await fetch(`${baseUrl}/api/pricing/price-damage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error('Failed to fetch pricing');
  }

  return res.json();
}
