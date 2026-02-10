export async function analyzeDamage(imageFile: File, description?: string) {
  const formData = new FormData();
  formData.append('image', imageFile);
  if (description) {
    formData.append('description', description);
  }

  const response = await fetch('/api/ai/analyze', {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to analyze damage');
  return response.json();
}
