export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { apiKey, documentText } = req.body;

  if (!apiKey || !documentText) {
    return res.status(400).json({ error: 'Missing apiKey or documentText' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4000,
        messages: [{
          role: 'user',
          content: `Analyze this legal document and extract its structure as a decision tree. Identify:
1. Main terms and clauses
2. Conditions (IF statements)
3. Obligations (THEN statements)
4. Consequences (penalties, remedies)
5. Dependencies between clauses

Return ONLY a JSON object with this structure:
{
  "name": "Document Title or Main Topic",
  "type": "root",
  "description": "Brief overview",
  "children": [
    {
      "name": "Section/Clause Name",
      "type": "condition|obligation|consequence|term",
      "description": "What this means in plain language",
      "children": [...]
    }
  ]
}

Make the tree hierarchical, showing how clauses depend on each other. Use clear, concise names (max 50 chars). Types: "condition" for IF statements, "obligation" for requirements, "consequence" for penalties/remedies, "term" for general clauses.

Document:
${documentText.slice(0, 15000)}`
        }]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return res.status(response.status).json({ 
        error: errorData.error?.message || 'API request failed' 
      });
    }

    const data = await response.json();
    return res.status(200).json(data);

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
