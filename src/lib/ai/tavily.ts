const TAVILY_SEARCH_URL = 'https://api.tavily.com/search'

export type TavilySearchDepth = 'basic' | 'advanced' | 'fast' | 'ultra-fast'

export interface TavilySearchOptions {
  searchDepth?: TavilySearchDepth
  topic?: 'general' | 'news'
  maxResults?: number
  includeAnswer?: boolean | 'basic' | 'advanced'
  includeRawContent?: boolean
  includeImages?: boolean
  country?: string | null
  timeRange?: 'day' | 'week' | 'month' | 'year' | 'd' | 'w' | 'm' | 'y' | null
}

export interface TavilyResultItem {
  title: string
  url: string
  content: string
}

export interface TavilySearchResponse {
  query: string
  answer?: string
  results: TavilyResultItem[]
}

export async function tavilySearch(
  query: string,
  {
    searchDepth = 'basic',
    topic = 'news',
    maxResults = 8,
    includeAnswer = 'basic',
    includeRawContent = false,
    includeImages = false,
    country = 'india',
    timeRange = 'month',
  }: TavilySearchOptions = {},
): Promise<TavilySearchResponse> {
  const apiKey = process.env.TAVILY_API_KEY
  if (!apiKey) {
    throw new Error('TAVILY_API_KEY is not configured')
  }

  const body = {
    api_key: apiKey,
    query,
    search_depth: searchDepth,
    topic,
    max_results: maxResults,
    include_answer: includeAnswer,
    include_raw_content: includeRawContent,
    include_images: includeImages,
    country,
    time_range: timeRange,
  }

  const res = await fetch(TAVILY_SEARCH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Tavily search failed (${res.status}): ${text}`)
  }

  const json = await res.json()

  return {
    query: json.query,
    answer: json.answer,
    results: (json.results || []).map((r: any) => ({
      title: r.title,
      url: r.url,
      content: r.content,
    })),
  }
}

