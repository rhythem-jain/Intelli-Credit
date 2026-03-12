import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy-key')

export const geminiFlash = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash-preview-05-20'
})

// For document parsing with vision
export async function parseDocumentWithVision(
    base64Image: string,
    mimeType: string,
    extractionPrompt: string
) {
    const result = await geminiFlash.generateContent([
        {
            inlineData: {
                mimeType,
                data: base64Image,
            },
        },
        extractionPrompt,
    ])
    return result.response.text()
}

// For text generation
export async function generateText(prompt: string, systemInstruction?: string) {
    const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash-preview-05-20',
        systemInstruction,
    })
    const result = await model.generateContent(prompt)
    return result.response.text()
}

// For embeddings
export async function generateEmbedding(text: string): Promise<number[]> {
    const model = genAI.getGenerativeModel({ model: 'text-embedding-004' })
    const result = await model.embedContent(text)
    return result.embedding.values
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
    const model = genAI.getGenerativeModel({ model: 'text-embedding-004' })
    const results = await Promise.all(
        texts.map(text => model.embedContent(text))
    )
    return results.map(r => r.embedding.values)
}
